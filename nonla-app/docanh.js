/* ═══════════════════════════════════════════════════════════════
   docanh.js — lời nhắc và bộ KIỂM kết quả cho ba chế độ quét bằng model thị giác:
   thực đơn (menu), hoá đơn (bill), tiền mặt (cash).

   VÌ SAO CÓ TỆP NÀY
   Trước đây ba chế độ ấy chỉ có Tesseract chạy trên máy. Nó đọc được chữ in
   thẳng, và hỏng đúng ở ca khách gặp: thực đơn viết tay, chụp nghiêng, hoá
   đơn nhiệt mờ, nắm tiền thối. Model thị giác đọc được những ca đó, nhưng
   một model KHÔNG phải một phép đo — nên tệp này chia hai việc:

     · model chỉ ĐỌC (tên dòng, đơn giá, số tờ);
     · mọi phép TÍNH và mọi phép KIỂM nằm ở đây, bằng mã: cộng thành tiền, so
       với tổng model tự đọc, gạt mệnh giá không có thật, cắt số lượng vô lý.

   Cùng một tệp dùng cho hàm máy chủ (api/doc-anh.js) và cho app, để hai
   bên không bao giờ hiểu một câu trả lời theo hai cách. Không có mạng, không
   có khoá ở đây.

   Quy tắc gốc của sản phẩm vẫn giữ: không điền con số mà ảnh không có.
   Dòng nào không đọc được giá thì để giá null, không đoán.
   ═══════════════════════════════════════════════════════════════ */

import { DON_VI, GIA_MIN, GIA_MAX } from "./biengia.js";

export const LOAI = ["menu", "bill", "cash"];
/** Mệnh giá thật của tiền Việt Nam đang lưu hành (khớp match.js DENOMS). */
export const MENH_GIA = [1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 500000];
const DON_VI_DOC = Object.keys(DON_VI).filter((u) => u !== "thoigia");
const TOI_DA_DONG = 80;
const TOI_DA_SL = 99;
const TOI_DA_TO = 60;
const MAX_CHUOI = 80;

const chuoi = (x) => (typeof x === "string" ? x.replace(/\s+/g, " ").trim().slice(0, MAX_CHUOI) : "");
const nguyen = (x, lo, hi) => {
  const v = typeof x === "string" ? Number(x.replace(/[.,\s₫đ]/gi, "")) : Number(x);
  return Number.isInteger(v) && v >= lo && v <= hi ? v : null;
};
const gia = (x) => nguyen(x, GIA_MIN, GIA_MAX);

/* ── lời nhắc ─────────────────────────────────────────────────
   Người gọi chỉ gửi ẢNH và tên chế độ; chữ trong lời nhắc cố định ở đây. */
const CHUNG = "Reply with one JSON object only, no markdown fence, no commentary. ";

export function loiNhac(loai) {
  if (loai === "menu") {
    return "This is a photo of a Vietnamese menu or price board. List every dish or drink whose price you can read.\n\n"
      + "For each: ten (the Vietnamese name exactly as printed, WITHOUT the price), "
      + "gia (integer VND — expand shorthand: '45k' or '45' next to other 2-digit prices on a menu means 45000; null if no price is printed), "
      + "donvi (one of: " + DON_VI_DOC.join(", ") + "; null if the line says nothing — lang means per 100 g, kg means per kg).\n"
      + "Keep the printed order. Do not invent dishes or prices. Skip headings, phone numbers and addresses.\n\n"
      + CHUNG + "Format: {\"dong\":[{\"ten\":\"...\",\"gia\":45000,\"donvi\":null}],\"thay\":\"<one short sentence on what you could not read, or empty>\"}";
  }
  if (loai === "bill") {
    return "This is a photo of a restaurant bill or receipt in Vietnam. Read every item line.\n\n"
      + "For each item: ten (name as printed), sl (quantity, integer, 1 if not shown), "
      + "dongia (unit price in integer VND, null if not shown), tien (the line total printed on that line, integer VND, null if not shown).\n"
      + "Also read the printed totals: tamtinh (subtotal before tax and service, null if absent), "
      + "phuthu (array of {kind: 'vat' or 'service', pct: number or null, tien: integer VND or null}), "
      + "tong (the final amount to pay, null if you cannot read it).\n"
      + "Copy numbers exactly as printed; never compute or correct them. Do not invent lines.\n\n"
      + CHUNG + "Format: {\"dong\":[{\"ten\":\"...\",\"sl\":1,\"dongia\":null,\"tien\":null}],\"tamtinh\":null,\"phuthu\":[],\"tong\":null,\"thay\":\"\"}";
  }
  /* cash */
  return "This photo shows Vietnamese banknotes (polymer, dong). Count every banknote that is clearly visible.\n\n"
    + "Valid denominations only: " + MENH_GIA.join(", ") + ". "
    + "Tell them apart by the big printed number AND colour (500000 blue, 200000 red-brown, 100000 green, 50000 pink, "
    + "20000 blue, 10000 yellow-brown, 5000 blue-grey, 2000 grey-brown, 1000 purple-brown) — all show Ho Chi Minh.\n"
    + "Count each note once, including notes partly overlapped if the number is readable. "
    + "If a note's value cannot be read, do not guess: leave it out and say so in thay. "
    + "Foreign or non-Vietnamese money is not counted.\n\n"
    + CHUNG + "Format: {\"to\":[{\"menhgia\":500000,\"sl\":1}],\"thay\":\"<one short sentence, or empty>\"}";
}

/* ── đọc và kiểm ──────────────────────────────────────────── */
function jsonTu(raw) {
  const m = /\{[\s\S]*\}/.exec(String(raw || ""));
  if (!m) throw new Error("phản hồi không phải JSON");
  return JSON.parse(m[0]);
}

/** Tổng hợp lý nhất từ các dòng: nếu model đọc thiếu `tien` mà có sl và đơn giá thì tính. */
function dongHoaDon(x) {
  const sl = nguyen(x?.sl, 1, TOI_DA_SL) ?? 1;
  const dongia = gia(x?.dongia);
  let tien = gia(x?.tien);
  let suy = false;
  if (tien == null && dongia != null) { tien = dongia * sl; suy = true; }
  return { ten: chuoi(x?.ten), sl, dongia, tien, suy };
}

/**
 * Đọc câu trả lời thành cấu trúc đã kiểm cho từng chế độ.
 * @param {"menu"|"bill"|"cash"} loai
 * @param {string} raw
 */
export function docKetQua(loai, raw) {
  const j = jsonTu(raw);
  const thay = chuoi(j.thay);

  if (loai === "menu") {
    const dong = (Array.isArray(j.dong) ? j.dong : []).slice(0, TOI_DA_DONG).map((x) => ({
      ten: chuoi(x?.ten),
      gia: gia(x?.gia),
      donvi: DON_VI_DOC.includes(x?.donvi) ? x.donvi : null,
    })).filter((x) => x.ten);
    return { loai, dong, thay };
  }

  if (loai === "bill") {
    const dong = (Array.isArray(j.dong) ? j.dong : []).slice(0, TOI_DA_DONG).map(dongHoaDon).filter((x) => x.ten);
    const phuthu = (Array.isArray(j.phuthu) ? j.phuthu : [])
      .filter((p) => p?.kind === "vat" || p?.kind === "service")
      .slice(0, 4)
      .map((p) => ({
        kind: p.kind,
        pct: Number.isFinite(Number(p.pct)) && Number(p.pct) >= 0 && Number(p.pct) <= 30 ? Number(p.pct) : null,
        tien: gia(p.tien),
      }));
    const tamtinh = gia(j.tamtinh), tong = gia(j.tong);
    return { loai, dong, phuthu, tamtinh, tong, doiChieu: doiChieuHoaDon({ dong, phuthu, tamtinh, tong }), thay };
  }

  if (loai === "cash") {
    const gop = new Map();
    for (const x of (Array.isArray(j.to) ? j.to : []).slice(0, 20)) {
      const v = nguyen(x?.menhgia, 1, 500000);
      if (!MENH_GIA.includes(v)) continue; // mệnh giá không có thật → bỏ, không làm tròn về mệnh giá gần nhất
      const sl = nguyen(x?.sl, 1, TOI_DA_TO) ?? 1;
      gop.set(v, Math.min(TOI_DA_TO, (gop.get(v) || 0) + sl));
    }
    const to = [...gop].map(([menhgia, sl]) => ({ menhgia, sl })).sort((a, b) => b.menhgia - a.menhgia);
    const tong = to.reduce((a, x) => a + x.menhgia * x.sl, 0);
    return { loai, to, tong, thay };
  }
  throw new Error("loai");
}

/**
 * Hoá đơn có TỰ KHỚP với chính nó không? Đây là phép kiểm duy nhất nói được
 * "model đọc đúng" mà không cần đáp án: cộng các dòng, so với tổng in trên giấy.
 * Lệch thì KHÔNG sửa số nào — chỉ báo, để người dùng nhìn lại tờ giấy.
 *  - khop:     cộng các dòng (+ phụ thu in trên giấy) = tổng in
 *  - lech:     có đủ số để so mà không khớp (một con số nào đó đọc sai)
 *  - khongSo:  tờ không in đủ số để so
 */
export function doiChieuHoaDon({ dong, phuthu = [], tamtinh = null, tong = null }) {
  const cong = dong.reduce((a, x) => a + (x.tien || 0), 0);
  const thieuDong = dong.some((x) => x.tien == null);
  const chuaTinh = tamtinh ?? cong;
  const phu = phuthu.reduce((a, p) => a + (p.tien ?? (p.pct != null ? Math.round(chuaTinh * p.pct / 100) : 0)), 0);
  const anh = { congCacDong: cong, phuThu: phu, tinhRa: chuaTinh + phu };
  if (tong == null || thieuDong || !dong.length) return { ...anh, viec: "khongSo" };
  const sai = Math.abs(anh.tinhRa - tong);
  // Sai số làm tròn: nhà hàng hay làm tròn tới 1.000₫ và phần trăm lẻ ra vài trăm đồng.
  if (sai <= Math.max(1000, tong * 0.005)) return { ...anh, viec: "khop", lech: sai };
  // Tổng khớp riêng phần các dòng (phụ thu in ở chỗ model không đọc được) vẫn là khớp một phần.
  if (Math.abs(cong - tong) <= Math.max(1000, tong * 0.005)) return { ...anh, viec: "khop", lech: Math.abs(cong - tong), khongPhuThu: true };
  return { ...anh, viec: "lech", lech: sai };
}

/* ── chuyển thành văn bản để đi vào đường ống cũ ───────────────
   App đã có parseMenu → judgeRows → showMenuResult/showBillResult và
   readNotes → showCashResult, đều nhận một khối chữ. Thay vì viết đường
   thứ hai (và để hai đường lệch nhau), model đọc xong thì xuất ra đúng khối
   chữ mà OCR từng xuất ra. */
const HAU_TO_DON_VI = { lang: "/100g", kg: "/kg" };
const dinhDang = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

export function sangVanBan(kq) {
  if (kq.loai === "menu") {
    return kq.dong.filter((x) => x.gia != null)
      .map((x) => `${x.ten} ${dinhDang(x.gia)}${HAU_TO_DON_VI[x.donvi] || ""}`).join("\n");
  }
  if (kq.loai === "bill") {
    return kq.dong.filter((x) => x.tien != null).map((x) => `${x.ten} ${dinhDang(x.tien)}`).join("\n");
  }
  return kq.to.flatMap((x) => Array(x.sl).fill(String(x.menhgia))).join(" ");
}

/* ── phía app: gọi hàm máy chủ ─────────────────────────────────
   Địa chỉ theo đúng cách nhan-mon.js làm: cùng tên miền khi chạy trên
   Vercel/Cloudflare, còn bản GitHub Pages và máy dựng thì gọi sang bản
   Cloudflare — hàm ấy tự kiểm Origin. */
export function diemDocAnh(loc = globalThis.location) {
  const host = loc?.hostname || "";
  return /\.(vercel\.app|pages\.dev)$/.test(host) ? "/api/doc-anh" : "https://nonla-etm.pages.dev/api/doc-anh";
}

let mayChu = null;
/** Máy chủ có bật đọc ảnh bằng model không. Hỏi một lần mỗi phiên; lỗi mạng = không. */
export async function mayChuDocAnh(f = globalThis.fetch) {
  if (mayChu !== null) return mayChu;
  try {
    const r = await f(diemDocAnh(), { method: "GET" });
    mayChu = r.ok && (await r.json()).on === true;
  } catch { mayChu = false; }
  return mayChu;
}

/**
 * Nhờ model đọc một ảnh. Trả về cấu trúc đã kiểm, hoặc null khi KHÔNG đọc được
 * (không mạng, máy chủ tắt, quá tải, hết giờ, trả bậy). Không bao giờ ném lỗi:
 * null nghĩa là "rơi về đọc chữ trên máy", và đó là ca bình thường chứ không
 * phải sự cố. Chỉ một trường hợp trả về mã riêng — quá hạn mức — để app nói thật.
 */
export async function docAnh(loai, dataURL, f = globalThis.fetch) {
  if (!LOAI.includes(loai)) return null;
  if (typeof navigator !== "undefined" && navigator.onLine === false) return null;
  if (!(await mayChuDocAnh(f))) return null;
  try {
    const ctl = new AbortController();
    const hen = setTimeout(() => ctl.abort(), 45_000);
    try {
      const r = await f(diemDocAnh(), {
        method: "POST", signal: ctl.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loai, image: dataURL }),
      });
      if (r.status === 429) return { loi: "rate" };
      if (!r.ok) return null;
      const j = await r.json();
      return j && j.loai === loai ? j : null;
    } finally { clearTimeout(hen); }
  } catch { return null; }
}
