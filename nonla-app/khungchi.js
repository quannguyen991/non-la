/* ═══════════════════════════════════════════════════════════════
   khungchi.js — khung chi tiêu ước tính cho một chuyến, và bộ kiểm lời AI

   LÕI THUẦN, dùng chung cho app lẫn hàm máy chủ (api/ke-hoach.js).

   MÔ HÌNH KHÔNG BAO GIỜ PHÁT RA CON SỐ ĐƯỢC HIỂN THỊ
   Đây là cách bảo đảm "số AI đề xuất nằm trong khoảng giá thật", và nó là
   kiến trúc chứ không phải lời nhắc:

     · model chỉ chọn MÃ MÓN và MÃ MỐC từ danh sách đóng do máy chủ đưa ra;
     · kiemAI() loại mọi mã lạ; locLyDo() bỏ câu lý do nào có chữ số hay
       ký hiệu tiền;
     · mọi con số hiện ra do khungMon() TÍNH LẠI từ data/prices.json:
       tổng p25 / p50 / p95 của các món đã chọn. Luôn là một KHOẢNG, không có
       hàm nào trả một con số "nên chi".

   Dữ liệu giá vẫn mang cờ `seed` (chưa khảo sát thực địa) — chỗ hiển thị phải
   gắn nhãn "ước tính" và nói đó là khoảng tham khảo.
   ═══════════════════════════════════════════════════════════════ */

/** Sở thích: TẬP ĐÓNG, không có ô gõ tự do (không có đường cho chỉ dẫn lạ lọt vào).
 *  Giá trị là nhóm món của monla.js (nhomCuaDanhMuc). */
export const SO_THICH = {
  noodles: ["mon-nuoc"],
  rice: ["com", "thit"],
  snack: ["banh", "cha-nem", "goi"],
  coffee: ["do-uong"],
  sweet: ["trang-mieng"],
  seafood: ["hai-san", "oc"],
};
export const MAC_DINH = ["noodles", "snack", "coffee", "rice"];

const MEAL_MAX = 7, STOP_MAX = 7, WHY_MAX = 120;
export const WHY_MAX_SAU = 260;

const coGia = (it) => it && [it.p25, it.p50, it.p95].every((v) => Number.isFinite(v) && v > 0);

/** Vùng ăn nào gợi món vùng nào: món của vùng mình, món của vùng liền kề cùng chung
 *  một nền ẩm thực, và món "all" (cả nước). Có ô giá chưa đủ để gợi — bún bò Huế
 *  có trong bảng giá Hội An vì để SO GIÁ, không phải để bảo khách ăn nó ở đó. */
export const REGION_VUNG = {
  "hoian-oldtown": ["hoian", "danang", "all"],
  "hanoi-hoankiem": ["hanoi", "all"],
  "hcmc-district1": ["saigon", "all"],
  "danang-hanriver": ["danang", "hoian", "all"],
  "danang-mykhe": ["danang", "hoian", "all"],
  "hue-citadel": ["hue", "all"],
  "dalat-center": ["danang", "saigon", "all"],
  "nhatrang-beach": ["danang", "saigon", "all"],
  "phuquoc-duongdong": ["saigon", "all"],
  "ninhbinh-tamcoc": ["hanoi", "all"],
  "halong-baichay": ["hanoi", "all"],
  "quynhon-center": ["danang", "hoian", "hue", "all"],
  "cantho-ninhkieu": ["saigon", "all"],
  "sapa-town": ["hanoi", "all"],
};

/** Mã món có ô giá VÀ hợp vùng. Vùng lạ → mọi món có giá. */
export function monCuaVung(zid, items = {}, dishes = []) {
  const ok = REGION_VUNG[zid];
  return Object.keys(items).filter((id) => coGia(items[id])
    && (!ok || ok.includes(dishes.find((d) => d.id === id)?.region || "all"))).sort();
}

/** Khoảng chi cho một danh sách món: {lo, mid, hi, co, thieu}.
 *  Món không có ô giá ở vùng này bị BỎ khỏi tổng và nằm trong `thieu` — không điền. */
export function khungMon(items = {}, ids = []) {
  let lo = 0, mid = 0, hi = 0;
  const co = [], thieu = [];
  for (const id of ids) {
    const it = items[id];
    if (!coGia(it)) { thieu.push(id); continue; }
    lo += it.p25; mid += it.p50; hi += it.p95; co.push(id);
  }
  return { lo, mid, hi, co, thieu };
}

/** Ô giá nào còn cờ `seed` thì cả khoảng phải gắn nhãn tham khảo, chưa đo. */
export const conSeed = (items = {}, ids = []) => ids.some((id) => items[id]?.seed);

/* ── kế hoạch cục bộ: đường lui khi model tắt ─────────────── */

function beMon(items, nhomOf, nhom, duoc) {
  return Object.keys(items).filter((id) => coGia(items[id]) && nhom.includes(nhomOf[id]) && (!duoc || duoc.has(id))).sort();
}

/** Kế hoạch KHÔNG cần model: xoay vòng các sở thích, mỗi ngày tối đa 4 món,
 *  tránh lặp món cho tới khi cạn bể; mốc chia đều theo thứ tự đã cho.
 *  Cùng đầu vào → cùng đầu ra (không ngẫu nhiên). */
export function chonCucBo({ items = {}, nhomOf = {}, soThich = [], days = 1, moc = [], cho = null } = {}) {
  const duoc = cho ? new Set(cho) : null;
  const n = Math.min(14, Math.max(1, Math.round(days) || 1));
  const thich = (soThich || []).filter((k) => SO_THICH[k]);
  const dung = thich.length ? thich : MAC_DINH;
  const bes = dung.map((k) => {
    let ds = beMon(items, nhomOf, SO_THICH[k], duoc);
    // "coffee" là đồ uống CÓ chữ cà phê, không phải mọi thứ trong nhóm đồ uống.
    if (k === "coffee") ds = ds.filter((id) => id.startsWith("ca-phe"));
    return ds;
  }).filter((b) => b.length);
  const daDung = new Set();
  const xoay = bes.map(() => 0);        // chỉ số xoay từng bể
  const ngay = [];
  const mocN = Math.ceil(moc.length / n) || 0;
  for (let d = 0; d < n; d++) {
    const meals = [];
    for (let s = 0; s < 5 && bes.length; s++) {
      const bi = (d + s) % bes.length;
      const b = bes[bi];
      let pick = null;
      for (let t = 0; t < b.length; t++) {
        const id = b[(xoay[bi] + t) % b.length];
        if (!daDung.has(id) && !meals.includes(id)) { pick = id; xoay[bi] = (xoay[bi] + t + 1) % b.length; break; }
      }
      if (!pick) {                         // bể cạn: cho phép lặp qua ngày, không lặp trong ngày
        const id = b.find((x) => !meals.includes(x));
        if (id) pick = id;
      }
      if (pick) { meals.push(pick); daDung.add(pick); }
    }
    ngay.push({ meals, stops: moc.slice(d * mocN, (d + 1) * mocN).slice(0, 6), why: "" });
  }
  return { days: ngay, nguon: "local" };
}

/* ── bộ kiểm lời AI ───────────────────────────────────────── */

/** Câu lý do: bỏ nếu có BẤT KỲ chữ số hay dấu hiệu tiền nào — số do app tính, không do model nói. */
export function locLyDo(s, toiDa = WHY_MAX) {
  const t = String(s ?? "").normalize("NFC").replace(/[<>\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim();
  if (!t) return "";
  if (/\d|[₫$€£¥]|\b(vnd|vnđ|usd|dong|đồng|dollars?|bucks?|baht|yuan|won)\b/i.test(t)) return "";
  return t.slice(0, toiDa);
}

function docJSON(raw) {
  if (raw && typeof raw === "object") return raw;
  const s = String(raw ?? "");
  const a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(s.slice(a, b + 1)); } catch { return null; }
}

/** Kiểm đầu ra của model. Mã lạ bị bỏ (không sửa); không còn món hợp lệ nào → null
 *  để chỗ gọi rơi về kế hoạch cục bộ. Đủ `days` ngày: ngày thiếu để trống, ngày thừa bị cắt. */
export function kiemAI(raw, { dishIds = new Set(), refs = new Set(), days = 1, whyMax = WHY_MAX } = {}) {
  const j = docJSON(raw);
  if (!j || !Array.isArray(j.days)) return null;
  const n = Math.min(14, Math.max(1, Math.round(days) || 1));
  const ra = [];
  let tongMon = 0;
  for (let d = 0; d < n; d++) {
    const x = j.days[d] || {};
    const meals = [...new Set((Array.isArray(x.meals) ? x.meals : []).map(String))].filter((id) => dishIds.has(id)).slice(0, MEAL_MAX);
    const stops = [...new Set((Array.isArray(x.stops) ? x.stops : []).map(String))].filter((r) => refs.has(r)).slice(0, STOP_MAX);
    tongMon += meals.length;
    ra.push({ meals, stops, why: locLyDo(x.why, whyMax) });
  }
  return tongMon ? { days: ra, nguon: "ai" } : null;
}

/* ── lời nhắc (ghép PHÍA MÁY CHỦ) ─────────────────────────── */

/** Lời nhắc cho model. Danh sách món KHÔNG kèm giá: model không có số nào để chép lại. */
export function loiNhacKeHoach({ zoneName = "", days = 1, soThich = [], mon = [], moc = [], sau = false } = {}) {
  const thich = (soThich || []).filter((k) => SO_THICH[k]);
  return `You plan food and sights for a visitor in ${zoneName || "Vietnam"}. Reply with ONE JSON object and nothing else:
{"days":[{"meals":["dish-id",...],"stops":["sight:<n>",...],"why":"one short sentence"}]}

Rules:
- Exactly ${days} day${days === 1 ? "" : "s"} in "days".
- "meals": 4 or 5 dish ids per day, taken ONLY from the DISHES list. Mix breakfast, lunch, dinner and a drink. Do not repeat a dish across days if you can avoid it.
- "stops": 5 to 6 ids per day (never fewer than 4 if the list has enough), taken ONLY from the SIGHTS list, ordered so that neighbours in the list are close together.
- "why": ${sau ? "two short sentences" : "one sentence"} in English about the shape of the day${sau ? " and why these stops and dishes belong together" : ""}. It must NOT contain any digit, price, currency or amount.
- Never invent ids. Never write any price or number anywhere.
${sau ? `Think carefully before answering, but output only the JSON. Work in this order:
1. Group the SIGHTS into areas using their coordinates (lat,lon) and give each day one area, so that nobody crosses town twice.
2. Order each day's stops as a short walking loop; never zig-zag.
3. Order each day's "meals" as breakfast, lunch, afternoon drink, dinner; pick dishes that suit the time of day, and keep the days varied.
4. Spread the visitor's interests across the days.
` : ""}Interests: ${thich.length ? thich.join(", ") : "none given"}.

DISHES (id — name):
${mon.map((m) => `${m.id} — ${m.vi}${m.en ? ` (${m.en})` : ""}`).join("\n")}

SIGHTS (id — name):
${moc.map((m) => `${m.ref} — ${m.name}${sau && m.at ? ` (${m.at[0].toFixed(4)},${m.at[1].toFixed(4)})` : ""}`).join("\n")}`;
}
