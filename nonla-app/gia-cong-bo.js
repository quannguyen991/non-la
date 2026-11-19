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
