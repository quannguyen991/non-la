/* ═══════════════════════════════════════════════════════════════
   tiente.js — quy đổi tiền tệ THAM KHẢO từ VND cho 10 ngôn ngữ

   LÕI THUẦN. Không đụng DOM, không gọi mạng, không giả vờ tỉ giá live.

   NGUYÊN TẮC TRUNG THỰC CỦA NÓN LÁ
   Con số quy đổi chỉ giúp du khách ước lượng nhanh độ lớn của giá món ăn
   so với tiền quen dùng. Đây KHÔNG phải tỉ giá ngân hàng, thẻ quốc tế hay
   quầy đổi tiền, nên mọi siêu dữ liệu đều gắn `isEstimate: true`,
   `isLive: false` và tháng tham chiếu `asOf` (khớp `_fx` trong prices.json).
   ═══════════════════════════════════════════════════════════════ */

/** Siêu dữ liệu chung của bảng tỉ giá tham khảo. */
export const FX_META = Object.freeze({
  base: "VND",
  asOf: "2026-08",
  isEstimate: true,
  isLive: false,
  source: "reference-estimate",
  note: "Reference estimates for rough street-food comparison only — not live bank or money-changer rates.",
  noteVi: "Tỉ giá tham khảo để ước lượng nhanh — không phải tỉ giá ngân hàng hay quầy đổi tiền.",
});

/**
 * Danh sách tiền tệ hỗ trợ (rate = số VND cho 1 đơn vị ngoại tệ, cùng quy ước
 * với `data/prices.json` `_fx.rate`).
 * Phủ đủ 10 ngôn ngữ của app + AUD, GBP.
 */
export const CURRENCY_LIST = Object.freeze([
  Object.freeze({ code: "USD", symbol: "$",   name: "US Dollar",          rate: 26100, decimals: 2, isEstimate: true }),
  Object.freeze({ code: "VND", symbol: "₫",   name: "Vietnamese Dong",    rate: 1,     decimals: 0, isEstimate: false }),
  Object.freeze({ code: "KRW", symbol: "₩",   name: "South Korean Won",   rate: 18.5,  decimals: 0, isEstimate: true }),
  Object.freeze({ code: "CNY", symbol: "CN¥", name: "Chinese Yuan",       rate: 3600,  decimals: 2, isEstimate: true }),
  Object.freeze({ code: "JPY", symbol: "¥",   name: "Japanese Yen",       rate: 170,   decimals: 0, isEstimate: true }),
  Object.freeze({ code: "RUB", symbol: "₽",   name: "Russian Ruble",      rate: 270,   decimals: 2, isEstimate: true }),
  Object.freeze({ code: "EUR", symbol: "€",   name: "Euro",               rate: 28200, decimals: 2, isEstimate: true }),
  Object.freeze({ code: "THB", symbol: "฿",   name: "Thai Baht",          rate: 760,   decimals: 2, isEstimate: true }),
  Object.freeze({ code: "MYR", symbol: "RM",  name: "Malaysian Ringgit",  rate: 5900,  decimals: 2, isEstimate: true }),
  Object.freeze({ code: "AUD", symbol: "A$",  name: "Australian Dollar",  rate: 17000, decimals: 2, isEstimate: true }),
  Object.freeze({ code: "GBP", symbol: "£",   name: "British Pound",      rate: 33200, decimals: 2, isEstimate: true }),
]);

const BY_CODE = new Map(CURRENCY_LIST.map((c) => [c.code, c]));

/** Ánh xạ 10 mã ngôn ngữ trong i18n.js -> mã tiền tệ mặc định. */
export const LANG_CURRENCY = Object.freeze({
  en: "USD",
  vi: "VND",
  ko: "KRW",
  zh: "CNY",
  ja: "JPY",
  ru: "RUB",
  fr: "EUR",
  th: "THB",
  ms: "MYR",
  de: "EUR",
});

function normCode(code) {
  return String(code ?? "").trim().toUpperCase();
}

/** Lấy thông tin tiền tệ theo mã (không phân biệt hoa/thường). */
export function getCurrency(code) {
  return BY_CODE.get(normCode(code)) || null;
}

/**
 * Mã tiền tệ mặc định cho 10 mã ngôn ngữ của Nón Lá.
 * Chấp nhận cả thẻ vùng như `en-US`, `ko-KR`, `zh_CN`. Không rõ -> "USD".
 */
export function defaultCurrencyForLang(lang) {
  const base = String(lang ?? "").trim().toLowerCase().split(/[-_]/)[0];
  return LANG_CURRENCY[base] || "USD";
}

function resolveCustomRate(code, customRates) {
  if (!customRates || typeof customRates !== "object") return null;

  // Hỗ trợ truyền thẳng object `_fx` của prices.json: { code: "USD", rate: 26100 }
  if (typeof customRates.code === "string" && normCode(customRates.code) === code) {
    const r = Number(customRates.rate);
    if (Number.isFinite(r) && r > 0) return r;
  }

  for (const [k, val] of Object.entries(customRates)) {
    if (normCode(k) !== code) continue;
    const raw = val && typeof val === "object" ? val.rate : val;
    if (raw === null || raw === undefined || raw === "" || typeof raw === "boolean") continue;
    const r = Number(raw);
    if (Number.isFinite(r) && r > 0) return r;
  }
  return null;
}

/**
 * Quy đổi số tiền VND sang ngoại tệ (trả về số thực chưa làm tròn, hoặc null nếu đầu vào/mã tiền không hợp lệ).
 * @param {number} vnd
 * @param {string} code
 * @param {object} [customRates]  bảng { USD: 25800 } hoặc object `_fx` { code, rate }
 * @returns {number|null}
 */
export function convertFromVnd(vnd, code, customRates = null) {
  if (vnd === null || vnd === undefined || vnd === "" || typeof vnd === "boolean") return null;
  const amountVnd = Number(vnd);
  if (!Number.isFinite(amountVnd) || amountVnd < 0) return null;

  const c = normCode(code);
  const spec = BY_CODE.get(c);
  if (!spec) return null;

  if (c === "VND") return amountVnd;

  const rate = resolveCustomRate(c, customRates) ?? spec.rate;
  if (!Number.isFinite(rate) || rate <= 0) return null;

  return amountVnd / rate;
}

/**
 * Định dạng số tiền đã quy đổi để hiển thị cạnh giá VND (vd: "$1.92", "₩2,703", "50.000₫").
 * Đầu vào không hợp lệ hoặc mã tiền lạ trả chuỗi rỗng "".
 * @param {number} amount
 * @param {string} code
 * @returns {string}
 */
export function formatForeign(amount, code) {
  if (amount === null || amount === undefined || amount === "" || typeof amount === "boolean") return "";
  const val = Number(amount);
  if (!Number.isFinite(val) || val < 0) return "";

  const spec = getCurrency(code);
  if (!spec) return "";

  if (spec.code === "VND") {
    return `${new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 }).format(Math.round(val))}₫`;
  }

  if (spec.decimals === 0) {
    const rounded = Math.round(val);
    const num = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(rounded);
    return `${spec.symbol}${num}`;
  }

  if (val === 0) {
    return `${spec.symbol}0.00`;
  }

  // Giữ độ chính xác giống fmtFX trong match.js: dưới 10 -> 2 số lẻ, dưới 100 -> 1 số lẻ, lớn hơn -> làm tròn nguyên.
  if (val < 10) {
    return `${spec.symbol}${val.toFixed(2)}`;
  }
  if (val < 100) {
    return `${spec.symbol}${val.toFixed(1)}`;
  }

  const num = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Math.round(val));
  return `${spec.symbol}${num}`;
}
