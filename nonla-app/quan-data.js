import { distance } from './geo.js';

const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// Assign only to a supported area's actual bounding box, never to a distant nearest city.
export function zoneFor(at, zones) {
  if (!Array.isArray(at) || !at.every(Number.isFinite)) return null;
  const candidates = Object.entries(zones || {}).filter(([, z]) => {
    if (!z.bbox) return false;
    const [[n, w], [s, e]] = z.bbox;
    return at[0] >= s && at[0] <= n && at[1] >= w && at[1] <= e;
  });
  candidates.sort((a, b) => distance(at, a[1].center) - distance(at, b[1].center));
  return candidates[0]?.[0] || null;
}

// Merge only an exact normalized name within 100 m. Ambiguous matches stay separate.
export function mergeCrawled(osm, raw, zones) {
  const places = (osm || []).map(p => ({ ...p }));
  const byName = new Map();
  for (const p of places) {
    const key = norm(p.name);
    if (!byName.has(key)) byName.set(key, []);
    byName.get(key).push(p);
  }
  const seen = new Set();
  for (const x of raw || []) {
    if (!x.place_id || seen.has(x.place_id) || !x.name) continue;
    seen.add(x.place_id);
    const at = [x.latitude, x.longitude];
    const zone = zoneFor(at, zones);
    if (!zone) continue;
    const matches = (byName.get(norm(x.name)) || []).filter(p => p.zone === zone && p.at && distance(p.at, at) <= 100);
    const photo = x.photo || x.photo_url || '';
    const extra = { googlePlaceId: x.place_id, mapsUrl: x.maps_url || '', rating: x.rating, reviews: x.reviews,
      googleAddress: x.address || '', googlePhone: x.phone || '', googleWebsite: x.website || '', googleCategory: x.category || '', googleSource: true, ...(photo ? { photo } : {}) };
    if (matches.length === 1) Object.assign(matches[0], extra);
    else {
      const p = { id: `gmaps-${x.place_id}`, name: x.name, at, zone, street: x.address || '',
        tier: /cafe|coffee|cà phê/i.test(`${x.category} ${x.name}`) ? 'cafe' : 'restaurant', known: [], src: 'google', ...extra };
      places.push(p);
      if (!byName.has(norm(p.name))) byName.set(norm(p.name), []);
      byName.get(norm(p.name)).push(p);
    }
  }
  return places;
}
