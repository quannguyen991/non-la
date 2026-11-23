/* ═══════════════════════════════════════════════════════════════
   lotrinh.js — lộ trình theo ngày của một chuyến

   LÕI THUẦN, dùng lại route.js. Một ngày chỉ là danh sách mốc tham chiếu
   (`sight:<i>` / `place:<id>`) theo thứ tự người dùng (hoặc kế hoạch) chọn;
   mét và phút đi bộ ĐƯỢC TÍNH từ toạ độ qua resolveRoute — không có số nào
   được ghi cứng. Mốc hỏng bị bỏ, đúng như resolveRoute.
   ═══════════════════════════════════════════════════════════════ */
import { resolveRoute } from "./route.js";

const MOC = /^(sight:\d+|place:[\w.-]+)$/;
export const laMoc = (ref) => MOC.test(String(ref || ""));

/** Lọc danh sách mốc: đúng dạng, không trùng, tối đa `toiDa`. */
export function sachMoc(refs = [], toiDa = 12) {
  const thay = new Set();
  const ra = [];
  for (const r of refs) {
    const s = String(r || "");
    if (!laMoc(s) || thay.has(s)) continue;
    thay.add(s); ra.push(s);
    if (ra.length >= toiDa) break;
  }
  return ra;
}

export const themMoc = (refs, ref) => sachMoc([...refs, ref]);
export const boMoc = (refs, ref) => refs.filter((r) => r !== ref);

/** Đổi chỗ mốc ở vị trí i sang i+dx (kẹp trong biên). */
export function doiCho(refs, i, dx) {
  const j = i + dx;
  if (i < 0 || i >= refs.length || j < 0 || j >= refs.length) return refs.slice();
  const ra = refs.slice();
  [ra[i], ra[j]] = [ra[j], ra[i]];
  return ra;
}

/** Dựng định nghĩa tuyến cho route.js / BigMap.openRoute. */
export const dungTuyen = (id, name, refs) => ({ id, name, blurb: "", stops: sachMoc(refs).map((ref) => ({ ref })) });

/** Giải một ngày. Cần ≥ 2 mốc có toạ độ mới có đường đi; ít hơn → null. */
export const giaiNgay = (refs, geo, places = [], ten = "Day") => resolveRoute(dungTuyen("day", ten, refs), geo, places);

/** {n, m, min}: số mốc tìm được, mét và phút đi bộ. Một mốc thì m = min = 0 (không có chặng). */
export function tomTatNgay(refs, geo, places = []) {
  const r = giaiNgay(refs, geo, places);
  if (r) return { n: r.stops.length, m: Math.round(r.totalM), min: r.totalMin };
  const n = sachMoc(refs).filter((ref) => {
    const s = ref.startsWith("sight:") ? geo?.landmarks?.[Number(ref.slice(6))] : places.find((p) => p.id === ref.slice(6));
    return !!s?.at;
  }).length;
  return { n, m: 0, min: 0 };
}
