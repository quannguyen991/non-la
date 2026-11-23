/* ═══════════════════════════════════════════════════════════════
   chuyendi.js — kho chuyến đi và chi tiêu, TRÊN MÁY

   KHO RIÊNG `nl-trip`, KHÔNG PHẢI STORE THÊM TRONG `nl-history`
   Cùng lý do history.js đã ghi: thêm store vào kho cũ buộc phải nâng VERSION,
   mà bản nâng chạy lúc một tab khác còn giữ kết nối cũ là nhánh `onblocked`,
   rất khó gỡ trên máy người dùng. Hai kho cũng có vòng đời khác nhau: nhật ký
   do app tự ghi; chuyến và khoản chi do người dùng CHỦ Ý tạo và xoá từng cái.

   RIÊNG TƯ LÀ MẶC ĐỊNH
   Không có đường đồng bộ nào. Khoản chi nói ra người này ăn gì, đi đâu, trả bao
   nhiêu — chỉ rời máy khi người dùng bấm xuất. Không tài khoản.

   Đọc ĐỒNG BỘ qua bản sao trong bộ nhớ (như `journal` của app.js): màn hình vẽ
   xong trong một lượt, không đi hỏi đĩa. Ghi vào CẢ HAI, gọi-rồi-quên.
   Không có IndexedDB (node, chế độ riêng tư) thì chạy bằng bộ nhớ — mất khi tắt
   app, và UI nói thẳng điều đó ở `state.luu`.
   ═══════════════════════════════════════════════════════════════ */
import { sachKhoan } from "./chitieu.js";
import { sachMoc } from "./lotrinh.js";

const DB = "nl-trip", VERSION = 1;

export const state = { trips: [], expenses: [], san: false, luu: typeof indexedDB !== "undefined" };

/* ── làm sạch (thuần, test được) ──────────────────────────── */

const NGAY = /^\d{4}-\d{2}-\d{2}$/;
export const laNgay = (s) => NGAY.test(String(s || "")) && !Number.isNaN(Date.parse(s + "T00:00:00Z"));

/** Làm sạch một chuyến. Thiếu tên/vùng/ngày bắt đầu → null. */
export function sachChuyen(t) {
  if (!t || typeof t !== "object") return null;
  const name = String(t.name || "").normalize("NFC").trim().slice(0, 40);
  const zone = String(t.zone || "").trim();
  if (!name || !zone || !laNgay(t.start)) return null;
  const days = Math.min(14, Math.max(1, Math.round(Number(t.days)) || 1));
  const b = Math.round(Number(t.budgetVnd));
  const ngay = Array.from({ length: days }, (_, i) => ({ stops: sachMoc(t.ngay?.[i]?.stops || []) }));
  const p = t.plan;
  const plan = p && Array.isArray(p.days)
    ? {
      nguon: p.nguon === "ai" ? "ai" : "local",
      thich: Array.isArray(p.thich) ? p.thich.map(String).slice(0, 6) : [],
      days: Array.from({ length: days }, (_, i) => ({
        meals: Array.isArray(p.days[i]?.meals) ? p.days[i].meals.map(String).slice(0, 6) : [],
        why: String(p.days[i]?.why || "").slice(0, 120),
      })),
    }
    : null;
  return {
    id: String(t.id || ""), name, zone, start: t.start, days,
    budgetVnd: b > 0 && b <= 10_000_000_000 ? b : null,
    ngay, plan, createdAt: Number(t.createdAt) || 0,
  };
}

/** Ngày thứ d (1..n) của chuyến dưới dạng Date địa phương lúc 00:00. */
export function ngayThu(trip, d) {
  const [y, m, dd] = trip.start.split("-").map(Number);
  return new Date(y, m - 1, dd + d - 1);
}

/* ── IndexedDB ────────────────────────────────────────────── */

let _db = null;
const mo = () => new Promise((res, rej) => {
  if (!state.luu) return rej(new Error("no-idb"));
  const rq = indexedDB.open(DB, VERSION);
  rq.onupgradeneeded = () => {
    const db = rq.result;
    db.createObjectStore("trips", { keyPath: "id" });
    db.createObjectStore("expenses", { keyPath: "rid", autoIncrement: true }).createIndex("trip", "tripId");
  };
  rq.onsuccess = () => res(rq.result);
  rq.onerror = () => rej(rq.error);
  rq.onblocked = () => rej(new Error("blocked"));
});

const tx = (store, mode, fn) => (_db
  ? new Promise((res, rej) => {
    const t = _db.transaction(store, mode);
    const r = fn(t.objectStore(store));
    t.oncomplete = () => res(r?.result);
    t.onerror = t.onabort = () => rej(t.error);
  })
  : Promise.resolve(null)).catch(() => null);          // ghi hỏng: bộ nhớ vẫn đúng, đĩa thì không

const tatCa = (store) => (_db
  ? new Promise((res) => {
    const rq = _db.transaction(store, "readonly").objectStore(store).getAll();
    rq.onsuccess = () => res(rq.result || []);
    rq.onerror = () => res([]);
  })
  : Promise.resolve([]));

/** Nạp từ đĩa MỘT lần lúc mở mục. Gọi lại thì trả luôn. */
export async function load() {
  if (state.san) return state;
  try { _db = await mo(); } catch { _db = null; state.luu = false; }
  state.trips = (await tatCa("trips")).map(sachChuyen).filter(Boolean).sort((a, b) => b.createdAt - a.createdAt);
  const khoan = await tatCa("expenses");
  state.expenses = khoan.map((k) => {
    const s = sachKhoan(k);
    return s ? { ...s, rid: k.rid, tripId: k.tripId ?? null, ts: Number(k.ts) || 0 } : null;
  }).filter(Boolean);
  state.san = true;
  return state;
}

export const tripById = (id) => state.trips.find((t) => t.id === id) || null;
export const khoanCua = (tripId) => state.expenses.filter((k) => k.tripId === tripId).sort((a, b) => b.ts - a.ts);

export function themChuyen(t) {
  const s = sachChuyen({ ...t, id: t.id || `t${Date.now().toString(36)}`, createdAt: t.createdAt || Date.now() });
  if (!s) return null;
  state.trips = [s, ...state.trips.filter((x) => x.id !== s.id)];
  tx("trips", "readwrite", (st) => st.put(s));
  return s;
}

/** Sửa một chuyến (ngày, kế hoạch, ngân sách…). */
export function suaChuyen(id, vaChinh) {
  const cu = tripById(id);
  if (!cu) return null;
  const s = sachChuyen({ ...cu, ...vaChinh, id });
  if (!s) return null;
  state.trips = state.trips.map((x) => (x.id === id ? s : x));
  tx("trips", "readwrite", (st) => st.put(s));
  return s;
}

export function xoaChuyen(id) {
  state.trips = state.trips.filter((t) => t.id !== id);
  const rids = state.expenses.filter((k) => k.tripId === id).map((k) => k.rid);
  state.expenses = state.expenses.filter((k) => k.tripId !== id);
  tx("trips", "readwrite", (st) => st.delete(id));
  if (rids.length) tx("expenses", "readwrite", (st) => { for (const r of rids) st.delete(r); });
}

/** Thêm một khoản. Hỏng → null. `rid` do IndexedDB cấp; không có đĩa thì tự đếm. */
export async function themKhoan(raw, tripId = null) {
  const s = sachKhoan(raw);
  if (!s) return null;
  const hang = { ...s, tripId, ts: Date.now() };
  const rid = await tx("expenses", "readwrite", (st) => st.add(hang));
  hang.rid = rid ?? (Math.max(0, ...state.expenses.map((k) => k.rid || 0)) + 1);
  state.expenses.unshift(hang);
  return hang;
}

export function xoaKhoan(rid) {
  state.expenses = state.expenses.filter((k) => k.rid !== rid);
  tx("expenses", "readwrite", (st) => st.delete(rid));
}

/** Toàn bộ dữ liệu để người dùng tự giữ (hành động chủ ý). */
export const xuatJSON = () => JSON.stringify({ trips: state.trips, expenses: state.expenses }, null, 2);
