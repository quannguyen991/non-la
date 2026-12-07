/* ═══════════════════════════════════════════════════════════════
   bargain.js — Trợ lý Trả giá Chợ đêm, Gói tải Offline theo vùng & Mời cài PWA

   Ba tiện ích thực chiến gắn trực tiếp với trải nghiệm du lịch Việt Nam:
     1. Khung trả giá lịch sự theo 4 nhóm hàng chợ đêm + thẻ câu tiếng Việt 180°.
     2. Tải trước dữ liệu & ảnh món/bản đồ của 1 vùng vào Cache Storage (`nl-area-pack-v1`).
     3. Quản lý lời mời cài đặt PWA (bắt `beforeinstallprompt` + hướng dẫn iOS Safari).
   ═══════════════════════════════════════════════════════════════ */

export const AREA_PACK_CACHE = "nl-area-pack-v1";
const PACK_META_PREFIX = "nl.areapack.";
const INSTALL_DISMISS_KEY = "nl.install.dismissed";

export const BARGAIN_CATS = [
  { id: "souvenir", label: "Souvenirs & lanterns", openRatio: 0.55, fairLow: 0.65, fairHigh: 0.75 },
  { id: "clothing", label: "Clothing, silk & bags", openRatio: 0.55, fairLow: 0.65, fairHigh: 0.75 },
  { id: "fruit", label: "Fruit & market snacks", openRatio: 0.75, fairLow: 0.85, fairHigh: 0.90 },
  { id: "craft", label: "Tailoring & handicrafts", openRatio: 0.70, fairLow: 0.80, fairHigh: 0.85 },
];

function roundVnd(v) {
  if (!Number.isFinite(v) || v <= 0) return 0;
  const step = v >= 50000 ? 5000 : 1000;
  return Math.max(1000, Math.round(v / step) * step);
}

/**
 * Tính khung giá đề xuất khi thương lượng ở chợ truyền thống / chợ đêm.
 * Chỉ là khung tham khảo ước lượng; các cửa hàng niêm yết giá cố định không mặc cả.
 */
export function calcBargain(quotedVnd, catId = "souvenir", qty = 1) {
  const quoted = Number(quotedVnd);
  const count = Math.max(1, Math.min(20, Math.round(Number(qty) || 1)));
  if (!Number.isFinite(quoted) || quoted < 5000 || quoted > 100000000) {
    return { valid: false, quoted: 0, qty: count, totalQuoted: 0, opening: 0, fairLow: 0, fairHigh: 0, bundleOffer: 0 };
  }
  const cat = BARGAIN_CATS.find((c) => c.id === catId) || BARGAIN_CATS[0];
  const totalQuoted = Math.round(quoted * count);
  const opening = roundVnd(totalQuoted * cat.openRatio);
  const fairLow = roundVnd(totalQuoted * cat.fairLow);
  const fairHigh = Math.max(fairLow, roundVnd(totalQuoted * cat.fairHigh));
  const bundleOffer = count > 1 ? roundVnd(totalQuoted * Math.max(0.5, cat.fairLow - 0.05)) : opening;
  return { valid: true, quoted: Math.round(quoted), qty: count, totalQuoted, opening, fairLow, fairHigh, bundleOffer };
}

const fmtVndText = (n) => `${Math.round(Number(n) || 0).toLocaleString("en-US")}₫`;

/** Câu tiếng Việt lịch sự để xoay 180° cho người bán đọc (tương thích ShowCard). */
export function bargainPhrases(offerVnd = 0, qty = 1) {
  const count = Math.max(1, Math.min(20, Math.round(Number(qty) || 1)));
  const hasOffer = Number.isFinite(offerVnd) && offerVnd >= 5000;
  const amt = hasOffer ? fmtVndText(offerVnd) : "";
  const list = [];
  if (hasOffer && count > 1) {
    list.push({
      id: "bargain-bundle",
      vi: `Em lấy ${count} cái, tính ${amt} được không ạ?`,
      ph: `em lay ${count} kai, tinh ${amt} duoc khong ah`,
      en: `If I take ${count}, could you do ${amt}?`,
    });
  }
  if (hasOffer) {
    list.push({
      id: "bargain-offer",
      vi: `Bớt cho em xuống ${amt} được không ạ?`,
      ph: `but chaw em suong ${amt} duoc khong ah`,
      en: `Could you lower it to ${amt} for me?`,
    });
  }
  list.push(
    {
      id: "bargain-soft",
      vi: "Chị ơi, bớt cho em một chút được không ạ?",
      ph: "chi oi, but chaw em mot chut duoc khong ah",
      en: "Could you give me a small discount, please?",
    },
    {
      id: "bargain-walk",
      vi: "Cảm ơn anh/chị, để em xem thêm một vòng nhé ạ.",
      ph: "kam un anh chi, de em sem them mot vong nye ah",
      en: "Thank you — let me look around a bit more.",
    },
  );
  return list;
}

/* ── Gói tải trước Offline theo từng vùng ────────────────────── */
export function areaPackStatus(zoneId) {
  try {
    const raw = JSON.parse(localStorage.getItem(`${PACK_META_PREFIX}${zoneId}`) || "null");
    if (raw && Number.isFinite(raw.count)) return raw;
  } catch { /* bỏ qua */ }
  return null;
}

export function collectAreaUrls(zoneId, { prices = {}, dishes = [] } = {}) {
  const urls = new Set([
    "data/prices.json",
    "data/dishes.json",
    "data/places.json",
    "data/fares.json",
    "data/emergency.json",
  ]);
  const zItems = prices?.[zoneId]?.items || {};
  const dishIds = new Set(Object.keys(zItems));
  for (const id of dishIds) {
    urls.add(`assets/dishes/${id}.jpg`);
    urls.add(`assets/food-tile/${id}.jpg`);
  }
  if (!dishIds.size) {
    for (const d of (dishes || []).slice(0, 12)) {
      if (d?.id) urls.add(`assets/dishes/${d.id}.jpg`);
    }
  }
  return [...urls];
}

export async function downloadAreaPack(zoneId, data = {}, onProgress = null) {
  if (typeof caches === "undefined") throw new Error("Cache storage unavailable");
  const urls = collectAreaUrls(zoneId, data);
  const cache = await caches.open(AREA_PACK_CACHE);
  let done = 0;
  let cached = 0;
  for (let i = 0; i < urls.length; i += 6) {
    const batch = urls.slice(i, i + 6);
    await Promise.all(batch.map(async (u) => {
      try {
        const hit = await cache.match(u);
        if (hit) {
          cached++;
        } else {
          const res = await fetch(u, { cache: "no-cache" });
          if (res.ok) {
            await cache.put(u, res.clone());
            cached++;
          }
        }
      } catch { /* bỏ qua tệp ảnh tuỳ chọn nếu chưa có */ }
      done++;
    }));
    onProgress?.({ done, total: urls.length, cached });
  }
  const meta = { at: Date.now(), count: cached, total: urls.length };
  try { localStorage.setItem(`${PACK_META_PREFIX}${zoneId}`, JSON.stringify(meta)); } catch { /* riêng tư */ }
  return meta;
}

/* ── Banner cài đặt PWA thông minh ──────────────────────────── */
let deferredInstall = null;

export function isStandalone() {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(display-mode: standalone)")?.matches || window.navigator?.standalone === true;
}

export function isIosSafari() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return /iPad|iPhone|iPod/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
}

export function isInstallDismissed() {
  try {
    const at = Number(localStorage.getItem(INSTALL_DISMISS_KEY) || "0");
    return at > 0 && (Date.now() - at) < 7 * 86400e3;
  } catch {
    return false;
  }
}

export function dismissInstall() {
  try { localStorage.setItem(INSTALL_DISMISS_KEY, String(Date.now())); } catch { /* riêng tư */ }
}

export const canPromptNativeInstall = () => Boolean(deferredInstall);

export function initInstallPrompt(onReady) {
  if (typeof window === "undefined") return;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstall = e;
    onReady?.(true);
  });
  window.addEventListener("appinstalled", () => {
    deferredInstall = null;
    onReady?.(false);
  });
}

export async function triggerInstall() {
  if (!deferredInstall) return isIosSafari() ? "ios" : "unavailable";
  try {
    deferredInstall.prompt();
    const res = await deferredInstall.userChoice;
    deferredInstall = null;
    return res?.outcome === "accepted" ? "accepted" : "dismissed";
  } catch {
    return "unavailable";
  }
}
