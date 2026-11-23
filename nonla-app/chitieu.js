/* ═══════════════════════════════════════════════════════════════
   chitieu.js — sổ chi tiêu của một chuyến: toàn phép cộng trừ

   LÕI THUẦN. Không đụng DOM, không đọc đồng hồ, không gọi mạng — test.mjs
   chạy nó trong node.

   BA LUẬT (xem docs/chi-tieu-chuyen-di-spec.md §2)

   1. CHỈ SỐ CỦA CHÍNH NGƯỜI DÙNG. Mọi hàm ở đây chỉ cộng, trừ, chia nhóm
      những khoản người dùng tự ghi và ngân sách người dùng tự đặt. Không có
      hàm nào trả "đánh giá": không "hợp lý", không "đắt", không "tiết kiệm
      được". App không biết người ta sẽ trả bao nhiêu nếu không có nó.

   2. VND LÀ SỰ THẬT. Nhập đô la thì lưu số đồng đã quy đổi cùng tỉ giá và
      tháng của tỉ giá. Đổi tỉ giá sau này không được sửa khoản cũ.

   3. KHOẢN HỎNG BỊ BỎ, KHÔNG ĐƯỢC SỬA NGẦM. Số tiền không dương hoặc loại
      lạ thì sachKhoan() trả null; chỗ gọi báo cho người dùng.
   ═══════════════════════════════════════════════════════════════ */

/** Năm loại chi. Danh sách đóng: một loại lạ lọt vào là một cột trong biểu đồ
 *  mà không ai biết nó nghĩa là gì. */
export const LOAI = ["food", "move", "ticket", "stay", "shop"];

const TRAN_VND = 10_000_000_000;      // mười tỉ: quá nữa là gõ nhầm số không

/** Làm sạch một khoản người dùng vừa nhập. Hỏng → null. */
export function sachKhoan(k) {
  if (!k || typeof k !== "object") return null;
  const vnd = Math.round(Number(k.vnd));
  if (!Number.isFinite(vnd) || vnd <= 0 || vnd > TRAN_VND) return null;
  if (!LOAI.includes(k.cat)) return null;
  const day = k.day == null ? null : Math.round(Number(k.day));
  if (day != null && (!Number.isFinite(day) || day < 1 || day > 366)) return null;
  const o = k.orig;
  const orig = o && typeof o === "object" && Number(o.amt) > 0 && Number(o.rate) > 0
    ? { cur: String(o.cur || "").slice(0, 4), amt: Number(o.amt), rate: Number(o.rate), asOf: String(o.asOf || "").slice(0, 10) }
    : null;
  return {
    vnd, cat: k.cat, day, orig,
    label: String(k.label || "").normalize("NFC").trim().slice(0, 60),
    src: ["manual", "scan", "meal"].includes(k.src) ? k.src : "manual",
    scanRid: k.scanRid == null ? null : Number(k.scanRid),
  };
}

/** Quy một số ngoại tệ ra đồng. Chỉ nhận đúng loại tiền của tỉ giá đang có
 *  (prices.json `_fx`); loại khác → null chứ không đoán tỉ giá. */
export function nhapNgoaiTe(amt, cur, fx) {
  const a = Number(amt);
  if (!fx || !fx.rate || !(a > 0)) return null;
  if (String(cur || "").toUpperCase() !== String(fx.code || "USD").toUpperCase()) return null;
  return { vnd: Math.round(a * fx.rate), orig: { cur: fx.code || "USD", amt: a, rate: fx.rate, asOf: fx.asOf || "" } };
}

export const tong = (ks = []) => ks.reduce((s, k) => s + (k.vnd > 0 ? k.vnd : 0), 0);

/** {food, move, ticket, stay, shop} — loại chưa có khoản nào là 0, không bị bỏ. */
export function theoLoai(ks = []) {
  const r = Object.fromEntries(LOAI.map((l) => [l, 0]));
  for (const k of ks) if (r[k.cat] != null && k.vnd > 0) r[k.cat] += k.vnd;
  return r;
}

/** Tổng từng ngày 1..soNgay. Khoản không gắn ngày (hoặc ngoài khoảng) không rơi
 *  vào cột nào: nó vẫn nằm trong tong(), và `khac` đếm riêng để cột không nói dối. */
export function theoNgay(ks = [], soNgay = 1) {
  const n = Math.max(1, Math.round(soNgay) || 1);
  const ngay = Array(n).fill(0);
  let khac = 0;
  for (const k of ks) {
    if (!(k.vnd > 0)) continue;
    if (k.day >= 1 && k.day <= n) ngay[k.day - 1] += k.vnd; else khac += k.vnd;
  }
  return { ngay, khac };
}

/** Ngân sách trừ tổng đã chi. Chỉ là phép trừ: âm nghĩa là đã chi hơn số đặt, app
 *  không thêm một chữ nào về chuyện đó. Chưa đặt ngân sách → null. */
export function conLai(ngansach, ks = []) {
  const b = Number(ngansach);
  if (!(b > 0)) return null;
  return b - tong(ks);
}

/** Phần trăm đã chi trên ngân sách (không chặn trên 100; giao diện tự cắt vòng). */
export function phanTram(ngansach, ks = []) {
  const b = Number(ngansach);
  if (!(b > 0)) return null;
  return Math.round((tong(ks) / b) * 100);
}

/** Gợi ý điền sẵn từ một dòng nhật ký quét. Chỉ lấy khi lượt quét ĐỌC ĐƯỢC một
 *  giá dương; chế độ tiền mặt là đọc tờ tiền, không phải một khoản chi. Người
 *  dùng vẫn sửa được — giá trên thực đơn chưa chắc là giá đã trả. */
export function tuLuotQuet(row, tenMon = (id) => id) {
  if (!row || row.mode === "cash") return null;
  const vnd = Math.round(Number(row.price));
  if (!(vnd > 0)) return null;
  return {
    vnd, cat: "food", src: "scan",
    label: String(row.label || tenMon(row.id) || "").slice(0, 60),
    scanRid: row.rid ?? null,
  };
}

/** 1.240.000 → "1.240k" cho ô hẹp; dưới một nghìn giữ nguyên. */
export const ngan = (vnd) => (vnd >= 1000 ? `${Math.round(vnd / 1000)}k` : String(Math.round(vnd)));
