// Published prices are references, not independent in-person observations.
// Keep the original dish and unit: a set, portion or price per person is not
// interchangeable with another listing for the same dish.
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export function publishedPrices(rows, zone, query = '') {
  const q = norm(query);
  return (Array.isArray(rows) ? rows : []).filter(r => {
    if (r.zone !== zone || !r.dish || !Number.isFinite(r.price_vnd) || r.price_vnd <= 0) return false;
    try { if (new URL(r.source_url).protocol !== 'https:') return false; } catch { return false; }
    return !q || norm(`${r.dish} ${r.shop || ''}`).includes(q);
  });
}
export function publishedForDish(rows, zone, dish) {
  const names = new Set([dish?.vi, ...(dish?.aliases || [])].map(norm).filter(Boolean));
  return publishedPrices(rows, zone).filter(r => names.has(norm(r.dish)));
}

const SHOP_MAP = [
  [/^quầy phố cổ$/i, "Old Town stall"],
  [/^quầy hàng$/i, "Street stall"],
  [/^các địa điểm nổi tiếng$/i, "Popular spots"],
  [/^chợ buổi sáng$/i, "Morning market"],
  [/^chợ trung tâm$/i, "Central market"],
  [/^quầy địa phương hội an$/i, "Local Hoi An stall"],
  [/^quầy địa phương huế$/i, "Local Hue stall"],
  [/^nhà hàng ngồi$/i, "Sit-down restaurant"],
];

const UNIT_MAP = [
  [/^không nêu\s*\(tô\)$/i, "per bowl"],
  [/^không nêu\s*\(ổ\)$/i, "per loaf"],
  [/^không nêu/i, ""],
  [/^phần$/i, "per serving"],
  [/^suất$/i, "per set"],
  [/^tô$/i, "per bowl"],
  [/^đĩa$/i, "per plate"],
  [/^ổ$/i, "per loaf"],
  [/^xiên$/i, "per skewer"],
  [/^chén$/i, "per cup"],
  [/^cái$/i, "per piece"],
  [/^người$/i, "per person"],
  [/^bữa\s*\(kèm trà đá\)$/i, "per meal"],
  [/^món$/i, "per dish"],
  [/^set$/i, "per set"],
];

export function formatPublishedMeta(shop, unit, lang = "en", T = (s) => s) {
  const s0 = String(shop || "").trim();
  const u0 = String(unit || "").trim();
  if (lang === "vi") return [s0, u0].filter(Boolean).join(" · ");
  let sOut = s0;
  for (const [re, key] of SHOP_MAP) {
    if (re.test(s0)) { sOut = T(key); break; }
  }
  sOut = sOut.replace(/^Tiệm\s+/i, "").replace(/^Chợ\s+/i, "Market ").replace(/^chợ\s+/i, "Market ");
  let uOut = u0;
  let matchedUnit = false;
  for (const [re, key] of UNIT_MAP) {
    if (re.test(u0)) { uOut = key ? T(key) : ""; matchedUnit = true; break; }
  }
  if (!matchedUnit && u0) {
    const mNum = /^(\d+(?:-\d+)?)\s*(cái|chén|xiên|miếng)$/i.exec(u0);
    if (mNum) uOut = `${mNum[1]} ${T("per piece")}`;
    else if (/^đĩa\s*\(?(\d+)\s*cái\)?$/i.test(u0)) {
      const n = u0.match(/\d+/)?.[0] || "6";
      uOut = `${T("per plate")} (${n})`;
    } else if (/^phần\s*\(/i.test(u0)) {
      uOut = T("per serving");
    } else if (/^bữa\s*2\s*người$/i.test(u0)) {
      uOut = T("per meal");
    }
  }
  return [sOut, uOut].filter(Boolean).join(" · ");
}
