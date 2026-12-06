/* ═══════════════════════════════════════════════════════════════
   kehoach-parse.js — hiểu yêu cầu gõ tự do thành THAM SỐ TỪ TẬP ĐÓNG

   Lõi thuần (không chạm DOM) cho trang "Plan with AI". Yêu cầu của người dùng
   KHÔNG bao giờ đi tới model: nó được đọc tại chỗ thành {vùng, số ngày, ngân
   sách, sở thích, số người}, đúng các trường mà api/ke-hoach.js vốn nhận. Nhờ
   vậy "không có ô chữ tự do tới model" của khungchi.js vẫn đứng vững.

   Hiểu được tiếng Việt (có/không dấu) và tiếng Anh. Chỗ nào không hiểu thì
   trả cờ `doan` (đã đoán) để giao diện nói ra điều nó đã giả định.
   ═══════════════════════════════════════════════════════════════ */

import { SO_THICH, MAC_DINH } from "./khungchi.js";

/** Bỏ dấu, hạ chữ, gộp khoảng trắng — để "Đà Nẵng", "da nang", "DA NANG" cùng một khoá. */
export const phang = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "")
  .replace(/đ/gi, "d").toLowerCase().replace(/\s+/g, " ").trim();

/** Cụm từ → mã vùng. Thứ tự quan trọng: cụm cụ thể (mỹ khê) đứng trước cụm chung (đà nẵng). */
const VUNG = [
  ["danang-mykhe", ["my khe"]],
  ["danang-hanriver", ["da nang", "danang", "han river", "cau rong", "son tra"]],
  ["hoian-oldtown", ["hoi an", "hoian", "pho co hoi an"]],
  ["hanoi-hoankiem", ["ha noi", "hanoi", "hoan kiem", "pho co ha noi"]],
  ["hcmc-district1", ["sai gon", "saigon", "ho chi minh", "hcm", "tphcm", "tp hcm", "quan 1", "district 1"]],
  ["hue-citadel", ["hue", "co do hue", "dai noi"]],
  ["dalat-center", ["da lat", "dalat", "ho xuan huong", "langbiang"]],
  ["nhatrang-beach", ["nha trang", "nhatrang", "tran phu"]],
  ["phuquoc-duongdong", ["phu quoc", "phuquoc", "duong dong"]],
  ["ninhbinh-tamcoc", ["ninh binh", "tam coc", "trang an", "hang mua"]],
  ["halong-baichay", ["ha long", "halong", "bai chay", "tuan chau"]],
  ["quynhon-center", ["quy nhon", "quynhon", "eo gio", "ky co"]],
  ["cantho-ninhkieu", ["can tho", "cantho", "ninh kieu", "cai rang"]],
  ["sapa-town", ["sa pa", "sapa", "fansipan", "cat cat"]],
];

/** Từ khoá → sở thích (khoá của SO_THICH). */
const THICH = {
  noodles: ["bun", "pho", "mi quang", "mi ", "noodle", "soup", "hu tieu", "cao lau", "banh canh", "mon nuoc"],
  rice: ["com", "rice", "thit nuong", "bbq"],
  snack: ["banh", "an vat", "snack", "street", "via he", "goi cuon", "nem", "banh mi", "xien"],
  coffee: ["ca phe", "caphe", "coffee", "cafe", "tra sua", "tea"],
  sweet: ["che", "ngot", "dessert", "sweet", "kem", "trang mieng"],
  seafood: ["hai san", "seafood", "oc ", "tom", "cua ", "muc", "ca nuong"],
};

const SO_CHU = { mot: 1, hai: 2, ba: 3, bon: 4, nam: 5, sau: 6, bay: 7, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7 };

const soDau = (s) => {
  const t = String(s).replace(",", ".");
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
};

/** Số ngày: "3 ngày", "3 days", "3n2d", "cuối tuần", "weekend", "ba ngày". */
export function docNgay(t) {
  let m = t.match(/(\d{1,2})\s*(?:ngay|days?|d\b|n\b|dem|nights?)/);
  if (m) return Math.min(7, Math.max(1, Number(m[1])));
  m = t.match(/\b(mot|hai|ba|bon|nam|sau|bay|one|two|three|four|five|six|seven)\s*(?:ngay|days?|dem|nights?)/);
  if (m) return SO_CHU[m[1]];
  if (/cuoi tuan|weekend/.test(t)) return 2;
  if (/(?:trong )?ngay mai|tomorrow|1 buoi|nua ngay|half day/.test(t)) return 1;
  return null;
}

/** Ngân sách (VND, cả chuyến, cho mỗi người): "5 triệu", "5tr", "500k", "500 nghìn", "5 million". Không đổi ngoại tệ. */
export function docNganSach(t) {
  let m = t.match(/(\d+(?:[.,]\d+)?)\s*(?:trieu|tr\b|million|m\b)/);
  if (m) { const n = soDau(m[1]); if (n) return Math.round(n * 1_000_000); }
  m = t.match(/(\d+(?:[.,]\d+)?)\s*(?:k\b|nghin|ngan|thousand)/);
  if (m) { const n = soDau(m[1]); if (n) return Math.round(n * 1_000); }
  m = t.match(/(\d{1,3}(?:[. ]\d{3}){1,3})\s*(?:d\b|vnd|dong)/);
  if (m) { const n = soDau(m[1].replace(/[. ]/g, "")); if (n) return n; }
  return null;
}

export function docNguoi(t) {
  const m = t.match(/(\d{1,2})\s*(?:nguoi|people|persons?|pax|guests?|adults?)/);
  if (m) return Math.min(20, Math.max(1, Number(m[1])));
  if (/(?:cap doi|couple)/.test(t)) return 2;
  if (/(?:gia dinh|family)/.test(t)) return 4;
  return null;
}

/**
 * @param {string} text  yêu cầu gõ tự do
 * @param {{zoneCur?:string, zones?:string[]}} ctx  vùng đang mở + danh sách mã vùng hợp lệ
 * @returns {{zone:string, days:number, budgetVnd:number|null, soThich:string[], people:number, doan:string[]}}
 */
export function hieuYeuCau(text, { zoneCur = "hoian-oldtown", zones = null } = {}) {
  const t = ` ${phang(text)} `;
  const doan = [];
  let zone = null;
  for (const [id, keys] of VUNG) {
    if (zones && !zones.includes(id)) continue;
    if (keys.some((k) => t.includes(` ${k} `) || t.includes(` ${k},`) || t.includes(` ${k}.`) || t.includes(k + " ") && k.length > 4)) { zone = id; break; }
  }
  if (!zone) { zone = zoneCur; doan.push("zone"); }
  let days = docNgay(t);
  if (days == null) { days = 2; doan.push("days"); }
  const budgetVnd = docNganSach(t);
  const people = docNguoi(t) || 1;
  const thich = [];
  for (const [k, words] of Object.entries(THICH)) {
    if (SO_THICH[k] && words.some((w) => t.includes(` ${w}`) || t.includes(w + " ") && w.length > 3)) thich.push(k);
  }
  let soThich = thich;
  if (!soThich.length) { soThich = MAC_DINH.slice(); doan.push("thich"); }
  return { zone, days, budgetVnd, soThich, people, doan };
}

/**
 * Nơi và món người dùng ĐÃ NHẮC trong tin nhắn / tệp đính kèm, khớp theo tên với dữ liệu
 * của app (bỏ dấu, tên ≥ 4 ký tự để "bún" không khớp bừa). Chỉ trả mã có thật.
 * @returns {{sights:string[], dishes:string[]}}
 */
export function docMucTieu(text, { landmarks = [], dishes = [], items = {} } = {}) {
  const t = ` ${phang(text)} `;
  const co = (s) => { const n = phang(s); return n.length >= 4 && t.includes(n); };
  const sights = [];
  landmarks.forEach((l, i) => { if (l && (co(l.n) || co(l.en))) sights.push(`sight:${i}`); });
  const mons = [];
  for (const d of dishes) {
    if (!items[d.id]) continue;
    if ([d.vi, d.en, ...(d.aliases || [])].some((x) => x && co(x))) mons.push(d.id);
  }
  return { sights: sights.slice(0, 8), dishes: mons.slice(0, 8) };
}
