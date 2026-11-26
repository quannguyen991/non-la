/* ═══════════════════════════════════════════════════════════════
   kehoach-chitiet.js — biến một ngày của kế hoạch (mã món + mã mốc) thành
   LỊCH CHI TIẾT theo buổi, chỉ dùng dữ liệu có thật:

   · mốc tham quan: tên, loại, ghi chú trong data/maps.json; số phút đi bộ
     tính từ toạ độ (route.js), không ghi cứng;
   · món: khoảng giá p25–p95 từ data/prices.json;
   · quán: quán trong danh sách app (Google Maps/OSM) đã biết bán món đó, sao
     cao trước, kèm địa chỉ; không có thì mới gợi quán từ 4,0 sao gần điểm dừng và GHI RÕ là "gần
     đây", không nói quán đó bán món.

   Lõi thuần (không chạm DOM) để kiểm bằng test.
   ═══════════════════════════════════════════════════════════════ */

import { distance } from "./geo.js";
import { giaiNgay } from "./lotrinh.js";
import { khungMon, monCuaVung, SO_THICH } from "./khungchi.js";

export const BUOI = ["morning", "lunch", "afternoon", "dinner"];

const bare = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();
const laDoUong = (id, nhomOf = {}) => String(id).startsWith("ca-phe") || ["do-uong", "trang-mieng"].includes(nhomOf[id]);

/** Chia món + mốc của một ngày vào 4 buổi. Cùng đầu vào → cùng đầu ra. */
export function chiaBuoi({ meals = [], stops = [], nhomOf = {} } = {}) {
  const an = meals.filter((m) => !laDoUong(m, nhomOf));
  const uong = meals.filter((m) => laDoUong(m, nhomOf));
  const sang = Math.ceil(stops.length / 2);
  const b = { morning: { meals: [], stops: stops.slice(0, sang) }, lunch: { meals: [], stops: [] },
    afternoon: { meals: uong, stops: stops.slice(sang) }, dinner: { meals: [], stops: [] } };
  if (an.length === 1) b.lunch.meals = an;
  else if (an.length >= 2) { b.morning.meals = [an[0]]; b.lunch.meals = [an[1]]; b.dinner.meals = an.slice(2); }
  return b;
}

/** Địa chỉ gọn: bỏ tên quán lặp ở đầu ("Quán A, 12 Phố B…") và ", Việt Nam" ở cuối; vẫn đủ số nhà, phố, phường, thành phố. */
export function diaChiGon(name, addr) {
  let a = String(addr || "").replace(/\s+/g, " ").trim();
  const n = String(name || "").trim();
  if (n && a.toLowerCase().startsWith(n.toLowerCase())) a = a.slice(n.length).replace(/^[\s,–-]+/, "");
  a = a.replace(/,?\s*(Việt Nam|Vietnam)\s*$/i, "").trim();
  return a.replace(/[\s,]+\d{5,6}$/, "").trim();      // bỏ mã bưu chính cuối địa chỉ ("Đà Nẵng 550000")
}
const dangQuan = (p, match) => ({
  id: p.id, name: p.name, street: diaChiGon(p.name, p.googleAddress || p.street), rating: Number(p.rating) || null,
  reviews: Number(p.reviews) || 0, at: p.at || null, photo: p.photo || "", mapsUrl: p.mapsUrl || "", match,
});
/** Điểm xếp hạng: sao trung bình có kéo về 4,0 theo số đánh giá (quán 5,0 với 3 lượt không thắng quán 4,6 với 3.000 lượt). */
export const diemQuan = (p) => {
  const r = Number(p.rating) || 0, n = Number(p.reviews) || 0;
  return r ? (r * n + 4.0 * 25) / (n + 25) : 0;
};
const theoSao = (a, b) => diemQuan(b) - diemQuan(a) || (b.reviews || 0) - (a.reviews || 0);
export const SAO_TOI_THIEU = 4.0;

/**
 * Chọn tối đa `n` quán cho một món, quán sao cao trước.
 * 1) quán trong vùng đã biết bán món (known) hoặc danh bạ "famous" gắn món đó
 *    (ưu tiên quán từ 4,0 sao trở lên; thiếu thì lấy quán còn lại);
 * 2) không có → quán từ 4,0 sao, ≥ 100 đánh giá trong 700 m quanh `gan`, match = "near".
 * `dung` là Set mã quán đã dùng trong kế hoạch để khỏi lặp.
 */
export function quanTop(dish, { zone, places = [], famous = [], gan = null, doUong = false, dung = new Set() } = {}, n = 1) {
  const id = dish?.id;
  const ok = (p) => p && p.name && !dung.has(p.id) && (!zone || p.zone === zone);
  const ban = [...places.filter((x) => (x.known || []).includes(id)), ...famous.filter((x) => x.dish === id)].filter(ok);
  const cao = ban.filter((x) => Number(x.rating) >= SAO_TOI_THIEU).sort(theoSao);
  const khac = ban.filter((x) => !(Number(x.rating) >= SAO_TOI_THIEU)).sort(theoSao);
  const out = [...cao, ...khac].slice(0, n).map((p) => dangQuan(p, "dish"));
  if (out.length >= n || !gan) return out;
  const loai = (x) => (doUong ? x.tier === "cafe" : x.tier !== "cafe");
  const co = new Set(out.map((q) => q.id));
  const gan2 = places.filter((x) => ok(x) && !co.has(x.id) && x.at && Number(x.rating) >= SAO_TOI_THIEU && (x.reviews || 0) >= 100 && loai(x) && distance(x.at, gan) <= 700)
    .sort(theoSao).slice(0, n - out.length).map((p) => dangQuan(p, "near"));
  return [...out, ...gan2];
}

export const chonQuan = (dish, opts) => quanTop(dish, opts, 1)[0] || null;

/**
 * Lịch chi tiết của một ngày.
 * @returns {{buoi:Array<{key,stops,meals}>, lo:number, hi:number, co:string[], refs:string[]}}
 *   refs = mốc + quán theo thứ tự trong ngày (để lưu thành chuyến).
 */
export function lichNgay({ meals = [], stops = [], zone, geo, items = {}, dishes = [], nhomOf = {}, places = [], famous = [], dung = new Set(), premium = null, soQuan = 1 } = {}) {
  const k = khungMon(items, meals);
  const co = new Set(k.co);
  const lan = giaiNgay(stops, geo, places);
  const legOf = new Map((lan?.stops || []).map((s) => [s.ref, s.legMin]));
  const dongMoc = (ref) => {
    const l = geo?.landmarks?.[Number(String(ref).slice(6))];
    return l ? { kind: "sight", ref, name: l.n, en: l.en || "", t: l.t || "", note: l.note || "", star: !!l.star, at: l.at || null, walkMin: legOf.get(ref) || 0 } : null;
  };
  const buoi = chiaBuoi({ meals, stops, nhomOf });
  const dau = stops.map(dongMoc).find((x) => x?.at)?.at || null;   // điểm dừng đầu ngày
  let truoc = null;                                                // điểm dừng gần nhất đã đi qua
  const refs = [];
  const out = BUOI.map((key) => {
    const sights = buoi[key].stops.map(dongMoc).filter(Boolean);
    const lamAn = () => buoi[key].meals.map((id) => {
      const dish = dishes.find((d) => d.id === id) || { id };
      const gia = co.has(id) ? { lo: items[id].p25, hi: items[id].p95, seed: !!items[id].seed } : null;
      const qs = quanTop(dish, { zone, places, famous, gan: truoc || sights[0]?.at || dau, doUong: laDoUong(id, nhomOf), dung }, soQuan);
      const q = qs[0] || null;
      for (const x of qs) dung.add(x.id);
      if (q && q.at && q.id) refs.push(`place:${q.id}`);
      return { kind: "eat", dishId: id, gia, quan: q, them: qs.slice(1) };
    });
    const dungMoc = () => { for (const s of sights) { if (s.at) truoc = s.at; refs.push(s.ref); } };
    // Sáng/trưa/tối: ăn rồi đi; chiều: đi rồi nghỉ uống.
    let eats;
    if (key === "afternoon") { dungMoc(); eats = lamAn(); } else { eats = lamAn(); dungMoc(); }
    return { key, stops: sights, meals: eats };
  }).filter((b) => b.stops.length || b.meals.length);
  let lo = k.lo, hi = k.hi;
  if (premium) {
    lo += premium.lo; hi += premium.hi;
    const toi = out.find((b) => b.key === "dinner");
    const it = { kind: "premium", ...premium };
    if (toi) toi.meals.push(it); else out.push({ key: "dinner", stops: [], meals: [it] });
  }
  return { buoi: out, lo, hi, co: k.co, refs: [...new Set(refs)], premium: premium || null };
}

/* ── lấp ngân sách ───────────────────────────────────────────── */

/** Mức giá quán cao cấp do CHÍNH quán/bài hướng dẫn công bố. Chỉ nhận dạng chuẩn
 *  "a.000.000–b.000.000đ/người" (có thể có "Khoảng" phía trước); dạng khác
 *  (buffet, "từ…", theo món, quy đổi ngoại tệ) bị bỏ — không đoán. */
export function quanCaoCap(venues = [], zone) {
  const re = /^(?:Khoảng\s+)?(\d{1,3}(?:\.\d{3})+)–(\d{1,3}(?:\.\d{3})+)đ\/người$/;
  const out = [];
  for (const v of venues) {
    if (v.zone !== zone) continue;
    const m = re.exec(String(v.band || "").trim());
    if (!m) continue;
    const lo = Number(m[1].replace(/\./g, "")), hi = Number(m[2].replace(/\./g, ""));
    if (lo > 0 && hi >= lo) out.push({ name: v.name, segment: v.segment || "", band: v.band, maps: v.maps || "", src: v.src || "", lo, hi });
  }
  return out;
}

const MOC_DAY = 0.85;      // dừng khi cận trên của tiền ăn đạt 85% ngân sách
const TRAN_MON = 5;        // tối đa món mỗi ngày
const TRAN_MOT = 0.25;     // một món không chiếm quá 25% ngân sách

/**
 * Thêm món (rồi một bữa cao cấp) vào các ngày cho tới khi cận trên tiền ăn gần
 * ngân sách. KHÔNG vượt ngân sách ở cận trên (p95). Chỉ dùng món có ô giá ở vùng này
 * và giá quán đã công bố; tiền nghỉ/đi lại/vé không có dữ liệu nên không được tính.
 * @returns {{days:Array<{meals:string[], stops:string[], why:string, premium:object|null}>, lo:number, hi:number, added:number}}
 */
export function lapNganSach({ days = [], items = {}, dishes = [], nhomOf = {}, soThich = [], budget = 0, zone, venues = [] } = {}) {
  const ra = days.map((d) => ({ ...d, meals: [...(d.meals || [])], premium: null }));
  const tinh = () => { let lo = 0, hi = 0; ra.forEach((d) => { const k = khungMon(items, d.meals); lo += k.lo; hi += k.hi; if (d.premium) { lo += d.premium.lo; hi += d.premium.hi; } }); return { lo, hi }; };
  let { lo, hi } = tinh();
  if (!(budget > 0) || !ra.length) return { days: ra, lo, hi, added: 0 };
  const nhomThich = new Set((soThich || []).flatMap((k) => SO_THICH[k] || []));
  const dung = new Set(ra.flatMap((d) => d.meals));
  const pool = monCuaVung(zone, items, dishes).filter((id) => !dung.has(id));
  let added = 0;
  for (let guard = 0; guard < 60 && hi < budget * MOC_DAY; guard++) {
    const con = budget - hi;
    const ung = pool.filter((id) => !dung.has(id) && items[id].p95 <= Math.min(con, budget * TRAN_MOT));
    if (!ung.length) break;
    // ưu tiên món hợp sở thích, rồi món đắt nhất còn vừa chỗ trống
    ung.sort((a, b) => (nhomThich.has(nhomOf[b]) - nhomThich.has(nhomOf[a])) || (items[b].p95 - items[a].p95) || (a < b ? -1 : 1));
    const id = ung[0];
    // ngày nhiều tiền ít nhất và còn chỗ trước
    const ngay = ra.map((d, i) => ({ i, n: d.meals.length, hi: khungMon(items, d.meals).hi })).filter((x) => x.n < TRAN_MON)
      .sort((a, b) => a.hi - b.hi || a.i - b.i)[0];
    if (!ngay) break;
    ra[ngay.i].meals.push(id); dung.add(id); added++;
    ({ lo, hi } = tinh());
  }
  // bữa cao cấp: một bữa, ngày ít tiền nhất, chỉ khi cận trên của nó còn vừa
  if (hi < budget * MOC_DAY) {
    const con = budget - hi;
    const mid = (x) => (x.lo + x.hi) / 2;   // bữa cao cấp: trung điểm khoảng giá vừa chỗ trống (cận trên có thể nhỉnh hơn)
    const v = quanCaoCap(venues, zone).filter((x) => mid(x) <= con && x.hi <= con * 1.15).sort((a, b) => mid(b) - mid(a))[0];
    if (v) {
      const i = ra.map((d, k) => ({ k, hi: khungMon(items, d.meals).hi })).sort((a, b) => a.hi - b.hi || a.k - b.k)[0].k;
      ra[i].premium = v; added++;
      ({ lo, hi } = tinh());
    }
  }
  return { days: ra, lo, hi, added };
}
