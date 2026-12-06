/* ═══════════════════════════════════════════════════════════════
   history.js — lịch sử hoạt động của người dùng

   VÌ SAO KHÔNG DÙNG TIẾP nl.journal TRONG localStorage
   Nhật ký cũ là một mảng JSON trong localStorage, cắt cụt ở 300 bản ghi.
   Ba chỗ hỏng:
     · localStorage ĐỒNG BỘ — mỗi lần quét là một lượt tuần tự hoá cả
       mảng 300 phần tử rồi ghi đè, ngay trong lúc màn hình đang vẽ;
     · 300 là trần CỨNG, người đi ba tuần vượt qua dễ dàng, và bản ghi cũ
       rơi ra không ai được báo;
     · không có chỗ nào ghi "đã gửi lên máy chủ chưa", nên muốn đồng bộ
       thì phải so lại từ đầu mỗi lần.
   Bản ghi cũ KHÔNG bị vứt — migrate() chuyển sang, đúng một lần.

   VÌ SAO LÀ CƠ SỞ DỮ LIỆU RIÊNG, KHÔNG PHẢI STORE THỨ HAI TRONG nl-local
   Thêm store vào nl-local buộc phải bump VERSION của nó, và bản nâng cấp
   ấy chạy trong khi một tab khác có thể đang giữ kết nối cũ — nhánh
   onblocked, thứ rất khó gỡ trên máy người dùng. Hai kho cũng có vòng
   đời khác hẳn: bài viết là thứ người dùng CHỦ Ý tạo và xoá từng cái;
   lịch sử là thứ app tự ghi và xoá cả cụm. Tách ra thì "xoá lịch sử"
   không bao giờ đụng nhầm vào bài.

   RIÊNG TƯ LÀ MẶC ĐỊNH
   Lịch sử nói ra người này đi đâu, ăn gì, trả bao nhiêu — riêng tư hơn
   hẳn một bài đăng. Nên nó KHÔNG bao giờ vào feed chung: bảng trên máy
   chủ chỉ chủ nhân đọc được (supabase/schema.sql, policy activity_own).
   Và nó chỉ rời khỏi máy khi người dùng ĐÃ đăng nhập — chưa đăng nhập
   thì không có byte nào đi đâu cả.
   ═══════════════════════════════════════════════════════════════ */

const DB = "nl-history", STORE = "events", VERSION = 2;

/* ── VÌ SAO CÓ PHIÊN BẢN 2 ──────────────────────────────────────
   Bản 1 tạo kho với `keyPath: "id"`. Nhưng bản ghi một lượt quét cũng
   mang trường `id` — và ở đó `id` nghĩa là MÃ MÓN. Hai khái niệm khác
   nhau đi chung một tên, đúng cái bẫy mà journal.add() đã tránh được
   một lớp phía trên khi đổi `kind` thành `mode`.

   Hậu quả: quét cao lầu lần thứ hai là một khoá trùng, IndexedDB từ
   chối ghi — và tx() bọc mọi lối vào trong `quiet()` nên lỗi bị nuốt
   trọn. Không ngoại lệ, không cảnh báo, không gì cả. Nhật ký giữ mãi
   giá của LẦN ĐẦU ăn món đó, bưu thiếp đếm mọi món đúng một lần, và
   số lượt quét không bao giờ vượt được số món khác nhau.

   Đo được ngày 06/09/2026: ghi hai lần cùng `id: "cao-lau"` thì số bản
   ghi đứng yên 19 → 19 → 19, không lỗi nào ném ra.

   Bản 2 tách hẳn hai khái niệm: khoá bản ghi là `rid` (tự tăng), còn
   `id` trả về đúng nghĩa mã món. Không đổi tên trường nào mà giao diện
   đang đọc, nên phần còn lại của app không phải sửa theo. */

/* Trần mềm. Vượt thì bản ghi cũ nhất rơi ra — nhưng CHỈ những bản đã gửi
   xong. Vứt một bản chưa kịp gửi là mất hẳn, và người dùng không có cách
   nào biết là đã mất. */
const MAX_EVENTS = 5000;

/** Các loại hoạt động được ghi. Danh sách đóng: một chuỗi lạ lọt vào là
 *  một hàng trong bảng thống kê mà không ai biết nó nghĩa là gì. */
/* "tax" = một lần so hai tấm thực đơn của cùng một quán. Nó là loại
   RIÊNG chứ không nhét vào "scan": một lần quét là một quan sát về giá,
   còn cái này là một phép đo về chênh lệch giữa hai tấm — cộng dồn hai
   thứ đó vào một rổ sẽ làm hỏng cả hai. */
export const KINDS = ["scan", "place", "sight", "post", "route", "zone", "tax"];

function open() {
  return new Promise((res, rej) => {
    const rq = indexedDB.open(DB, VERSION);
    rq.onupgradeneeded = (ev) => {
      const db = rq.result;

      const dungKho = () => {
        const s = db.createObjectStore(STORE, { keyPath: "rid", autoIncrement: true });
        s.createIndex("ts", "ts");
        /* Chỉ mục theo cờ đồng bộ. Không có nó thì mỗi lượt đẩy phải quét
           cả 5.000 bản ghi để tìm ra vài chục bản chưa gửi. IndexedDB
           không đánh chỉ mục được giá trị boolean, nên cờ lưu là 0/1. */
        s.createIndex("sync", "sync");
        return s;
      };

      if (!db.objectStoreNames.contains(STORE)) { dungKho(); return; }
      if (ev.oldVersion >= 2) return;

      /* v1 → v2. Không đổi được keyPath của một kho đã tồn tại, nên phải
         đọc hết ra, xoá kho, dựng lại, rồi ghi vào.

         ĐỌC XONG MỚI XOÁ. Cả ba bước nằm trong cùng một giao dịch nâng
         cấp, và giao dịch ấy chỉ đóng khi mọi yêu cầu đã xong — nên xoá
         nằm trong onsuccess của con trỏ chứ không đứng song song với nó.
         Xoá trước khi đọc xong là mất trắng nhật ký của người dùng, và
         đây là dữ liệu họ không lấy lại được từ đâu. */
      const cu = ev.target.transaction.objectStore(STORE);
      const giu = [];
      cu.openCursor().onsuccess = (e) => {
        const c = e.target.result;
        if (c) { giu.push(c.value); c.continue(); return; }
        db.deleteObjectStore(STORE);
        const s = dungKho();
        /* Cũ trước, để rid tự tăng đi cùng chiều với thời gian. `rid` phải
           được gỡ ra: bản v1 không có trường này, nhưng nếu một bản ghi
           nào đó lỡ mang nó thì autoIncrement bị vô hiệu và cái bẫy khoá
           trùng quay lại nguyên vẹn. */
        for (const v of giu.sort((a, b) => (a.ts || 0) - (b.ts || 0))) {
          const { rid, ...con } = v;
          s.add(con);
        }
      };
    };
    rq.onsuccess = () => res(rq.result);
    rq.onerror = () => rej(rq.error);
    rq.onblocked = () => rej(new Error("IndexedDB upgrade blocked by another connection"));
  });
}

/* Mọi lối vào đều nuốt lỗi và trả giá trị rỗng. Đây là lớp GHI CHÉP:
   trình duyệt ở chế độ riêng tư chặn IndexedDB, hoặc đĩa đầy, thì app
   vẫn phải chạy. Một lần quét hỏng vì không ghi được nhật ký là đổi sai
   thứ — người dùng cần biết giá, không cần biết lịch sử. */
const quiet = (p, fallback) => p.catch(() => fallback);

/** Giao dịch đọc/ghi đơn giản. */
const tx = (mode, fn) => quiet(new Promise((res, rej) => {
  open().then((db) => {
    const t = db.transaction(STORE, mode);
    let rq;
    try { rq = fn(t.objectStore(STORE)); }
    catch (e) { db.close(); rej(e); return; }
    t.oncomplete = () => { db.close(); res(rq?.result); };
    t.onerror = () => { db.close(); rej(t.error); };
  }, rej);
}), null);

/** Quét con trỏ và gom kết quả. openCursor bất đồng bộ nên không nhét
 *  vừa khuôn tx() — gom ở đây một lần cho mọi hàm đọc.
 *  `want` trả false thì dừng quét: đọc 100 bản mới nhất không được phép
 *  kéo cả 5.000 bản qua bộ nhớ. */
const scan = (index, dir, want, range = null) => quiet(new Promise((res, rej) => {
  open().then((db) => {
    const out = [];
    const t = db.transaction(STORE, "readonly");
    const store = t.objectStore(STORE);
    (index ? store.index(index) : store).openCursor(range, dir).onsuccess = (e) => {
      const c = e.target.result;
      if (!c) return;
      if (want(c.value, out) === false) return;
      c.continue();
    };
    t.oncomplete = () => { db.close(); res(out); };
    t.onerror = () => { db.close(); rej(t.error); };
  }, rej);
}), []);

export const count = () => tx("readonly", (s) => s.count()).then((n) => n || 0);

/**
 * Ghi một hoạt động. GỌI RỒI QUÊN — không await ở đường nóng.
 * @param {string} kind  một trong KINDS
 * @param {object} data  tuỳ loại, xem chỗ gọi trong app.js
 */
export function add(kind, data = {}) {
  if (!KINDS.includes(kind)) return Promise.resolve(null);
  // kind đặt SAU cùng: một trường `kind` lọt vào trong data không được
  // phép ghi đè loại thật của bản ghi.
  /* `rid` thì phải GỠ HẲN, không phải đặt sau cùng. Đặt sau cũng chỉ ghi
     đè giá trị, nhưng chỉ cần trường ấy CÓ MẶT là IndexedDB bỏ qua
     autoIncrement và lấy chính nó làm khoá — tức là mở lại đúng cái bẫy
     khoá trùng mà bản 2 sinh ra để đóng. */
  const { rid: _boQua, ...sach } = data;
  const row = { ts: Date.now(), sync: 0, ...sach, kind };
  return tx("readwrite", (s) => s.add(row)).then((rid) => { trim(); return rid; });
}

/** Cắt bớt khi vượt trần: cũ nhất trước, và chỉ bản đã gửi xong. */
async function trim() {
  const n = await count();
  if (n <= MAX_EVENTS) return;
  let left = n - MAX_EVENTS;
  const doomed = await scan("ts", "next", (v, out) => {
    if (v.sync === 1) { out.push(v.rid); left--; }
    return left > 0;
  });
  if (doomed.length) await tx("readwrite", (s) => { for (const rid of doomed) s.delete(rid); });
}

/** Hoạt động, mới nhất trước. */
export const list = ({ kind = null, limit = 100, since = 0 } = {}) =>
  scan("ts", "prev", (v, out) => {
    if (v.ts >= since && (!kind || v.kind === kind)) out.push(v);
    return out.length < limit;
  });

/** Đếm theo loại + mốc đầu/cuối + số bản chưa gửi. Dùng cho màn Dữ liệu. */
export async function stats() {
  const all = await scan(null, "next", (v, out) => { out.push(v); return true; });
  const by = {}; let pending = 0, first = 0, last = 0;
  for (const v of all) {
    by[v.kind] = (by[v.kind] || 0) + 1;
    if (v.sync !== 1) pending++;
    if (!first || v.ts < first) first = v.ts;
    if (v.ts > last) last = v.ts;
  }
  return { by, total: all.length, pending, first, last };
}

/** Bản chưa gửi, CŨ NHẤT TRƯỚC — máy chủ nhận đúng thứ tự việc đã xảy ra. */
export const unsynced = (limit = 200) =>
  scan("sync", "next", (v, out) => { out.push(v); return out.length < limit; },
    IDBKeyRange.only(0)).then((a) => a.sort((x, y) => x.ts - y.ts));

/** Đánh dấu đã gửi. CHỈ gọi sau khi máy chủ đã xác nhận.
 *  Nhận `rid` — KHOÁ BẢN GHI, không phải `id` (mã món). Trước bản 2 hai
 *  thứ đó tình cờ là một, nên chỗ gọi truyền `r.id` vẫn chạy; từ bản 2
 *  truyền nhầm `id` sẽ không tìm thấy bản nào, và mọi bản ghi được gửi
 *  đi lại mãi mà không ai thấy gì sai. */
export function markSynced(rids) {
  if (!rids?.length) return Promise.resolve(null);
  return tx("readwrite", (s) => {
    for (const id of rids) {
      const g = s.get(id);
      g.onsuccess = () => { const v = g.result; if (v) { v.sync = 1; s.put(v); } };
    }
  });
}

export const clear = () => tx("readwrite", (s) => s.clear());

/** Nhập các bản ghi kéo từ máy chủ về IndexedDB, chống trùng và đánh dấu đã đồng bộ. */
export async function importRemote(rows = []) {
  if (!Array.isArray(rows) || !rows.length) return 0;
  const existing = await scan(null, "next", (v, out) => { out.push(v); return true; });
  const keyOf = (r) => `${r.kind}|${Number(r.ts) || 0}|${r.id ?? ""}|${r.zone ?? ""}`;
  const seen = new Set(existing.map(keyOf));
  const toAdd = [];
  for (const r of rows) {
    if (!r || !KINDS.includes(r.kind)) continue;
    const k = keyOf(r);
    if (seen.has(k)) continue;
    seen.add(k);
    const { rid: _boQua, clientId: _cid, ...sach } = r;
    toAdd.push({ ts: Number(r.ts) || Date.now(), ...sach, kind: r.kind, sync: 1 });
  }
  if (!toAdd.length) return 0;
  await tx("readwrite", (s) => {
    for (const item of toAdd) s.add(item);
  });
  await trim();
  return toAdd.length;
}

/** Toàn bộ lịch sử để người dùng tải về. Không giới hạn — đây là DỮ LIỆU
 *  CỦA HỌ, cắt bớt lúc xuất là giữ lại một phần mà không nói. */
export const exportAll = () => list({ limit: Infinity });

/* ── chuyển nhật ký cũ sang ───────────────────────────────────
   Chạy một lần, có cờ. nl.journal KHÔNG bị xoá ngay sau khi chuyển: nếu
   bước ghi hỏng giữa chừng thì bản gốc còn đó để chạy lại. Nó chỉ bị dọn
   ở lần mở app SAU, khi cờ đã nằm yên trong localStorage. */
const MIGRATED = "nl.history.migrated";

export async function migrate() {
  let done = false;
  try { done = localStorage.getItem(MIGRATED) === "1"; } catch { return 0; }
  if (done) {
    try { localStorage.removeItem("nl.journal"); } catch { /* riêng tư */ }
    return 0;
  }
  let old = [];
  try { old = JSON.parse(localStorage.getItem("nl.journal") || "[]"); } catch { old = []; }
  // Cũ trước, để id tự tăng đi cùng chiều với thời gian.
  for (const e of [...old].reverse()) {
    const { ts, kind, ...rest } = e;
    await add("scan", { ...rest, mode: kind || "menu", ts: ts || Date.now(), from: "journal" });
  }
  try { localStorage.setItem(MIGRATED, "1"); } catch { /* riêng tư */ }
  return old.length;
}
