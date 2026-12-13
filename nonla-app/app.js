/* ═══════════════════════════════════════════════════════════════
   Nón Lá — app.js
   Camera → OCR trên máy → khớp món → phán quyết giá.
   Không gửi ảnh đi đâu. Chạy được khi không có mạng.
   ═══════════════════════════════════════════════════════════════ */
import { parseMenu, matchDish, verdict, readNotes, zeroSlip,
         parsePrice, pickZone, fmtVND, fmtFX as matchFmtFX } from "./match.js";
import { CURRENCY_LIST, FX_META, getCurrency, defaultCurrencyForLang,
         convertFromVnd, formatForeign } from "./tiente.js";
import { DIET_PROFILES, getDietProfile, assessDishDiet, filterDishesByDiet, buildAllergyCard } from "./diung.js";
import { birdFlying, birdStanding, deer,
         FRIEZE, dataURI, wrap } from "./motifs.js";
import * as BigMap from "./bigmap.js";
import { distance, fmtDistance, project } from "./geo.js";
import * as Img from "./imgsvc.js";
import { iconOf as sightIcon } from "./sights.js";
import * as Auth from "./auth.js";
import * as FoodMap from "./foodmap.js";
import { SUPABASE_URL, SUPABASE_ANON } from "./config.js";
import * as Community from "./community.js";
import * as Social from "./social.js";
import * as Cloud from "./cloud.js";
import * as Outbox from "./outbox.js";
import { validate as validatePost, farFrom, summarise, priceBand, quanGanToaDo, lamTronToaDo, icoDiaDiem } from "./posts.js";
import { luatBaiDang, quyetDinh, diemKiemDuyet } from "./kiemduyet.js";
import { layDanhGia, nhan as nhanDanhGia } from "./danhgia.js";
import { compress, readExifGps } from "./photo.js";
import { FRAMES, MO_KHOA, avatarHtml, frameOk, moKhoa } from "./frames.js";
import * as AnhUI from "./anhmapui.js";
import { mapsLinks, socialLinks, shareTargets, shareText } from "./links.js";
import * as Local from "./localdb.js";
/* Nhập tên là T, không phải t: chỗ vẽ thanh tab đã dùng `t` làm biến vòng
   lặp (TABS.map((t) => …)), và một cái tên trùng ở phạm vi ngoài sẽ bị che
   đúng tại chỗ cần nó nhất — lỗi im lặng, chỉ lộ ra khi đổi ngôn ngữ. */
import { t as T, LANGS, LANG_NOTE, current as curLang, setLang, onChange as onLang } from "./i18n.js";
import { batDichDom } from "./i18n-dom.js";
import * as History from "./history.js";
import * as Survey from "./survey.js";
import * as SurveyUI from "./surveyui.js";
import * as Pricesync from "./pricesync.js";
import * as ShowCard from "./showcard.js";
import * as Trust from "./trust.js";
import * as MenuRef from "./menuref.js";
import * as Premium from "./premium.js";
import * as Change from "./change.js";
import * as MenuTax from "./menutax.js";
import * as Postcard from "./postcard.js";
import * as LocalPrices from "./localprices.js";
import * as Welcome from "./welcome.js";
import * as Units from "./units.js";
import * as Predict from "./predict.js";
import * as MonLa from "./monla.js";
import * as CoSo from "./coso.js";
import * as PhieuUI from "./phieuui.js";
import * as TT from "./thoathuan.js";
import * as Tien from "./tien.js";
import * as DocAnh from "./docanh.js";
import * as HoChieuUI from "./hochieuui.js";
import { bachPhanVi } from "./pricesrc.js";
import { inferDishes } from "./eaterydish.js";
import { mergeCrawled, zoneFor } from "./quan-data.js";
import { publishedPrices, publishedForDish, formatPublishedMeta } from "./gia-cong-bo.js";
import * as Hints from "./hints.js";
import * as Fresh from "./freshness.js";
import * as Lich from "./lich.js";
import * as HanhTrinh from "./hanhtrinh.js";
import * as GhiKeoUI from "./ghikeoui.js";
import * as UngXu from "./ungxu.js";
import * as BanDia from "./bandia.js";
import * as DiaDiemMoi from "./diadiemmoi.js";
import * as TroLy from "./trolychat.js";
import * as KeHoach from "./kehoach-chat.js";
import * as ChuyenDi from "./chuyendiui.js";
import { state as tripState } from "./chuyendi.js";
import * as CanhBao from "./canhbao.js";
import * as SuKien from "./sukien.js";
import { PREFLIGHT_ITEMS, checkPassportValidity, loadChecklist, toggleChecklistItem } from "./truockhibay.js";
import { EMERGENCY_NUMBERS, EMERGENCY_PHRASES, emergencyForZone } from "./khancap.js";
import { LOOKALIKE_PAIRS, detectLookalikeNotes, inspectBillExtras } from "./hoadon-phu.js";
import * as Passport from "./passport.js";
import * as Bargain from "./bargain.js";
import * as Vui from "./vui.js";

/* Icon mốc tham quan: ưu tiên bản AI nếu người dùng đã sinh, không thì
   dùng bản vẽ tay trong sights.js. Trước đây truyền thẳng Img.iconOf —
   không có API key thì nó trả null và MỌI mốc trên bản đồ đều trơ ra một
   hình mặc định, kể cả Chùa Cầu. Một app chạy offline không thể để bộ ký
   hiệu cốt lõi treo vào một lần gọi mạng. */
/* Ba lớp, theo thứ tự: ảnh người dùng tự vẽ lại → ảnh ship kèm app →
   hình vẽ tay trong sights.js. Lớp giữa là lý do app không còn cần khoá
   API để có hình: assets/ đã sinh sẵn một lần bằng _gen_assets.mjs. */
/* Giá kèm quy đổi. Tiền đồng vẫn là con số CHÍNH — đó là thứ người dùng
   sẽ trả và sẽ nhìn thấy trên thực đơn; ngoại tệ nhỏ hơn, có dấu ≈, chỉ
   để họ ước lượng. Đảo thứ tự đó là app tự nhận mình biết tỉ giá quầy. */
const CURRENCY_KEY = "nl.currency";
function loadCurrency() {
  try {
    const saved = localStorage.getItem(CURRENCY_KEY);
    if (saved && getCurrency(saved)) return getCurrency(saved).code;
  } catch { /* riêng tư */ }
  return defaultCurrencyForLang(curLang()) || "USD";
}
const activeCurrencyCode = () => (S.currency && getCurrency(S.currency) ? S.currency : loadCurrency());

function fmtFX(vnd, fx = S.fx) {
  try {
    if (!(Number(vnd) > 0)) return "";
    const code = activeCurrencyCode();
    if (code === "VND") return "";
    if (getCurrency(code)) {
      const custom = fx && typeof fx === "object" && String(fx.code || "").toUpperCase() === code ? fx : null;
      const amt = convertFromVnd(vnd, code, custom);
      if (amt != null) {
        const out = formatForeign(amt, code);
        if (out) return out;
      }
    }
    return matchFmtFX(vnd, fx) || "";
  } catch {
    return "";
  }
}

function fmtBand(a, b) {
  const vnd = a === b ? fmtVND(a) : `${fmtVND(a)}–${fmtVND(b)}`;
  const fa = fmtFX(a, S.fx), fb = fmtFX(b, S.fx);
  if (!fa || !fb) return vnd;
  return `${vnd} (≈ ${fa === fb ? fa : `${fa}–${fb}`})`;
}

const money = (vnd) => {
  const fx = fmtFX(vnd, S.fx);
  return `${fmtVND(vnd)}${fx ? `<small class="fx">≈ ${esc(fx)}</small>` : ""}`;
};

/* Khoảng giá: đổi CẢ HAI đầu, không để money() đổi mỗi đầu trên. Trước đây
   "60.000₫ – 80.000₫ ≈ $3.07" chỉ quy đổi cận trên, nên khách đọc thấy cả
   khoảng chỉ bằng một con số. */
const moneyRange = (a, b) => {
  const fa = fmtFX(a, S.fx), fb = fmtFX(b, S.fx);
  return `${fmtVND(a)}–${fmtVND(b)}${fa && fb ? `<small class="fx">≈ ${esc(fa)}–${esc(fb)}</small>` : ""}`;
};

const shippedIcon = (k) => (S.assets?.food?.has(k) ? `assets/food/${k}.webp` : S.assets?.icons?.has(k) ? `assets/icons/${k}.webp` : null);
const markIcon = (kind) => Img.iconOf(kind) || shippedIcon(kind) || sightIcon(kind);

/* Ảnh một món. Cùng ba lớp như trên, nhưng lớp cuối là khung giấy dó
   rỗng chứ không phải hình vẽ tay — sights.js chỉ vẽ mốc, không vẽ món. */
/* Ảnh món THẬT, đã xoá phông (assets/food/<mã>.webp), đặt trên ô nền kem/pastel
   như app giao đồ ăn. Màu ô suy từ mã món nên cùng một món luôn cùng màu. Món
   chưa có ảnh thật (hoặc ảnh hỏng) rơi về lớp cũ bên dưới, không để khung vỡ. */
const foodTone = (id) => { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 6; };
const dishPhoto = (d, ratio = "1/1") => {
  if (S.assets?.food?.has(d.id)) {
    const old = shippedIcon(d.id) || `assets/dishes/${d.id}.jpg`;
    return `<figure class="ph food" data-t="${foodTone(d.id)}" style="aspect-ratio:${ratio}">
         <img src="assets/food/${esc(d.id)}.webp" alt="${esc(d.vi)} — ${esc(d.en || "")}" loading="lazy" decoding="async"
           data-old="${esc(old)}"
           onerror="this.onerror=null;this.closest('.ph').classList.remove('food');this.src=this.dataset.old">
         <figcaption>${esc(d.vi)}</figcaption>
       </figure>`;
  }
  const url = Img.iconOf(d.id) || shippedIcon(d.id);
  return url
    ? `<figure class="ph" style="aspect-ratio:${ratio}">
         <img src="${esc(url)}" alt="${esc(d.vi)} — ${esc(d.en || "")}" loading="lazy" decoding="async">
         <figcaption>${esc(d.vi)}</figcaption>
       </figure>`
    : photo(`assets/dishes/${d.id}.jpg`, `${d.vi}${d.en ? ` — ${d.en}` : ""}`, ratio);
};
import { resolveRoute } from "./route.js";

const DIETS_KEY = "nl.diets";
const PF_DATES_KEY = "nl.preflight.dates";
function loadDiets() {
  try {
    const raw = JSON.parse(localStorage.getItem(DIETS_KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    return [...new Set(raw.map((id) => getDietProfile(id)?.id).filter(Boolean))];
  } catch { return []; }
}
function saveDiets(list) {
  try { localStorage.setItem(DIETS_KEY, JSON.stringify(list || [])); } catch { /* riêng tư */ }
}
function loadPfDates() {
  const defArrival = new Date().toISOString().slice(0, 10);
  try {
    const raw = JSON.parse(localStorage.getItem(PF_DATES_KEY) || "null");
    if (raw && typeof raw === "object") {
      return {
        arrival: typeof raw.arrival === "string" && raw.arrival ? raw.arrival : defArrival,
        expiry: typeof raw.expiry === "string" ? raw.expiry : "",
      };
    }
  } catch { /* riêng tư */ }
  return { arrival: defArrival, expiry: "" };
}
function savePfDates(pf) {
  try { localStorage.setItem(PF_DATES_KEY, JSON.stringify(pf || {})); } catch { /* riêng tư */ }
}

/* ── trạng thái ───────────────────────────────────────────── */
const S = {
  dishes: [], prices: {}, places: [], maps: {},
  zone: localStorage.getItem("nl.zone") || "hoian-oldtown",
  currency: null,
  eatDiets: loadDiets(),
  fares: null,
  emergency: null,
  lastBillRaw: "",
  pf: loadPfDates(),
  mode: "menu",
  tab: "scan",
  session: [],                       // món đã gọi trong phiên, cho Bill Check
  /* Phiếu "điều hai bên vừa cùng đọc", giữ qua cả bữa ăn: tờ hoá đơn
     quét lúc trả tiền phải đối chiếu được với nó. */
  phieu: null,
  showAll: false,                    // See all mở danh sách đầy đủ
  exFilter: "fair",                  // bộ lọc đang chọn ở tab Nearby
  exMap: null,                       // bản đồ xem trước đang sống ở tab Nearby
  me: null,                          // [vĩ, kinh] của người dùng, nếu đã cho phép
  saved: new Set(),                  // My List — tuyến và địa điểm đã lưu
  notes: null,                       // số bài đã viết trên máy; null = chưa đếm xong
  notesRun: false,
  history: [],                       // bản sao đọc nhanh của lịch sử quét
  watch: 0,                          // id của watchPosition; 0 = đang tắt
  warned: new Set(),                 // cơ sở đã nhắc trong phiên này
  sync: { at: 0, sent: 0, err: "", busy: false },   // trạng thái lần đồng bộ gần nhất
  worker: null, ocrReady: false,
  stream: null,
  /* Phiên đếm tiền thối. `wantScan` bật khi người dùng bấm "quét chỗ tiền
     này": nó là cách màn quét biết rằng lần đọc tiền tới KHÔNG phải một
     lần tra cứu độc lập mà là nửa sau của một phép trừ đang dở. */
  chg: { bill: 0, paid: [], got: [], wantScan: false },
  /* So hai tấm thực đơn. `a` là tấm quét TRƯỚC — mặc định coi là tấm
     tiếng Việt, vì đó là tấm treo ngoài cửa và người ta đi qua nó trước
     khi ngồi xuống. Đảo lại được bằng một nút. */
  tax: { a: null, b: null, waiting: false, swapped: false, saved: false },
  taxRows: [],
  localPrices: null,                 // phần đè giá của chính người dùng
  shipped: null,                     // bảng giá ship kèm, chưa trộn
  taxLog: [],                        // các lần so hai tấm thực đơn
  liveRanges: {},                    // dải giá cộng đồng theo từng vùng từ Supabase
  lastScanRows: [],                  // các món vừa quét để chia sẻ giá 1 chạm
  tiktokReviews: [],                 // video TikTok review quán ăn / check-in / du lịch
  ttCat: "all",                      // bộ lọc danh mục TikTok đang chọn ở Nearby
  fbTips: [],                        // mẹo & lịch trình từ các nhóm Facebook du lịch
  fbCat: "all",                      // bộ lọc danh mục Facebook tips ở Nearby
  gmapsTopReviews: [],               // đánh giá thực tế từ Google Maps
  hotels: [],                        // khách sạn, homestay & resort tại các vùng
  vnExpanded: [],                    // địa điểm mở rộng toàn quốc (15+ tỉnh thành)
  _rk: { eat: "", map: "", me: "" },
};

async function loadLiveRanges(zoneId = S.zone) {
  if (!zoneId || !Cloud.ready()) return;
  try {
    const rows = await Cloud.pullRanges(zoneId);
    const map = {};
    for (const r of rows || []) {
      if (r?.dishId) map[r.dishId] = r;
    }
    S.liveRanges[zoneId] = map;
  } catch { /* im lặng khi ngoại tuyến hoặc chưa cấu hình */ }
}
function eatSig(filter = "") {
  const diets = Array.isArray(S.eatDiets) ? S.eatDiets.join(",") : "";
  return [
    Boolean($("#eatBody")?.children.length),
    S.zone, curLang(), activeCurrencyCode(),
    S.eatCat || "all", diets, String(filter || ""),
    String($("#eatSearch")?.value || ""),
    S.dishes.length, S.places.length,
  ].join("|");
}
function mapSig() {
  return [
    Boolean($("#mapBody")?.children.length),
    S.zone, curLang(), activeCurrencyCode(),
    S.exFilter, String(Boolean(S.showAll)), String(Boolean(S.me)),
    S.places.length, Object.keys(S.trips || {}).length,
    S.history.length, S.saved.size,
    Boolean(S.fares), Boolean(S.emergency), Boolean(S.socialInsights), Boolean(S.premium),
  ].join("|");
}
function meSig() {
  let pfIds = "";
  try { pfIds = (loadChecklist() || []).join(","); } catch { /* noop */ }
  return [
    Boolean($("#meBody")?.children.length),
    S.zone, curLang(), activeCurrencyCode(),
    Object.keys(Passport.loadStamps()).length,
    Bargain.areaPackStatus(S.zone)?.at || 0,
    Bargain.isInstallDismissed(),
    String(Boolean(S.me)), String(Boolean(S.watch)),
    String(S.notes), S.history.length, S.taxLog.length, S.saved.size,
    S.pf?.arrival || "", S.pf?.expiry || "", pfIds,
    Auth.statusOf(), Auth.user()?.id || "",
    JSON.stringify(Auth.mayChu() || null),
    Local.name() || "", S.sync.at, S.sync.sent, S.sync.err,
  ].join("|");
}
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;" }[c]));

/* ── hoạ tiết ─────────────────────────────────────────────── */
function sunStar(size, fill) {
  let d = "";
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2, w = 0.105;
    d += `M${50 + Math.cos(a - w) * 17} ${50 + Math.sin(a - w) * 17}`
       + `L${50 + Math.cos(a) * 45} ${50 + Math.sin(a) * 45}`
       + `L${50 + Math.cos(a + w) * 17} ${50 + Math.sin(a + w) * 17}Z`;
  }
  return `<svg viewBox="0 0 100 100" style="width:${size}px;height:${size}px" aria-hidden="true">
    <path d="${d}" fill="${fill}"/><circle cx="50" cy="50" r="13" fill="${fill}"/></svg>`;
}
/* Vòng ngắm. Bán kính phải xếp thành một thang RÕ RÀNG, lớn dần từ trong
   ra, và khung bốn góc phải BAO được vòng ngoài cùng.

   Bản trước: khung góc đặt ở 14..86, tức nửa cạnh 36, trong khi vòng vàng
   bán kính 38 — vòng thò ra ngoài khung ở bốn phía. Mắt đọc ra hai hình
   không ăn nhập, đúng cái "hai vòng tròn không cân đối".

   Thang mới:  tâm 6 · vòng trong 17 · vạch 22–27 · vòng vàng 34 ·
               chim bay 40 · khung góc 42 (nửa cạnh) · vòng mờ ngoài 47.
   Mọi thứ nằm gọn trong khung, khoảng cách giữa các lớp đều nhau hơn. */
const R_IN = 17, R_TICK_A = 22, R_TICK_B = 27, R_GOLD = 34, R_BIRD = 40, R_FRAME = 42, R_OUT = 47;

function reticleSVG() {
  let birds = "", ticks = "";
  for (let i = 0; i < 18; i++)
    birds += `<path d="M50 ${50 - R_BIRD} l3.4 4.6 -3.4 -1.1 -3.4 1.1z" fill="#E8A33D" opacity=".85" transform="rotate(${(i / 18) * 360} 50 50)"/>`;
  for (let i = 0; i < 48; i++) {
    const lg = i % 4 === 0;
    ticks += `<line x1="50" y1="${50 - R_TICK_B + (lg ? 0 : 1.6)}" x2="50" y2="${50 - R_TICK_A}"
      stroke="#EFEAD8" stroke-width="${lg ? 1 : 0.5}" opacity="${lg ? 0.8 : 0.4}"
      transform="rotate(${(i / 48) * 360} 50 50)"/>`;
  }
  // Khung góc: nét dài 10, bo tròn đầu, đặt đúng trên cạnh hình vuông
  // nửa cạnh R_FRAME nên nó ôm trọn vòng vàng lẫn vành chim.
  const corners = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => {
    const cx = 50 + (x ? R_FRAME : -R_FRAME), cy = 50 + (y ? R_FRAME : -R_FRAME);
    const sx = x ? -1 : 1, sy = y ? -1 : 1;
    return `<path d="M${cx} ${cy + 10 * sy} L${cx} ${cy} L${cx + 10 * sx} ${cy}"
      fill="none" stroke="#E8A33D" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
  }).join("");
  return `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet">
    <circle cx="50" cy="50" r="${R_OUT}" fill="none" stroke="#EFEAD8" stroke-width=".5" opacity=".3"/>
    <g class="ring-slow">${birds}</g>
    <circle cx="50" cy="50" r="${R_GOLD}" fill="none" stroke="#E8A33D" stroke-width=".7" opacity=".55"/>
    <g class="ring-rev">${ticks}</g>
    ${/* Vòng trắng trong đã bỏ: nó nằm ngay dưới vòng vàng nên hai đường
         tròn đè lên nhau, đọc ra thành một vệt đôi chứ không ra vòng ngắm.
         Giữ một vòng vàng làm mốc, tâm là ngôi sao. */""}
    <g transform="translate(50 50) scale(.14) translate(-50 -50)">${sunStar(0, "#EFEAD8").replace(/<\/?svg[^>]*>/g, "")}</g>
    ${corners}</svg>`;
}
const lanternSVG = `<svg viewBox="0 0 60 80" aria-hidden="true">
  <line x1="30" y1="0" x2="30" y2="12" stroke="#C9A227" stroke-width="1.5"/>
  <ellipse cx="30" cy="18" rx="13" ry="4" fill="#C9A227"/>
  <path d="M17 18 Q8 42 17 62 L43 62 Q52 42 43 18Z" fill="#E8A33D"/>
  <path d="M17 18 Q8 42 17 62" fill="none" stroke="#C0392B" stroke-width="1.2" opacity=".55"/>
  <path d="M30 18 V62M23 19 Q18 40 23 61M37 19 Q42 40 37 61" stroke="#C0392B" stroke-width=".8" opacity=".4" fill="none"/>
  <ellipse cx="30" cy="62" rx="13" ry="4" fill="#C9A227"/>
  <path d="M24 66 v9M30 66 v12M36 66 v9" stroke="#C0392B" stroke-width="1.2"/></svg>`;
/* Đường phân cách = đường diềm trên tang trống, không phải một nét kẻ. */
const GOLD = "#D9A227", SON = "#B0201A", THEN = "#0B2A4A", GIAY = "#FBF7EC", CHAM = "#3A6EA8";

/* Khung ảnh có lối lui. App ship không kèm ảnh — thả file vào
   assets/ là khung tự đầy. Thiếu ảnh thì hiện nền giấy dó có dấu
   nón lá, không bao giờ hiện icon ảnh vỡ. */
/* Thử .jpg trước rồi mới tới .png: model ảnh trả về định dạng nào là tuỳ
   model, và bắt cả bộ ảnh phải cùng một đuôi chỉ để chiều mã nguồn là
   cách nhanh nhất để một hôm nào đó cả loạt khung ảnh trống trơn. */
/* Ảnh đã thiếu thì NHỚ là thiếu. Không nhớ thì mỗi lần dựng lại markup —
   đổi tab, vẽ lại bản đồ, lọc danh sách — lại hỏi máy chủ đúng hai tệp
   không tồn tại; đo trong một phiên ngắn đã ra vài chục lượt 404 cho cùng
   một quán. Ngoài phố đó là pin và độ trễ thật, không phải chuyện nhỏ.
   Nhớ trong bộ nhớ thôi: thả ảnh vào assets/ rồi nạp lại là khung tự đầy. */
const PH_MISS = (window.__nlPhMiss ||= new Set());

const photo = (src, alt, ratio = "4/3") => {
  const gone = PH_MISS.has(src);
  return `<figure class="ph${gone ? " empty" : ""}" style="aspect-ratio:${ratio}">
     ${gone ? "" : `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async"
          data-src0="${esc(src)}"
          onerror="var o=this.dataset.src0;
            if(!this.dataset.alt2&&/\\.jpg$/.test(o)){
              this.dataset.alt2=1;this.src=o.replace(/\\.jpg$/,'.png');
            }else{window.__nlPhMiss.add(o);
              this.closest('.ph').classList.add('empty');this.remove()}">`}
     <figcaption>${esc(alt)}</figcaption>
   </figure>`;
};
/* Ảnh một cơ sở. Ưu tiên ảnh đã sinh, rồi mới tới file trong assets/.
   assets/places/*.jpg không được ship kèm app (xem assets/README.md) nên
   trên máy sạch chúng luôn 404 và mọi khung ảnh đều rỗng — đó là lý do
   lớp sinh ảnh tồn tại. Thiếu cả hai thì photo() lo phần nền giấy dó. */
/* Khung VUÔNG phải lấy bản thumb, không lấy bản 16/10.
   Bốn trong năm chỗ dùng ảnh cơ sở là ô vuông, nhỏ tới 54px ở mini-card.
   Nạp bản 1024×640 nặng 200KB vào đó là ba cái sai cùng lúc: tải thừa
   ~10 lần, giải mã 2,6 triệu điểm ảnh cho một ô 54px, và ảnh ngang bị
   object-fit cắt mất hai đầu. Bản thumb 256×256 nặng 20KB.            */
/* Ảnh thật theo mã quán. Dựng từ famous.json GỐC (kể cả mã gmaps-…, vốn bị lọc
   khỏi S.famous rồi dựng lại từ bản crawl không có ảnh). */
const photoOfId = (id) => (S.photoById && S.photoById.get(id)) || "";
const placePhoto = (p, ratio = "16/10") => {
  const gen = Img.iconOf(`place:${p.id}`);
  if (gen) {
    return `<figure class="ph" style="aspect-ratio:${ratio}">
         <img src="${esc(gen)}" alt="${esc(p.name)}" loading="lazy" decoding="async">
         <figcaption>${esc(p.name)}</figcaption>
       </figure>`;
  }
  /* Ảnh thật của quán (trường `photo` trong famous.json, lấy từ trang Google
     Maps của chính quán đó). Gắn nguồn ngay trên ảnh; nạp hỏng (offline, link
     hết hạn) thì tự rơi về tranh minh hoạ bên dưới thay vì để khung vỡ. */
  const real = p.photo || photoOfId(p.id);
  if (real) {
    const loai0 = ["cafe", "street", "restaurant"].includes(p.tier) ? p.tier : "restaurant";
    const sq = String(ratio).replace(/\s/g, "") === "1/1";
    return `<figure class="ph" style="aspect-ratio:${ratio}">
      <img src="${esc(real)}" alt="${esc(p.name)}" loading="lazy" decoding="async" referrerpolicy="no-referrer"
        onerror="this.onerror=null;this.src='assets/illus/quan-${loai0}.jpg';this.closest('.ph').classList.add('minhhoa')">
      ${sq ? "" : `<figcaption>${esc(p.name)}</figcaption>`}
    </figure>`;
  }
  /* Quán thật OSM KHÔNG có ảnh chụp, và ảnh sinh ra mang tên một quán có thật
     là bịa. Nên dùng TRANH MINH HOẠ theo LOẠI quán (cà phê / hàng rong / nhà
     hàng), ghi rõ ngay trên ảnh rằng đó không phải ảnh của quán này. Bản trước
     gọi assets/places/<id>.jpg — tệp đã gỡ — nên mỗi thẻ là một request 404
     rồi rơi về khung giấy trống có chiếc nón. */
  const loai = ["cafe", "street", "restaurant"].includes(p.tier) ? p.tier : "restaurant";
  return `<figure class="ph minhhoa" style="aspect-ratio:${ratio}">
      <img src="assets/illus/quan-${loai}.jpg" alt="" loading="lazy" decoding="async">
    </figure>`;
};
const wave = (kind = "batTrang", c = CHAM) =>
  `<div class="frieze" style="background-image:${dataURI(FRIEZE[kind](c))}" aria-hidden="true"></div>`;
const tickIcon = `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1.5 8 Q6 1 10.5 8" fill="none"/><path d="M1.5 8 h9"/></svg>`;

/* Bộ icon cho tab Nearby. Vẽ tay bằng SVG — không dùng emoji, và mỗi
   nhãn trạng thái luôn đi kèm chữ, không bao giờ chỉ dựa vào màu. */
const I = {
  pagoda: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M12 2 2.5 7.5h19Z"/><path d="M4.5 7.5v2.5M19.5 7.5v2.5"/>
    <path d="M12 10 4 14.5h16Z"/><path d="M6 14.5V21h12v-6.5"/><path d="M10.5 21v-4h3v4"/></svg>`,
  shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M12 2.5 4.5 5.5v6c0 4.6 3.2 8.6 7.5 10 4.3-1.4 7.5-5.4 7.5-10v-6Z"/>
    <path d="m8.8 11.8 2.3 2.3 4.1-4.4"/></svg>`,
  pinSm: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M12 21s7-5.7 7-11a7 7 0 1 0-14 0c0 5.3 7 11 7 11Z"/><circle cx="12" cy="10" r="2.4"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7"/></svg>`,
  trendUp: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M3 17 10 10l4 4 7-7"/><path d="M15 7h6v6"/></svg>`,
  alert: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M12 3.5 1.8 20.5h20.4Z"/><path d="M12 9.5v5M12 17.6v.1"/></svg>`,
  question: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M9 9a3 3 0 1 1 4.2 2.8c-.8.4-1.2 1-1.2 1.9v.6"/><path d="M12 17.8v.1"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9"/><path d="M12 7v5.4l3.4 2"/></svg>`,
  spark: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2c.6 5 2.4 7.4 8 8-5.6.6-7.4 3-8 8-.6-5-2.4-7.4-8-8 5.6-.6 7.4-3 8-8Z"/></svg>`,
  chevron: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>`,
  crosshair: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/>
    <path d="M12 1.5v3.5M12 19v3.5M1.5 12h3.5M19 12h3.5"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"
    stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`,
  minus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"
    stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>`,
  external: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M14 4h6v6"/><path d="M20 4 11 13"/>
    <path d="M18 14.5V19a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 19V8a1.5 1.5 0 0 1 1.5-1.5H10"/></svg>`,
  back: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M19 12H5"/><path d="m11 18-6-6 6-6"/></svg>`,
  share: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M12 15V3"/><path d="m7.5 7.5 4.5-4.5 4.5 4.5"/>
    <path d="M4.5 13v6.5a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5V13"/></svg>`,
  bookmark: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M6.5 3.5h11a1 1 0 0 1 1 1V21l-6.5-4.2L5.5 21V4.5a1 1 0 0 1 1-1Z"/></svg>`,
  bowl: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M3 11h18a9 9 0 0 1-18 0Z"/><path d="M7 8c0-1.4 1.2-1.4 1.2-2.8M12 7.6c0-1.4 1.2-1.4 1.2-2.8"/>
    <path d="M15.5 10.4 21 5"/></svg>`,
  coins: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <ellipse cx="12" cy="6.5" rx="7.5" ry="3.2"/>
    <path d="M4.5 6.5v4c0 1.8 3.4 3.2 7.5 3.2s7.5-1.4 7.5-3.2v-4"/>
    <path d="M4.5 10.5v4c0 1.8 3.4 3.2 7.5 3.2s7.5-1.4 7.5-3.2v-4"/></svg>`,
  bell: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M18 8.5a6 6 0 1 0-12 0c0 6-2.2 7.5-2.2 7.5h16.4S18 14.5 18 8.5Z"/>
    <path d="M13.7 19.5a2 2 0 0 1-3.4 0"/></svg>`,
  play: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M8 5.2a1 1 0 0 1 1.5-.87l9 6.8a1 1 0 0 1 0 1.74l-9 6.8A1 1 0 0 1 8 18.8Z"/></svg>`,
  pause: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <rect x="6.5" y="5" width="4" height="14" rx="1.3"/>
    <rect x="13.5" y="5" width="4" height="14" rx="1.3"/></svg>`,
  headphones: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M4 14v-2a8 8 0 0 1 16 0v2"/>
    <path d="M4 14h2.5a1 1 0 0 1 1 1v3.5a1 1 0 0 1-1 1H5.5A1.5 1.5 0 0 1 4 18Z"/>
    <path d="M20 14h-2.5a1 1 0 0 0-1 1v3.5a1 1 0 0 0 1 1h1a1.5 1.5 0 0 0 1.5-1.5Z"/></svg>`,
  pencil: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17v3Z"/><path d="M14.5 6.5l3 3"/></svg>`,
  refresh: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 5v6h-6"/></svg>`,
  sliders: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
    stroke-linecap="round" aria-hidden="true">
    <path d="M3 7h11M18 7h3M3 17h4M11 17h10"/>
    <circle cx="16" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/></svg>`,
  navigate: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M21 3 3 10.5l8 2.5 2.5 8Z"/></svg>`,
  coffee: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M3.5 9h13v5.5a4 4 0 0 1-4 4h-5a4 4 0 0 1-4-4Z"/>
    <path d="M16.5 10.5h1.8a2.6 2.6 0 0 1 0 5.2h-1.8"/>
    <path d="M7 5.6c0-1 .9-1 .9-2M11 5.2c0-1 .9-1 .9-2"/></svg>`,
  alertDot: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <circle cx="12" cy="12" r="10"/>
    <path d="M12 6.5v6.5M12 16.6v.1" stroke="#FBEDE9" stroke-width="2.4" stroke-linecap="round"/></svg>`,
  mapPinUnknown: (c) => `<svg viewBox="0 0 24 32" aria-hidden="true">
    <path d="M12 0C5.4 0 0 5.4 0 12c0 8.4 12 20 12 20s12-11.6 12-20C24 5.4 18.6 0 12 0Z" fill="${c}"/>
    <path d="M9.2 9.4a3 3 0 1 1 4.2 2.8c-.8.4-1.3 1-1.3 1.9v.5" fill="none" stroke="#fff"
      stroke-width="2.2" stroke-linecap="round"/>
    <path d="M12 18.4v.1" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>`,
  mapPin: (c) => `<svg viewBox="0 0 24 32" aria-hidden="true">
    <path d="M12 0C5.4 0 0 5.4 0 12c0 8.4 12 20 12 20s12-11.6 12-20C24 5.4 18.6 0 12 0Z" fill="${c}"/>
    <path d="m6.6 12.4 3.6 3.6 7.2-7.6" fill="none" stroke="#fff" stroke-width="2.6"
      stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  mapPinAlert: (c) => `<svg viewBox="0 0 24 32" aria-hidden="true">
    <path d="M12 0C5.4 0 0 5.4 0 12c0 8.4 12 20 12 20s12-11.6 12-20C24 5.4 18.6 0 12 0Z" fill="${c}"/>
    <path d="M12 5.5v8M12 17.2v.1" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>`,
  /* Ghim must-see: cùng dáng giọt nước với ghim giá nhưng màu vàng đồng và
     ruột là ngôi sao. Cùng dáng thì mắt biết cả hai đều là "một địa điểm";
     khác màu và khác ruột thì biết chúng trả lời hai câu hỏi khác nhau. */
  mapPinStar: (c) => `<svg viewBox="0 0 24 32" aria-hidden="true">
    <path d="M12 0C5.4 0 0 5.4 0 12c0 8.4 12 20 12 20s12-11.6 12-20C24 5.4 18.6 0 12 0Z" fill="${c}"/>
    <path d="m12 5.2 2.06 4.3 4.64.63-3.38 3.3.83 4.67L12 15.9l-4.15 2.2.83-4.67-3.38-3.3 4.64-.63Z"
      fill="#fff"/></svg>`,
  starSm: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="m12 2.6 2.9 6.05 6.5.88-4.73 4.62L17.8 21 12 17.9 6.2 21l1.13-6.85L2.6 9.53l6.5-.88Z"/></svg>`,
  /* Ký hiệu nền tảng: vẽ theo DÁNG chung của từng loại app, không sao lại
     logo. Ở 16px cái mắt cần nhận ra "đây là video" hay "đây là bản đồ",
     và dán logo thật của bên khác vào một app phát hành công khai là kéo
     theo cả một chương điều khoản nhãn hiệu mà tính năng này không cần. */
  vplay: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <rect x="2.5" y="5" width="19" height="14" rx="4"/>
    <path d="M10.5 9.3v5.4l4.6-2.7Z" fill="currentColor" stroke="none"/></svg>`,
  note: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M10 18V5.5l8-2V15"/><circle cx="7.5" cy="18" r="2.6"/><circle cx="15.5" cy="15" r="2.6"/></svg>`,
  speech: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M4 5.5h16a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-8L7 21v-4.5H4A1.5 1.5 0 0 1 2.5 15V7A1.5 1.5 0 0 1 4 5.5Z"/></svg>`,
  camera: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/>
    <circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none"/></svg>`,
  hash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"
    stroke-linecap="round" aria-hidden="true">
    <path d="M9 3.5 7 20.5M17 3.5l-2 17M3.5 8.5h17M3 15.5h17"/></svg>`,
  globe: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9"/><path d="M3 12h18"/>
    <path d="M12 3c2.6 2.6 4 5.6 4 9s-1.4 6.4-4 9c-2.6-2.6-4-5.6-4-9s1.4-6.4 4-9Z"/></svg>`,
  route: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="5.5" r="2.5"/>
    <path d="M8 18.5h6.5a4 4 0 0 0 0-8H9a4 4 0 0 1 0-8h7"/></svg>`,
  bus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <rect x="4" y="3.5" width="16" height="13" rx="2.5"/><path d="M4 10h16"/>
    <path d="M7 16.5v2M17 16.5v2"/><path d="M7.5 13.3v.1M16.5 13.3v.1"/></svg>`,
  ticket: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M3 8.5V6a1.5 1.5 0 0 1 1.5-1.5h15A1.5 1.5 0 0 1 21 6v2.5a3.5 3.5 0 0 0 0 7V18a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18v-2.5a3.5 3.5 0 0 0 0-7Z"/>
    <path d="M14 5v2M14 11v2M14 17v2"/></svg>`,
};
const spkIcon = `<svg viewBox="0 0 20 20"><path d="M4 8v4h3l4 3V5L7 8H4Z"/><path d="M14 7a4 4 0 0 1 0 6"/></svg>`;

/* ── tiện ích ─────────────────────────────────────────────── */
let toastT;
function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("on");
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2600);
}
const NOZONE = { name: "—", updated: "—", items: {}, center: [0, 0] };
// Không bao giờ trả undefined: giao diện dựng xong trước khi dữ liệu nạp,
// và một cú chạm sớm vào nút quét từng làm sập cả app.
const zone = () => S.prices[S.zone] || Object.values(S.prices)[0] || NOZONE;
/* Tên vùng viết cho người đọc tiếng Anh. Bản trước ghi cứng "Hoi An · Old Town"
   ở tab Nearby, nên đổi vùng sang Hà Nội mà tiêu đề vẫn nói Hội An. */
const zoneEn = () => zone().en || zone().name || "";
const stat = (id) => zone()?.items?.[id];
const dishById = (id) => S.dishes.find((d) => d.id === id);

function say(text) {
  if (!("speechSynthesis" in window)) return toast(T("Speech not available on this device"));
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "vi-VN"; u.rate = 0.85;
  const v = speechSynthesis.getVoices().find((x) => x.lang?.startsWith("vi"));
  if (v) u.voice = v;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
  if (!v) toast(T("No Vietnamese voice installed — showing text only"));
}

/* ── nhật ký ──────────────────────────────────────────────── */
/* Mặt tiền ĐỒNG BỘ đặt trên history.js — thứ bên dưới là IndexedDB và
   bất đồng bộ. Ba màn hình (Journal, You, xuất dữ liệu) đều đọc nhật ký
   ngay giữa lúc dựng HTML; bắt chúng await là phải viết lại cả ba thành
   bất đồng bộ, và mỗi lần vẽ lại là một lượt đi hỏi đĩa.

   Nên bản ghi được giữ thêm một bản trong bộ nhớ, nạp một lần lúc khởi
   động. Ghi thì ghi vào CẢ HAI: mảng nhớ để màn hình thấy ngay, và
   IndexedDB để lần mở sau còn. Mảng nhớ không phải nguồn sự thật — nó là
   bản sao đọc nhanh, và boot() luôn dựng lại nó từ đĩa. */
const journal = {
  all: () => S.history,
  add(e) {
    const { kind, ...rest } = e;
    // `kind` của nhật ký cũ là CHẾ ĐỘ quét (menu/cash/bill/dish). Trong
    // history.js, `kind` là loại hoạt động — nên chế độ đổi tên thành
    // `mode` để hai khái niệm không giẫm lên nhau.
    const row = { ts: Date.now(), mode: kind, ...rest };
    S.history.unshift(row);
    History.add("scan", row).then(scheduleSync);
  },
  clear() { S.history = []; History.clear(); },
};

/* ── đồng bộ lịch sử lên máy chủ ──────────────────────────────
   BA ĐIỀU KIỆN, thiếu một là không gửi gì cả:
     · có cấu hình máy chủ (Auth.isConfigured),
     · người dùng ĐÃ đăng nhập (Auth.signedIn),
     · và đang có mạng.
   Chưa đăng nhập thì lịch sử nằm yên trên máy. Đây không phải chi tiết
   kỹ thuật mà là lời hứa: app ghi lại việc bạn đi đâu ăn gì, và nó chỉ
   rời khỏi máy khi bạn đã tự nói "đây là tài khoản của tôi".

   Gửi theo LÔ và có gián đoạn: quét mười món trong một bữa sinh mười bản
   ghi trong vài giây, và mười request qua 3G vỉa hè là mười lần chờ. Gom
   3 giây rồi gửi một lượt. */
let syncTimer = null;

export function scheduleSync(delay = 3000) {
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => { syncData().catch(() => {}); }, delay);
}

export function canSync() {
  return Auth.isConfigured() && Auth.signedIn() && navigator.onLine !== false;
}

export async function syncData({ quiet: silent = true } = {}) {
  if (!canSync() || S.sync.busy) return S.sync;
  S.sync.busy = true;
  try {
    const rows = await History.unsynced(200);
    if (rows.length) {
      await Cloud.pushActivity(rows);
      /* Đánh dấu SAU khi máy chủ đã nhận. Đánh dấu trước rồi gửi hỏng là
         mất hẳn — bản ghi vẫn nằm đó nhưng không lần đẩy nào tìm tới nó
         nữa, và không ai biết. */
      await History.markSynced(rows.map((r) => r.rid));
      S.sync.sent = rows.length;
    } else {
      S.sync.sent = 0;
    }
    S.sync.at = Date.now();
    S.sync.err = "";
    // Còn tồn thì đi tiếp — 200 bản một lô, một chuyến đi dài có thể
    // đọng lại vài nghìn bản sau nhiều ngày không đăng nhập.
    if (rows.length === 200) scheduleSync(1200);
  } catch (e) {
    S.sync.err = e.message || "sync failed";
    if (!silent) toast(S.sync.err);
  } finally {
    S.sync.busy = false;
  }
  return S.sync;
}

/** Kéo lịch sử từ máy chủ về máy này. Dùng khi đăng nhập trên máy MỚI:
 *  không có bước này thì "đăng nhập để giữ lịch sử" chỉ đúng một chiều. */
export async function pullHistory() {
  if (!canSync()) return 0;
  const rows = await Cloud.pullActivity({ limit: 1000 });
  const added = await History.importRemote(rows).catch(() => 0);
  S.history = await History.list({ kind: "scan", limit: 2000 }).catch(() => S.history);
  S.taxLog = await History.list({ kind: "tax", limit: 500 }).catch(() => S.taxLog);
  return added;
}

/* ── camera ───────────────────────────────────────────────── */
function showCamFallback(msg) {
  $("#camFallback").style.display = "grid";
  $("#camFallback p").innerHTML = msg;
}
/** Không bao giờ await hàm này trong luồng khởi động — hộp thoại xin quyền
 *  có thể treo vô hạn và chặn mọi thứ phía sau. */
function startCam() {
  if (S.stream || S.camTried) return;
  S.camTried = true;
  if (!navigator.mediaDevices?.getUserMedia || !window.isSecureContext) {
    return showCamFallback(`<strong>${esc(T("Camera needs HTTPS."))}</strong><br>Open this page over https or on localhost, or use <em>${esc(T("Enter prices by hand"))}</em>.`);
  }
  // nếu người dùng không trả lời hộp thoại quyền, vẫn phải cho họ lối đi tiếp
  const nudge = setTimeout(() => showCamFallback(
    `<strong>${esc(T("Waiting for camera permission."))}</strong><br>Allow it in the address bar, or use <em>${esc(T("Enter prices by hand"))}</em> below.`), 4000);

  const fail = (msg) => {
    clearTimeout(nudge);
    S.camTried = false;                       // cho phép thử lại
    // showCamFallback đã tự đặt display:grid — gán lại "" ở đây sẽ xoá nó
    // và thông báo vừa dựng lại biến mất ngay.
    showCamFallback(`${msg}<br>Use <em>${esc(T("Enter prices by hand"))}</em>, or tap to retry.`);
    const fb = $("#camFallback");
    fb.onclick = () => { fb.onclick = null; startCam(); };
  };

  navigator.mediaDevices.getUserMedia({
    video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 } }, audio: false,
  }).then(async (st) => {
    clearTimeout(nudge);
    S.stream = st;
    const v = $("#cam");
    v.srcObject = st;

    /* PHẢI gọi play() và PHẢI đợi nó.
       Bản trước chỉ gán srcObject rồi thôi, tin vào thuộc tính autoplay.
       Trên Android, autoplay bị chặn khi thẻ đang ở nền hoặc khi trước đó
       trang từng bị chặn phát tự động — lúc đó video đứng im, không ném
       lỗi, không có sự kiện nào. Mà `nudge` vừa bị huỷ ở dòng trên, nên
       người dùng nhìn một mảng xám trống và KHÔNG có một chữ nào giải
       thích. Đúng lỗi đang gặp. */
    try {
      await v.play();
    } catch (e) {
      return fail(`<strong>${esc(T("Camera blocked from playing"))}</strong> (${esc(e.name)}).`);
    }

    /* Chó canh: play() trả về thành công vẫn chưa nghĩa là có khung hình.
       videoWidth còn 0 sau 3,5 giây nghĩa là luồng rỗng — máy ảnh đang bị
       ứng dụng khác giữ, hoặc trình duyệt cấp một luồng câm. Thà nói ra
       còn hơn để người dùng chĩa máy vào thực đơn và chờ mãi. */
    clearTimeout(S._camWatch);
    S._camWatch = setTimeout(() => {
      if (!v.videoWidth) {
        fail(`<strong>${esc(T("Camera gave no picture."))}</strong> Another app may be holding it — close other camera apps and tap to retry.`);
      }
    }, 3500);

    v.addEventListener("loadedmetadata", () => {
      clearTimeout(S._camWatch);
      $("#camFallback").style.display = "none";
    }, { once: true });
  }).catch((e) => {
    // Tên lỗi là thứ nói đúng nguyên nhân: NotAllowedError là bị từ chối
    // quyền, NotFoundError là máy không có camera, NotReadableError là
    // camera đang bị chiếm. Gộp hết thành "unavailable" là vứt đi manh mối.
    const why = {
      NotAllowedError: T("Permission denied. Tap the lock icon next to the address bar → Permissions → Camera → Allow."),
      NotFoundError: T("This device reports no camera."),
      NotReadableError: T("The camera is busy — another app is using it."),
      OverconstrainedError: T("No camera matches the requested settings."),
      SecurityError: T("Blocked by the browser's security settings."),
    }[e.name] || esc(e.message || "");
    console.warn("camera:", e.name, e.message);
    fail(`<strong>${esc(T("Camera unavailable"))}</strong>${why}`);
  });
}

/* Chẩn đoán dán vào console khi camera vẫn không lên. In ra đủ thứ cần
   để biết hỏng ở đâu mà không phải đoán. */
window.__nlCam = async () => {
  const v = document.querySelector("#cam");
  const r = v?.getBoundingClientRect();
  let perm = "?";
  try { perm = (await navigator.permissions.query({ name: "camera" })).state; } catch { perm = "không hỏi được"; }
  let cams = [];
  try { cams = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput"); } catch { /* chưa có quyền */ }
  return {
    secureContext: window.isSecureContext,
    hasGetUserMedia: !!navigator.mediaDevices?.getUserMedia,
    permission: perm,
    cameras: cams.length,
    hasStream: !!S.stream,
    tracks: S.stream ? S.stream.getVideoTracks().map((t) => `${t.label || "?"}:${t.readyState}`) : [],
    paused: v?.paused, readyState: v?.readyState,
    videoSize: v ? `${v.videoWidth}x${v.videoHeight}` : "no element",
    cssSize: r ? `${Math.round(r.width)}x${Math.round(r.height)}` : "-",
    fallbackShown: getComputedStyle(document.querySelector("#camFallback")).display,
  };
};
/* `colour:true` bỏ bước xám hoá. Nhận diện món dựa vào MÀU nhiều hơn bất
   cứ dấu hiệu nào khác — nghệ vàng của cơm gà, xanh của rau sống, nâu của
   nước dùng. Đưa ảnh xám cho model thị giác là vứt đi phần lớn thông tin
   rồi trách nó đoán sai. Ngược lại OCR menu thì xám hoá lại giúp. */
function grabFrame({ colour = false } = {}) {
  const v = $("#cam"), c = $("#shot");
  if (!v.videoWidth) return null;
  const W = Math.min(v.videoWidth, 1600), sc = W / v.videoWidth;
  c.width = W; c.height = Math.round(v.videoHeight * sc);
  const g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(v, 0, 0, c.width, c.height);
  if (colour) return c;
  // xám hoá + tăng tương phản — giúp OCR trên menu loá đèn
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    let y = 0.299 * d[i] + 0.587 * d[i+1] + 0.114 * d[i+2];
    y = Math.max(0, Math.min(255, (y - 128) * 1.45 + 128));
    d[i] = d[i+1] = d[i+2] = y;
  }
  g.putImageData(im, 0, 0);
  return c;
}

/* Nạp máy đọc chữ trong nền, KHÔNG hiện lớp che "đang bận".
   ocr() cũng tạo worker nếu chưa có, nên hàm này chỉ là kéo trước cho
   xong sớm; nó phải im lặng, vì người dùng chưa yêu cầu gì cả. */
async function warmOCR() {
  if (S.worker || typeof Tesseract === "undefined") return;
  S.worker = await Tesseract.createWorker(["vie", "eng"], 1);
}

/* ── OCR ──────────────────────────────────────────────────── */
async function ocr(canvas) {
  const busy = $("#busy"), txt = $("#busyTxt"), pct = $("#busyPct");
  busy.classList.add("on");
  try {
    if (!S.worker) {
      txt.textContent = "Loading Vietnamese text engine…";
      pct.textContent = "first run only, ~5 MB";
      S.worker = await Tesseract.createWorker(["vie", "eng"], 1, {
        logger: (m) => {
          if (m.status === "recognizing text") {
            txt.textContent = "Reading the text…";
            pct.textContent = Math.round((m.progress || 0) * 100) + "%";
          } else if (m.progress != null) {
            pct.textContent = Math.round(m.progress * 100) + "%";
          }
        },
      });
      S.ocrReady = true;
    }
    txt.textContent = "Reading the text…";
    const { data } = await S.worker.recognize(canvas);
    return { text: data.text || "", conf: data.confidence ?? null };
  } catch (e) {
    console.error(e);
    toast(T("Could not read that — try again or enter by hand"));
    return { text: "", conf: null };
  } finally {
    busy.classList.remove("on");
  }
}

/* ── phán quyết + hiển thị ────────────────────────────────── */
function setEdge(level) {
  const e = $("#edge");
  if (!level) e.removeAttribute("data-level"); else e.setAttribute("data-level", level);
  if (level && navigator.vibrate) navigator.vibrate(level === "high" ? [40,60,40,60,40] : level === "warn" ? [40,60,40] : [30]);
}
function openSheet(html) {
  $("#sheetBody").innerHTML = html; $("#sheet").classList.add("open");
  /* Về ĐẦU thẻ mỗi lần mở. Chỉ thay nội dung thì vị trí cuộn của thẻ trước còn
     nguyên: bấm Chùa Cầu sau khi vừa cuộn hết một thẻ quán là thẻ mới mở ra
     ngay ở đáy, người dùng tưởng bị kéo xuống. */
  $("#sheetBody").scrollTop = 0;
}
function closeSheet() { $("#sheet").classList.remove("open"); setEdge(null); }

function rowHTML(r) {
  const v = r.v;
  /* Nhãn nguồn đi NGAY SAU khoảng giá, không phải trong một dòng riêng ở
     đáy thẻ. Người đọc phải thấy "40–50k" và "estimate" trong cùng một
     cái liếc mắt — tách ra là để lời khẳng định đi một mình. */
  /* Dòng tra từ menuref cũng phải mang nhãn nguồn. Bỏ trống ở đây là để
     một dải giá đi một mình đúng chỗ người đọc dễ tin nó nhất. */
  const src = Trust.badge(provOfRow(r));
  /* Dòng bị bỏ phán quyết vì tự khai phân khúc khác KHÔNG được hiện
     "Not enough data". Dữ liệu có đủ; điều app từ chối làm là đem dải giá
     vỉa hè áp lên một suất nhà hàng. Nói đúng lý do, vì "thiếu dữ liệu" ở
     đây là một câu app tự nói sai về chính mình. */
  /* Dòng không khớp món nào KHÔNG được ghi "Not enough data" nữa: khối
     monLaHTML bên dưới đang nói mặt bằng của loại món ấy, nên hai chỗ trên
     cùng một tấm thẻ sẽ mâu thuẫn nhau. "Ngoài danh mục" đúng hơn, và nó
     dẫn mắt xuống đúng khối trả lời. */
  const note = r.pk
    ? `${T("this line says")} ${curLang() === "vi" ? r.pk.vi : r.pk.en} · ${
        T("street range does not apply")}`
    : v.level === "unknown"
      ? (r.st ? T(v.label === "Estimate only" || v.label === "Too few readings" ? v.label : "Not enough data")
              : T("Not in our catalogue — see below"))
      : `${T("typical")} ${fmtVND(r.st.p25)}–${fmtVND(r.st.p75)}${src ? ` · ${src}` : ""}`;
  const badge = r.pk ? "own segment"
    : v.level === "ok" ? "fair"
    : v.level === "warn" ? "above 75%"
    : v.level === "high" ? (v.pct != null ? `+${v.pct}%` : "high") : "unknown";
  return `<button class="row" data-dish="${esc(r.id || "")}">
    <span class="dot" data-l="${v.level}"></span>
    <span><span class="nm">${esc(r.label)}</span><span class="note">${esc(note)}</span></span>
    <span class="amt" data-l="${v.level}">${money(r.price)}<small>${esc(badge)}</small></span>
  </button>`;
}

/* Số mẫu khảo sát NGƯỜI DÙNG đã tự ghi, giữ đồng bộ trong bộ nhớ.
   Nguồn thật nằm trong IndexedDB và đọc nó là bất đồng bộ, nhưng mọi chỗ
   dựng HTML ở đây đều đồng bộ. Nạp một lần lúc khởi động rồi cập nhật sau
   mỗi lần ghi — thà một con số trễ vài giây còn hơn biến mọi hàm vẽ thành
   async chỉ để đọc một cái đếm. */
let TALLY = {};
export function refreshTally() {
  return Survey.tally().then((t) => { TALLY = t || {}; }).catch(() => {});
}
const surveyedCount = (dishId, z = S.zone) => TALLY[`${z}|${dishId}`] || 0;

/* Phán quyết của từng CƠ SỞ, suy ra từ lượt quét thật. Cùng lý do với
   TALLY ở trên: nguồn thật nằm trong IndexedDB và đọc nó là bất đồng bộ,
   còn mọi hàm dựng giao diện ở đây đều đồng bộ. Nạp một lần lúc khởi động
   rồi cập nhật sau mỗi lần ghi.

   Trước bản này, nhãn "Đúng Giá" đọc thẳng `p.fair` trong places.json —
   61 nhãn gán tay dựa trên 1.863 lượt quét chưa từng xảy ra. Xem coso.js. */
let COSO = {};
let COSO_QS = {};
export function refreshCoSo() {
  return Survey.theoCoSo()
    .then((tc) => {
      COSO_QS = tc || {};
      const dai = {};
      for (const [z, zz] of Object.entries(S.prices || {})) dai[z] = zz.items || {};
      COSO = CoSo.danhGiaTatCa(S.places || [], COSO_QS, dai);
    })
    .catch(() => {});
}
/** Trung vị giá ĐÃ QUÉT của một món tại một cơ sở, null nếu chưa quét. */
function daQuetTai(placeId, dishId) {
  const g = (COSO_QS[placeId] || []).filter((q) => q.dishId === dishId)
    .map((q) => q.price).sort((a, b) => a - b);
  return g.length ? { gia: bachPhanVi(g, 0.5), n: g.length } : null;
}
/** Không bao giờ trả undefined: chỗ gọi được phép đọc .muc và .n thẳng. */
const dgOf = (p) => COSO[p?.id] || { muc: null, n: 0, soSoSanh: 0, trong: 0, ngoai: 0 };

/** Nguồn gốc dải giá của một món ở vùng đang mở. */
const provOf = (dishId) => Trust.provenance(stat(dishId), surveyedCount(dishId), zone().updated);

/* Nguồn gốc của MỘT DÒNG kết quả quét, không phải của một mã món.

   Dòng tra từ menuref không có mã món trong danh mục 77 món, nên provOf(null)
   trả về bậc "none" — và câu tổng kết đầu tấm thẻ đếm thiếu: quét bốn dòng,
   cả bốn đều có dải giá, mà nó nói "compared against estimated ranges for 2
   dishes". Một câu app tự nói sai về chính việc nó vừa làm.

   Dải của dòng ấy nằm sẵn ở r.st. Số mẫu người dùng tự ghi thì bằng 0: TALLY
   đánh theo mã món, mà dòng này không có mã món nào cả. */
const provOfRow = (r) => (r.id ? provOf(r.id)
  : Trust.provenance(r.st || null, 0, zone().updated));

/* Khối "vì sao lại nói thế". Mặc định ĐÓNG.
   Người đang đứng trước quầy cần câu trả lời, không cần bài giảng về
   phương pháp; nhưng người đã bị một phán quyết làm cho ngờ vực thì phải
   tìm được đường đi tới tận nguồn mà không cần rời màn hình. <details>
   làm đúng cả hai việc đó và không tốn một dòng JavaScript nào. */
function whyHTML(dishId) {
  const pv = provOf(dishId);
  const st = stat(dishId);
  return `<details class="why">
    <summary><span class="wdot" data-l="${esc(pv.level)}"></span>
      ${esc(T("Why Nón Lá says this"))}<span class="wtag">${esc(pv.short)}</span></summary>
    <p class="wtitle">${esc(pv.title)}</p>
    <p>${esc(pv.line)}</p>
    ${st ? `<dl class="wgrid">
      <div><dt>${esc(T("Cheap end"))}</dt><dd>${fmtVND(st.p25)}</dd></div>
      <div><dt>${esc(T("Middle"))}</dt><dd>${fmtVND(st.p50)}</dd></div>
      <div><dt>${esc(T("Dear end"))}</dt><dd>${fmtVND(st.p75)}</dd></div>
      <div><dt>${esc(T("Called high above"))}</dt><dd>${fmtVND(st.p95)}</dd></div>
    </dl>
    ` : ""}
    <button class="btn sec" data-act="surveyOpen">${esc(T("Record what you paid"))}</button>
  </details>`;
}

function judgeRows(pairs) {
  return pairs.map(({ name, price }) => {
    /* Bảng tra menu được hỏi TRƯỚC danh mục, và chỉ trả lời khi gần như
       trúng đúng tên. Lý do nằm ở menuref.js: khớp mờ của match.js đủ lỏng
       để kéo "Ốc hương rang muối" về ốc hút rồi phán quyết bằng dải giá của
       một món rẻ bằng nửa. Món trong danh mục thì không mất gì — chúng
       không có mặt trong bảng tra. */
    const ref = MenuRef.lookup(S.menuRef, S.zone, name);
    if (ref) {
      const st = MenuRef.bandOf(ref, S.menuRefAt);
      return { id: null, ref, label: ref.name, price, st, v: verdict(price, st) };
    }
    const m = matchDish(name, S.dishes);
    const id = m?.dish.id || null;
    const st = id ? stat(id) : null;
    return boPhanQuyetKhacPhanKhuc(
      { id, label: m ? m.dish.vi : name, name, price, st, v: verdict(price, st) });
  });
}

/* Dòng menu TỰ KHAI nó thuộc phân khúc khác thì bỏ phán quyết bất lợi.

   Đo trên 187 tên món thật: sau khi siết match.js còn 18 ca app kêu oan
   người bán, và 11 ca trong đó có một cụm như "phiên bản fine dining",
   "phần nhà hàng", "nguyên con", "thủ công" ngay trong chữ của chính dòng
   ấy. Khớp món ở đó ĐÚNG — "Phở bò phiên bản fine dining" thật sự là phở
   bò. Sai là đem 500.000₫ của một suất nhà hàng so với dải giá vỉa hè rồi
   phán "high".

   Chỉ bỏ phán quyết BẤT LỢI. Dòng nào tự khai phân khúc khác mà giá vẫn
   nằm trong dải thì câu "trong khoảng thường gặp" không hại ai và vẫn có
   ích. Bỏ cả hai chiều là bỏ luôn những ca app trả lời được. */
function boPhanQuyetKhacPhanKhuc(r) {
  if (!r.st || r.v.level === "ok" || r.v.level === "unknown") return r;
  const pk = MonLa.phanKhuc(r.name || r.label);
  if (!pk) return r;
  return { ...r, pk, v: { level: "unknown", label: "Different segment", pct: null } };
}

/* Cảnh báo bẫy đơn vị. Mô tả ĐƠN VỊ, không quy kết người bán: bán hải sản
   theo lạng là cách bán bình thường, vấn đề nằm ở chỗ khách không đọc được
   đơn vị chứ không nằm ở động cơ của quán. */
/* Ba khối dưới đây là phần THÊM VÀO. Chúng nằm chung một template với phán
   quyết giá — thứ người dùng đang đứng trước quầy hàng cần đọc. Một lỗi
   trong phần thêm mà làm hỏng cả tấm thẻ là đánh đổi tệ nhất có thể, nên
   mỗi khối tự nuốt lỗi của mình và biến mất thay vì kéo theo phần còn lại. */
const anToan = (fn) => (...a) => { try { return fn(...a); } catch { return ""; } };

/* MỘT DÒNG, không phải một khối cho mỗi bẫy.
   Bản trước in ra một hộp cảnh báo cho từng dòng dính bẫy cộng một hộp nữa
   cho từng khoản phụ thu — một tấm thực đơn hải sản đủ đẩy bốn hộp màu cam
   chen trên màn hình và dìm mất chính bảng giá. Ở đây gói lại thành một
   dòng đếm; ai cần chi tiết thì chạm để mở. */
const trapLineHTML = anToan(function (traps) {
  if (!traps) return "";
  const t = traps.traps || [], s = traps.surcharges || [];
  if (!t.length && !s.length) return "";

  const so = t.length + s.length;
  return `
    <details class="fold">
      <summary><span class="trapdot"></span>${
        esc(so === 1 ? T("1 line needs a second look") : `${so} ${T("lines need a second look")}`)}</summary>
      <div class="foldin">
        ${t.map((x) => `<p class="src"><b>${esc(x.text.slice(0, 44))}</b><br>${
          esc(Units.describe(x.unit))}</p>`).join("")}
        ${s.map((x) => `<p class="src">${esc(Units.describeSurcharge(x))}</p>`).join("")}
      </div>
    </details>`;
});

/* ── Lịch Việt ───────────────────────────────────────────────
   Ngày âm lịch là thứ giải thích được những chỗ bảng giá không giải
   thích nổi: quán phở đóng cửa sáng mùng một, hoa và đồ lễ đắt lên
   quanh rằm tháng Bảy, phố cổ tắt đèn điện tối 14 âm.

   BA LUẬT CỦA KHỐI NÀY

   1. Ngày thường thì KHÔNG CÓ KHỐI NÀO. Ba trăm ngày trong năm không
      có gì đáng nói. Một dải hiện ra mỗi lần quét là một dải người ta
      học cách không nhìn — và đến hôm mùng một thật thì cũng bị lướt
      qua. Giá trị của nó nằm ở chỗ nó hiếm.

   2. MỘT dòng, không phải một khối cho mỗi ghi chú. Đúng bài học của
      trapLineHTML: bốn hộp màu chen trên màn hình thì dìm mất chính
      bảng giá — thứ người dùng đang đứng trước quầy cần đọc.

   3. KHÔNG nói một con số giá nào. App chưa đo giá ngày lễ. Nó biết
      chắc đúng một điều và chỉ được nói điều đó: dải tham chiếu trên
      màn hình đo NGOÀI dịp lễ. Suy ra "rằm tháng Bảy hoa đắt gấp
      rưỡi" là bịa một phép đo bằng kiến thức văn hoá — cùng một lỗi
      với "so với ~34 quán quanh đây", chỉ khác nguyên liệu. */
const lichHTML = anToan(function (khiNao = new Date()) {
  if (!Lich.daNap()) return "";
  const ghi = Lich.ghiChu(khiNao, S.zone);
  if (!ghi.length) return "";

  const dau = ghi[0];
  const con = ghi.slice(1);
  const ngay = Lich.dongNgay(khiNao);

  /* Dải tham chiếu đo ngoài dịp lễ — nói ra khi và chỉ khi hôm nay là
     dịp có thể làm lệch giá. Đây là câu duy nhất khối này được phép
     nói về tiền. */
  const veGia = ghi.some((g) => g.kind === "giale" || g.kind === "le");

  return `
    <div class="lich" data-kind="${esc(dau.kind)}">
      <p class="lichday">${esc(curLang() === "vi" ? ngay.vi : ngay.en)}</p>
      <p class="lichline">${esc(T(dau.en))}${
        dau.khi === "sap-toi" && dau.conLai
          ? ` <span class="lichin">${dau.conLai} ${esc(T(dau.conLai === 1 ? "day away" : "days away"))}</span>`
          : ""}</p>
      ${veGia ? `<p class="lichnote">${esc(T("The reference range above was measured outside festival periods."))}</p>` : ""}
      ${con.length ? `<details class="fold"><summary>${
        esc(con.length === 1 ? T("1 more note for today") : `${con.length} ${T("more notes for today")}`)
      }</summary><div class="foldin">${
        con.map((g) => `<p class="src">${esc(T(g.en))}</p>`).join("")
      }</div></details>` : ""}
    </div>`;
});

/* Một dòng cho tab Eat vào ngày mùng một và ngày rằm. Tách khỏi lichHTML
   vì hai chỗ nói hai việc: dải trên thẻ kết quả giải thích một CÁI GIÁ
   trước mặt, còn dòng này giúp chọn món — và ở tab Eat thì phần lớn ghi
   chú lịch (đêm lồng đèn, mùa lễ) không liên quan. */
const chayLineHTML = anToan(function (khiNao = new Date()) {
  if (!Lich.daNap() || !Lich.ngayChay(khiNao)) return "";
  return "";
});

/* Khối "sắp tới" trong tab You. Khác hẳn dải trên thẻ kết quả: dải kia
   nói về HÔM NAY và chỉ hiện khi hôm nay đáng nói; khối này nói về sáu
   tuần tới và dùng để LÊN KẾ HOẠCH — khách ở Hội An muốn biết đêm rằm
   phố cổ rơi vào hôm nào để còn ở lại thêm một ngày.

   Cắt ở sáu tuần vì đó là quãng dài nhất còn đổi được vé. Xa hơn thì
   danh sách dài ra mà không ai làm gì với nó. */
const lichSapToiHTML = anToan(function (khiNao = new Date()) {
  if (!Lich.daNap()) return "";
  const moc = Lich.sapToi(khiNao, S.zone, 45).slice(0, 5);
  if (!moc.length) return "";

  const vi = curLang() === "vi";
  const ngayDoc = (d) => d.toLocaleDateString(vi ? "vi-VN" : "en-GB",
    { day: "numeric", month: "short" });

  return `
    <div class="sect-row">
      <span class="spark" aria-hidden="true">${I.spark}</span>
      <h2>${esc(T("Coming up"))}</h2>
      <span class="rule" aria-hidden="true"></span>
    </div>
    <p class="src" style="margin:-4px 0 8px">${esc(T("Lunar dates for the next six weeks, in this area."))}</p>
    <div class="lich-list">
      ${moc.map((g) => `<div class="lich-row">
        <span class="lich-when">${esc(ngayDoc(g.ngayDuong))}<i>${
          g.cach === 0 ? esc(T("today")) : `+${g.cach}${esc(T("d"))}`}</i></span>
        <span class="lich-what">${esc(T(g.nhan || g.en))}</span>
      </div>`).join("")}
    </div>`;
});

/* Dải giá SUY RA cho món vùng này chưa đo. Cố tình để thành một khối riêng,
   không trộn vào các dòng đã đo phía trên: một con số suy ra mà nằm cùng
   hàng với một con số đo được là đúng thứ trust.js sinh ra để chặn. */
const predictedHTML = anToan(function (preds) {
  if (!preds.length) return "";
  return `
    <h2 class="sect">${esc(T("Not measured here — estimated from nearby zones"))}</h2>
    ${preds.map(({ label, p }) => `<div class="row" style="cursor:default">
      <span class="dot" data-l="unknown"></span>
      <span><span class="nm">${esc(label)}</span><span class="note">${esc(T("estimate"))} · ${
        esc(T("from"))} ${p.basis.dishZones} ${esc(T("other zones"))}</span></span>
      <span class="amt" data-l="unknown">${moneyRange(p.p25, p.p75)}<small>${
        esc(p.fromSeed ? T("seed estimate") : T("estimate"))}</small></span>
    </div>`).join("")}
    <p class="seedwarn">${esc(T("These are worked out from prices in other zones, not measured here. Treat them as a rough bearing, not a verdict."))}</p>`;
});

/* Dòng menu app KHÔNG khớp được món nào. Trước bản này chúng hiện "Not
   enough data" và hết — chương đối chứng của hồ sơ đo được đúng chỗ này:
   100/100 lượt hỏi món ngoài danh mục thì mô hình ngôn ngữ trả lời được,
   Nón Lá trả về một dấu gạch.

   Khối này KHÔNG chữa bằng cách đoán giá món đó. Nó nói ba thứ đo được:
   loại món đọc từ tên, mặt bằng của loại ấy ở vùng này, và mặt bằng của
   chính tấm menu đang quét. Không dòng nào ở đây có đèn xanh đỏ — dải của
   cả một loại món thì quá rộng để phán quyết một món, và dùng nó để kêu
   "quá cao" là dựng lại đúng cái lỗi khớp nhầm vừa đi sửa. */
const monLaHTML = anToan(function (rows) {
  const la = rows.filter((r) => !r.id && !r.ref && !r.pk);
  if (!la.length) return "";
  const nhomTheoMon = MonLa.nhomCuaDanhMuc(S.dishes || []);
  const muc = MonLa.mucQuan(rows.filter((r) => r.st));
  const khoi = la.map((r) => MonLa.ngucanh(r.name || r.label,
    { zoneItems: zone().items || {}, nhomTheoMon, muc })).filter((x) => x.coGi);
  if (!khoi.length) return "";

  return `
    <h2 class="sect">${esc(T("Not in the catalogue — what we can still say"))}</h2>
    ${khoi.map((k, i) => {
      const r = la[i];
      const bo = [];
      /* fmtVND chứ không money(): money() nối thêm quy đổi ngoại tệ, và một
         KHOẢNG hai đầu thành "60.000₫≈ $2.30–67.500₫≈ $2.59" — bốn con số
         cho một khoảng. Dòng "typical" của rowHTML cũng dùng fmtVND đúng vì
         lý do này. */
      if (k.dai) bo.push(`${esc(curLang() === "vi" ? k.nhom.vi : k.nhom.en)}: ${
        fmtVND(k.dai.thap)}–${fmtVND(k.dai.cao)} ${
        esc(T("here"))} · ${k.dai.soMon} ${esc(T("dishes"))}`);
      if (k.nhom?.chung) bo.push(esc(T("usually priced for several people — ask how many it serves")));
      if (k.nhom?.theoCan) bo.push(esc(T("may be priced by weight — ask before ordering")));
      return `<div class="row" style="cursor:default">
        <span class="dot" data-l="unknown"></span>
        <span><span class="nm">${esc(r.label)}</span><span class="note">${
          bo.join(" · ") || esc(T("no reference for this kind of dish here"))}</span></span>
        <span class="amt" data-l="unknown">${money(r.price)}<small>${esc(T("no verdict"))}</small></span>
      </div>`;
    }).join("")}
    ${muc ? `<p class="src">${esc(T("On this menu, the"))} ${muc.soDong} ${
      esc(T("lines we could price sit at"))} ${muc.heSo.toLocaleString("vi-VN")}× ${
      esc(T("the local median."))}</p>` : ""}
    <p class="seedwarn">${esc(T("These are ranges for a KIND of dish, not for this dish. Nón Lá does not judge a price it cannot compare."))}</p>`;
});

/* ── Chế độ "không có thực đơn" ──────────────────────────────
   Cả app tới giờ giả định có CHỮ để chĩa camera vào. Nhưng chỗ bị hớ nặng
   nhất lại là chỗ không có thực đơn nào: xe đẩy, gánh hàng rong, quán không
   niêm yết. Người bán nói một con số, và đó đúng là lúc app hiện tại câm.

   Lối ra không phải bắt khách gõ tên món — họ không đọc được tiếng Việt và
   đang vội. Lối ra là CHẠM VÀO ẢNH món trước mặt.
   ──────────────────────────────────────────────────────────── */
const noMenuHTML = anToan(function () {
  const z = zone();
  const co = new Set(Object.keys(z.items || {}));
  /* Món vùng này có dải giá xếp trước — đó là những món app trả lời được
     ngay. Món còn lại vẫn hiện, vì thứ trước mặt khách không quan tâm bảng
     giá của ta đầy tới đâu. */
  const ds = [...(S.dishes || [])].sort((a, b) =>
    (co.has(b.id) ? 1 : 0) - (co.has(a.id) ? 1 : 0));
  return `
    <h3>${esc(T("No menu here?"))}</h3>
    <p class="src">${esc(T("Tap what is in front of you. No typing, no Vietnamese needed."))} · ${esc(z.name)}</p>
    ${wave()}
    <div class="dishgrid">
      ${ds.map((d) => {
        const st = stat(d.id);
        return `<button data-dish="${esc(d.id)}">
          ${dishPhoto(d, "1/1").replace('class="ph"', 'class="ph sq"')}
          <span class="lbl">${esc(d.vi)}</span>
          <span class="rng">${st ? `${fmtVND(st.p25)}–${fmtVND(st.p75)}` : "—"}</span>
        </button>`;
      }).join("")}
    </div>
    <button class="btn sec" data-act="close">${esc(T("Close"))}</button>`;
});

/* ── Ước tính hoá đơn TRƯỚC khi gọi ──────────────────────────
   Bill Check soát tờ hoá đơn — tức là can thiệp sau khi tiền đã tiêu, lúc
   chỉ còn cãi nhau. Đặc tả sản phẩm tự viết luận điểm trung tâm là "đúng
   năm giây giữa lúc nghe giá và lúc gật đầu"; soát hoá đơn đứng sai phía
   của năm giây đó. Màn này đứng đúng phía.
   ──────────────────────────────────────────────────────────── */
const preorderHTML = anToan(function () {
  const po = S.preorder || { rows: [], surcharges: [] };
  const chon = po.rows.filter((r) => r.qty > 0);
  const tong = chon.reduce((s, r) => s + r.price * r.qty, 0);
  /* Dòng tính theo trọng lượng KHÔNG được cộng vào tổng: đơn giá nhân số
     suất là một con số sai, và sai theo hướng làm khách yên tâm nhầm. */
  const treo = po.traps || [];
  const themVAT = (po.surcharges || []).filter((s) => s.pct).reduce((s, x) => s + x.pct, 0);

  return `
    <h3>${esc(T("Before you order"))}</h3>
    <p class="src">${esc(T("Tap + for what you plan to order. Nothing is sent anywhere."))}</p>
    ${wave()}
    ${po.rows.length ? po.rows.map((r, i) => `
      <div class="po-row">
        <span><span class="nm">${esc(r.label)}</span>
          <span class="sub">${money(r.price)}${r.st ? ` · ${esc(T("typical"))} ${moneyRange(r.st.p25, r.st.p75)}` : ""}</span></span>
        <span class="po-step">
          <button data-act="poMinus" data-i="${i}" aria-label="less">−</button>
          <span class="n">${r.qty}</span>
          <button data-act="poPlus" data-i="${i}" aria-label="more">+</button>
        </span>
      </div>`).join("") : `<p class="muted">${esc(T("Scan a menu first, then come back here."))}</p>`}

    <div class="po-total"><span>${esc(T("Expected total"))}</span><b>${money(tong)}</b></div>
    ${themVAT ? `<div class="warnbox">${I.alertDot}<span>${
      esc(T("Menu says prices exclude"))} ${themVAT}% — ${esc(T("expect about"))} <b>${money(Math.round(tong * (1 + themVAT / 100)))}</b>.</span></div>` : ""}
    ${treo.length ? `<div class="warnbox">${I.alertDot}<span>${
      esc(T("Not counted above, because the price depends on weight:"))} ${
      esc(treo.map((t) => t.text.slice(0, 28)).join(" · "))}. ${esc(T("Ask the weight first."))}</span></div>` : ""}
    <div class="warnbox infobox">${I.clock}<span>${
      esc(T("This is what the menu says you will pay. Extras nobody mentioned — wet towels, tea, peanuts — are not on it."))}</span></div>
    <button class="btn sec" data-act="close">${esc(T("Close"))}</button>`;
});

function showMenuResult(rows, conf, traps = null) {
  /* Đang chờ tấm thứ hai: lần quét này không phải một tra cứu giá mà là
     nửa sau của một phép so sánh. Đi thẳng sang màn kia. */
  if (S.tax.waiting) {
    S.tax.waiting = false;
    S.tax.b = rows.filter((r) => r.id);
    return renderTax();
  }
  const z = zone();
  const worst = rows.reduce((a, r) =>
    ({ ok:0, unknown:0, warn:1, high:2 }[r.v.level] > { ok:0, unknown:0, warn:1, high:2 }[a] ? r.v.level : a), "ok");
  setEdge(worst);
  S.session = rows.filter((r) => r.id).map((r) => ({ id: r.id, label: r.label, price: r.price }));
  /* Giữ RIÊNG bản sao cho việc so hai tấm thực đơn. Không dùng lại
     S.session: nó mang nghĩa "những món tôi đã gọi" và bị màn hoá đơn lẫn
     màn chia tiền đọc theo nghĩa đó. Hai khái niệm khác nhau đi chung một
     biến là cách chắc chắn để một hôm nào đó sửa cái này hỏng cái kia. */
  S.taxRows = S.session.map((r) => ({ ...r }));
  /* Quét một thực đơn MỚI là bắt đầu một bữa mới, nên tờ hoá đơn của bữa
     trước hết hiệu lực ngay tại đây. Không xoá thì màn đếm tiền thối —
     vốn đọc S.billRows trước rồi mới tới S.session — sẽ lấy tổng của một
     bữa đã ăn xong ở quán khác, và người dùng không có cách nào nhận ra
     con số đó từ đâu ra. */
  S.billRows = null;
  S.lastScanRows = rows;
  const shareable = rows.filter((r) => r.id && Number.isFinite(r.price) && r.price > 0);

  /* Giữ lại nguyên liệu cho màn ước tính trước khi gọi. Lấy ở đây vì đây là
     chỗ duy nhất có đủ ba thứ cùng lúc: các dòng đã đọc, bẫy đơn vị, và
     phụ thu ghi ở chân thực đơn. */
  S.preorder = {
    rows: rows.filter((r) => r.price > 0).map((r) => ({ ...r, qty: 0 })),
    surcharges: traps?.surcharges || [],
    traps: traps?.traps || [],
  };

  const seeded = rows.some((r) => r.st?.seed);
  /* Trước đây dòng này in "compared with ~34 nearby places", lấy trung
     bình trường n của các mục seed. Không có 34 quán nào — n của dữ liệu
     seed là số hư cấu. Trust.summary() nói đúng thứ đang có trong tay. */
  const basis = Trust.summary(rows.map(provOfRow));

  openSheet(`
    <h3>Menu · ${esc(z.name)}</h3>
    <p class="src">${rows.length} item${rows.length===1?"":"s"} read · ${esc(basis)} · updated ${esc(z.updated)}${conf!=null?` · OCR confidence ${Math.round(conf)}%`:""}</p>
    ${wave()}
    ${rows.length ? rows.map(rowHTML).join("") : `<p class="muted">${esc(T("No prices found in that shot. Move closer, hold steady, or enter by hand."))}</p>`}
    ${monLaHTML(rows)}
    ${trapLineHTML(traps)}
    ${lichHTML()}
    ${/* Lối vào đếm tiền thối và so hai tấm thực đơn nằm trong khối gập bên
         dưới, không mất đi đâu — phần lớn người dùng quét THỰC ĐƠN rồi gọi
         món rồi trả tiền, nên hai lối đó vẫn phải có mặt ở màn này, chỉ là
         không tranh chỗ với việc chính. */""}
    ${/* MỘT nút chính, phần còn lại gập lại.
          Người dùng đang đứng trước quầy hàng và người bán đang nhìn. Sáu nút
          bày ra cùng lúc nghĩa là phải ĐỌC sáu nhãn rồi mới chọn được — mà
          chính đặc tả sản phẩm viết "mọi thao tác thừa là thao tác không xảy
          ra". Nút hay dùng nhất nằm ngoài; năm nút còn lại nằm sau một lần
          chạm, không mất đi đâu cả. */""}
    ${/* PHIẾU là nút chính, không phải "Work out the bill".
          Hai nút làm hai việc gần giống nhau nên phải chọn một cái đứng
          ngoài: ước tính hoá đơn CỘNG những con số in trên thực đơn; tấm
          phiếu ĐIỀN NỐT những dữ kiện thực đơn không nói — trọng lượng,
          khẩu phần, phụ thu — rồi mới cộng. Cái sau trả lời được cả những
          ca cái trước im lặng, và nó là việc phải làm TRƯỚC khi gọi món,
          tức là trước cả cái kia về mặt thời gian. */""}
    ${rows.length
      ? `<button class="btn pri" data-act="ptOpen">${
           esc(T("Confirm with the seller first"))}</button>
         <button class="btn sec" data-act="poOpen">${esc(T("Work out the bill"))}</button>${shareable.length && Cloud.ready()
           ? `<button class="btn sec" data-act="sharePrices">${I.share}${esc(T("Share prices to Vietnam map"))}</button>` : ""}`
      : `${S.khungMau ? `<button class="btn pri" data-act="dishFromLast">${esc(T("It's a dish, not a menu — identify it"))}</button>
         <p class="seedwarn">Menus are read on this phone. Identifying a dish sends this one photo to an online model; nothing is stored.</p>` : ""}
         <button class="btn ${S.khungMau ? "sec" : "pri"}" data-act="noMenu">${esc(T("No menu? Tap a dish instead"))}</button>`}

    <details class="fold">
      <summary>${esc(T("More"))}</summary>
      <div class="foldin">
        ${predictedHTML(predictedFor(rows))}
        ${rows.length ? `<button class="btn sec" data-act="noMenu">${esc(T("No menu? Tap a dish instead"))}</button>` : ""}
        ${rows.some((r) => r.id) ? `<button class="btn sec" data-act="chOpen">${esc(T("Check my change"))}</button>` : ""}
        ${rows.filter((r) => r.id).length >= MenuTax.MIN_PAIRS
          ? `<button class="btn sec" data-act="taxStart">${esc(T("Compare with the other menu"))}</button>` : ""}
        <button class="btn sec" data-act="show">${esc(T("Say it in Vietnamese"))}</button>
        ${manualBlock()}
        ${seeded ? `<p class="seedwarn">${esc(T("Reference prices here are estimates, not a completed field survey. Tap any line to see where its number came from."))}</p>` : ""}
      </div>
    </details>
    <button class="btn sec" data-act="close">${esc(T("Close"))}</button>`);
}

/* Đổi chế độ quét. Tách khỏi bộ điều phối vì màn đếm tiền thối cũng cần
   chuyển sang chế độ Cash — và nhân bản ba dòng cập nhật giao diện ở chỗ
   thứ hai là cách chắc chắn để một hôm nào đó nút sáng lên một đằng còn
   S.mode lại một nẻo. */
function setMode(mode) {
  S.mode = mode;
  $$(".mode").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === mode)));
  const hintKey = {
    menu: "Point at a menu and tap the button",
    cash: "Lay the notes flat, big number facing up",
    bill: "Point at the bill you were just given",
    dish: "Point at the food itself — needs a connection",
  }[mode] || "";
  $("#hint").textContent = hintKey ? T(hintKey) : "";
}

const LOOKALIKE_HINTS = {
  "20k-500k": () => T("Both look cool blue in dim light — check the extra zero and larger size of 500k."),
  "10k-200k": () => T("Yellow-brown 10k and red-brown 200k look alike at night — count the zeros."),
  "50k-500k": () => T("Both start with 5 — fold 500k notes into a separate pocket."),
};

function lookalikeGuideHTML(notes = [], { fold = false } = {}) {
  const matched = new Set(detectLookalikeNotes(notes).map((p) => p.id));
  const body = `
    <div class="bn-pairs">
      ${LOOKALIKE_PAIRS.map((p) => `
        <div class="bn-pair${notes.length && matched.has(p.id) ? " is-match" : ""}">
          <span class="bn-sws">
            <span class="bn-sw" style="--sw:${esc(p.loColor)}">${Math.round(p.lo / 1000)}k</span>
            <span class="bn-vs" aria-hidden="true">vs</span>
            <span class="bn-sw" style="--sw:${esc(p.hiColor)}">${Math.round(p.hi / 1000)}k</span>
          </span>
          <span class="bn-hint">${esc(LOOKALIKE_HINTS[p.id] ? LOOKALIKE_HINTS[p.id]() : p.hint)}</span>
        </div>`).join("")}
    </div>
    <p class="bn-tip">${esc(T("Keep 500k notes in a separate pocket from 20k and 50k bills."))}</p>`;
  if (fold) {
    return `<details class="fold banknote-fold">
      <summary>${esc(T("Lookalike banknotes"))}</summary>
      <div class="foldin">${body}</div>
    </details>`;
  }
  return `<div class="banknote-fold banknote-card">
    <h2 class="sect">${esc(T("Lookalike banknotes"))}</h2>
    ${body}
  </div>`;
}

function showCashResult(text, { tuHinh = null } = {}) {
  const notes = readNotes(text);

  /* Đang dở một phiên đếm tiền thối: lần đọc này KHÔNG phải một câu hỏi
     độc lập ("tôi đang cầm bao nhiêu") mà là nửa sau của một phép trừ.
     Đổ thẳng vào cột "nhận về" rồi quay lại đúng màn người dùng vừa rời,
     thay vì mở ra một thẻ thứ hai bắt họ tự cộng lại lần nữa. */
  if (S.chg.wantScan) {
    S.chg.wantScan = false;
    if (!notes.length) { setEdge(null); toast(T("No banknotes recognised — tap them in below")); }
    else S.chg.got.push(...notes);
    return renderChange();
  }

  if (!notes.length) {
    setEdge(null);
    return openSheet(`<h3>${esc(T("No banknotes recognised"))}</h3>
      <p class="src">${esc(T("Lay the notes flat with the big number facing the camera, then scan again."))}</p>
      ${manualBlock("cash")}
      ${lookalikeGuideHTML([])}
      <button class="btn sec" data-act="close">${esc(T("Close"))}</button>`);
  }
  const total = notes.reduce((a, b) => a + b, 0);
  const expected = S.session.reduce((a, r) => a + r.price, 0) || null;
  /* Nói rõ con số này đọc bằng cách nào. Hai cách có kiểu sai khác hẳn
     nhau — OCR đọc nhầm chữ số, model nhận nhầm cả tờ — nên người dùng
     đáng được biết mình đang nhìn kết quả của cách nào. */
  const nguonDoc = tuHinh
    ? `Read by shape · ${Math.round(tuHinh.tin * 100)}% confident`
    : "Read from the printed number";
  const slip = zeroSlip(total, expected);
  setEdge(slip ? "high" : "ok");

  const counts = notes.reduce((m, v) => (m[v] = (m[v] || 0) + 1, m), {});
  openSheet(`
    <h3>${esc(T("You're holding"))}</h3>
    <p class="src">${esc(nguonDoc)}</p>
    <p style="font-size:32px;font-weight:700;letter-spacing:-.035em;font-variant-numeric:tabular-nums;margin-top:4px">${fmtVND(total)}</p>
    ${wave()}
    ${Object.entries(counts).sort((a,b)=>b[0]-a[0]).map(([v,c]) =>
      `<div class="row"><span class="dot" data-l="ok"></span>
        <span><span class="nm">${fmtVND(+v)}</span><span class="note">${c} note${c>1?"s":""}</span></span>
        <span class="amt">${fmtVND(v*c)}</span></div>`).join("")}
    ${expected ? `<div class="warnbox ${slip ? "" : "okbox"}">
        ${slip ? `Your bill is ${fmtVND(expected)}. That's ${slip.factor}× less — one zero more in your hand. Check before you hand it over.`
               : `Your bill is ${fmtVND(expected)}. This looks right.`}</div>`
      : `<div class="warnbox infobox">${esc(T("Scan a menu or a bill first and Nón Lá will check this against what you owe."))}</div>`}
    ${lookalikeGuideHTML(notes)}
    <button class="btn pri" data-act="chOpen">${I.coins}${esc(T("Check my change"))}</button>
    <button class="btn sec" data-act="close">${esc(T("Close"))}</button>`);
}

/* ── bưu thiếp cuối chuyến ─────────────────────────────────
   Thứ duy nhất trong app này được làm ra để RỜI KHỎI máy vì người dùng
   muốn thế, chứ không phải vì một tính năng cần đồng bộ. */

const zoneNames = () => Object.fromEntries(
  Object.entries(S.prices).map(([id, z]) => [id, z.name || z.en || id]));

/** Tải tranh nền của vùng. Không có thì trả null — draw() tự vẽ nền thay. */
function loadArt(src) {
  return new Promise((res) => {
    if (!src) return res(null);
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => res(null);
    im.src = src;
  });
}

async function openPostcard() {
  const s = Postcard.tripSummary(journal.all(), { zoneNames: zoneNames() });
  if (s.empty) {
    return openSheet(`<h3>${esc(T("Nothing to put on it yet"))}</h3>
            <button class="btn sec" data-act="close">${esc(T("Close"))}</button>`);
  }

  openSheet(`
    <h3>${esc(T("Your trip, on one card"))}</h3>
    <p class="src">Built from ${s.scans} reading${s.scans === 1 ? "" : "s"} on this
      phone. Nothing here is an estimate — if Nón Lá cannot count it, it is not on the card.</p>
    <div class="pc-wrap"><canvas id="pcCanvas" aria-label="Trip postcard"></canvas></div>
    <button class="btn pri" data-act="pcSave">${I.share}${esc(T("Save the image"))}</button>
    <button class="btn sec" data-act="close">${esc(T("Close"))}</button>`);

  const cv = $("#pcCanvas");
  /* Đợi phông TẢI XONG rồi mới vẽ. canvas không tự vẽ lại khi một phông
     đến muộn, nên vẽ trước khi Playfair sẵn sàng sẽ đóng băng tấm ảnh ở
     phông dự phòng — và người dùng không có cách nào biết để thử lại. */
  const [art] = await Promise.all([
    loadArt(S.maps[S.zone]?.art?.src || ""),
    Postcard.ensureFonts(),
  ]);
  if ($("#pcCanvas") !== cv) return;        // người dùng đã đóng thẻ trong lúc chờ
  Postcard.draw(cv, s, { name: localStorage.getItem("nl.name") || "", art });
}

/* ── trang hành trình ────────────────────────────────────────
   Xem TRƯỚC rồi mới lưu. Bưu thiếp cho xem trước được vì nó là một tấm
   ảnh vừa màn hình; trang này dài, nên phần xem trước là mấy dòng đầu
   cộng con số — đủ để biết mình sắp lưu cái gì.

   Ngôn ngữ chỉ nhận vi hoặc en: chuyện món mới có hai thứ tiếng đó, và
   một trang nửa Hàn nửa Anh tệ hơn một trang trọn tiếng Anh. */
function tripHienTai() {
  return HanhTrinh.dungHanhTrinh(journal.all(), {
    dishes: S.dishes || [], zoneNames: zoneNames(),
  });
}

const tripLang = () => (curLang() === "vi" ? "vi" : "en");

function openTrip() {
  const trip = tripHienTai();
  if (trip.rong) {
    return openSheet(`<h3>${esc(T("Nothing to tell yet"))}</h3>
            <button class="btn sec" data-act="close">${esc(T("Close"))}</button>`);
  }

  openSheet(`
    <h3>${esc(T("Your trip, as a page"))}</h3>
    <p class="src">${trip.ngay.length} ${esc(T(trip.ngay.length === 1 ? "day" : "days"))} ·
      ${trip.soMon} ${esc(T(trip.soMon === 1 ? "dish" : "dishes"))} ·
      ${trip.vung.length} ${esc(T(trip.vung.length === 1 ? "area" : "areas"))}${
      trip.chuyen.length
        ? ` · ${trip.chuyen.length} ${esc(T(trip.chuyen.length === 1 ? "dish story" : "dish stories"))}`
        : ""}</p>
    ${wave()}
    ${trip.ngay.slice(0, 3).map((g) => `<div class="row" style="cursor:default">
      <span class="dot" data-l="ok"></span>
      <span><span class="nm">${esc(g.duong.toLocaleDateString(tripLang() === "vi" ? "vi-VN" : "en-GB",
        { day: "numeric", month: "short" }))}</span><span class="note">${
        esc(tripLang() === "vi" ? g.amVi : g.amEn)}${g.vung.length ? ` · ${esc(g.vung[0])}` : ""}</span></span>
      <span class="amt">${g.mon.length}</span>
    </div>`).join("")}
    ${trip.ngay.length > 3 ? `<p class="src">${esc(T("and"))} ${trip.ngay.length - 3} ${
      esc(T("more days on the page"))}</p>` : ""}
    <button class="btn pri" data-act="tripSave">${I.share}${esc(T("Save the page"))}</button>
        <button class="btn sec" data-act="close">${esc(T("Close"))}</button>`);
}

async function saveTrip() {
  const trip = tripHienTai();
  const lang = tripLang();
  const html = HanhTrinh.trangHTML(trip, {
    ten: localStorage.getItem("nl.name") || "", lang,
  });
  const name = HanhTrinh.tenTep(trip, lang);
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });

  /* Cùng thứ tự với tấm bưu thiếp: bảng chia sẻ trước, tải về sau. Trên
     điện thoại một tệp rơi vào thư mục Tải về là một tệp phải đi tìm. */
  const file = new File([blob], name, { type: "text/html" });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: "Nón Lá" }); return; }
    catch { /* người dùng đóng bảng chia sẻ — rơi xuống nhánh tải về */ }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
  toast(T("Trip page saved"));
}

/* Lưu ảnh. navigator.share TRƯỚC, tải về sau: trên điện thoại — chỗ app
   này thật sự chạy — bảng chia sẻ đưa thẳng tấm ảnh vào tin nhắn hoặc
   Instagram, còn một tệp rơi vào thư mục Tải về thì phải đi tìm. */
async function savePostcard() {
  const cv = $("#pcCanvas");
  if (!cv) return;
  const s = Postcard.tripSummary(journal.all(), { zoneNames: zoneNames() });
  const name = Postcard.fileName(s);
  const blob = await new Promise((r) => cv.toBlob(r, "image/png"));
  if (!blob) return toast(T("Could not build the image"));

  const file = new File([blob], name, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: "Nón Lá" }); return; }
    catch { /* người dùng đóng bảng chia sẻ — rơi xuống nhánh tải về */ }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  toast(T("Saved to your downloads"));
}

/* ── so hai tấm thực đơn ───────────────────────────────────
   Đây là tính năng duy nhất trong app SINH RA dữ kiện mới thay vì tra
   cứu dữ kiện có sẵn, nên nó cũng là tính năng duy nhất mà kết quả được
   ghi vào lịch sử dưới một loại riêng. */

function taxStart(rows) {
  S.tax = { a: rows.filter((r) => r.id), b: null, waiting: true, swapped: false, saved: false };
  closeSheet();
  go("scan");
  setMode("menu");
  toast(T("Now scan the other menu"));
}

function renderTax() {
  const t = S.tax;
  const [local, guest] = t.swapped ? [t.b, t.a] : [t.a, t.b];
  const res = MenuTax.compare(local, guest);

  /* Ghi lại NGAY, không đợi người dùng bấm lưu: phép đo đã xảy ra rồi, và
     một màn hình bắt xác nhận trước khi giữ lại kết quả sẽ mất phần lớn
     số liệu vào những lần người ta đóng thẻ đi ăn tiếp. Chỉ ghi khi đủ
     món để có nghĩa. */
  if (res.enough && !t.saved) {
    /* `saved` chặn ghi trùng: đảo chiều hai tấm gọi lại renderTax(), và
       không có cờ này thì mỗi lần bấm nút đảo lại sinh thêm một bản ghi
       cho CÙNG MỘT lần so — bảng cộng dồn sẽ đếm một quán thành năm. */
    t.saved = true;
    const rec = MenuTax.record(res, { zone: S.zone });
    S.taxLog.unshift({ ts: Date.now(), kind: "tax", ...rec });
    History.add("tax", rec).then(scheduleSync);
  }

  setEdge(res.level === "gap" ? "warn" : null);
  openSheet(`
    <h3>${esc(T("Two menus, one kitchen"))}</h3>
    <p class="src">${esc(zone().name)} · ${res.matched} dish${res.matched === 1 ? "" : "es"} on both</p>
    ${wave()}

    <div class="tx-head">
      <span>${t.swapped ? "Second scan" : "First scan"}<b>${esc(T("Vietnamese menu"))}</b></span>
      <button class="tx-swap" data-act="taxSwap" aria-label="Swap which menu is which">⇄</button>
      <span>${t.swapped ? "First scan" : "Second scan"}<b>${esc(T("English menu"))}</b></span>
    </div>

    <div class="warnbox ${res.level === "gap" ? "" : res.level === "same" ? "okbox" : "infobox"}"><div>
      <b>${esc(res.title)}</b><br>${esc(res.line)}</div></div>

    ${res.pairs.length ? `<div class="tx-list">
      ${res.pairs.map((p) => `<div class="tx-row">
        <span class="nm">${esc(p.label)}</span>
        ${/* fmtVND chứ không phải money(): money() kèm theo quy đổi ra đô
             la, và bốn cột trên một hàng rộng 360px thì hai con số kèm hai
             dòng "≈ $1.92" sẽ đè lên nhau. Ở đây điều đáng nhìn là CHÊNH
             LỆCH giữa hai cột, không phải giá trị tuyệt đối. */""}
        <span class="tx-a">${fmtVND(p.local)}</span>
        <span class="tx-arrow" aria-hidden="true">→</span>
        <span class="tx-b" data-l="${p.delta > 0 ? "high" : p.delta < 0 ? "low" : "same"}">${fmtVND(p.guest)}</span>
      </div>`).join("")}
    </div>` : ""}

    ${/* Câu này KHÔNG được bỏ đi khi chênh lệch lớn. Đúng lúc con số gây
         phẫn nộ nhất là lúc người đọc cần nhớ rằng nó có cách giải thích
         lương thiện — và app không có cách nào biết là cách nào. */""}
    <p class="seedwarn">${esc(T("Two menus can differ for honest reasons: a different portion, a takeaway price, or one of them printed a year ago. This is a measurement, not a verdict on the place."))}</p>

    <button class="btn sec" data-act="close">${esc(T("Close"))}</button>`);
}

/* ── đếm tiền thối ─────────────────────────────────────────
   Một màn duy nhất, không chia bước. Người đang đứng ở quầy với một tay
   cầm tiền không đi qua được ba bước có nút "Tiếp theo" — họ chạm vài
   mệnh giá rồi liếc lên xem con số. Nên cả ba đại lượng (hoá đơn, đưa
   đi, nhận về) nằm cùng một màn và tổng cập nhật ngay mỗi cú chạm. */

function openChange(bill = 0) {
  S.chg = { bill: Math.round(bill) || 0, paid: [], got: [], wantScan: false };
  renderChange();
}

const noteRow = (which) => Change.NOTES.map((n) =>
  `<button class="ch-note" data-chnote="${which}:${n}">${Math.round(n / 1000)}k</button>`).join("");

const tallyLine = (which, notes) => {
  if (!notes.length) return `<span class="ch-empty">nothing yet</span>`;
  const c = notes.reduce((m, v) => (m[v] = (m[v] || 0) + 1, m), {});
  return Object.entries(c).sort((a, b) => b[0] - a[0])
    .map(([v, k]) => `<button class="ch-chip" data-chdrop="${which}:${v}"
      aria-label="Remove one ${Math.round(v / 1000)}k note">${Math.round(v / 1000)}k${k > 1 ? ` ×${k}` : ""}</button>`)
    .join("");
};

/* Vẽ nắm tiền thối bằng các "tờ tiền" nhỏ đúng tông màu, mỗi tờ một ô —
   đối chiếu hình dạng nhanh hơn đọc "460.000₫" khi tay còn đang cầm tiền.
   Chữ nằm ngay dưới để người đọc màn hình vẫn có đủ thông tin; hình chỉ là
   lớp trực quan, nên aria-hidden. */
function changeNotesHTML(due) {
  const parts = Change.breakdown(due);
  const text = parts.map((b) => `${b.count}×${Math.round(b.note / 1000)}k`).join(" + ");
  const notes = parts.map((b) => `<span class="ch-bill-note" data-n="${b.note}">${
    Math.round(b.note / 1000)}k</span>`.repeat(b.count)).join("");
  return `<div class="ch-notes" aria-hidden="true">${notes}</div>
    <p class="src">${fmtVND(due)} = ${text}</p>
    <p class="src">${esc(T("Usually handed back as these notes."))}</p>`;
}

function renderChange() {
  const g = S.chg;
  const paid = g.paid.reduce((a, b) => a + b, 0);
  const got = g.got.reduce((a, b) => a + b, 0);
  const due = Change.changeDue(paid, g.bill);
  /* Chỉ chấm điểm khi ĐÃ có tiền trong tay. Gọi check() với got = 0 sẽ
     báo "thiếu đúng bằng khoảng cách hai tờ xanh" cho một người còn chưa
     đếm gì cả — một lời cảnh báo đúng công thức nhưng sai hoàn cảnh. */
  const v = due != null && due >= 0 && got > 0 ? Change.check(due, got) : null;

  openSheet(`
    <h3>${esc(T("Check my change"))}</h3>
    <p class="src">${esc(T("Tap the notes you handed over, then the notes you got back. Nón Lá does the subtraction and names the gap if there is one."))}</p>
    ${wave()}

    <label class="ch-bill">
      <span>${esc(T("The bill"))}</span>
      <input id="chBill" type="number" inputmode="numeric" value="${g.bill || ""}"
        placeholder="e.g. 320000" min="0" step="1000">
    </label>
    ${doiChieuTongHTML(g.bill)}

    <h2 class="sect">${esc(T("You handed over"))}</h2>
    <div class="ch-tally">${tallyLine("paid", g.paid)}<b>${paid ? fmtVND(paid) : ""}</b></div>
    <div class="ch-pad">${noteRow("paid")}</div>

    <h2 class="sect">${esc(T("You got back"))}</h2>
    <div class="ch-tally">${tallyLine("got", g.got)}<b>${got ? fmtVND(got) : ""}</b></div>
    <div class="ch-pad">${noteRow("got")}</div>
    <button class="btn sec" data-act="chScan">${esc(T("Scan the change instead"))}</button>

    ${due != null && due >= 0 ? `
      <div class="ch-due">
        <p class="kicker">${esc(T("Change owed"))}</p>
        <p class="ch-big">${fmtVND(due)}</p>
        ${due > 0 ? changeNotesHTML(due) : ""}
      </div>` : ""}

    ${due != null && due < 0 ? `<div class="warnbox">You have handed over
      ${fmtVND(-due)} less than the bill — there is nothing to give back yet.</div>` : ""}

    ${/* .warnbox là flex container, nên mỗi con trực tiếp thành một cột.
         Không gói lại thì tiêu đề đứng một cột còn câu giải thích đứng
         cột bên cạnh — trông như hai mẩu tin rời nhau. */""}
    ${v ? `<div class="warnbox ${v.level === "ok" ? "okbox" : ""}"><div>
        <b>${esc(v.title)}</b><br>${esc(v.line)}
        ${v.hint ? `<br><br>${esc(v.hint)}` : ""}</div></div>` : ""}

    ${v && v.level !== "ok"
      ? sayBlock("Cho tôi xem lại tiền thối ạ", "chaw toy sem lai tien toy ah") : ""}

    ${lookalikeGuideHTML([...g.paid, ...g.got], { fold: true })}

    <button class="btn sec" data-act="close">${esc(T("Close"))}</button>`);

  const bi = $("#chBill");
  if (bi) {
    /* Ghi vào state theo từng phím nhưng KHÔNG vẽ lại: renderChange()
       dựng lại innerHTML, tức là thay thế chính cái ô đang gõ và ném con
       trỏ về đầu. Vẽ lại khi rời ô — và mỗi cú chạm mệnh giá cũng đọc
       lại ô này trước, nên con số không bao giờ cũ hơn một thao tác. */
    bi.oninput = () => { S.chg.bill = Number(bi.value) || 0; };
    bi.onchange = () => renderChange();
  }
}

/** Đọc ô hoá đơn về state trước khi vẽ lại vì bất kỳ lý do gì. */
function syncChangeBill() {
  const bi = $("#chBill");
  if (bi) S.chg.bill = Number(bi.value) || 0;
}

/* Đối chiếu tờ hoá đơn với phiếu đã cùng đọc trước bữa ăn.

   Khối này KHÁC hẳn khối "Not on your menu scan" ngay trên nó. Khối kia so
   với những gì khách ĐÃ GỌI; khối này so với những gì hai bên ĐÃ CÙNG ĐỌC
   và người bán đã gật đầu — kể cả trọng lượng con cá và phần trăm phụ thu.
   Đó là hai mức bằng chứng khác nhau, nên không gộp làm một.

   Không kết tội: thoathuan.js trả về chỗ lệch và phần những món gọi thêm
   KHÔNG giải thích được, còn chữ dùng ở đây nói việc làm được. */
/* Đối chiếu khi KHÔNG có hoá đơn giấy — chỉ có con số người bán nói ra và
   khách vừa gõ vào ô "The bill".

   Đây là ca của quán vỉa hè, tức đúng nhóm người dùng cả sản phẩm sinh ra
   để phục vụ, và trước bản này nó là ca DUY NHẤT không khép được vòng: tấm
   phiếu đóng dấu xong rồi nằm im, vì đường đối chiếu chỉ chạy khi có hoá
   đơn quét được. Phần lớn hàng vỉa hè không in hoá đơn bao giờ.

   Không có dòng nào để tách "món gọi thêm" khỏi "một dòng đội giá", nên
   thoathuan.js cố ý không đoán nguyên nhân — nó nói lệch bao nhiêu và bảo
   nhờ người bán đọc lại từng món. */
const doiChieuTongHTML = anToan(function (tong) {
  const kq = TT.doiChieuTong(S.phieu, tong);
  if (!kq) return "";
  const vi = curLang() === "vi";
  return `<div class="row" style="cursor:default;border-top:1px solid var(--line)">
    <span class="dot" data-l="${kq.viec === "khop" ? "ok" : "high"}"></span>
    <span><span class="nm">${esc(TT.cauDoiChieu(kq, vi ? "vi" : "en"))}</span>
      <span class="note">${esc(TT.cauXacNhan(S.phieu, vi ? "vi" : "en"))} ${
        new Date(S.phieu.xacNhan.luc).toLocaleTimeString("vi-VN",
          { hour: "2-digit", minute: "2-digit" })}</span></span>
    <span class="amt">${fmtVND(kq.tongPhieu)}<small>on the slip</small></span>
  </div>`;
});

const doiChieuPhieuHTML = anToan(function (rows) {
  const kq = TT.doiChieu(S.phieu, rows.map((r) => ({ ten: r.label, thanhTien: r.price })));
  if (!kq) return "";
  const cau = TT.cauDoiChieu(kq, curLang() === "vi" ? "vi" : "en");
  return `
    <h2 class="sect">${esc(TT.CAU.tieuDe.en)}</h2>
    <div class="row" style="cursor:default">
      <span class="dot" data-l="${kq.viec === "khop" ? "ok" : kq.viec === "co-dong-moi" ? "warn" : "high"}"></span>
      <span><span class="nm">${esc(cau)}</span>
        <span class="note">${esc(TT.cauXacNhan(S.phieu, "en"))} ${new Date(S.phieu.xacNhan.luc)
          .toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}</span></span>
      <span class="amt">${fmtVND(kq.tongPhieu)}<small>on the slip</small></span>
    </div>
    ${kq.themVao.length ? `<p class="src">${kq.themVao.length} line${
      kq.themVao.length === 1 ? "" : "s"} not on the slip, ${fmtVND(kq.giaThemVao)} in total${
      Math.abs(kq.conLai) > TT.BO_QUA_LECH
        ? ` — that still leaves ${fmtVND(Math.abs(kq.conLai))} unexplained.` : "."}</p>` : ""}`;
});

/* Hoá đơn do model đọc có TỰ KHỚP với chính nó không (docanh.js doiChieuHoaDon).
   Không sửa số nào: lệch thì chỉ báo, để người dùng nhìn lại tờ giấy. */
const doiChieuAIHTML = anToan(function () {
  const d = S.doiChieuAI;
  if (!d || (d.viec !== "khop" && d.viec !== "lech")) return "";
  if (d.viec === "khop") return `<div class="warnbox okbox">${esc(T("The lines add up to the total printed on the bill."))}</div>`;
  return `<div class="warnbox">${esc(T("The lines do not add up to the printed total, so one number may have been misread. Check the paper."))}
    <br>${fmtVND(d.tinhRa)} read · ${fmtVND(d.tong)} printed</div>`;
});

const EXTRA_LABELS = {
  "Wet wipes · khăn lạnh": () => T("Wet wipes"),
  "Iced tea · trà đá": () => T("Iced tea"),
  "Peanuts · đậu phộng": () => T("Peanuts"),
};

function billExtrasHTML(rows, rawText) {
  const ex = inspectBillExtras(rows, rawText);
  if (!ex.hasAny) {
    return `<div class="warnbox infobox">${I.alertDot}<span>${esc(T("Check whether VAT (8–10%), service charge (5%), or wet wipes/tea are added separately."))}</span></div>`;
  }
  const found = [];
  if (ex.hasVat) found.push(`${T("VAT / tax line")}${ex.vatRate ? ` (${ex.vatRate})` : ""}`);
  if (ex.hasService) found.push(`${T("Service charge")}${ex.serviceRate ? ` (${ex.serviceRate})` : ""}`);
  for (const item of ex.tableExtras) {
    found.push(EXTRA_LABELS[item] ? EXTRA_LABELS[item]() : item);
  }
  return `<div class="warnbox infobox">${I.alertDot}<div><b>${esc(T("Extras spotted on this bill"))}</b><br>${found.map((x) => esc(x)).join(" · ")}</div></div>`;
}

function showBillResult(rows) {
  // Giữ lại để nút "Split this bill" dựng được màn chia mà không phải quét lại.
  S.billRows = rows;
  const ordered = new Map(S.session.map((r) => [r.id, r]));
  const matched = [], extra = [];
  for (const r of rows) (r.id && ordered.has(r.id) ? matched : extra).push(r);
  const total = rows.reduce((a, r) => a + r.price, 0);
  const expected = S.session.reduce((a, r) => a + r.price, 0);
  setEdge(extra.length ? "high" : "ok");

  openSheet(`
    <h3>${esc(T("Bill check"))}</h3>
    <p class="src">${S.session.length ? `Matched against ${S.session.length} item${S.session.length===1?"":"s"} from the menu you scanned` : "No menu scanned yet — showing the bill as read"}</p>
    ${wave()}
    ${matched.map(rowHTML).join("")}
    ${extra.length ? `<h2 class="sect" style="color:var(--son)">${esc(T("Not on your menu scan"))}</h2>${extra.map(rowHTML).join("")}` : ""}
    <div class="row" style="border-top:1px solid var(--line);margin-top:6px">
      <span></span><span class="nm">${esc(T("Bill total"))}</span><span class="amt">${fmtVND(total)}</span></div>
    ${S.session.length ? `<div class="warnbox ${extra.length ? "" : "okbox"}">
      ${extra.length
        ? `${extra.length} line${extra.length===1?"":"s"} you didn't order. Expected ${fmtVND(expected)}.`
        : `Every line matches what you ordered.`}</div>` : ""}
    ${doiChieuPhieuHTML(rows)}
    ${doiChieuAIHTML()}
    ${billExtrasHTML(rows, S.lastBillRaw)}
    ${rows.length > 1 ? `<button class="btn pri" data-act="splitOpen">${I.coins}${esc(T("Split this bill"))}</button>` : ""}
    <button class="btn sec" data-act="chOpen">${esc(T("Check my change"))}</button>
    ${extra.length ? sayBlock("Cho tôi xem lại hoá đơn", "chaw toy sem lai hwa dun") : ""}
    <button class="btn sec" data-act="show">${esc(T("Say it in Vietnamese"))}</button>
        <button class="btn sec" data-act="close">${esc(T("Close"))}</button>`);
}

/* Lớp phiên âm tên là `sayph`, KHÔNG phải `ph`.
   `.ph` là lớp của khung ảnh: width 100%, viền, nền giấy, bo góc, cộng
   thêm một lớp phủ gradient qua ::after. Đặt nó lên một <span> chữ trong
   khối say làm dòng phiên âm biến thành một mảng xám đặc che kín chính
   nó — nghĩa là hướng dẫn phát âm, thứ duy nhất khiến khối này có ích với
   người không đọc được tiếng Việt, đã không hiện ra suốt từ đầu.
   Cùng loại va chạm tên lớp với `.hint` trước đây. */
const sayBlock = (vi, ph) => `<button class="say" data-say="${esc(vi)}">
  <span><span class="vi">${esc(vi)}</span><span class="sayph">${esc(ph)}</span></span>
  <span class="spk">${spkIcon}</span></button>`;

const manualBlock = (kind = "menu") => `
  <h2 class="sect">${esc(T("Use a photo you already have"))}</h2>
  <p class="muted">${kind === "cash" ? "Pick a photo of the notes." : "Pick a photo of the menu."}
    ${esc(T("An AI reader reads it when you're online and the photo is not stored. Offline, it is read on this device."))}</p>
  <button class="btn sec" data-act="pickfile">${esc(T("Choose a photo"))}</button>
  <input id="mFile" type="file" accept="image/*" hidden>

  <h2 class="sect">${esc(T("Enter by hand"))}</h2>
  <p class="muted">${kind === "cash" ? "Type the notes you're holding, one per line." : "Type an item and its price. Nón Lá never leaves you stuck."}</p>
  <div class="manual">
    <input id="mName" placeholder="${kind === "cash" ? "500000" : "Cao lầu"}" ${kind==="cash"?'inputmode="numeric"':""}>
    <input id="mPrice" placeholder="${kind === "cash" ? "× 1" : "55000"}" inputmode="numeric">
  </div>
  <button class="btn pri" data-act="manual" data-kind="${kind}">${esc(T("Check it"))}</button>`;

/* ── xử lý quét ───────────────────────────────────────────── */
async function doScan() {
  if (!S.ready) return toast(T("Still loading local prices — one moment"));
  if (S.mode === "dish") return doDishScan();
  /* Model thị giác đọc ảnh MÀU nguyên bản tốt hơn ảnh đã xám hoá cho OCR, nên
     lấy bản màu ra chuỗi trước — grabFrame() dưới đây vẽ đè lên cùng một canvas. */
  S.anhMau = anhChoAI(grabFrame({ colour: true }));
  const c = grabFrame();
  /* Giữ một bản MÀU của khung vừa chụp: chụp nhầm vào đĩa bánh xèo ở chế độ
     Menu thì OCR không ra dòng giá nào, và màn kết quả mời nhận diện món trên
     CHÍNH tấm ảnh ấy — không bắt người dùng đổi chế độ rồi chụp lại. */
  S.khungMau = S.mode === "menu" && c ? grabFrame({ colour: true }) : null;
  if (!c) {
    openSheet(`<h3>${esc(T("No camera image"))}</h3>
      <p class="src">${esc(T("This device has no usable camera, or the page isn't served over HTTPS."))}</p>
      ${manualBlock(S.mode === "cash" ? "cash" : "menu")}
      <button class="btn sec" data-act="close">${esc(T("Close"))}</button>`);
    return;
  }
  /* Chế độ Cash thử ĐỌC BẰNG HÌNH DẠNG trước, rồi mới tới OCR.
     Hai đường bổ nhau chứ không thay nhau: model nhận được tờ gấp, tờ
     dưới đèn vàng — những ca OCR chịu; OCR đọc được cả xấp trải phẳng
     nhiều tờ khác mệnh giá, thứ một bộ phân loại một-nhãn không làm nổi.

     tien.js trả null khi ngưỡng chưa hiệu chuẩn, khi không nạp được
     model, hoặc khi dưới ngưỡng tin cậy — cả ba đều rơi về OCR, và
     KHÔNG ca nào được đọc thành "không có tờ tiền nào". */
  if (S.mode === "cash") {
    const t = await Tien.doc(c).catch(() => null);
    if (t) return showCashResult(String(t.menhGia), { tuHinh: t });
  }
  return doKhung(c);
}

/* Phần xử lý SAU khi đã có một khung ảnh — dùng chung cho ảnh từ camera
   và ảnh người dùng chọn từ máy. Tách ra vì hai đường phải cho ra đúng
   một kết quả: một đường đọc kỹ hơn đường kia là hai sản phẩm khác nhau
   nằm trong cùng một app. */
async function doKhung(c) {
  if (S.mode === "cash") {
    const t = await Tien.doc(c).catch(() => null);
    if (t) return showCashResult(String(t.menhGia), { tuHinh: t });
  }
  /* Model thị giác đọc TRƯỚC, OCR trên máy là đường lui. Model đọc được thực
     đơn viết tay, hoá đơn nhiệt mờ, nắm tiền thối; OCR thì không. Nhưng model
     cần mạng và cần máy chủ bật — thiếu một trong hai là null và đi tiếp bằng
     OCR như cũ, không ca nào dừng ở đây. */
  S.doiChieuAI = null;
  const ai = S.aiDoc !== false ? await docBangModel(S.mode) : null;
  if (ai && ai.loi === "rate") toast(T("Too many AI reads in a few minutes — reading on this device instead"));
  else if (ai) {
    const text = DocAnh.sangVanBan(ai);
    if (text.trim()) {
      S.doiChieuAI = ai.loai === "bill" ? { ...ai.doiChieu, tong: ai.tong } : null;
      return handleText(text, null);
    }
  }
  const { text, conf } = await ocr(c);
  handleText(text, conf);
}

/* Ảnh màu của khung vừa chụp, nén JPEG để gửi đi. Quá lớn thì thu nhỏ rồi nén
   mạnh hơn — hàm máy chủ nhận tối đa ~1,5 MB sau khi mã hoá. Trả null khi
   không có khung. */
function anhChoAI(c) {
  if (!c || !c.width) return null;
  let url = c.toDataURL("image/jpeg", 0.82);
  if (url.length > 1_400_000) {
    const k = 1200 / Math.max(c.width, c.height), t = document.createElement("canvas");
    t.width = Math.round(c.width * k); t.height = Math.round(c.height * k);
    t.getContext("2d").drawImage(c, 0, 0, t.width, t.height);
    url = t.toDataURL("image/jpeg", 0.7);
  }
  return url.length <= 1_450_000 ? url : null;
}

async function docBangModel(loai) {
  if (!S.anhMau) return null;
  const busy = $("#busy"), txt = $("#busyTxt"), pct = $("#busyPct");
  busy.classList.add("on");
  txt.textContent = loai === "cash" ? "Counting the notes…" : "Reading the photo…";
  pct.textContent = "sending one photo";
  try { return await DocAnh.docAnh(loai, S.anhMau); }
  finally { busy.classList.remove("on"); }
}

/* ── ẢNH CHỌN TỪ MÁY ──────────────────────────────────────────
   VÌ SAO CẦN, NGOÀI CHUYỆN CHỤP ẢNH CHO HỒ SƠ
   Camera hỏng là hoàn cảnh THẬT và thường: người dùng lỡ bấm "Block" ở
   hộp xin quyền, máy để bàn không có camera, trang mở qua http trong
   lớp học. Trước đây cả ba ca ấy chỉ còn đường gõ tay từng dòng một —
   trong khi ảnh tấm thực đơn đã nằm sẵn trong máy họ.

   Ảnh KHÔNG rời khỏi máy: nó được vẽ vào canvas rồi đọc chữ ngay tại
   chỗ, đúng đường mà ảnh camera đi. Không có lời gọi mạng nào. */
async function quetTepAnh(file) {
  if (!file) return;
  if (!/^image\//.test(file.type)) return toast(T("Pick an image file"));
  closeSheet();
  const busy = $("#busy");
  busy.classList.add("on");
  try {
    const bm = await createImageBitmap(file);
    S.anhMau = anhChoAI(veVaoKhung(bm, { colour: true }));   // bản màu cho model đọc ảnh
    const c = veVaoKhung(bm, { colour: S.mode === "dish" });
    S.khungMau = S.mode === "menu" ? veVaoKhung(bm, { colour: true }) : null;
    bm.close?.();
    if (S.mode === "dish") return doDishKhung(c);
    return doKhung(c);
  } catch (e) {
    toast(T("Could not read that image"));
  } finally {
    busy.classList.remove("on");
  }
}

/* Vẽ một ảnh vào ĐÚNG khung mà grabFrame() dùng, với đúng phép xám hoá
   và tăng tương phản. Viết lại phép xử lý ở đây là tự tạo ra hai kết quả
   khác nhau cho cùng một tấm thực đơn. */
function veVaoKhung(img, { colour = false } = {}) {
  const c = $("#shot");
  const W = Math.min(img.width, 1600), sc = W / img.width;
  c.width = W; c.height = Math.round(img.height * sc);
  const g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(img, 0, 0, c.width, c.height);
  if (colour) return c;
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    let y = 0.299 * d[i] + 0.587 * d[i+1] + 0.114 * d[i+2];
    y = Math.max(0, Math.min(255, (y - 128) * 1.45 + 128));
    d[i] = d[i+1] = d[i+2] = y;
  }
  g.putImageData(im, 0, 0);
  return c;
}

/* ── quét MÓN: ảnh đồ ăn → món gì → giá bao nhiêu ─────────────
   Khác hẳn ba chế độ kia ở một điểm phải nói thẳng: nó CẦN MẠNG và cần
   khoá. OCR chạy trên máy, còn nhận diện vật thể thì không có model nào
   đủ nhỏ để nhét vào một PWA. Nên khi không có mạng, chế độ này phải
   nhường đường cho lối chọn tay chứ không được để người dùng đứng chờ.  */
async function doDishScan() {
  /* Không có khoá riêng thì hỏi hàm máy chủ có bật không. Chỉ khi CẢ HAI đều
     không có mới rơi về chọn món bằng tay — trước đây thiếu khoá riêng là
     dừng luôn, tức gần như mọi người dùng đều không quét được món. */
  if (!Img.hasKey() && !(await Img.mayChuNhanMon())) {
    return openSheet(`<h3>${esc(T("Dish recognition is not on yet"))}</h3>
      <p class="src">${esc(T("Reading a photo of food takes a vision model, which runs online. Text on menus is read on your own device and always works offline."))}</p>
      <div class="warnbox infobox">${I.clock}<span>You can add your own key under
        <b>${esc(T("You → Illustrations"))}</b>, or just pick the dish by hand below.</span></div>
      ${dishPickerHTML()}
      <button class="btn sec" data-act="close">${esc(T("Close"))}</button>`);
  }
  const c = grabFrame({ colour: true });
  if (!c) {
    return openSheet(`<h3>${esc(T("No camera image"))}</h3>
      <p class="src">${esc(T("This device has no usable camera, or the page isn't served over HTTPS."))}</p>
      ${dishPickerHTML()}
      <button class="btn sec" data-act="close">${esc(T("Close"))}</button>`);
  }
  return doDishKhung(c);
}

/* Cùng lý do tách như doKhung(): ảnh chọn từ máy phải đi đúng đường mà
   ảnh camera đi. */
async function doDishKhung(c) {
  const busy = $("#busy"), txt = $("#busyTxt"), pct = $("#busyPct");
  busy.classList.add("on");
  txt.textContent = "Looking at the dish…";
  pct.textContent = "sending one photo";
  try {
    // JPEG .72: ảnh món không cần nét từng sợi mì, mà mỗi KB là thời gian
    // chờ thật của người đang đứng trước bát bún.
    const top = await Img.identifyDish(c.toDataURL("image/jpeg", 0.72), S.dishes);
    showDishGuess(top);
  } catch (e) {
    openSheet(`<h3>${esc(T("Could not read the photo"))}</h3>
      <p class="src">${esc(e.message || String(e))}</p>
      ${dishPickerHTML()}
      <button class="btn sec" data-act="close">${esc(T("Close"))}</button>`);
  } finally {
    busy.classList.remove("on");
  }
}

const dishPickerHTML = () => `
  <h2 class="sect">${esc(T("Pick the dish yourself"))}</h2>
  <div class="manual" style="grid-template-columns:1fr">
    <select id="dishPick" style="border:1px solid var(--line);border-radius:12px;padding:11px 12px;font-size:14px;background:#fff">
      ${S.dishes.map((d) => `<option value="${esc(d.id)}">${esc(d.vi)} — ${esc(d.en || "")}</option>`).join("")}
    </select>
  </div>
  <button class="btn pri" data-act="dishPick">${esc(T("See the local price"))}</button>`;

/* Kết quả nhận diện. KHÔNG tự chốt một món rồi phán giá luôn: model chỉ
   đạt 71–98% ngay cả khi đã ép chọn trong danh sách, và ở đây đoán sai
   nghĩa là so với khoảng giá của một món khác hẳn. Người dùng xác nhận
   trước, app nói giá sau. */
function showDishGuess(top) {
  if (!top.length) {
    return openSheet(`<h3>${esc(T("Not a dish it knows"))}</h3>
      <p class="src">Nothing in the local list matched this photo. That doesn't mean the dish
        is unusual — the list only covers ${S.dishes.length} dishes so far.</p>
      ${dishPickerHTML()}
      <button class="btn sec" data-act="close">${esc(T("Close"))}</button>`);
  }
  openSheet(`
    <h3>${esc(T("Is this what you're looking at?"))}</h3>
    <p class="src">${esc(T("Read from your photo · tap to confirm"))}</p>
    ${wave()}
    ${top.map(({ id, confidence }) => {
      const d = dishById(id), st = stat(id);
      return `<button class="row guess" data-dish="${esc(id)}">
        <span class="dot" data-l="${st ? "ok" : "unknown"}"></span>
        <span><span class="nm">${esc(d?.vi || id)}</span>
          <span class="note">${d ? esc(d.en) : ""} · ${confidence}% sure</span></span>
        <span class="amt">${st ? money(st.p50) : "—"}<small>typical</small></span>
      </button>`;
    }).join("")}
    <div class="warnbox infobox">${I.alertDot}<span>A photo tells you <b>what the dish is</b>,
      never what this seller charges. Confirm the dish, then scan the menu or enter the price
      you were quoted to get a verdict.</span></div>
    ${dishPickerHTML()}
    <button class="btn sec" data-act="close">${esc(T("Close"))}</button>`);
}

function handleText(text, conf) {
  if (!S.ready) return toast(T("Still loading local prices — one moment"));
  if (S.mode === "cash") return showCashResult(text);
  const pairs = parseMenu(text);
  const rows = judgeRows(pairs);
  /* Bẫy đơn vị đọc từ VĂN BẢN THÔ, không đọc từ rows: parseMenu() đã bỏ
     phần đuôi "/100g" đi để lấy được cặp tên-giá, nên tới rows thì thông
     tin đơn vị không còn nữa. Đây là chỗ duy nhất còn giữ nguyên dòng gốc. */
  const traps = Units.scanTraps(String(text || "").split(/\r?\n/));
  if (S.mode === "bill") { S.lastBillRaw = String(text || ""); showBillResult(rows); logScan(rows, "bill"); }
  else { showMenuResult(rows, conf, traps); logScan(rows, "menu"); }
}

/* Dải giá suy ra cho những món vùng này chưa có số đo.
   Trả về mảng rỗng khi không suy được — im lặng đúng hơn một con số bịa. */
function predictedFor(rows) {
  try {
  const zones = S.prices;              // S.prices CHÍNH LÀ bảng vùng, không bọc thêm lớp nào
  if (!zones || !S.zone) return [];
  const base = Predict.dishBase(zones), factor = Predict.zoneFactor(zones, base);
  const out = [];
  for (const r of rows) {
    if (!r.id || r.v.level !== "unknown") continue;
    const p = Predict.predict(zones, S.zone, r.id, { base, factor });
    if (p) out.push({ ...r, p });
  }
  return out;
  } catch { return []; }
}

function logScan(rows, kind) {
  let ghi = 0;
  for (const r of rows) {
    if (!r.id) continue;
    journal.add({ kind, id: r.id, label: r.label, price: r.price, level: r.v.level,
      over: r.v.level === "high" && r.st ? r.price - r.st.p50 : 0, zone: S.zone });

    /* MỖI LẦN QUÉT LÀ MỘT PHÉP ĐO, KHÔNG CHỈ MỘT CÂU TRA CỨU.
       Cho tới bản này, một lần quét đọc được 5–30 dòng giá có toạ độ và có
       mốc thời gian, rồi vứt hết ngay sau khi vẽ xong thẻ kết quả — chỉ giữ
       lại một dòng trong nhật ký hoạt động, mà nhật ký thì bị cắt bớt khi đầy.

       Kho giá thật (survey.js) và đường dẫn nó vào bảng giá (localprices.js)
       đã có sẵn từ trước; thiếu đúng dòng này. Nối vào thì một người đi ăn
       ba bữa mỗi ngày đóng góp vài chục quan sát mà không phải gõ gì, và
       trust.js sẽ tự đổi nhãn từ "estimate" sang "measured" khi đủ mẫu.

       Chỉ ghi vào máy của chính người dùng. Không có gì rời khỏi thiết bị ở
       bản này — lời hứa "ảnh quét không rời khỏi máy" không đổi, và dữ liệu
       trích ra cũng vậy cho tới khi có màn xin phép tường minh. */
    /* "manual" cũng tính. Người dùng gõ tay một cái giá vừa được báo chính là
       việc survey.js sinh ra để phục vụ — loại nó ra là bỏ đúng đường đóng
       góp đáng tin nhất, vì không có OCR đọc nhầm số ở giữa. Chỉ khác nguồn:
       OCR sai kiểu đọc nhầm chữ số, tay sai kiểu bấm nhầm phím. */
    const src = kind === "manual" ? "hand" : "scan";
    /* Dòng tự khai phân khúc khác KHÔNG được vào kho giá quan sát.
       Kho này là thứ sẽ THAY dải hạt giống khi đủ mẫu, nên ghi 500.000₫
       của "Phở bò phiên bản fine dining" vào đó là tự tay đẩy dải giá phở
       vỉa hè lên — cùng một lỗi trộn phân khúc đã phải đi sửa ở
       menuband.mjs, chỉ khác đường vào. Dòng ấy vẫn nằm trong nhật ký
       hoạt động phía trên: người dùng vẫn thấy mình đã ăn gì. */
    if ((kind === "menu" || kind === "bill" || kind === "manual") && !r.pk) {
      Survey.add({ zone: S.zone, dishId: r.id, price: r.price, src });
      ghi++;
    }
  }
  if (ghi) { refreshTally(); refreshCoSo(); }
}

/* ── Tab Eat ──────────────────────────────────────────────
   Trên cùng: món đặc trưng của vùng, kèm cơ sở đáng tin nhất
   phục vụ món đó. Kéo xuống: các món khác, dùng LẠI đúng thẻ
   .dish-card của hàng "Signature dishes" — một hình thức, hai
   ngữ cảnh, nên người dùng chỉ phải học một lần.
   ───────────────────────────────────────────────────────── */

/* Cơ sở tiến cử = quán ĐẠT CHUẨN có nhiều lượt quét độc lập nhất
   trong số những quán phục vụ món đặc trưng của vùng. Chọn theo dữ
   liệu, không gán tay — nếu quán tuột huy hiệu thì nó tự rời khỏi đây. */
function featured() {
  const z = zone();
  const sig = z.signature || Object.keys(z.items || {})[0];
  const cands = S.places
    .filter((p) => p.zone === S.zone && p.known.includes(sig) && dgOf(p).muc === "fair")
    .sort((a, b) => dgOf(b).n - dgOf(a).n);
  return cands.length ? { place: cands[0], dishId: sig } : null;
}

/* Thẻ món dùng chung cho hàng ngang và danh sách dọc */
function dishCardHTML(dishId, price) {
  const d = dishById(dishId);
  if (!d) return "";
  const st = stat(dishId);
  const show = price ?? st?.p50 ?? null;
  return `<button class="dish-card" data-dish="${esc(dishId)}">
    ${dishPhoto(d, "1/1")}
    <span>
      <span class="nm">${esc(d.vi)}</span>
      <span class="amt">${show != null ? money(show) : "—"}<small>${esc(d.unit || "")}</small></span>
      <span class="desc">${esc(d.en)}${st ? ` · typical ${fmtVND(st.p25)}–${fmtVND(st.p75)}` : ""}</span>
    </span>
  </button>`;
}

/* Thanh so giá: vị trí của một mức giá trên dải p25 → p95 của vùng */
function priceCheckHTML(place, dishId) {
  const st = stat(dishId), d = dishById(dishId);
  /* Giá của CHÍNH quán này chỉ có khi ai đó đã quét menu ở đây. Bản trước
     lấy place.prices — số hạt giống — nên thanh so giá vẽ một cái chấm ở
     một vị trí không ai đo được. Chưa quét thì không vẽ thanh nào. */
  const q = daQuetTai(place.id, dishId);
  const paid = q?.gia;
  if (!st || paid == null) return "";
  const lo = st.p25, mid = st.p50, hi = st.p95;
  const pct = Math.max(4, Math.min(96, ((paid - lo) / Math.max(1, hi - lo)) * 100));
  const inside = paid <= st.p75;
  return `<section class="pricecheck">
    <div class="hd">
      <span class="spark" aria-hidden="true">${I.spark}</span>
      <div>
        <h3>${esc(T("Price check"))}</h3>
        <p>Compared with the local range for ${esc(d.vi)}</p>
      </div>
      <span class="verdict ${inside ? "in" : "out"}">
        ${inside ? I.check : I.trendUp}${inside ? "Inside local range" : "Above local range"}</span>
    </div>
    <div class="pcbar">
      <div class="lead">
        <span class="who">${esc(place.name)}</span>
        <span class="amt">${fmtVND(paid)}</span>
      </div>
      <div class="track" role="img"
        aria-label="${esc(place.name)} charges ${fmtVND(paid)}; local range ${fmtVND(lo)} to ${fmtVND(hi)}, average ${fmtVND(mid)}">
        <span class="fill" style="width:${pct}%"></span>
        <span class="mark ${inside ? "" : "out"}" style="left:${pct}%">
          ${inside ? I.shield : I.trendUp}</span>
      </div>
      <div class="scale">
        <div>${esc(T("Local low"))}<b>${fmtVND(lo)}</b></div>
        <div>${esc(T("Average"))}<b>${fmtVND(mid)}</b></div>
        <div>${esc(T("Local high"))}<b>${fmtVND(hi)}</b></div>
      </div>
    </div>
    <p class="seedwarn">Based on ${st.n} places recorded nearby, updated ${esc(zone().updated)}.
      Reference prices are seed data, not a completed field survey.</p>
  </section>`;
}

// Prices quoted by third-party articles. These are not field measurements,
// a venue's current menu, or inputs to price verdicts.
function giaCongBoHTML(rows, expanded = false) {
  if (!rows.length) return "";
  const lang = curLang();
  const title = T("Prices reported by external sources");
  const warning = T("Quoted from published articles, not verified by Nón Lá. Portions and dates vary; ask the seller before ordering.");
  return `<details class="card" ${expanded ? "open" : ""}><summary>${esc(title)} (${rows.length})</summary>
    <p class="src">${esc(warning)}</p>
    ${rows.map(r => {
      const max = Number.isFinite(r.price_max_vnd) && r.price_max_vnd >= r.price_vnd ? r.price_max_vnd : null;
      const price = max && max !== r.price_vnd ? `${fmtVND(r.price_vnd)}–${fmtVND(max)}` : fmtVND(r.price_vnd);
      const site = new URL(r.source_url).hostname.replace(/^www\./, "");
      const meta = formatPublishedMeta(r.shop, r.unit, lang, T);
      return `<div class="row"><span><span class="nm">${esc(r.dish)}</span>
        <span class="note">${esc(meta)}</span>
        <span class="note">${r.source_date ? `${esc(T("Date in dataset"))}: ${esc(r.source_date)} · ` : ""}<a href="${esc(r.source_url)}" target="_blank" rel="noopener noreferrer">${esc(site)} ↗</a></span></span>
        <span class="amt">${esc(price)}</span></div>`;
    }).join("")}</details>`;
}

const meInitial = () => (((Auth.profile()?.name || Local.name() || "").trim()[0]) || "N").toUpperCase();
document.addEventListener("click", (ev) => {
  const g = ev.target.closest?.("[data-gotab]");
  if (g) go(g.dataset.gotab);
});

/* ── danh mục món ở tab Eat (suy từ mã món, không thêm dữ liệu) ── */
const EAT_CATS = [
  { k: "all", label: "All", ico: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>' },
  { k: "noodle", label: "Noodles", img: "cao-lau", ico: '<path d="M3 11h18a9 9 0 0 1-18 0z"/><path d="M8 7.5c0-1.6 1.2-1.6 1.2-3.2M12 7.5c0-1.6 1.2-1.6 1.2-3.2"/><path d="m15 8 5.5-4.5"/>' },
  { k: "rice", label: "Rice", img: "com-ga-hoi-an", ico: '<path d="M3 13h18a9 8 0 0 1-18 0z"/><path d="M6 13a6 5 0 0 1 12 0"/>' },
  { k: "drink", label: "Drinks", img: "ca-phe-sua-da", ico: '<path d="M6 8h12l-1.5 12h-9z"/><path d="M12 8V3l3-1"/>' },
  { k: "snack", label: "Snacks", img: "banh-mi", ico: '<path d="M5 19 19 5"/><circle cx="8" cy="8" r="2.4"/><circle cx="13" cy="13" r="2.4"/><circle cx="17.5" cy="17.5" r="1.6"/>' },
  { k: "sweet", label: "Sweets", img: "che", ico: '<path d="M5 11h14v8H5z"/><path d="M5 11a7 5 0 0 1 14 0"/><path d="M12 6V3"/>' },
];
function eatCatOf(id) {
  if (/^(ca-phe|bia|nuoc|tra|sinh-to)/.test(id)) return "drink";
  if (/^(che|kem-bo|banh-flan|xi-ma)/.test(id)) return "sweet";
  if (/^(com-|xoi|chao-long)/.test(id)) return "rice";
  if (/^(mi-|pho-|bun-|hu-tieu|cao-lau|hoanh-thanh|banh-canh)/.test(id)) return "noodle";
  return "snack";
}
const EAT_DIET_CHIPS = [
  { id: "no-pork", label: "No pork" },
  { id: "vegetarian", label: "Vegetarian" },
  { id: "no-seafood", label: "No seafood" },
  { id: "no-peanut", label: "No peanuts" },
  { id: "no-spicy", label: "No spicy" },
];

function eatHeroImg(zoneId) {
  const lm = (S.maps[zoneId]?.landmarks || []).filter((l) => l.img);
  const pick = lm.find((l) => l.star) || lm[0];
  return pick ? `assets/sights/${pick.img}.jpg` : "assets/web/hero-riverside.jpg";
}

function renderEat(filter = "") {
  const z = zone();
  const f = featured();
  const q = filter.trim().toLowerCase();
  const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
  const nq = norm(filter.trim());

  const eatCat = S.eatCat || "all";
  const eatDiets = Array.isArray(S.eatDiets) ? S.eatDiets : [];

  // Lọc cả hero, dải món đặc trưng và kết quả quán theo bộ lọc dị ứng đang bật.
  const heroDish = f ? dishById(f.dishId) : null;
  const heroStat = f ? stat(f.dishId) : null;
  const showHero = Boolean(
    f && (!eatDiets.length || !heroDish || assessDishDiet(heroDish, eatDiets).status !== "avoid"),
  );
  const sigKnown = showHero
    ? (eatDiets.length
        ? f.place.known.filter((k) => {
            const kd = dishById(k);
            return !kd || assessDishDiet(kd, eatDiets).status !== "avoid";
          })
        : f.place.known)
    : [];

  const matchFamous = nq
    ? (S.famous || []).filter((fm) => {
        if (eatDiets.length && fm.dish) {
          const fd = dishById(fm.dish);
          if (fd && assessDishDiet(fd, eatDiets).status === "avoid") return false;
        }
        const text = norm(`${fm.name} ${fm.street || ""} ${fm.province || ""} ${fm.category || ""} ${fm.note || ""} ${fm.source || ""}`);
        return text.includes(nq);
      }).sort((a, b) => Number(b.zone === S.zone) - Number(a.zone === S.zone))
    : [];
  const matchedDishIds = new Set(matchFamous.map((fm) => fm.dish).filter(Boolean));

  // Món khác trong vùng: chỉ bỏ qua món đã hiển thị ở hàng Signature phía trên
  const shown = new Set(sigKnown);
  const rest = !nq
    ? S.dishes.filter((d) => (z.items && z.items[d.id]) && !shown.has(d.id))
    : S.dishes.filter((d) => {
        const hitDish = norm(`${d.vi} ${d.en} ${(d.aliases || []).join(" ")}`).includes(nq);
        const hitPlace = matchedDishIds.has(d.id);
        return hitDish || hitPlace;
      }).sort((a, b) => {
        // Ưu tiên món có sẵn trong vùng hiện tại trước
        const inA = (z.items && z.items[a.id]) ? 1 : 0;
        const inB = (z.items && z.items[b.id]) ? 1 : 0;
        return inB - inA;
      });

  let restShown = eatCat === "all" ? rest : rest.filter((d) => eatCatOf(d.id) === eatCat);
  if (eatDiets.length) restShown = filterDishesByDiet(restShown, eatDiets);

  $("#eatBody").innerHTML = `
    ${/* Ăn gì là một tab GỐC, nó không có chỗ nào để "quay lại" — mũi tên ở đây
          trước kia đổ thẳng về màn quét, nên bấm back là mất chỗ đang đọc.
          Bỏ luôn. Dấu trang cũng bỏ: nút "Save trusted spot" ngay dưới hero làm
          đúng việc đó và nói rõ nó lưu cái gì. */""}
    <div class="eat-top">
      <button class="hd-av" data-gotab="me" aria-label="${esc(T("You"))}">${meInitial()}</button>
      <details class="eat-zone">
        <summary class="kick"><span class="pag" aria-hidden="true">${I.pagoda}</span>
          <span>${esc(z.name)}</span>${I.chevron}</summary>
        ${zoneRowHTML()}
      </details>
      <button class="iconbtn" aria-label="${esc(T("Must-Try Food Map"))}" data-act="foodMap">${I.pinSm}</button>
      <button class="iconbtn" aria-label="${esc(T("Share this place"))}" data-act="share">${I.share}</button>
    </div>

    <div class="eat-head-vui">
      ${Vui.heroMascot("eat")}
      ${Vui.vuiImg("sticker-heart-pho", { cls: "vui-eat-st", size: 44 })}
      <h1 class="t2 eat-hero-t"><span class="l">${esc(T("Hungry in"))}</span><b>${esc(String(z.name).split(" · ")[0])}?</b></h1>
    </div>
    <div class="manual eat-search">
      <input id="eatSearch" type="search" placeholder="${esc(T("Search a dish or eatery"))}" value="${esc(filter)}"
        aria-label="${esc(T("Search a dish or eatery"))}">
    </div>
    <div class="eat-cats" role="group" aria-label="Dish type">
      ${EAT_CATS.map((c) => `<button class="eat-cat" data-eatcat="${c.k}" data-t="${EAT_CATS.indexOf(c) % 6}" aria-pressed="${String(c.k === eatCat)}">
        ${c.img ? `<img src="assets/food/${c.img}.webp" alt="" loading="lazy" decoding="async">`
          : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${c.ico}</svg>`}
        <span>${esc(T(c.label))}</span></button>`).join("")}
    </div>
    <div class="eat-diets" role="group" aria-label="${esc(T("Dietary & allergy filters"))}">
      <button class="eat-diet" data-eatdiet="all" aria-pressed="${String(eatDiets.length === 0)}">${esc(T("All"))}</button>
      ${EAT_DIET_CHIPS.map((c) => `<button class="eat-diet" data-eatdiet="${esc(c.id)}" aria-pressed="${String(eatDiets.includes(c.id))}">${esc(T(c.label))}</button>`).join("")}
      <button class="eat-diet allergy-btn" data-act="allergyShow">${I.speech}<span>${esc(T("Allergy card"))}</span></button>
    </div>

    ${/* Ngày chay: MỘT dòng, và chỉ hai hôm mỗi tháng âm.
          Đây là chỗ nó có ích nhất — người dùng đang duyệt danh sách món để
          quyết định ăn gì, chứ không phải đang đứng trước một cái giá. Không
          lọc bỏ món mặn: quán vẫn bán, và khách vẫn có quyền gọi. Nói ra rồi
          để người ta tự chọn là đúng nếp của cả sản phẩm này. */""}
    ${chayLineHTML()}

    ${showHero ? `
    <section class="eat-hero">
      <span class="avwrap">
        ${placePhoto(f.place, "1/1")}
        <span class="seal" aria-hidden="true">${I.shield}</span>
      </span>
      <div>
        <h1 class="nm">${esc(f.place.name)}</h1>
        <p class="meta">${I.pinSm}${esc(f.place.street)} · ${esc(f.place.tier)}</p>
        <span class="pill ok" style="width:auto">${I.shield}Fair Price</span>
        <p class="blurb">${esc(heroDish.vi)} here has stayed inside the usual range in
          ${dgOf(f.place).trong} of ${dgOf(f.place).soSoSanh} scans recorded on this phone.</p>
      </div>
    </section>

    <div class="fact-grid">
      <div class="fact">
        <span class="hd"><span class="ico">${I.bowl}</span><span class="ttl">${esc(T("Known for"))}</span></span>
        <span class="val">${f.place.known.map((k) => esc(dishById(k)?.vi || k)).join(" · ")}</span>
        <span class="note">${esc(heroDish.en)}.</span>
      </div>
      <div class="fact">
        <span class="hd"><span class="ico">${I.coins}</span><span class="ttl">${esc(T("Typical price"))}</span></span>
        <span class="val"><b>${moneyRange(heroStat.p25, heroStat.p75)}</b><br>${esc(heroDish.unit || "")}</span>
        <span class="note">Range recorded across ${heroStat.n} nearby places.</span>
      </div>
      <div class="fact">
        <span class="hd"><span class="ico">${I.clock}</span><span class="ttl">${esc(T("Best time"))}</span></span>
        <span class="val">11:00 – 13:00<br>17:30 – 19:30</span>
        <span class="note">${esc(T("Local meal times — busiest at lunch and dinner."))}</span>
      </div>
    </div>

    ${priceCheckHTML(f.place, f.dishId)}

    ${sigKnown.length ? `
    <div class="sect-row">
      <span class="spark" aria-hidden="true">${I.spark}</span>
      <h2>${esc(T("Signature dishes"))}</h2>
      <span class="rule" aria-hidden="true"></span>
    </div>
    <div class="dish-rail">
      ${sigKnown.map((k) => dishCardHTML(k, daQuetTai(f.place.id, k)?.gia)).join("")}
    </div>` : ""}

    <button class="btn save" data-act="save">${I.bookmark}Save trusted spot</button>
    <p class="savenote">${esc(T("Saved places stay on this device and are easy to find later."))}</p>
    ` : (f && eatDiets.length ? "" : `<p class="muted" style="margin-top:18px">${esc(T("No badged place for this area yet — Nón Lá needs 20 independent scans before it will recommend one."))}</p>`)}

    <div class="sect-row">
      <span class="spark" aria-hidden="true">${I.spark}</span>
      <h2>${q ? "Search results" : "More dishes here"}</h2>
      <span class="rule" aria-hidden="true"></span>
    </div>

    ${matchFamous.length ? `
      <div class="famous-hits" style="margin-bottom:16px">
        <p class="kicker" style="margin:4px 0 8px">${curLang() === "vi" ? "Quán nổi tiếng khớp từ khoá" : "Eateries matching your search"} (${matchFamous.length})</p>
        ${matchFamous.slice(0, 10).map((fm) => {
          const d = dishById(fm.dish);
          const starBadge = fm.rating ? `⭐ ${fm.rating} (${Number(fm.reviews || 0).toLocaleString()} ${curLang() === "vi" ? "đánh giá" : "reviews"})` : "";
          const isTracked = S.places.some((p) => p.id === fm.id);
          return `<button class="row" ${isTracked ? `data-place="${esc(fm.id)}"` : `data-famous-id="${esc(fm.id)}"`}>
            <span class="dot" data-l="unknown"></span>
            <span>
              <span class="nm">${esc(fm.name)}</span>
              <span class="note">${esc(fm.street || fm.province || "")}${fm.province && fm.street && !fm.street.includes(fm.province) ? ` · ${esc(fm.province)}` : ""}${fm.note ? ` · ${esc(fm.note)}` : ""}</span>
              <span class="note" style="display:flex;gap:8px;align-items:center;margin-top:2px;flex-wrap:wrap">
                ${starBadge ? `<span style="color:#d97706;font-weight:600">${starBadge}</span>` : ""}
                ${d ? `<span style="color:var(--brand,#0B2A4A);font-weight:600">${curLang() === "vi" ? "Món" : "Dish"}: ${esc(d.vi)}</span>` : ""}
              </span>
            </span>
            <span class="amt">${fm.phone ? esc(fm.phone) : ""}</span>
          </button>`;
        }).join("")}
      </div>
    ` : ""}

    ${giaCongBoHTML(publishedPrices(S.publishedPrices, S.zone, filter), !!q)}

    ${eatDiets.length ? `<p class="src diet-note">${esc(T("Dietary filter active — confirm ingredients with the seller."))}</p>` : ""}

    <div class="dish-list">
      ${restShown.length
        ? restShown.map((d) => dishCardHTML(d.id)).join("")
        : (!matchFamous.length && !publishedPrices(S.publishedPrices, S.zone, filter).length
          ? `<p class="muted">${filter ? `Nothing matches “${esc(filter)}”.` : esc(T("No dishes match your current filters."))}</p>` : "")}
    </div>

    <p class="seedwarn">${esc(T("Prices shown are the local typical range, not what any one place charges. Scan a menu to check a real one."))}</p>`;
  S._rk.eat = eatSig(filter);
}

/* ── Vì sao món này ở đây ─────────────────────────────────────
   Khối văn hoá duy nhất trong app, và nó phải kiếm được chỗ đứng của
   mình chứ không được ngồi nhờ.

   Cách nó kiếm chỗ: nó GIẢI THÍCH BẢNG GIÁ. Cao lầu chỉ có ở Hội An vì
   sợi mì làm bằng nước một cái giếng trong phố — nên ô cao lầu × Hoàn
   Kiếm trong prices.json trống, và trống là đúng chứ không phải thiếu
   dữ liệu. Không có dòng cuối nối sang bảng giá thì đây chỉ là một đoạn
   giới thiệu du lịch, và app này không cần thêm một đoạn như thế.

   HAI MƯƠI HAI MÓN, KHÔNG PHẢI BẢY MƯƠI BẢY.
   Chỉ những món trả lời được thật câu "vì sao ở đây" mới có chuyện.
   Món còn lại KHÔNG có khối — im lặng, đúng một luật với ô trống trong
   bảng giá. Viết cho đủ bảy mươi bảy nghĩa là năm mươi lăm đoạn văn
   không nói gì, và người đọc học được rằng khối này không đáng đọc.

   Chữ trong story không đi qua T(): đây là văn xuôi biên soạn tay, chưa
   có bản Hàn / Trung / Nhật. Rơi về bản tiếng Anh thì phải NÓI RA là
   chưa dịch — thay ngôn ngữ trong im lặng là để người ta tưởng mình
   đang đọc bản tiếng của mình. */
const storyHTML = anToan(function (d) {
  const s = d?.story;
  const gioiThieu = (inner) => `<details class="fold dd-about"><summary>${esc(T("About"))}</summary>${inner}</details>`;
  if (!s) return d?.desc ? gioiThieu(`<p class="story">${esc(d.desc)}</p>`) : "";

  const lang = curLang();
  const chu = lang === "vi" ? (s.vi || s.en) : s.en;
  const chuaDich = lang !== "vi" && lang !== "en" && !s[lang];

  /* Đếm THẬT từ bảng giá, không viết tay. Một dòng nói "món này chỉ có ở
     một vùng" mà bảng giá lại có nó ở bốn vùng là app tự mâu thuẫn với
     chính mình trên cùng một màn hình. */
  const coGia = Object.entries(S.prices || {}).filter(([, z]) => z.items?.[d.id]);
  const tong = Object.keys(S.prices || {}).length;
  const neo = coGia.length === 1
    ? T("Priced in one covered zone only.")
    : coGia.length && coGia.length < tong
      ? `${coGia.length}/${tong} ${T("covered zones have a measured range for it.")}`
      : "";

  return gioiThieu(`
    ${d.desc ? `<p class="story">${esc(d.desc)}</p>` : ""}
    <p class="story">${esc(chu)}</p>
    ${neo ? `<p class="storylink">${esc(neo)}</p>` : ""}
    ${chuaDich ? `<p class="src">${esc(T("This note has not been translated yet — shown in English."))}</p>` : ""}`);
});

function showDish(id) {
  const d = dishById(id); if (!d) return;
  History.add("place", { id: d.id, label: d.vi, of: "dish", zone: S.zone }).then(scheduleSync);
  const st = stat(id);
  const lr = S.liveRanges?.[S.zone]?.[id];
  const dietRes = (S.eatDiets?.length) ? assessDishDiet(d, S.eatDiets) : null;
  const tagCls = (t) => /shrimp paste|soy|peanut|gluten|egg|dairy|alcohol|charged/i.test(t) ? "alert"
    : /veg|vegan/i.test(t) ? "veg" : "";
  openSheet(`
    <div class="dd">
      ${dishPhoto(d, "4/3")}
      <div class="dd-head">
        <h3>${esc(d.vi)}</h3>
        <p class="dd-en">${esc(d.en)}</p>
      </div>
      <div class="tagrow dd-tags">${d.spice !== "none" ? `<span class="tg heat">${esc(d.spice)} heat</span>` : ""}${d.tags.map((t) => `<span class="tg ${tagCls(t)}">${esc(t)}</span>`).join("")}${d.spice === "hot" ? `<span class="tg hot">${esc(T("Spicy"))}</span>` : ""}</div>
      ${dietRes && dietRes.status !== "safe" ? `<div class="warnbox${dietRes.status === "ask" ? " infobox" : ""}" style="margin-top:10px">${I.alert}<span><b>${esc(T("Dietary check"))}:</b> ${esc(T(dietRes.status === "ask" ? "May need vendor confirmation" : "May conflict with your dietary filter"))}${dietRes.reasons.length ? ` (${esc(dietRes.reasons.join("; "))})` : ""}</span></div>` : ""}
      ${st ? `<div class="dd-price"><p class="kicker">${esc(T("Local price"))}</p>
        <p class="dd-range">${moneyRange(st.p25, st.p75)}</p>
        <p class="dd-meta">${esc(zone().name)} · ${esc(zone().updated)}${Fresh.freshness(zone().updated) === "stale" ? ` · ${esc(T("Older data — confirm the price at the stall"))}` : ""}</p>
        ${lr && lr.n >= 5 ? `<p class="dd-live">${esc(T("Community range"))}: <b>${moneyRange(lr.p25, lr.p75)}</b> (${lr.n})</p>` : ""}</div>` : ""}
      <div class="quick-price">
        <input id="qpInput" type="number" inputmode="numeric" min="1000" max="50000000" placeholder="${esc(T("What you paid (VND)"))}">
        <button type="button" class="btn sec" data-act="quickPrice" data-qpdish="${esc(d.id)}">${esc(T("Report price"))}</button>
      </div>
    </div>
    ${(() => { const h = Hints.hintFor(id, curLang());
      return h ? `<div class="card"><p class="kicker">${esc(T("Before you order"))}</p>
        <p>${esc(h.text)}</p>${h.source ? `<p class="src">Source: ${esc(h.source)}</p>` : ""}</div>` : ""; })()}
    ${giaCongBoHTML(publishedForDish(S.publishedPrices, S.zone, d))}
    ${storyHTML(d)}
    ${whyHTML(id)}
    ${whereToEat(id)}
    ${sayBlock(d.say, d.ph)}
    <button class="btn pri" data-act="show" data-showdish="${esc(d.id)}">
      ${I.speech}${esc(T("Show this to the seller"))}</button>
    ${dishLinksHTML(d)}
    <button class="btn sec" data-act="shareThing" data-name="${esc(d.vi)}"
      data-sub="${esc(d.en)}" data-tags="${esc([d.vi, d.en].join("|"))}">
      ${I.share}Share this dish</button>
    <button class="btn sec" data-act="close">${esc(T("Close"))}</button>`);
}

/* Món không có toạ độ, nên khối liên kết của nó KHÔNG có phần bản đồ —
   một nút "Open in maps" cho "Cao lầu" sẽ mở ra một cái ghim ở giữa
   không đâu cả. Cái đúng ở đây là video: người ta học một món lạ bằng
   cách xem người khác ăn nó, và hashtag là cách nội dung đó được xếp. */
function dishLinksHTML(d) {
  const q = `${d.vi} ${d.en || ""}`.trim();
  const nets = socialLinks(q, [d.vi, d.en || ""]).filter((n) => n.id !== "google");
  return `
    <h2 class="sect">${esc(T("See it before you order"))}</h2>
    <div class="netgrid">
      ${nets.map((n) => `<a class="netchip" href="${esc(n.url)}" target="_blank"
        rel="noopener noreferrer">${I[PLATFORM_ICON[n.id]] || I.globe}<span>
        <b>${esc(n.label)}</b><i>${esc(T(n.note))}</i></span></a>`).join("")}
    </div>
    <p class="seedwarn">Search links — not checked by Nón Lá.</p>`;
}

/* ── "Ăn món này ở đâu" ───────────────────────────────────────
   Chạm một món xong phải trả lời được câu hỏi tiếp theo: đi đâu ăn.
   Hai nhóm, tách bạch vì mức bằng chứng khác hẳn nhau:

   · Nhóm trên — cơ sở ĐANG THEO DÕI GIÁ (places.json): có số lượt quét,
     có phán quyết Đúng Giá / Trên khoảng. Đây là thứ duy nhất app dám
     nói gì đó về giá.
   · Nhóm dưới — quán từ OpenStreetMap có tên gợi đúng món: CHƯA quét
     lần nào. Chỉ để trả lời "quanh đây có chỗ nào bán", không kèm bất
     kỳ phán quyết nào.

   Không trộn hai nhóm vào một danh sách: trộn xong thì người dùng đọc
   cả danh sách như thể chúng cùng mức tin cậy. */
function whereToEat(dishId) {
  const d = dishById(dishId);
  const tracked = (S.places || []).filter(
    (p) => p.zone === S.zone && (p.known || []).includes(dishId));

  // Khớp tên quán với tên món: bỏ dấu để "Cao Lau" khớp "Cao lầu".
  const bare = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d").toLowerCase();
  const needles = [d?.vi, d?.en, ...(d?.aliases || [])].filter(Boolean).map(bare);
  const osm = (S.eateries || [])
    .filter((e) => e.zone === S.zone && needles.some((n) => n.length > 3 && bare(e.name).includes(n)))
    .filter((e) => !tracked.some((p) => p.at && distance(e.at, p.at) < 40))
    /* Gần nhất trước, ba quán là đủ: spec "quán gần bạn" không phải danh sách. */
    .sort((a, b) => (S.me ? distance(S.me, a.at) - distance(S.me, b.at) : 0))
    .slice(0, 3);

  const fam0 = (S.famous || []).filter((f) => f.zone === S.zone && f.dish === dishId);
  if (!tracked.length && !osm.length && !fam0.length) return "";

  const thumbOf = (src, level) => src
    ? `<img class="fthumb" src="${esc(src)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.outerHTML='<span class=&quot;dot&quot; data-l=&quot;${level}&quot;></span>'">`
    : `<span class="dot" data-l="${level}"></span>`;
  const row = (name, sub, at, level, right, id) => `<button class="row"
    ${at ? `data-goto="${esc(at.join(","))}" data-goname="${esc(name)}"` : ""}>
    ${thumbOf(id ? photoOfId(id) : "", level)}
    <span><span class="nm">${esc(name)}</span><span class="note">${esc(sub)}</span></span>
    <span class="amt">${right}</span></button>`;

  return `
    <h2 class="sect">${esc(T("Where to eat this"))}</h2>
    ${tracked.length ? tracked.slice(0, 3).map((p) => row(
      p.name,
      /no scans/i.test(CoSo.dong(dgOf(p))) ? (p.street || "") : `${p.street || ""} · ${CoSo.dong(dgOf(p))}`,
      p.at,
      CoSo.nhan(dgOf(p)).lvl,
      daQuetTai(p.id, dishId) ? money(daQuetTai(p.id, dishId).gia) : "—",
      p.id,
    )).join("") : ""}

    ${(() => {
      /* Nhóm "báo chí nhắc tới": tách hẳn khỏi hai nhóm kia và LUÔN kèm
         nguồn. Đây là ghi nhận của người khác, không phải phán quyết của
         Nón Lá — không có nguồn thì nó chỉ là tin đồn có giao diện đẹp. */
      const fam = (S.famous || []).filter((f) => f.zone === S.zone && f.dish === dishId);
      if (!fam.length) return "";
      return `<p class="src" style="margin-top:10px">Listed by others — not scanned by Nón Lá.</p>
        ${fam.slice(0, 2).map((f) => `<button class="row"
          ${f.at ? `data-goto="${esc(f.at.join(","))}" data-goname="${esc(f.name)}"` : ""}>
          ${f.photo ? `<img class="fthumb" src="${esc(f.photo)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.outerHTML='<span class=&quot;dot&quot; data-l=&quot;unknown&quot;></span>'">`
            : `<span class="dot" data-l="unknown"></span>`}
          <span><span class="nm">${esc(f.name)}</span>
            <span class="note">${esc(f.street || "")} · ${esc(f.note || "")}</span>
            <span class="note" style="opacity:.75">Source: ${esc(f.source || "")}</span></span>
          <span class="amt">${f.at ? "→" : "<small>no map pin</small>"}</span></button>`).join("")}`;
    })()}

    ${osm.length ? `<p class="src" style="margin-top:8px">Also listed nearby, never scanned —
      no price data, and no opinion on the food:</p>
      ${osm.map((e) => row(
        e.name,
        [e.no, e.street].filter(Boolean).join(" ") || "OpenStreetMap",
        e.at, "unknown", "—", e.id,
      )).join("")}` : ""}

    ${S.me ? `<p class="src">${esc(T("Tap a row for walking directions from where you are."))}</p>`
           : `<p class="src">${esc(T("Turn on location in the map to get directions from where you are."))}</p>`}`;
}

/* ── Tab Nearby — "Explore by map" ───────────────────────
   Bố cục map-first: tiêu đề, hai ô số liệu, hàng bộ lọc, khối bản đồ
   chiếm phần lớn màn hình, rồi khay thẻ cuộn ngang đè lên mép dưới.

   Bản đồ ở đây KHÔNG phải hình vẽ trang trí riêng: nó gọi thẳng
   BigMap.preview() nên dùng đúng nét vẽ, đúng phép chiếu và đúng toạ
   độ của bản đồ chi tiết. Hai màn hình không thể nói lệch nhau về
   cùng một con phố.
   ───────────────────────────────────────────────────────── */

/* Thẻ "trên dải giá". Nguyên tắc gốc của sản phẩm: KHÔNG BAO GIỜ gọi một
   cơ sở kinh doanh là lừa đảo. Bản trước phá nguyên tắc đó bằng hình thức —
   nền hồng, một tam giác cảnh báo cỡ 132px làm hình mờ, một chấm than đỏ và
   một nhãn đỏ, bốn tín hiệu báo động chồng lên nhau cho một câu chữ đã được
   viết rất cẩn thận để KHÔNG kết tội. Và hình mờ còn nằm đè lên đúng dòng
   "Known for", nên nó đọc ra như lỗi kết xuất chứ không ra trang trí.

   Nay còn MỘT tín hiệu: cái nhãn. Số lần quét nhập vào dòng địa chỉ thay vì
   đứng riêng một chip — nó là ngữ cảnh của phán quyết, không phải một phán
   quyết thứ hai. */
function alertCardHTML(p) {
  const known = p.known.map((k) => esc(dishById(k)?.vi || k)).join(" · ");
  return `<button class="alert-card" data-place="${esc(p.id)}">
    <span class="avwrap">
      ${placePhoto(p, "1/1").replace('class="ph"', 'class="ph round"')}
    </span>
    <span class="body">
      <span class="nm">${esc(p.name)}</span>
      <span class="meta">${esc(p.street)} · ${esc(p.tier)} · ${esc(CoSo.dong(dgOf(p)))}</span>
      <span class="pill bad">${I.trendUp}Above range</span>
      <span class="reason" role="status">${esc(CoSo.dong(dgOf(p)))}</span>
      <span class="known"><b>${esc(T("Known for"))}</b>${known}</span>
    </span>
  </button>`;
}

function miniCardHTML(p) {
  const dg = dgOf(p);
  const ok = dg.muc === "fair";
  const known = p.known.map((k) => esc(dishById(k)?.vi || k)).join(" · ") || "—";
  return `<button class="mini-card" data-place="${esc(p.id)}">
    <span class="flag ${ok ? "ok" : "unknown"}"
      aria-label="${ok ? "Fair Price" : "Not enough data"}">${ok ? I.check : I.question}</span>
    <span class="row1">
      <span class="avwrap">${placePhoto(p, "1/1")
        .replace('class="ph"', 'class="ph round"')}</span>
      <span><span class="nm">${esc(p.name)}</span>
        <span class="meta">${esc(p.street)} · ${esc(p.tier)}</span>
        <span style="display:block;margin-top:6px"><span class="chip-scan">${
          esc(CoSo.dong(dg))}</span></span></span>
    </span>
    <span class="known"><b>${esc(T("Known for"))}</b>${known}</span>
  </button>`;
}

/* Bộ lọc ở tab Nearby. Mỗi bộ lọc phải trả lời được từ dữ liệu đang có —
   không có bộ lọc nào dựa trên trường mà places.json chưa hề chứa. */
const EX_FILTERS = [
  { k: "fair", label: "Fair Price", lvl: "ok", ico: () => I.shield,
    title: "Top fair-price nearby", empty: "No fair-price badge in this area yet.",
    test: (p) => dgOf(p).muc === "fair" },
  { k: "over", label: "Above range", lvl: "bad", ico: () => I.trendUp,
    title: "Above the local range", empty: "Nothing above the local range here.",
    test: (p) => dgOf(p).muc === "high" },
  { k: "coffee", label: "Coffee", lvl: "", ico: () => I.coffee,
    title: "Coffee nearby", empty: "No coffee spot scanned here yet.",
    test: (p) => p.known.some((k) => /^ca-phe/.test(k)) },
  { k: "street", label: "Street food", lvl: "", ico: () => I.bowl,
    title: "Street food nearby", empty: "No street stall scanned here yet.",
    test: (p) => p.tier === "street" },
];
const exFilter = () => EX_FILTERS.find((f) => f.k === S.exFilter) || EX_FILTERS[0];

/* ── chọn vùng, ngay trên màn bản đồ ──────────────────────────
   Trước đây ô chọn vùng chỉ nằm trong tab You, dưới một cái <select>.
   App ship SÁU vùng, mà màn hình bản đồ — nơi duy nhất việc đổi vùng có
   nghĩa — không hề nói ra rằng có vùng nào khác tồn tại. Người dùng mở
   app ở Hội An rồi bay ra Đà Nẵng sẽ thấy một bản đồ sai chỗ và không
   có gì trên màn đó gợi ý cách sửa.

   Mỗi thẻ mang theo SỐ ĐIỂM THAM QUAN của vùng, không phải để trang trí:
   nó là câu trả lời cho "đổi sang đó thì được gì", và nó đếm thật từ
   maps.json chứ không ghi tay. */
function zoneRowHTML() {
  const ids = Object.keys(S.prices);
  if (ids.length < 2) return "";
  return `
    <div class="zone-row" role="group" aria-label="Choose an area">
      ${ids.map((id) => {
        const z = S.prices[id];
        const [main, sub] = String(z.en || z.name).split(" · ");
        const sights = (S.maps[id]?.landmarks || []).filter((l) => !l.an).length;
        const on = id === S.zone;
        return `<button class="zone-chip" data-act="gotoZone" data-zone="${esc(id)}"
          aria-pressed="${on}">
          <b>${esc(main)}</b>
          <span>${esc(sub || "")}${sights ? ` · ${sights} sights` : ""}</span>
        </button>`;
      }).join("")}
    </div>`;
}

/* ── điểm tham quan của vùng, ngay trên màn bản đồ ────────────
   Khay này dùng ảnh RIÊNG của từng điểm (assets/sights/<khoá>.jpg) chứ
   không phải icon theo loại: mở một khay mười thẻ mà bốn thẻ dùng chung
   đúng một bức tranh ngôi chùa thì khay ấy không nói được gì.

   Chỉ lấy mốc CÓ MÔ TẢ TAY. Phần còn lại là POI moi từ OpenStreetMap —
   miếu xóm, công viên không tên — chúng đúng chỗ trên bản đồ nhưng không
   phải thứ để mời người ta đi xem. */
function sightsRailHTML() {
  const all = (S.maps[S.zone]?.landmarks || []);
  const list = all.map((lm, i) => ({ lm, i })).filter(({ lm }) => lm.note && !lm.an);
  if (!list.length) return "";
  list.sort((a, b) => (b.lm.star ? 1 : 0) - (a.lm.star ? 1 : 0));
  return `
    <div class="sect-row">
      <span class="spark" aria-hidden="true">${I.spark}</span>
      <h2>${esc(T("Worth seeing here"))}</h2>
      <span class="rule" aria-hidden="true"></span>
      <button class="act" data-act="bigMap">On the map${I.chevron}</button>
    </div>
    <div class="sight-rail">
      ${list.map(({ lm, i }) => `
        <button class="sight-card" data-lm="${i}">
          ${/* Ảnh NỀN chứ không phải <img>, cùng lẽ với .trip-ico: nó trang
                trí cho cái tên nằm ngay dưới, nên một thẻ ảnh ở đây chỉ có
                hai kết cục — alt rỗng thì phép thử alt bắt đúng, alt có tên
                thì trình đọc màn hình đọc lại cái tên hai lần. Kèm theo một
                cái lợi: ảnh 404 thì ô tự rơi về nền giấy dó có dấu nón lá,
                không cần onerror. */""}
          <span class="sight-art"${lm.img
            ? ` style="background-image:url(&quot;assets/sights/${esc(lm.img)}.jpg&quot;)"`
            : ""} aria-hidden="true">${
            lm.star ? `<i class="sight-star">${I.spark}</i>` : ""}</span>
          <b>${esc(lm.n)}</b>
          <span class="sight-en">${esc(lm.en || MARK_KIND[lm.t] || "Sight")}</span>
        </button>`).join("")}
    </div>`;
}

/* Thẻ nằm ngang trong khay dưới — ảnh trái, thông tin phải.
   KHÔNG có sao đánh giá: dữ liệu của app là số lượt quét và mức lệch giá,
   không phải điểm bình chọn. Bịa một con số 4,8 ra là nói dối người dùng
   ngay trên thứ họ dùng để quyết định ăn ở đâu. */
function exCardHTML(p) {
  const dg = dgOf(p);
  const pill = dg.muc === "fair" ? `<span class="pill ok">${I.shield}Fair Price</span>`
    : dg.muc === "high" ? `<span class="pill bad">${I.trendUp}Above range</span>`
    : `<span class="pill unknown">${I.question}Not enough data</span>`;
  return `<button class="ex-card" data-place="${esc(p.id)}">
    <span class="ex-thumb">${placePhoto(p, "1/1")
      .replace('class="ph"', 'class="ph sq"')}</span>
    <span class="ex-body">
      <span class="nm">${esc(p.name)}</span>
      <span class="meta">${I.pinSm}${esc(p.street)} · ${esc(p.tier)}</span>
      <span class="ex-row"><span class="chip-scan">${esc(CoSo.dong(dg))}</span></span>
      ${pill}
    </span>
  </button>`;
}

/* Thẻ mời đi tuyến, đặt ngay dưới bản đồ. Số chặng và số phút LẤY TỪ tuyến
   đã giải, không ghi tay — nếu ai đó sửa một chặng thì con số ở đây đi theo. */
function walkTeaserHTML() {
  const geo = S.maps[S.zone];
  const def = geo?.routes?.[0];
  if (!def) return "";
  const r = resolveRoute(def, geo, S.places);
  if (!r) return "";
  return `<button class="walk-teaser" data-act="openRoute">
    <span class="wt-ico" aria-hidden="true">${I.navigate}</span>
    <span class="wt-body">
      <span class="wt-name">${esc(r.name)}</span>
      <span class="wt-meta">${r.stops.length} stops · ${r.totalMin} min · ${esc(fmtDistance(r.totalM))}</span>
    </span>
    <span class="wt-go" aria-hidden="true">${I.chevron}</span>
  </button>`;
}

/* ── Đi trong ngày ────────────────────────────────────────────
   Bản đồ trong app chỉ phủ vài km quanh chỗ đứng, nhưng câu hỏi thật
   của khách ở Hội An là "mai đi đâu" — và câu trả lời nằm ngoài khung
   đó: Đà Nẵng, Mỹ Sơn, Bà Nà.

   Khoảng cách hiện ở đây được TÍNH bằng haversine từ tâm vùng tới toạ
   độ điểm đến, không ghi trong trips.json. Và nó được ghi rõ là đường
   CHIM BAY: đường bộ tới Bà Nà dài gần gấp rưỡi, nên để con số trần ra
   mà không nói nó là gì thì app đang nói dối về một quãng đường người
   ta sắp trả tiền. Thời gian đi thì ngược lại — nó phụ thuộc đèo, phà
   và giờ cao điểm, không suy ra được từ toạ độ, nên nó là chữ do người
   viết ghi lại và trình bày đúng như thế.                            */
const TRIP_KIND = {
  city: "City", beach: "Beach", mountain: "Mountain", island: "Island",
  heritage: "Heritage site", nature: "Countryside", museum: "Museum",
  temple: "Temple", craft: "Craft village",
};

function tripsOf(zoneId = S.zone) {
  return (S.trips && S.trips[zoneId]) || [];
}

function tripCardHTML(t) {
  const m = distance(zone().center, t.at);
  return `<button class="trip-card" data-trip="${esc(t.id)}">
    ${/* Icon là NỀN chứ không phải <img>: nó trang trí cho cái tên nằm ngay
          bên cạnh, nên một thẻ ảnh ở đây chỉ có hai kết cục — alt rỗng thì
          phép thử alt bắt đúng, alt có chữ thì trình đọc màn hình đọc lại
          cái tên hai lần. Nền là chỗ đúng của một hình trang trí. */""}
    <span class="trip-ico${t.img ? " ph" : ""}" aria-hidden="true"
      style="background-image:url(&quot;${esc(t.img ? `assets/sights/${t.img}.jpg` : markIcon(t.t))}&quot;)"></span>
    <span class="trip-body">
      <span class="nm">${esc(t.n)}</span>
      <span class="note">${esc(t.en)}</span>
      <span class="trip-meta">${esc(fmtDistance(m))} away${t.zone ? " · in this app" : ""}</span>
    </span>
    <span class="wt-go" aria-hidden="true">${I.chevron}</span>
  </button>`;
}

/* Khối "chỗ này vốn đắt".

   Nó trả lời câu hỏi mà phán quyết giá KHÔNG trả lời được: một cái giá vượt
   khoảng thường gặp có thể là chặt chém, mà cũng có thể là bảng giá bình
   thường của một nhà hàng phân khúc khác. Đoán sai theo chiều nào cũng dở.

   BA ĐIỀU KHỐI NÀY KHÔNG ĐƯỢC LÀM
   · Không gắn nhãn lên một quán cụ thể trong danh sách quanh đây — xem đầu
     premium.js: khớp tên chỉ chắc chắn được 4/22.
   · Không nói mấy quán này đắt theo giọng Nón Lá. Số tiền là số CHÍNH QUÁN
     hoặc bài hướng dẫn công bố, và mỗi dòng dẫn thẳng tới nguồn để người đọc
     tự kiểm.
   · Không xếp hạng ngon dở. Thứ tự ở đây là thứ tự tiền.
   Một con số tiền đặt cạnh tên một nhà hàng có thật rất dễ đọc thành lời
   buộc tội, nên phần chữ phải nói rõ đây không phải lời buộc tội nào cả. */
function premiumSectionHTML() {
  const list = Premium.forZone(S.premium, S.zone);
  if (!list.length) return "";
  const at = S.premium?._lookupAt || "";
  return `
    <div class="sect-row">
      <span class="spark" aria-hidden="true">${I.spark}</span>
      <h2>${esc(T("Priced for a different night"))}</h2>
      <span class="rule" aria-hidden="true"></span>
    </div>
    <p class="prem-note">From each venue or a published guide${at ? `, read ${esc(at)}` : ""} — not a Nón Lá verdict or ranking.</p>
      <ul class="prem-list">
      ${list.map((v) => {
        const vi = curLang() === "vi";
        const seg = vi ? (v.segment || "") : (v.segmentEn || v.segment || "");
        const band = vi ? (v.band || "") : (v.bandEn || v.band || "");
        const known = vi ? (v.known || "") : (v.knownEn || v.known || "");
        return `<li class="prem">
        <div class="prem-top">
          <b>${esc(v.name)}</b>
          <span class="prem-seg">${esc(seg)}</span>
        </div>
        <span class="prem-band">${esc(band)}</span>
        ${known ? `<small class="prem-known">${esc(known)}</small>` : ""}
        <div class="prem-links">
          ${v.maps ? `<a href="${esc(v.maps)}" target="_blank" rel="noopener noreferrer">${esc(T("Maps"))}</a>` : ""}
          ${v.src ? `<a href="${esc(v.src)}" target="_blank" rel="noopener noreferrer">${esc(T("Source"))}</a>` : ""}
        </div>
      </li>`;
      }).join("")}
    </ul>`;
}

function tripsSectionHTML() {
  const list = tripsOf();
  if (!list.length) return "";
  return `
    <div class="sect-row">
      <span class="spark" aria-hidden="true">${I.spark}</span>
      <h2>${esc(T("Day trips from here"))}</h2>
      <span class="rule" aria-hidden="true"></span>
    </div>
    <p class="prem-note">Straight-line distances from ${esc(zoneEn().replace(" · ", " "))}.</p>
    <div class="trip-list">${list.map(tripCardHTML).join("")}</div>`;
}

function showTrip(id) {
  const t = tripsOf().find((x) => x.id === id);
  if (!t) return;
  setEdge(null);
  const m = distance(zone().center, t.at);
  const inApp = t.zone && S.prices[t.zone];
  openSheet(`
    ${/* Cùng bức tranh mà thẻ chuyến đi ngoài danh sách đang dùng, chỉ to
          hơn. Ảnh do AI tạo (không phải ảnh chụp chỗ đó) và figcaption nói
          đúng như vậy. */""}
    <figure class="ph" style="aspect-ratio:16/10;background-image:url(&quot;${esc(t.img ? `assets/sights/${t.img}.jpg` : markIcon(t.t))}&quot;);
      background-size:cover;background-position:center">
      <figcaption>${esc(t.img ? "" : (TRIP_KIND[t.t] || "Day trip"))}</figcaption>
      ${/* Ảnh Wikimedia giấy phép CC BY/BY-SA bắt buộc ghi tác giả. */""}
      ${t.img && t.imgCredit ? `<small class="ph-credit">Photo: ${esc(t.imgCredit)}</small>` : ""}</figure>
    <div class="dd-head"><h3>${esc(t.n)}</h3></div>
    <div class="tagrow dd-tags"><span class="tg">${esc(TRIP_KIND[t.t] || "Day trip")}</span><span class="tg">${esc(fmtDistance(m))} away</span></div>
    <p class="dd-desc tr-blurb">${esc(t.blurb)}</p>

    <details class="fold tr-row"><summary><span class="ic">${I.bus}</span>${esc(T("Getting there"))}</summary><p>${esc(t.travel)}</p></details>
    ${t.ticket ? `<details class="fold tr-row"><summary><span class="ic">${I.ticket}</span>${esc(T("Entry"))}</summary><p>${esc(t.ticket)}</p></details>` : ""}
    <details class="fold tr-row"><summary><span class="ic">${I.spark}</span>${esc(T("Worth knowing"))}</summary><p>${esc(t.tip)}</p></details>

    ${inApp ? `<button class="btn pri" data-act="gotoZone" data-zone="${esc(t.zone)}">
        Switch to ${esc(S.prices[t.zone].en || S.prices[t.zone].name)}</button>` : ""}

    ${outsideHTML({ name: t.n, at: t.at, kind: "place", tags: [t.n, t.en] })}
    <button class="btn sec" data-act="shareThing" data-name="${esc(t.n)}"
      data-sub="${esc(t.en)}" data-tags="${esc([t.n, t.en].join("|"))}">
      ${I.share}Share this trip</button>
    <p class="seedwarn">${esc(T("Straight-line distances from"))} ${esc(zoneEn().replace(" · ", " "))}. Times and prices are written down, not measured.</p>
    <button class="btn sec" data-act="close">${esc(T("Close"))}</button>`);
}

/* Quán giờ là quán THẬT từ OpenStreetMap — hàng trăm mỗi vùng. Khay và bản đồ
   xem trước không được dựng hết: 370 thẻ trong một khay cuộn ngang là không
   đọc được, 370 ghim trên một khung 350px là một vệt màu. */
const RAIL_CAP = 12;         // thẻ trong khay Nearby
const REST_CAP = 24;         // thẻ trong "Everything else nearby"
const PREVIEW_PINS = 12;     // ghim trên bản đồ xem trước
/** n quán gần `tam` nhất. Không phải "quán hay nhất": đo khoảng cách, không xếp hạng. */
const ganTam = (ds, tam, n) => ds.filter((x) => x.at)
  .map((x) => [tam ? distance(tam, x.at) : 0, x])
  .sort((a, b) => a[0] - b[0]).slice(0, n).map((x) => x[1]);

function iconicSpotlightSectionHTML() {
  if (!Array.isArray(S.events) || !S.events.some((e) => e?.iconic)) return "";
  return SuKien.iconicVietnamHTML(S.events, { cat: S.iconicCat || "all", T, esc });
}

function eventsRailHTML() {
  if (!S.events && !S.entertainments) return "";
  const items = SuKien.suKienChoVung(S.zone, S.events, S.entertainments, { limit: 8 });
  return SuKien.suKienRailHTML(items, T, esc);
}

function tiktokRailSectionHTML() {
  if (!S.tiktokReviews?.length) return "";
  const zoneItems = SuKien.tiktokChoVung(S.zone, S.tiktokReviews, { category: "all", limit: 60 });
  return SuKien.tiktokRailHTML(zoneItems, { cat: S.ttCat || "all", T, esc });
}

function renderTikTokExplorer({ cat = S.ttExpCat || "all", q = S.ttExpQ || "", sort = S.ttExpSort || "views" } = {}) {
  S.ttExpCat = cat; S.ttExpQ = q; S.ttExpSort = sort;
  const zoneItems = SuKien.tiktokChoVung(S.zone, S.tiktokReviews || [], { category: "all", limit: 60 });
  const html = SuKien.tiktokExplorerHTML(zoneItems, { cat, q, sort, T, esc });
  const cur = $("#ttExplorer");
  if (cur) {
    const focusSearch = document.activeElement?.id === "ttSearchIn";
    cur.outerHTML = html;
    bindTikTokExplorer();
    if (focusSearch) {
      const inp = $("#ttSearchIn");
      if (inp) { inp.focus(); const len = inp.value.length; inp.setSelectionRange(len, len); }
    }
  } else {
    openSheet(html);
    bindTikTokExplorer();
  }
}

function bindTikTokExplorer() {
  const sIn = $("#ttSearchIn");
  const sSel = $("#ttSortSel");
  if (sIn) sIn.oninput = () => renderTikTokExplorer({ q: sIn.value });
  if (sSel) sSel.onchange = () => renderTikTokExplorer({ sort: sSel.value });
}

function fbTipsRailSectionHTML() {
  if (!S.fbTips?.length) return "";
  const zoneItems = SuKien.fbTipsChoVung(S.zone, S.fbTips, { category: "all", limit: 80 });
  return SuKien.fbTipsRailHTML(zoneItems, { cat: S.fbCat || "all", T, esc });
}

function hotelsRailHTML() {
  if (!S.hotels?.length) return "";
  const items = SuKien.khachSanChoVung(S.zone, S.hotels, { limit: 10 });
  return SuKien.khachSanRailHTML(items, T, esc);
}

function renderFbTipsExplorer({ cat = S.fbExpCat || "all", q = S.fbExpQ || "" } = {}) {
  S.fbExpCat = cat; S.fbExpQ = q;
  const zoneItems = SuKien.fbTipsChoVung(S.zone, S.fbTips || [], { category: "all", limit: 80 });
  const html = SuKien.fbTipsExplorerHTML(zoneItems, { cat, q, T, esc });
  const cur = $("#fbExplorer");
  if (cur) {
    const focusSearch = document.activeElement?.id === "fbSearchIn";
    cur.outerHTML = html;
    bindFbTipsExplorer();
    if (focusSearch) {
      const inp = $("#fbSearchIn");
      if (inp) { inp.focus(); const len = inp.value.length; inp.setSelectionRange(len, len); }
    }
  } else {
    openSheet(html);
    bindFbTipsExplorer();
  }
}

function bindFbTipsExplorer() {
  const sIn = $("#fbSearchIn");
  if (sIn) sIn.oninput = () => renderFbTipsExplorer({ q: sIn.value });
}

function canhBaoTeaserHTML(alerts) {
  if (!alerts || !alerts.length) return "";
  return CanhBao.canhBaoTeaserHTML(alerts, curLang(), T, esc);
}

function faresSectionHTML() {
  const zFares = S.fares?.zones?.[S.zone];
  const items = zFares?.items ? Object.values(zFares.items) : [];
  if (!items.length) return "";
  const isVi = curLang() === "vi";
  return `<details class="fold fares-fold">
    <summary>${esc(T("Local fares & essentials (estimate)"))}</summary>
    <div class="foldin">
      <p class="src" style="margin:4px 0 8px">${esc(T("Reference estimate only — not an official tariff or live fare."))}</p>
      <div class="fares-list">
        ${items.map((it) => `
          <div class="fare-row">
            <div class="fare-info">
              <span class="fare-nm">${esc(isVi ? (it.name || it.en) : (it.en || it.name))}</span>
              <span class="fare-unit">${esc(isVi ? (it.unit || it.unitEn || "") : (it.unitEn || it.unit || ""))}</span>
              ${it.note && !isVi ? `<span class="fare-note">${esc(it.note)}</span>` : ""}
            </div>
            <div class="fare-amt">${moneyRange(it.lowVnd, it.highVnd)}</div>
          </div>`).join("")}
      </div>
    </div>
  </details>`;
}

function emergencySectionHTML() {
  const em = emergencyForZone(S.zone, S.emergency);
  const isVi = curLang() === "vi";
  const emNumLabel = {
    "113": T("Police"),
    "114": T("Fire & Rescue"),
    "115": T("Ambulance"),
    "112": T("Search & Rescue"),
  };
  return `<details class="fold emergency-fold">
    <summary>${esc(T("Offline emergency & hospitals"))}</summary>
    <div class="foldin">
      <p class="src" style="margin:4px 0 8px">${esc(T("Works offline — verify local hours when possible."))}</p>
      <div class="em-nums">
        ${(em.numbers || EMERGENCY_NUMBERS).map((n) => `
          <a class="em-num" href="tel:${esc(n.code.replace(/\s+/g, ""))}">
            <b>${esc(n.code)}</b>
            <span>${esc(isVi ? n.vi : (emNumLabel[n.code] || n.label))}</span>
          </a>`).join("")}
      </div>
      ${em.hospitals.length ? `<div class="em-hosps">
        ${em.hospitals.map((h) => `
          <div class="em-hosp">
            <div class="em-hosp-info">
              <span class="em-hosp-nm">${esc(isVi ? (h.name || h.en) : (h.en || h.name))}</span>
              ${h.address ? `<span class="em-hosp-addr">${esc(h.address)}</span>` : ""}
              ${(h.open24h || h.englishSupport || h.feeNote) ? `<span class="em-hosp-tags">
                ${h.open24h ? `<span>24h</span>` : ""}
                ${h.englishSupport ? `<span>${esc(T("English support"))}</span>` : ""}
                ${h.feeNote ? `<span>${esc(T(h.feeNote))}</span>` : ""}
              </span>` : ""}
            </div>
            ${h.phone ? `<a class="em-call" href="tel:${esc(h.phone.replace(/[^\d+]/g, ""))}">${esc(h.phone)}</a>` : ""}
          </div>`).join("")}
      </div>` : ""}
      ${em.pharmacyTip ? `<p class="em-tip"><b>${esc(T("Pharmacy tip"))}:</b> ${esc(em.pharmacyTip)}</p>` : ""}
      <button class="btn sec" data-act="emPhrases">${esc(T("Emergency Vietnamese card (180°)"))}</button>
    </div>
  </details>`;
}

function mountPreviewMap() {
  S.exMap?.destroy();
  S.exMap = null;
  const geo = S.maps[S.zone];
  if (!geo || !$("#exCanvas")) return;
  const list = S.places.filter((p) => p.zone === S.zone);
  const F = exFilter();
  S.exMap = BigMap.preview({
    host: $("#exCanvas"), geo, places: ganTam(list, geo.center, PREVIEW_PINS), icons: I, me: S.me || null,
    lvlOf: (p) => dgOf(p).muc,
  });
  S.exMap?.filter(F.test);
}

function renderMap() {
  S.exMap?.destroy();
  S.exMap = null;

  const list = S.places.filter((p) => p.zone === S.zone);
  const badged = list.filter((p) => dgOf(p).muc === "fair");
  const flagged = list.filter((p) => dgOf(p).muc === "high");
  const F = exFilter();
  // Xếp theo số lượt quét độc lập — càng nhiều lần được xác nhận thì càng
  // đáng tin. Xếp theo thứ tự dữ liệu sẽ biến nhãn "Top" thành lời nói dối.
  const matched = list.filter(F.test).sort((a, b) => dgOf(b).n - dgOf(a).n);
  const rest = list.filter((p) => !matched.includes(p));
  const alerts = S.socialInsights ? CanhBao.canhBaoChoVung(S.zone, S.socialInsights) : [];
  const hasAlerts = alerts.length > 0;

  const heroImg = (S.maps?.[S.zone]?.landmarks || []).find((l) => l.img)?.img;
  $("#mapBody").innerHTML = `
    <div class="ex-head"${heroImg ? ` style="--hero:url(assets/sights/${esc(heroImg)}.jpg)"` : ""}>
      <div class="nb-topbar">
        <button class="hd-av" data-gotab="me" aria-label="${esc(T("You"))}">${meInitial()}</button>
        <details class="eat-zone nb-zonepick">
          <summary class="kick"><span class="pag" aria-hidden="true">${I.pagoda}</span>
            <span>${esc(zoneEn())}</span>${I.chevron}</summary>
          ${zoneRowHTML()}
        </details>
      </div>
      <button class="nb-bell" aria-label="Notifications" data-act="notif">${I.bell}${hasAlerts ? `<span class="dot"></span>` : ""}</button>
      <button class="nb-bell nb-trip" aria-label="${esc(T("Trips"))}" data-act="cdOpen">${ChuyenDi.icon("wallet")}</button>

      <h1 class="t2"><span class="l">${esc(T("Ready to explore"))}</span><b>${esc(zoneEn().split(" · ")[0])}!</b></h1>
      ${Vui.planCardHTML(T, I.chevron)}
    </div>
    ${!Bargain.isStandalone() && !Bargain.isInstallDismissed() && (Bargain.canPromptNativeInstall() || Bargain.isIosSafari()) ? `
      <div class="install-bar" id="installBar">
        <button type="button" class="install-go" data-act="pwaInstall">${I.share}<span>${esc(T("Install Nón Lá"))}</span></button>
        <button type="button" class="install-x" data-act="pwaDismiss" aria-label="${esc(T("Close"))}">×</button>
      </div>` : ""}

    <div class="ex-stats">
      <div class="ex-stat">
        <span class="ico ok">${I.shield}</span>
        <span><b>${badged.length}</b><i>${esc(T("Fair Price"))}</i></span>
      </div>
      <span class="ex-div" aria-hidden="true"></span>
      <div class="ex-stat">
        <span class="ico bad">${I.alert}</span>
        <span><b>${flagged.length}</b><i>${esc(T("Above range"))}</i></span>
      </div>
    </div>

    ${Vui.quickPicksHTML(T)}

    <div class="ex-chips" role="group" aria-label="Filter what the map shows">
      ${EX_FILTERS.map((f) => `<button class="ex-chip" data-exf="${f.k}" data-lvl="${f.lvl}"
        aria-pressed="${String(f.k === S.exFilter)}">${f.ico()}${f.label}</button>`).join("")}
      <button class="ex-chip round" data-act="exFilterInfo"
        aria-label="How these filters work">${I.sliders}</button>
    </div>

    <div class="ex-map">
      <div class="ex-canvas" id="exCanvas"></div>
      <button class="ex-open" data-act="bigMap"
        aria-label="Open the detailed map"></button>
      <!-- Nhãn của nút nằm NGOÀI chính cái nút. Nút phủ kín bản đồ và phải
           nằm DƯỚI lớp ghim, nếu không nó nuốt mọi cú chạm vào ghim; nhưng
           nhãn thì ngược lại, phải nằm TRÊN mới đọc được — trước đây nó bị
           một cái ghim đè lên mất nửa chữ. Hai yêu cầu trái nhau trong cùng
           một thẻ, nên tách ra: nhãn không nhận chạm, cú chạm rơi xuống nút
           bên dưới, và cả hai cùng đúng. -->
      <span class="ex-openlabel" aria-hidden="true">${esc(T("Open full map"))}</span>
      <div class="ex-fabs">
        <button class="ex-fab" data-act="exLocate" aria-label="Find my location">${I.crosshair}</button>
        <button class="ex-fab" data-act="bigMap" aria-label="Open the detailed map">${I.navigate}</button>
      </div>
    </div>

    <div class="ex-sheet">
      <span class="ex-grab" aria-hidden="true"></span>
      <div class="sect-row">
        <span class="spark" aria-hidden="true">${I.spark}</span>
        <h2>${F.title}</h2>
        <span class="rule" aria-hidden="true"></span>
        <button class="act" data-act="allPlaces" aria-expanded="${S.showAll ? "true" : "false"}">
          ${S.showAll ? "Show less" : "See all"}${I.chevron}</button>
      </div>
      ${matched.length
        ? `<div class="ex-rail" id="trustRail">${matched.slice(0, RAIL_CAP).map(exCardHTML).join("")}</div>
           <div class="rail-dots" id="railDots" aria-hidden="true">
             ${matched.slice(0, RAIL_CAP).map((_, i) => `<i class="${i === 0 ? "on" : ""}"></i>`).join("")}</div>
           ${matched.length > RAIL_CAP ? `<p class="ex-empty">${I.clock}Showing ${RAIL_CAP} of ${matched.length} — open the full map for the rest.</p>` : ""}`
        : `<p class="ex-empty">${Vui.emptyMascot("mascot-sleepy")}${I.clock}<span>${esc(F.empty)}</span></p>`}
      ${walkTeaserHTML()}
      <button class="btn sec" style="margin-top:10px" data-act="bargainOpen">${I.coins}${esc(T("Market bargain helper"))}</button>
    </div>

    ${flagged.length && S.exFilter !== "over" ? flagged.map(alertCardHTML).join("") : ""}

    ${S.showAll && rest.length ? `
    <div class="sect-row">
      <span class="spark" aria-hidden="true">${I.spark}</span>
      <h2>${esc(T("Everything else nearby"))}</h2>
      <span class="rule" aria-hidden="true"></span>
      <span class="note">${I.clock}Still checking…</span>
    </div>
    <div class="mini-grid">${rest.slice(0, REST_CAP).map(miniCardHTML).join("")}</div>
    ${rest.length > REST_CAP ? `<p class="ex-empty">${I.clock}${rest.length - REST_CAP} more OpenStreetMap eateries here — open the full map to see them.</p>` : ""}` : ""}

    <div class="dk-sights">${sightsRailHTML()}</div>

    <div class="dk-trips">${tripsSectionHTML()}</div>

    ${iconicSpotlightSectionHTML()}

    ${eventsRailHTML()}

    ${tiktokRailSectionHTML()}

    ${fbTipsRailSectionHTML()}

    ${hotelsRailHTML()}

    ${canhBaoTeaserHTML(alerts)}

    ${faresSectionHTML()}

    ${emergencySectionHTML()}

    ${/* Quán vốn ở bậc giá khác nằm CUỐI màn: người dùng muốn thấy điểm tham quan
          và chuyến đi trong ngày trước, bảng quán cao cấp là thứ tra cứu khi cần. */""}
    ${premiumSectionHTML()}

    `;

  mountPreviewMap();
  syncRailDots();
  S._rk.map = mapSig();
}

/* Chấm chỉ vị trí đồng bộ theo cuộn. Dùng IntersectionObserver thay vì
   nghe sự kiện scroll — rẻ hơn và không chạy trên luồng chính mỗi khung. */
let railObs;
function syncRailDots() {
  railObs?.disconnect();
  const rail = $("#trustRail"), dots = $("#railDots");
  if (!rail || !dots) return;
  const cards = [...rail.children], bullets = [...dots.children];
  railObs = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const i = cards.indexOf(e.target);
      bullets.forEach((b, j) => b.classList.toggle("on", j === i));
    }
  }, { root: rail, threshold: 0.6 });
  cards.forEach((c) => railObs.observe(c));
}

/* Thẻ chi tiết một cơ sở — mở khi chạm bất kỳ thẻ nào ở tab Nearby */
/* ── bảng so giá từng món ─────────────────────────────────────
   Câu "quán này đắt" là vô dụng: khách đang cầm menu và cần biết ĐẮT Ở
   MÓN NÀO. Bảng này đặt cạnh nhau giá quán đang lấy và khoảng giá phổ
   biến của vùng, từng dòng một, để họ tự đọc ra kết luận.

   Không có giá thì dòng đó ghi "—", không nội suy. */
/* Cột bên phải là GIÁ ĐÃ QUÉT TẠI CHÍNH QUÁN NÀY, không phải giá hạt giống.
   Bản trước lấy `p.prices[k]` — số hạt giống — rồi in dưới tiêu đề "This
   place" kèm phán quyết "Below range". Tức là khai một con số cụ thể tại
   một hàng quán CÓ THẬT, CÓ TÊN, rồi chấm điểm con số đó. Nặng hơn hẳn
   nhãn "Đúng Giá" gán tay, vì nó nêu đích danh.

   Dòng chân bảng cũng in thẳng `st.n` — đúng trường mà trust.js sinh ra
   để chặn: với mục seed, n là số hư cấu. Giờ dùng Trust.badge(). */
function priceBreakdown(p) {
  const rows = (p.known || []).map((k) => {
    const d = dishById(k), st = stat(k), q = daQuetTai(p.id, k);
    if (!d) return null;
    const paid = q ? q.gia : null;
    const state = paid == null || !st ? "none"
      : paid > st.p75 ? "bad" : paid < st.p25 ? "low" : "ok";
    return { d, st, paid, n: q?.n || 0, state };
  }).filter(Boolean);
  if (!rows.length) return "";

  const label = { bad: "Above range", ok: "In range", low: "Below range", none: "not scanned" };
  const daQuet = rows.filter((r) => r.paid != null).length;
  return `
    <h2 class="sect">${esc(T("What was scanned here"))}</h2>
    <div class="pcmp">
      <div class="pcmp-h"><span>${esc(T("Menu item"))}</span><span>${esc(T("Local range"))}</span><span>${esc(T("Scanned here"))}</span></div>
      ${rows.map((r) => `<div class="pcmp-r" data-s="${r.state}">
        <span class="it"><span class="nm">${esc(r.d.vi)}</span>
          <span class="un">${esc(r.d.unit || "")}</span></span>
        <span class="rg">${r.st ? `${fmtVND(r.st.p25)} – ${fmtVND(r.st.p75)}` : "—"}</span>
        <span class="pd">${r.paid != null ? money(r.paid) : "—"}
          <span class="tag">${esc(label[r.state])}</span></span>
      </div>`).join("")}
    </div>
    <p class="src">${daQuet
      ? `Right-hand column is what was read from a menu here, on this phone.`
      : `Nothing has been scanned here yet — the right-hand column fills in the first
         time you point the camera at this menu.`} Local ranges: ${
      esc(Trust.summary(rows.filter((r) => r.st).map((r) => provOf(r.d.id))))}, updated ${
      esc(zone().updated)}. A price inside the range is not a promise the meal is good —
      only that the number is ordinary here.</p>`;
}

/* ── "Nên làm gì" ─────────────────────────────────────────────
   Chỉ hiện khi quán ở trên khoảng giá. Ba việc này là thứ khách LÀM ĐƯỢC
   ngay tại chỗ, không phải lời khuyên chung chung — và tuyệt đối không
   phải lời khuyên tránh quán: app không kết luận ai gian. */
function whatToDo(p) {
  if (dgOf(p).muc !== "high") return "";
  const alt = (S.places || []).filter((x) => x.zone === p.zone && dgOf(x).muc === "fair" && x.at)
    .map((x) => ({ x, m: p.at ? distance(p.at, x.at) : Infinity }))
    .sort((a, b) => a.m - b.m).slice(0, 3);
  return `
    <h2 class="sect">${esc(T("What you can do"))}</h2>
    <div class="todo">
      <div><span class="ic">${I.clock}</span><b>${esc(T("Compare the menu"))}</b>
        <small>${esc(T("Check a few items before you order, not just one."))}</small></div>
      <div><span class="ic">${I.question}</span><b>${esc(T("Ask before ordering"))}</b>
        <small>${esc(T("Confirm the price of set menus and anything sold by weight."))}</small></div>
      <div><span class="ic">${I.shield}</span><b>${esc(T("Or walk a little"))}</b>
        <small>${alt.length ? `${alt.length} fair-price places within ${fmtDistance(alt[alt.length - 1].m)}.`
          : "No fair-price place recorded nearby yet."}</small></div>
    </div>
    ${alt.length ? alt.map(({ x, m }) => `<button class="row" data-place="${esc(x.id)}">
      <span class="dot" data-l="ok"></span>
      <span><span class="nm">${esc(x.name)}</span>
        <span class="note">${esc(x.street || "")} · ${esc(CoSo.dong(dgOf(x)))}</span></span>
      <span class="amt">${fmtDistance(m)}<small>away</small></span></button>`).join("") : ""}`;
}

/* ── ra bên ngoài: bản đồ và mạng xã hội ──────────────────────
   Ba nhóm liên kết, và ranh giới giữa chúng là ranh giới của những gì
   app thực sự biết:

   · Bản đồ  — toạ độ nằm sẵn trong máy, nên trỏ THẲNG tới điểm đó.
   · Tìm kiếm — app KHÔNG biết quán nào có trang Facebook nào. Nút mở ô
     tìm của nền tảng với từ khoá điền sẵn, không mở một trang cụ thể.
     Đoán một handle là gửi khách sang trang của người khác trong khi
     giao diện vẫn trưng ra như thể đó là trang chính chủ.
   · Trang web tự khai — chỉ hiện khi OpenStreetMap có trường website
     của chính cơ sở đó. Đó là dữ liệu, không phải phỏng đoán.

   Nút Google Maps ở đây là một LIÊN KẾT, không phải bản đồ nhúng: không
   tải tile, không cache, nên nó không đụng vào điều khoản của ai và cũng
   không phá điều kiện chạy offline — mất mạng thì nút này chỉ là không
   bấm được, còn bản đồ vector trong app vẫn nguyên. */
const PLATFORM_ICON = {
  tiktok: "note", "tiktok-tag": "hash", facebook: "speech",
  instagram: "camera", youtube: "vplay", google: "globe",
};

function outsideHTML({ name, at = null, tags = [], web = null, kind = "place", addr = "" }) {
  /* `where` là ngữ cảnh để Google khớp ra ĐÚNG cơ sở chứ không phải một
     cái ghim toạ độ: số nhà + tên phố + tên vùng. Chỉ mỗi "Chợ Hàn" thì
     Google trả về chợ Hàn của mọi tỉnh — đúng lý do dòng `q` bên dưới
     đã phải thêm tên vùng cho các mạng xã hội. */
  const where = [addr, zoneEn().replace(" · ", " ")].filter(Boolean).join(", ");
  const L = mapsLinks(name, at, S.me, where);
  // Từ khoá tìm: tên + tên vùng. Chỉ mỗi "Chợ Hàn" thì TikTok trả về chợ
  // Hàn của mọi tỉnh; thêm tên vùng vào là khác hẳn.
  const q = `${name} ${zoneEn().replace(" · ", " ")}`;
  const nets = socialLinks(q, [...tags, name]);
  const ext = (href, cls, inner) =>
    `<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${inner}</a>`;

  return `
    <h2 class="sect">${esc(T("On the map"))}</h2>
    ${/* Bản đồ nhúng đặt TRƯỚC hàng nút, không phải sau. Câu hỏi đầu tiên
          khi mở một thẻ địa điểm là "nó ở đâu"; hàng nút là câu trả lời
          cho câu hỏi THỨ HAI, "đưa tôi tới đó". Bắt người dùng bấm ra một
          app khác chỉ để biết chỗ đó nằm hướng nào là bắt họ rời app để
          lấy thứ lẽ ra phải có sẵn.

          loading="lazy": khung này gọi sang máy chủ Google, và thẻ mở ra
          thường bị đóng ngay. Chỉ nạp khi nó thật sự lọt vào tầm nhìn.

          Không có toạ độ lẫn tên thì KHÔNG dựng khung: một ô nhúng trống
          chiếm đúng bằng chỗ của một bản đồ mà không nói được gì. */""}
    ${L.embed ? `<div class="gmap">
      <iframe src="${esc(L.embed)}" title="${esc(name)} on Google Maps"
        loading="lazy" referrerpolicy="no-referrer-when-downgrade"
        allowfullscreen></iframe>
    </div>` : ""}
    <div class="outrow">
      ${L.geo ? `<a class="btn maps" href="${esc(L.geo)}" data-web="${esc(L.osm)}"
         data-act="openMaps" rel="noopener">${I.external}${esc(T("Open in maps"))}</a>` : ""}
      ${ext(L.google, "btn sec out", `${I.pinSm}Google Maps`)}
      ${L.googleDir ? ext(L.googleDir, "btn sec out", `${I.route}${esc(T("Walking directions"))}`) : ""}
    </div>

    <h2 class="sect">${esc(T("Look it up"))}</h2>
    <div class="netgrid">
      ${nets.map((n) => ext(n.url, "netchip",
        `${I[PLATFORM_ICON[n.id]] || I.globe}<span><b>${esc(n.label)}</b><i>${esc(n.note)}</i></span>`)).join("")}
    </div>
    ${web ? `<div class="outrow">${ext(web, "btn sec out", `${I.external}Their own website`)}</div>` : ""}
    ${/* Người dùng chê thẻ "nhiều chữ nhỏ quá". Giữ đúng ý cốt lõi — đây là
          TÌM KIẾM, không phải trang chính thức — trong một dòng. */""}
    <p class="seedwarn">A <strong>search</strong> on each platform, not their official page.</p>`;
}

/* Nút chia sẻ. Web Share API là đường chính vì nó mở đúng bộ ứng dụng
   người dùng đã cài; không có thì rơi về danh sách intent của từng nền
   tảng. TikTok không có intent chia sẻ từ web nào cả — nên ở đó app chép
   chú thích vào clipboard và nói thẳng ra, thay vì trưng một nút dẫn về
   trang chủ TikTok rồi để người dùng tự đoán chuyện gì vừa xảy ra. */
async function shareThing({ id = "", name, sub = "", tags = [], zone = "", photo = "", rating = null }) {
  const text = shareText({ name, sub, tags });
  const z = zone || S.zone || "";
  const me = (Local.name() || "Traveller").trim();
  const deepUrl = `${location.origin}/?shareplace=${encodeURIComponent(id || name)}&n=${encodeURIComponent(name)}&by=${encodeURIComponent(me)}&z=${encodeURIComponent(z)}`;
  const all = shareTargets(`${text}\n${deepUrl}`);
  const nets = all.filter((t) => t.url);
  // Nền tảng nào KHÔNG mở được thì nói tên ra. Lặng lẽ bỏ nó khỏi lưới là
  // để người dùng đi tìm nút TikTok mà không hiểu vì sao nó không có ở đây.
  const off = all.filter((t) => !t.url).map((t) => t.label);
  openSheet(`
    <h3>Share ${esc(name)}</h3>
    <p class="src">${esc(text)}</p>
    ${wave()}
    <button class="btn pri" data-act="shareToFriends"
      data-id="${esc(id || name)}" data-name="${esc(name)}" data-sub="${esc(sub)}"
      data-zone="${esc(z)}" data-photo="${esc(photo || "")}" data-rating="${esc(rating ?? "")}">
      ${I.share}<span>${esc(T("Share to Friends"))}</span>
    </button>
    <div class="netgrid" style="margin-top:12px">
      ${nets.map((t) => `<a class="netchip" href="${esc(t.url)}" target="_blank"
        rel="noopener noreferrer">${I.share}<span><b>${esc(t.label)}</b></span></a>`).join("")}
    </div>
    <button class="btn sec" data-act="copyShare" data-text="${esc(`${text}\n${deepUrl}`)}">${esc(T("Copy the caption"))}</button>
    <p class="seedwarn">${off.length ? `${esc(off.join(" and "))} can only share a link to a web
      page, and this is a place, not a page — ` : ""}copy the caption and paste it into the app
      when you post.</p>
    <button class="btn sec" data-act="close">${esc(T("Close"))}</button>`);
}

/* ── thẻ quán: dữ liệu CÓ THẬT, không có thì nói không có ──────────── */
const TIER_EN = { street: "street food", cafe: "café", restaurant: "restaurant" };
/** Địa chỉ OSM; không có thì con phố OSM gần nhất, ghi rõ chữ "near". */
const diaChi = (p) => p.street || (p.ganPho ? `near ${p.ganPho}` : "");
/** Chỉ nhận liên kết http(s): trường web của OSM là chữ người đóng góp gõ. */
const webAnToan = (u) => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x : null; } catch { return null; } };

function chiTietOSM(p) {
  const rows = [];
  if (p.hours) rows.push(["Hours", esc(p.hours)]);
  if (p.phone) {
    const so = String(p.phone).split(/[;,]/)[0].trim();
    rows.push(["Phone", `<a href="tel:${esc(so.replace(/[^\d+]/g, ""))}">${esc(so)}</a>`]);
  }
  const w = p.web && webAnToan(p.web);
  if (w) rows.push(["Website", `<a href="${esc(w.href)}" target="_blank" rel="noopener noreferrer">${esc(w.hostname.replace(/^www\./, ""))}</a>`]);
  if (p.veg) rows.push(["Vegetarian", "Has vegetarian options"]);
  if (p.cuisine) rows.push(["Cuisine", esc(String(p.cuisine).replace(/_/g, " ").replace(/;/g, ", "))]);
  if (!rows.length) return "";
  return `<dl class="osminfo">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>
    <p class="seedwarn">${esc(T("Source: OpenStreetMap."))}</p>`;
}

function chiTietGoogle(p) {
  if (!p.googleSource) return "";
  const phone = String(p.googlePhone || "").split(/[;,]/)[0].trim();
  const web = webAnToan(p.googleWebsite);
  const rows = [];
  if (p.googleCategory) rows.push(["Category", esc(p.googleCategory)]);
  if (phone) rows.push(["Phone", `<a href="tel:${esc(phone.replace(/[^\d+]/g, ""))}">${esc(phone)}</a>`]);
  if (web) rows.push(["Website", `<a href="${esc(web.href)}" target="_blank" rel="noopener noreferrer">${esc(web.hostname)}</a>`]);
  return `${rows.length ? `<dl class="osminfo">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>` : ""}<p class="src">Source: Google Maps · listing captured in November 2026; details may have changed.</p>`;
}

/* GIÁ THƯỜNG GẶP TRONG VÙNG cho quán chưa suy ra được món. Đây là dải giá của
   VÙNG theo loại quán (quán cà phê → đồ uống), lấy từ prices.json — KHÔNG phải
   thực đơn của quán này, và thẻ nói đúng như thế. Thiếu khối này thì 1.800 quán
   mở ra chỉ có một tiêu đề "Known for" trống trơn. */
function giaVungHTML(p) {
  const z = S.prices?.[p.zone];
  if (!z?.items) return "";
  const uong = (d) => /glass|cup|bottle|can/i.test(d.unit || "");
  let ds = Object.entries(z.items).map(([id, st]) => ({ id, st, d: dishById(id) })).filter((x) => x.d && x.st?.p50);
  if (p.tier === "cafe") ds = ds.filter((x) => uong(x.d)).sort((a, b) => /ca-phe/.test(b.id) - /ca-phe/.test(a.id));
  else if (p.tier === "street") ds = ds.filter((x) => !uong(x.d) && x.st.p50 <= 60000);
  else ds = ds.filter((x) => !uong(x.d)).sort((a, b) => b.st.p50 - a.st.p50);
  ds = ds.slice(0, 5);
  if (!ds.length) return "";
  return `<h2 class="sect">Typical prices for a ${esc(TIER_EN[p.tier] || "place")} here</h2>
    ${ds.map(({ id, st, d }) => `<button class="row" data-dish="${esc(id)}">
        <span class="dot" data-l="ok"></span>
        <span><span class="nm">${esc(d.vi)}</span><span class="note">${esc(d.en)}</span></span>
        <span class="amt">${money(st.p50)}<small>typical</small></span>
      </button>`).join("")}
    <p class="seedwarn">${esc(T("Area prices — not this place's own menu."))}</p>`;
}

function showPlace(id, metres = null) {
  const p = S.places.find((x) => x.id === id);
  if (!p) return;
  /* Ghi lại việc XEM, không chỉ việc quét. Người dùng mở app ba tuần sau
     chuyến đi và hỏi "cái quán ở gần chùa tên gì nhỉ" — nhật ký chỉ có
     lần quét thì không trả lời được, vì phần lớn chỗ họ ghé qua đều
     không quét gì cả. */
  History.add("place", { id: p.id, label: p.name, zone: p.zone }).then(scheduleSync);
  const dg = dgOf(p);
  const lvl = dg.muc === "fair" ? "ok" : dg.muc === "high" ? "bad" : "unknown";
  const pill = dg.muc === "fair" ? `<span class="pill ok">${I.shield}Fair Price</span>`
    : dg.muc === "high" ? `<span class="pill bad">${I.trendUp}Above range</span>`
    : `<span class="pill unknown">${I.question}Not enough data</span>`;
  setEdge(dg.muc === "high" ? "high" : dg.muc === "fair" ? "ok" : null);
  openSheet(`
    ${placePhoto(p, "16/10")}
    <h3>${esc(p.name)}</h3>
    <p class="src">${[diaChi(p), TIER_EN[p.tier] || p.tier, CoSo.dong(dg),
      metres != null ? `${fmtDistance(metres)} away` : ""].filter(Boolean).map(esc).join(" · ")}</p>
    <div style="margin-top:9px">${pill}</div>
    <div id="gRate" hidden></div>
    ${compassHTML(p)}
    ${p.src === "google" ? "" : chiTietOSM(p)}
    ${chiTietGoogle(p)}
    ${wave()}
    ${dg.muc === "high" ? `<div class="warnbox">${I.alert}<span>${esc(T("Worth checking a few items against the menu before you order — and this says nothing about the food."))}</span></div>` : ""}
    ${dg.muc === null ? `<div class="warnbox infobox">${I.clock}<span>${
      dg.n ? `${dg.n}/${CoSo.MIN_QUAN_SAT} scans here so far.`
           : `No menu scans here yet — ${CoSo.MIN_QUAN_SAT} needed for a price badge.`}</span></div>` : ""}
    <button class="btn sec" data-act="hcOpen" data-place="${esc(p.id)}">${
      esc(T("Price conditions this place declared"))}</button>
    ${priceBreakdown(p)}
    ${whatToDo(p)}
    ${p.known.length ? `<h2 class="sect">${esc(T("Known for"))}</h2>${p.src === "google" ? `<p class="src">Inferred from the place name, not a verified menu.</p>` : ""}` : giaVungHTML(p)}
    ${p.known.map((k) => {
      const d = dishById(k), st = stat(k);
      return `<button class="row" data-dish="${esc(k)}">
        <span class="dot" data-l="${st ? "ok" : "unknown"}"></span>
        <span><span class="nm">${esc(d?.vi || k)}</span>
          <span class="note">${d ? esc(d.en) : "No local data yet"}</span></span>
        <span class="amt">${st ? money(st.p50) : "—"}<small>typical</small></span>
      </button>`;
    }).join("")}
    ${(() => {
      const gmRev = SuKien.gmapsReviewsForPlace(p, S.gmapsTopReviews || []);
      return gmRev ? SuKien.gmapsReviewsHTML(gmRev, { T, esc }) : "";
    })()}
    ${(() => {
      const ttMatches = SuKien.tiktokChoDiaDiem(p.name, p.zone, S.tiktokReviews || [], 3);
      return ttMatches.length ? SuKien.tiktokPlaceMatchesHTML(ttMatches, { T, esc }) : "";
    })()}
    ${/* Hashtag lấy từ MÓN trước, tên quán sau: người ta gắn #caolau vào
          video chứ gần như không ai gắn tên một hàng quán nhỏ. */""}
    ${outsideHTML({ name: p.name, at: p.at, kind: "place", addr: diaChi(p),
      tags: [...(p.known || []).map((k) => dishById(k)?.vi || k), p.name] })}
    <button class="btn sec" data-act="shareThing" data-id="${esc(p.id)}" data-name="${esc(p.name)}"
      data-sub="${esc(p.street || "")}" data-zone="${esc(p.zone || "")}" data-photo="${esc(p.photo || "")}" data-rating="${esc(p.rating ?? "")}"
      data-tags="${esc((p.known || []).map((k) => dishById(k)?.vi || k).join("|"))}">
      ${I.share}${esc(T("Share this place"))}</button>
    <div id="placeCommunity"></div>
    <button class="btn sec" data-act="review" data-place="${esc(p.id)}">${esc(T("Write a review"))}</button>
    <button class="btn sec" data-act="close">${esc(T("Close"))}</button>`);
  // Nạp sau khi thẻ đã mở: chờ mạng xong mới vẽ thẻ thì người dùng nhìn màn
  // hình đứng yên sau cú chạm, mà phần quan trọng nhất — giá và Đúng Giá —
  // vốn đã có sẵn trong máy.
  ratingBlock(p);
  paintPlaceCommunity(p);
}

/* Sao trung bình chỉ hiện khi summarise() cho phép — dưới 3 đánh giá thì
   giấu hẳn. Một quán "5,0 ★" từ đúng một người là con số nói dối, và nó nói
   dối theo hướng có lợi cho bất kỳ ai chịu khó tự khen mình.
   Sao KHÔNG dùng để sắp xếp hay lọc ở bất cứ đâu: Đúng Giá vẫn là trục chính. */
async function paintPlaceCommunity(place) {
  const host = $("#placeCommunity");
  if (!host) return;
  let posts = [];
  try {
    // Cùng luật với feed: một nguồn mỗi lần, chọn theo cấu hình. Bài trong
    // sổ tay riêng vẫn phải hiện ở đây — đó là chỗ người dùng ghi giá mình
    // đã trả, và giấu nó đi thì việc ghi lại chẳng để làm gì.
    posts = Cloud.ready()
      ? await Cloud.listPosts({ placeId: place.id, limit: 20 })
      : await Local.listPosts({ placeId: place.id, limit: 20 });
  } catch { return; }                    // mất mạng thì khối này vắng mặt, không báo lỗi
  if (!$("#placeCommunity")) return;     // người dùng đã đóng thẻ trong lúc chờ
  // …và nếu đã mở SANG QUÁN KHÁC trong lúc chờ: openSheet() ghi đè innerHTML
  // của #sheetBody nên #placeCommunity giờ là một nút MỚI dù trùng id — so
  // sánh THAM CHIẾU bắt được cả hai trường hợp, không chỉ trường hợp đã đóng.
  // Không bắt được ca này thì giá của quán cũ bị gắn nhầm vào hàng món quán mới.
  if ($("#placeCommunity") !== host) return;

  const shots = posts.filter((p) => p.photoPath || p.photo).slice(0, 8);
  const img = (p) => esc(p.local ? Local.photoUrl(p) : Cloud.photoUrl(p.photoPath));

  /* SỔ TAY RIÊNG chơi theo luật khác hẳn feed công khai.

     Ngưỡng "ba đánh giá mới hiện sao" tồn tại để một người tự khen mình
     không đẩy được một con số 5,0 lên trước mặt người lạ. Trong sổ tay
     riêng thì không có người lạ nào cả — đây là ghi chép của chính người
     đang đọc, về chỗ chính họ đã ăn. Giấu nó đi sau một ngưỡng thống kê
     là biến việc ghi lại thành công cốc: người ta ghi giá mình đã trả
     đúng để lần sau mở ra xem lại. */
  if (!Cloud.ready()) {
    THREAD_EXTRA.splice(0, THREAD_EXTRA.length, ...posts);
    host.innerHTML = posts.length ? `
      <h2 class="sect">${esc(T("Your notes here"))}</h2>
      ${posts.map((p) => `<div class="cnote-mine">
        ${p.photo ? `<img src="${img(p)}" alt="" loading="lazy">` : ""}
        <div>
          <span class="src">${esc(fmtWhen(p.createdAt))}${
            p.paidVnd ? ` · paid ${fmtVND(p.paidVnd)}` : ""}${
            Number.isFinite(p.stars) ? ` · ${"★".repeat(p.stars)}` : ""}</span>
          ${p.body ? `<p class="muted" style="font-size:13px">${esc(p.body)}</p>` : ""}
          <button class="ccomments" data-cthread="${esc(String(p.id))}"><span>${esc(T("Add a note underneath"))}</span></button>
        </div>
      </div>`).join("")}
      <p class="seedwarn">${esc(T("Kept on this phone only. Nothing here has been sent anywhere, and it never touches the price verdicts above — those come from the reference range, not from what you wrote."))}</p>` : "";
    return;
  }

  const s = summarise(posts);
  /* BÀN LUẬN VỀ QUÁN NÀY: mỗi bài về quán là một luồng bình luận. Thẻ quán
     liệt kê chúng kèm số bình luận, bấm vào là vào đúng luồng — đây là chỗ
     người ta hỏi "giá còn thế không", "tối nay có mở không". */
  THREAD_EXTRA.splice(0, THREAD_EXTRA.length, ...posts);
  const luong = posts.slice(0, 6);
  host.innerHTML = `
    ${s.show ? `<p class="src">${s.avg.toFixed(1)} ★ · ${s.count} ratings from travellers</p>` : ""}
    ${shots.length ? `<div class="cshots">${shots.map((p) =>
      `<img src="${img(p)}" alt="" loading="lazy">`).join("")}</div>` : ""}
    <h2 class="sect">${esc(T("Discussion about this place"))}</h2>
    ${luong.length ? luong.map((p) => `<button class="row" data-cthread="${esc(String(p.id))}">
        <span><span class="nm">${esc(p.authorName)}${p.paidVnd ? ` · paid ${fmtVND(p.paidVnd)}` : ""}</span>
          <span class="note">${esc((p.body || "No note").slice(0, 90))}</span></span>
        <span class="amt">${p.commentCount == null ? "" : `${p.commentCount}<small>comment${p.commentCount === 1 ? "" : "s"}</small>`}</span>
      </button>`).join("")
      : `<p class="muted" style="font-size:13px">${esc(T("No posts yet."))}</p>`}
    <button class="btn sec" data-cact="compose" data-place="${esc(place.id)}">${esc(T("Post about this place"))}</button>`;

  // Giá cộng đồng hiện SONG SONG với giá hạt giống, không thay nó. Một người
  // gõ nhầm một số không không được phép kéo lệch phán quyết của cả app.
  for (const row of $$("#sheetBody .row[data-dish]")) {
    const band = priceBand(posts, row.dataset.dish);
    if (!band) continue;
    const note = row.querySelector(".note");
    if (note) note.insertAdjacentHTML("afterend",
      `<span class="note">${band.n} travellers paid ${Math.round(band.lo/1000)}k–${Math.round(band.hi/1000)}k₫</span>`);
  }
}

/** "12 Aug" — ngày ngắn, cùng cách Journal đang dùng. */
function fmtWhen(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? ""
    : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

/* ── màn hình: Nhật ký ────────────────────────────────────── */
/* Các lần so hai tấm thực đơn, đọc lại trong Journal.
   Trước bản này chúng được ghi vào lịch sử và KHÔNG màn nào đọc — app
   thu thập một thứ không ai xem được, mà đây lại đúng là loại dữ kiện
   duy nhất app tự tạo ra chứ không tra cứu từ sẵn có. */
function taxSectionHTML() {
  const rows = S.taxLog || [];
  if (!rows.length) return "";
  const agg = MenuTax.aggregate(rows);
  const dn = (id) => dishById(id)?.vi || id;
  const pc = (r) => `${r >= 1 ? "+" : ""}${Math.round((r - 1) * 100)}%`;

  /* Chỉ nêu những món đã so ở TỪ HAI quán trở lên. Một món chênh ở một
     quán là một quan sát, không phải một mẫu hình, và xếp nó cạnh những
     món đã thấy ba lần là để người đọc tưởng cả danh sách cùng sức nặng. */
  const solid = agg.dishes.filter((d) => d.seen >= 2).slice(0, 5);

  return `<h2 class="sect">${esc(T("Menus compared"))}</h2>
    <div class="jtax">
      <p class="jtaxline">${esc(agg.line)}</p>
      ${solid.length ? `<div class="jtaxd">
        ${solid.map((d) => `<div class="jtaxrow">
          <span class="nm">${esc(dn(d.id))}</span>
          <span class="js">${d.dearer} of ${d.seen} places</span>
          <b data-l="${d.ratio > 1.05 ? "high" : d.ratio < 0.95 ? "low" : "same"}">${pc(d.ratio)}</b>
        </div>`).join("")}
      </div>` : `<p class="js">${esc(T("Compare a few more places and the dishes that move most will be listed here."))}</p>`}
    </div>`;
}

function renderJournal() {
  const all = journal.all();
  const byDay = {};
  for (const e of all) {
    const d = new Date(e.ts).toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
    (byDay[d] = byDay[d] || []).push(e);
  }
  const dishes = new Set(all.filter((e) => e.mode !== "cash").map((e) => e.id)).size;
  const fair = all.filter((e) => e.level === "ok").length;
  const saved = all.reduce((a, e) => a + (e.over > 0 ? e.over : 0), 0);

  $("#journalBody").innerHTML = `
    ${crest(wrap(birdStanding(GOLD, THEN), "-16 -10 200 165"), 112, -4, -14)}
    <div class="phead">
      <p class="kicker">${esc(T("Your trip"))}</p>
      <h1 class="title">${esc(T("Journal"))}</h1>
      <p class="phead-sub">Every scan you make, in one place.</p>
    </div>
    ${all.length === 0
      ? `<p class="muted" style="margin-top:14px">${esc(T("Nothing yet. Every scan you make writes itself in here — dishes, prices, places — and you can export it when you get home."))}</p>`
      : `<div class="jstat">
          <div><small>DISHES</small><b>${dishes}</b></div>
          <div><small>FAIR PRICE</small><b>${fair}/${all.length}</b></div>
          <div><small>OVERCHARGE SPOTTED</small><b>${saved ? fmtVND(saved).replace("₫","") : "0"}</b></div>
        </div>
        ${Object.entries(byDay).map(([d, es]) => `
          <h2 class="sect">${esc(d)}</h2>
          ${es.map((e) => `<div class="jrow">
            <span class="jd" style="background:${e.level==="ok"?"#2F7DE1":e.level==="warn"?"#E8A33D":e.level==="high"?"#C0392B":"#7D7565"}"></span>
            <span><span class="jn">${esc(e.label)}</span><span class="js">${esc(S.prices[e.zone]?.name || "")} · ${esc(e.kind)}</span></span>
            <span class="ja">${fmtVND(e.price)}</span>
          </div>`).join("")}`).join("")}
        ${taxSectionHTML()}
        <button class="btn sec" data-act="export" style="border-color:rgba(201,162,39,.4);color:#EDE4D2">${esc(T("Export as text"))}</button>
        <button class="btn sec" data-act="clearJournal" style="border-color:rgba(201,162,39,.25);color:#A99B80">${esc(T("Clear journal"))}</button>`}`;
}

/* ── màn hình: Tôi ────────────────────────────────────────── */
/* ── xưởng icon ───────────────────────────────────────────────
   Ô nhập khoá + lưới icon có nút vẽ lại từng cái.

   Khoá KHÔNG được lưu xuống đĩa. Đổi lại người dùng phải nhập lại sau mỗi
   lần tải trang — đó là cái giá đúng: một khoá API nằm trong localStorage
   là lỗ XSS chờ sẵn, bất kỳ script lạ nào lọt vào trang cũng mang nó đi
   tiêu tiền được.

   Không dùng thẻ <form>: ở đây không có gì để submit, và một <form> lạc
   trong PWA này chỉ thêm một đường Enter làm tải lại trang.               */
function iconStudioHTML() {
  const c = Img.counts();
  const ready = Img.hasKey();
  const blocked = Img.isBlocked();
  const cfg = Img.config();

  const note = blocked
    ? `<p class="src" role="status" style="color:var(--son-dam)">Requests can't leave this page
        (CORS, firewall or offline). Using the built-in hand-drawn icons — everything still works.</p>`
    : ready
      ? `<p class="src" role="status">${c.done}/${c.total} drawn${c.fail ? ` · ${c.fail} failed` : ""}${c.run ? ` · ${c.run} in queue` : ""}</p>`
      : ``;

  const cell = (it) => {
    const url = Img.iconOf(it.key);
    const st = Img.statusOf(it.key);
    const lbl = it.group === "food" ? it.label : (curLang() === "vi" ? it.label : T(it.en || it.label));
    return `<div class="ic-cell${it.group === "photo" ? " wide" : ""}" data-icon-cell="${esc(it.key)}">
      <span class="ic-art ${st}">${url
        ? `<img src="${url}" alt="${esc(lbl)}" loading="lazy" decoding="async">`
        : `<i aria-hidden="true">${st === "run" ? I.clock : I.pencil}</i>`}</span>
      <span class="ic-name">${esc(lbl)}</span>
      <button class="ic-redo" data-regen="${esc(it.key)}"
        aria-label="${esc(T("Redraw"))} ${esc(lbl)}"${ready ? "" : " disabled"}>${I.refresh}</button>
      ${st === "fail" ? `<span class="ic-err">${esc(Img.errorOf(it.key))}</span>` : ""}
    </div>`;
  };

  /* Chia nhóm và cho sinh từng nhóm một. Danh mục đầy đủ đã hơn 70 tấm —
     một nút "Draw all" duy nhất buộc người dùng hoặc trả tiền cho cả bộ
     hoặc không có gì. Ảnh cơ sở là nhóm đắt nhất và ít cần nhất, nên nó
     phải tách ra được. */
  const GROUPS = [
    ["sight", "Sights and places"], ["food", "Dishes"],
    ["ui", "Symbols"], ["photo", "Place photos"],
  ];
  const sections = GROUPS.map(([g, title]) => {
    const items = Img.ICON_SET.filter((i) => i.group === g);
    if (!items.length) return "";
    const done = items.filter((i) => Img.statusOf(i.key) === "done").length;
    return `<div class="ic-sect">
      <div class="sect-row">
        <span class="spark" aria-hidden="true">${I.spark}</span>
        <h2>${esc(title)}</h2>
        <span class="rule" aria-hidden="true"></span>
        <button class="act" data-gengroup="${g}"${ready ? "" : " disabled"}>
          ${done}/${items.length}${done < items.length ? " · draw" : " · redraw"}</button>
      </div>
      <div class="ic-grid${g === "photo" ? " photos" : ""}">${items.map(cell).join("")}</div>
    </div>`;
  }).join("");

  return `<div class="card" id="iconStudio">
    <div class="manual" style="grid-template-columns:1fr">
      <input id="aiKey" type="password" inputmode="text" autocomplete="off"
        placeholder="API key (kept in memory only)" value=""
        style="border:1px solid var(--line);border-radius:12px;padding:11px 12px;font-size:14px;background:#fff">
      <input id="aiBase" type="url" inputmode="url" autocomplete="off"
        placeholder="Base URL" value="${esc(cfg.base)}"
        style="border:1px solid var(--line);border-radius:12px;padding:11px 12px;font-size:14px;background:#fff;margin-top:8px">
    </div>
    <div class="ic-actions">
      <button class="btn sec" data-act="aiSave">${esc(T("Use this key"))}</button>
      <button class="btn sec" data-act="aiGen"${ready ? "" : " disabled"}>Draw all (${c.total})</button>
      ${c.done ? `<button class="btn sec" data-act="aiClear">${esc(T("Delete saved"))}</button>` : ""}
    </div>
    ${note}
    ${/* Số ảnh là số lần gọi API, tức là tiền. Nói ra trước khi người dùng
          bấm, không để họ phát hiện sau khi hoá đơn đã chạy. */""}
    <p class="src">Each image is one API call. Drawing the full set is
      <b>${c.total} calls</b> — check your provider's per-image price first.</p>
    ${sections}
    <p class="src" style="margin-top:10px">The key stays in memory for this session only —
      reload and you'll enter it again. <b>${esc(T("Images are saved to this device"))}</b> and reloaded
      next time, so you only pay for each one once. They're stored shrunk, not at full size.</p>
  </div>`;
}

/* ── tài khoản ────────────────────────────────────────────────
   Ba trạng thái, và trạng thái ĐẦU phải nói rõ app không cần cái này:
   người dùng mở tab You giữa phố cổ mất sóng không được thấy một bức
   tường đăng nhập chắn trước phần cài đặt vùng. */
function accountHTML() {
  const cfg = Auth.isConfigured();
  const p = Auth.profile();
  const busy = Auth.statusOf() === "busy";
  const err = Auth.errorOf();

  if (!cfg) {
    /* Không có máy chủ thì vẫn có MỘT thứ tài khoản thật sự làm: cái tên
       gắn lên bài trong sổ tay riêng. Bỏ ô đó đi thì mọi bài ký tên "You"
       và người dùng không có cách nào sửa. */
    return `<div class="card" id="acct">
            <div class="manual" style="grid-template-columns:1fr">
        <input id="localName" maxlength="32" placeholder="Display name"
          value="${esc(Local.name())}">
      </div>
      <button class="btn sec" data-act="saveLocalName">${esc(T("Save this name"))}</button>
      <p class="src">${esc(T("Used on anything you write in Community. It stays on this phone."))}</p>
      <div class="manual" style="grid-template-columns:1fr;margin-top:12px">
        <input id="sbUrl" type="url" inputmode="url" autocomplete="off"
          placeholder="https://xxxx.supabase.co">
        <input id="sbKey" type="password" autocomplete="off"
          placeholder="anon public key" style="margin-top:8px">
      </div>
      <button class="btn sec" data-act="authCfg">${esc(T("Connect a Supabase project"))}</button>
          </div>`;
  }

  if (Auth.signedIn() || p) {
    const stale = !Auth.signedIn();
    return `<div class="card" id="acct">
      <div class="row" style="pointer-events:none">
        <span class="dot" data-l="${stale ? "unknown" : "ok"}"></span>
        <span><span class="nm">${esc(p?.name || p?.email || "Signed in")}</span>
          <span class="note">${esc(p?.email || "")}${stale ? " · offline, session expired" : ""}</span></span>
      </div>
      <div class="manual" style="grid-template-columns:1fr">
        <input id="acctName" placeholder="Display name" value="${esc(p?.name || "")}">
      </div>
      <div class="ic-actions">
        <button class="btn sec" data-act="authSave"${stale ? " disabled" : ""}>${esc(T("Save name"))}</button>
        <button class="btn sec" data-act="authOut">${esc(T("Sign out"))}</button>
      </div>
      ${stale ? `<p class="src">${esc(T("Showing your saved profile. Reconnect to sync."))}</p>` : `
      <div class="pw-box">
        <h3 class="pw-h">${esc(T("Change password"))}</h3>
        <div class="manual" style="grid-template-columns:1fr">
          <input id="pwNew" type="password" autocomplete="new-password" minlength="6" placeholder="New password (6+ characters)">
          <input id="pwNew2" type="password" autocomplete="new-password" minlength="6" placeholder="Repeat new password" style="margin-top:8px">
        </div>
        <button class="btn sec" data-act="pwChange" style="margin-top:8px">${esc(T("Change password"))}</button>
      </div>`}
    </div>`;
  }

  if (!Auth.sanSangMatKhau()) {
    /* Có URL và khoá, nhưng máy chủ chưa cho luồng này đi tới nơi. Nói ra
       ĐÚNG chỗ nghẽn thay vì hiện một form bấm vào là hỏng. */
    const c = Auth.mayChu();
    return `<div class="card" id="acct">
            <div class="warnbox infobox">${I.clock}<span>${
        !c ? "Could not reach the project server."
           : c.canXacNhan ? "The project asks for email confirmation, and its mail service cannot send to addresses outside the project team yet."
           : !c.dangKyMo ? "New sign-ups are closed on this project."
           : "Email sign-in is switched off on this project."}</span></div>
      <div class="manual" style="grid-template-columns:1fr">
        <input id="localName" maxlength="32" placeholder="Display name"
          value="${esc(Local.name())}">
      </div>
      <button class="btn sec" data-act="saveLocalName">${esc(T("Save this name"))}</button>
      <button class="btn sec" data-act="authForget">${esc(T("Disconnect project"))}</button>
    </div>`;
  }

  return `<div class="card" id="acct">
    <p class="src">${esc(T("Optional — sign in to carry your journal and saved dishes between devices."))}</p>
    <div class="manual" style="grid-template-columns:1fr">
      <input id="acctEmail" type="email" inputmode="email" autocomplete="username" placeholder="${esc(T("Email"))}">
      <input id="acctPass" type="password" autocomplete="current-password"
        placeholder="${esc(T("Password"))}" style="margin-top:8px">
      <input id="acctName" placeholder="${esc(T("Display name (sign up only)"))}" style="margin-top:8px">
      <input id="acctPhone" type="tel" inputmode="tel" autocomplete="tel" placeholder="${esc(T("Phone (sign up only, optional)"))}" style="margin-top:8px">
    </div>
    <div class="ic-actions">
      <button class="btn pri" data-act="authIn"${busy ? " disabled" : ""}>${esc(busy ? T("Working…") : T("Sign in"))}</button>
      <button class="btn sec" data-act="authUp"${busy ? " disabled" : ""}>${esc(T("Create account"))}</button>
    </div>
    ${err ? `<div class="warnbox">${I.alert}<span>${esc(err)}</span></div>` : ""}
    <button class="btn sec" data-act="pwForgot">${esc(T("Forgot password?"))}</button>
    <button class="btn sec" data-act="authForget">${esc(T("Disconnect project"))}</button>
  </div>`;
}

/* ── chia hoá đơn ─────────────────────────────────────────────
   Đây là lúc người ta THẬT SỰ rút app ra: cuối bữa, bốn người, một tờ
   hoá đơn tiếng Việt, và ai cũng đang nhẩm trong đầu. Chế độ Bill đã đọc
   được từng dòng rồi — thiếu đúng bước cuối là chia nó ra.

   MÔ HÌNH: MỖI DÒNG THUỘC VỀ MỘT TẬP NGƯỜI
   Mặc định là cả bàn. Chạm số của ai thì thêm/bớt người đó khỏi dòng đó.
   Đơn giản hơn "gán mỗi dòng cho một người" vì thực tế phần lớn dòng là
   đồ dùng chung — nồi lẩu, đĩa rau, mấy chai bia — và bắt tách chúng ra
   thành từng suất là bắt người dùng làm phép tính mà app đang hứa làm hộ.

   TIỀN LẺ KHÔNG BIẾN MẤT
   Chia 95.000đ cho 3 là 31.666,67đ. Việt Nam không có tiền lẻ dưới 500đ,
   nên phần dư dồn vào người ĐẦU TIÊN trong dòng đó thay vì làm tròn từng
   suất — làm tròn từng suất thì tổng bốn suất không bằng hoá đơn, và
   người trả tiền phát hiện ra ngay tại bàn. */
const SPLIT_MAX = 8;

function openSplit() {
  const rows = (S.billRows || []).filter((r) => r.price > 0);
  if (!rows.length) return toast(T("Nothing to split"));
  S.split = {
    n: 2,
    // Mặc định mọi dòng thuộc về cả bàn — cách đúng trong đa số bữa ăn.
    rows: rows.map((r) => ({ label: r.label, price: r.price, who: new Set([0, 1]) })),
  };
  renderSplit();
}

function splitTotals() {
  const { n, rows } = S.split;
  const per = Array.from({ length: n }, () => 0);
  for (const r of rows) {
    const who = [...r.who].filter((i) => i < n);
    if (!who.length) continue;
    const base = Math.floor(r.price / who.length / 1000) * 1000;
    who.forEach((i) => { per[i] += base; });
    // Phần dư về người đầu tiên của dòng, để tổng luôn khớp hoá đơn.
    per[who[0]] += r.price - base * who.length;
  }
  return per;
}

function renderSplit() {
  const { n, rows } = S.split;
  const per = splitTotals();
  const total = rows.reduce((a, r) => a + r.price, 0);
  const chip = (ri, i, on) =>
    `<button class="sp-who${on ? " on" : ""}" data-act="splitWho" data-r="${ri}" data-i="${i}"
      aria-pressed="${on}" aria-label="Person ${i + 1}">${i + 1}</button>`;

  setEdge(null);
  openSheet(`
    <h3>${esc(T("Split the bill"))}</h3>
    <p class="src">${esc(T("Tap the numbers on a line to say who had it"))}</p>
    ${wave()}

    <div class="sp-n" role="group" aria-label="How many people">
      ${Array.from({ length: SPLIT_MAX - 1 }, (_, i) => i + 2).map((v) =>
        `<button class="sp-nbtn${v === n ? " on" : ""}" data-act="splitN" data-n="${v}"
          aria-pressed="${v === n}">${v}</button>`).join("")}
    </div>

    <div class="sp-rows">
      ${rows.map((r, ri) => `
        <div class="sp-row">
          <div class="sp-line"><span>${esc(r.label)}</span><b>${fmtVND(r.price)}</b></div>
          <div class="sp-chips">
            ${Array.from({ length: n }, (_, i) => chip(ri, i, r.who.has(i))).join("")}
          </div>
        </div>`).join("")}
    </div>

    <h2 class="sect">${esc(T("Each person pays"))}</h2>
    <div class="sp-out">
      ${per.map((v, i) => `<div class="sp-p"><span>${i + 1}</span><b>${fmtVND(v)}</b></div>`).join("")}
    </div>
    <div class="row" style="border-top:1px solid var(--line);margin-top:6px">
      <span></span><span class="nm">${esc(T("Bill total"))}</span><span class="amt">${fmtVND(total)}</span></div>
    ${/* Câu này phải có: người ta sẽ đối chiếu tổng bốn suất với tờ hoá
          đơn ngay tại bàn, và nếu lệch mà app không nói trước thì họ mất
          niềm tin vào cả những con số khác. */""}
    <p class="muted" style="margin-top:8px">${esc(T("Shares are rounded down to 1.000₫ and the remainder goes to the first person on each line, so the four shares always add up to the bill exactly."))}</p>
    <button class="btn sec" data-act="close">${esc(T("Close"))}</button>`);
}

/* ── cảnh báo khi đi ngang một chỗ giá cao ────────────────────
   App đã biết chỗ nào vượt khoảng và đã biết người dùng đang ở đâu. Thiếu
   đúng một mắt xích: nói ra TRƯỚC khi họ ngồi xuống, chứ không phải sau
   khi đã gọi món. Đây là chỗ khác nhau giữa một cuốn cẩm nang và một
   người bạn đi cùng.

   BỐN RÀNG BUỘC, MỖI CÁI CHỮA MỘT CÁCH LÀM HỎNG

   1. PHẢI TỰ BẬT. watchPosition chạy ngầm là thứ không được bật hộ ai.
      Mặc định tắt, và trạng thái không lưu qua các phiên — mở app hôm sau
      mà điện thoại vẫn đang theo dõi vị trí là một bất ngờ khó chịu.

   2. VỊ TRÍ KHÔNG ĐI ĐÂU CẢ. Không gửi lên máy chủ, không ghi vào lịch
      sử. Nó chỉ sống trong bộ nhớ đúng phiên này.

   3. MỖI CHỖ NHẮC ĐÚNG MỘT LẦN. Đi qua đi lại một con phố mà nhắc mười
      lần thì lần thứ ba người ta tắt nó đi, và mất luôn cả bảy lần sau.

   4. KHÔNG KẾT TỘI AI. Câu chữ nói về SỐ LIỆU — "giá ở đây đã từng cao
      hơn khoảng thường gặp" — chứ không nói về người bán. Cùng một luật
      với phán quyết giá và với màn Community.

   enableHighAccuracy:false là cố ý: cần biết "đang ở khúc phố nào", không
   cần biết đang đứng ở mét thứ mấy, và GPS độ chính xác cao ăn pin gấp
   nhiều lần cho một độ chính xác không dùng tới. */
const WARN_RADIUS_M = 70;

function stopWatch() {
  if (S.watch) navigator.geolocation.clearWatch(S.watch);
  S.watch = 0;
}

function toggleWatch() {
  if (S.watch) { stopWatch(); renderMe(); return toast(T("Walking alerts off")); }
  if (!navigator.geolocation) return toast(T("Location not available on this device"));
  S.warned = new Set();
  S.watch = navigator.geolocation.watchPosition(
    (pos) => {
      S.me = [pos.coords.latitude, pos.coords.longitude];
      checkNearby();
    },
    () => { stopWatch(); renderMe(); toast(T("Could not follow your location")); },
    { enableHighAccuracy: false, maximumAge: 20_000, timeout: 25_000 },
  );
  renderMe();
  toast(T("On — I'll say something if you walk past one"));
}

function checkNearby() {
  if (!S.me) return;
  const near = S.places
    .filter((p) => dgOf(p).muc === "high" && p.at && !S.warned.has(p.id))
    .map((p) => ({ p, m: distance(S.me, p.at) }))
    .filter((x) => x.m <= WARN_RADIUS_M)
    .sort((a, b) => a.m - b.m)[0];
  if (!near) return;
  S.warned.add(near.p.id);
  /* Nhắc bằng một dải BẤM ĐƯỢC, không phải toast: toast tự tắt sau 2,6
     giây và không mở được gì. Người đang đi bộ cần đủ thời gian rút máy
     ra, và cần chạm được vào để xem vì sao. */
  showWalkWarn(near.p, near.m);
}

let walkT = 0;
function showWalkWarn(p, m) {
  const el = $("#walkwarn");
  if (!el) return;
  el.innerHTML = `<button data-act="walkOpen" data-place="${esc(p.id)}">
      <span class="wi">${I.alert}</span>
      <span class="wt"><b>${esc(p.name)}</b>
        <i>${fmtDistance(m)} away · scans here have come in above the local range</i></span>
    </button>
    <button class="wx" data-act="walkHide" aria-label="Dismiss">×</button>`;
  el.classList.add("on");
  clearTimeout(walkT);
  walkT = setTimeout(() => el.classList.remove("on"), 12_000);
}

/* ── khảo sát giá ─────────────────────────────────────────────
   app.js chỉ nối dây: surveyui.js sở hữu màn hình, survey.js sở hữu dữ
   liệu. Ở đây chỉ có ba việc mà hai file kia không làm được — mở màn với
   dữ liệu của vùng đang chọn, tải tệp về, và dựng bảng giá mới. */
/* Mở màn xoay ngược. `band` dựng ở ĐÂY chứ không trong showcard.js: cách
   viết số tiền là việc của app, còn màn kia chỉ biết nhận một chuỗi đã
   xong và đặt nó vào đúng nửa màn hình của người dùng. */
function allergyExtraPhrases(dish = null, includeAll = false) {
  const diets = Array.isArray(S.eatDiets) ? S.eatDiets : [];
  const out = [];
  if (includeAll) {
    if (diets.length > 1) {
      const active = buildAllergyCard(diets, { dish });
      if (!active.empty) {
        out.push({
          id: "allergy-active",
          headlineVi: active.headlineVi,
          vi: active.sentenceVi,
          ph: active.ph,
          en: active.headlineEn,
          short: "Active allergy card",
          disclaimerEn: active.disclaimerEn,
          isAllergy: true,
        });
      }
    }
    for (const p of DIET_PROFILES) {
      const c = buildAllergyCard([p.id], { dish });
      out.push({
        id: `allergy-${p.id}`,
        headlineVi: c.headlineVi,
        vi: c.sentenceVi,
        ph: c.ph,
        en: p.label,
        short: p.short,
        disclaimerEn: c.disclaimerEn,
        isAllergy: true,
      });
    }
    return out;
  }
  if (diets.length > 0) {
    const active = buildAllergyCard(diets, { dish });
    if (!active.empty) {
      out.push({
        id: "allergy-active",
        headlineVi: active.headlineVi,
        vi: active.sentenceVi,
        ph: active.ph,
        en: active.headlineEn,
        short: diets.length === 1 ? (DIET_PROFILES.find((p) => p.id === diets[0])?.short || "Allergy card") : "Active allergy card",
        disclaimerEn: active.disclaimerEn,
        isAllergy: true,
      });
    }
  }
  return out;
}

function passportStatusHTML(expiry, arrival) {
  if (!expiry) {
    return `<div class="warnbox infobox"><span>${esc(T("Enter your arrival and passport expiry dates to check the 6-month entry rule."))}</span></div>`;
  }
  const r = checkPassportValidity(expiry, arrival);
  if (r.status === "ok") {
    return `<div class="warnbox okbox"><span>${esc(T("Passport meets the 6-month entry rule"))} (${r.monthsLeft} ${esc(T("months remaining"))})</span></div>`;
  }
  if (r.status === "warn") {
    return `<div class="warnbox"><span>${esc(T("Less than 6 months left from arrival"))} (${r.monthsLeft} ${esc(T("months remaining"))}) — ${esc(T("renew before flying."))}</span></div>`;
  }
  if (r.status === "expired") {
    return `<div class="warnbox"><span>${esc(T("Passport expires on or before arrival — renew before flying."))}</span></div>`;
  }
  return `<div class="warnbox"><span>${esc(T("Enter valid arrival and expiry dates."))}</span></div>`;
}

const PREFLIGHT_TEXT = {
  "passport-6m": () => [T("6-month passport validity + 2 blank pages"), T("Vietnam entry requires a passport valid at least 6 months past arrival and at least 2 blank pages for stamps.")],
  "evisa-official": () => [T("Apply on the official e-visa portal only"), T("Submit e-visa applications directly at evisa.gov.vn and double-check every passport digit and date.")],
  "esim-preinstall": () => [T("Install your Vietnam eSIM before boarding"), T("Add the eSIM profile while on home Wi-Fi so data connects immediately on landing; Viettel and Vinaphone cover best outside cities.")],
  "ride-app": () => [T("Set up Grab or Xanh SM and verify the plate"), T("Install and add a card before arrival; at airports, walk to the marked ride-hailing lane and confirm the license plate before getting in.")],
  "atm-cash": () => [T("Use VPBank/TPBank ATMs & split 500k notes"), T("Check ATM fees on screen before confirming (VPBank/TPBank often waive or lower local ATM fees for foreign cards, subject to bank policy). Keep 500k notes in a separate pocket from 20k/50k bills.")],
  "seasonal-check": () => [T("Check Tet closures & Oct–Mar Northern air"), T("Many independent shops close during Lunar New Year / Tet. From Oct to Mar, pack N95 masks for Northern cities if PM2.5 rises.")],
  "offline-ready": () => [T("Open Nón Lá on Wi-Fi to cache offline pack"), T("Opening the app once while online caches menus, zone references, emergency contacts, and phrase cards for offline street use.")],
};

function openPreflight() {
  const done = new Set(loadChecklist());
  openSheet(`
    <h3>${esc(T("Before you fly (72h checklist)"))}</h3>
    <p class="src">${esc(T("Passport 6-month check, official e-visa, eSIM, ATMs"))}</p>
    ${wave()}
    <div class="pf-pass">
      <h2 class="sect">${esc(T("6-month passport check"))}</h2>
      <div class="pf-dates">
        <label><span>${esc(T("Arrival date"))}</span>
          <input id="pfArrival" type="date" value="${esc(S.pf.arrival)}"></label>
        <label><span>${esc(T("Passport expiry"))}</span>
          <input id="pfExpiry" type="date" value="${esc(S.pf.expiry)}"></label>
      </div>
      <div id="pfStatus">${passportStatusHTML(S.pf.expiry, S.pf.arrival)}</div>
    </div>
    <h2 class="sect">${esc(T("Pre-arrival checklist"))}</h2>
    <div class="pf-list">
      ${PREFLIGHT_ITEMS.map((it) => {
        const on = done.has(it.id);
        const [title, detail] = PREFLIGHT_TEXT[it.id] ? PREFLIGHT_TEXT[it.id]() : [it.title, it.detail];
        return `<div class="pf-item${on ? " on" : ""}">
          <button type="button" class="pf-check" data-pf-toggle="${esc(it.id)}" aria-pressed="${on}">
            <span class="pf-box" aria-hidden="true">${on ? I.check : ""}</span>
            <span class="pf-txt">
              <span class="pf-tl">${esc(title)}</span>
              <span class="pf-dt">${esc(detail)}</span>
            </span>
          </button>
          ${it.linkUrl ? `<a class="pf-link" href="${esc(it.linkUrl)}" target="_blank" rel="noopener">${esc(it.linkLabel || it.linkUrl)}</a>` : ""}
        </div>`;
      }).join("")}
    </div>
    <button class="btn sec" data-act="close">${esc(T("Close"))}</button>`);

  const syncPf = () => {
    const arr = $("#pfArrival"), exp = $("#pfExpiry"), st = $("#pfStatus");
    if (arr) S.pf.arrival = arr.value;
    if (exp) S.pf.expiry = exp.value;
    savePfDates(S.pf);
    if (st) st.innerHTML = passportStatusHTML(S.pf.expiry, S.pf.arrival);
  };
  $("#pfArrival")?.addEventListener("input", syncPf);
  $("#pfArrival")?.addEventListener("change", syncPf);
  $("#pfExpiry")?.addEventListener("input", syncPf);
  $("#pfExpiry")?.addEventListener("change", syncPf);
}

function openShow(dishId = null, opts = {}) {
  const d = dishId ? dishById(dishId) : null;
  const st = dishId ? stat(dishId) : null;
  closeSheet();
  ShowCard.open({
    host: $("#v-show"),
    dish: d,
    t: T,
    band: st ? `${d ? d.vi + " · " : ""}${T("Usual price here")}: ${fmtBand(st.p25, st.p75)}` : "",
    extraPhrases: opts.extraPhrases || allergyExtraPhrases(d, Boolean(opts.includeAllAllergies)),
    pickId: opts.pickId || null,
    flip: typeof opts.flip === "boolean" ? opts.flip : null,
    say,
    onClose: () => { if (S.tab !== "scan") return; },
  });
}

function openShowAllergy() {
  const diets = Array.isArray(S.eatDiets) ? S.eatDiets : [];
  const pickId = diets.length > 1
    ? "allergy-active"
    : diets.length === 1
      ? `allergy-${diets[0]}`
      : `allergy-${DIET_PROFILES[0]?.id || "no-pork"}`;
  openShow(null, { includeAllAllergies: true, pickId, flip: true });
}

/* Đếm quán trong vùng gợi ra từng món, từ chính tên quán (eaterydish.js).
   Bảng ưu tiên khảo sát dùng con số này làm ước lượng "bao nhiêu người gặp
   phải món đó". Nó ĐẾM THIẾU — chỉ thấy quán tự đặt tên theo món — nên
   uutien.js cố ý không để nó nhân thành 0. */
let SO_QUAN_MON = null;
function soQuanTheoMon() {
  if (SO_QUAN_MON && SO_QUAN_MON._zone === S.zone) return SO_QUAN_MON;
  const ra = { _zone: S.zone };
  for (const e of (S.eateries || []).filter((x) => x.zone === S.zone)) {
    for (const m of inferDishes(e, S.dishes || [])) {
      if (m.confidence >= 0.6) ra[m.id] = (ra[m.id] || 0) + 1;
    }
  }
  SO_QUAN_MON = ra;
  return ra;
}

/* Phiếu "điều hai bên vừa cùng đọc". Mở từ thẻ kết quả quét, mang theo
   đúng những dòng vừa đọc được cộng phụ thu ở chân thực đơn.

   S.phieu giữ lại sau khi đóng màn: tờ hoá đơn quét sau đó phải đối chiếu
   được với nó, mà giữa hai lần ấy người dùng còn ăn xong một bữa. */
/* Bảng khai điều kiện giá của một cơ sở. Truyền dải giá của vùng vào để
   hochieu.js cảnh báo được khi chủ quán gõ thừa một số 0 — cảnh báo, KHÔNG
   chặn: một quán vốn đắt không có lỗi gì. */
function openHoChieu(placeId) {
  const p = (S.places || []).find((x) => x.id === placeId);
  if (!p) return;
  HoChieuUI.open({
    host: $("#v-hochieu"),
    place: p,
    dishes: S.dishes || [],
    daiTheoMon: S.prices?.[p.zone]?.items || {},
    toast,
    onClose: () => {},
  });
}

/* Deal Recorder — câu chốt giá nói miệng thành một thẻ hai bên cùng đọc. */
function openGhiKeo() {
  GhiKeoUI.open({
    host: $("#v-ghikeo"),
    noi: zoneEn(),
    toaDo: () => S.me || null,
    T,
    onClose: () => {},
  });
}

/* ── Quán do người dùng tự thêm ─────────────────────────────────
   Nằm trên MÁY (localStorage, danh sách nhỏ), nhập vào S.eateries như một quán
   OSM: có chấm trên bản đồ, đăng bài vào được, nhưng KHÔNG có nhãn giá. Phía máy
   chủ: supabase/places.sql + cloud.js (createPlace/listPlaces), đẩy lên khi đã đăng nhập. */
const KHO_QUAN_MOI = "nl-user-places";
function quanMoiDaLuu() {
  try { return JSON.parse(localStorage.getItem(KHO_QUAN_MOI) || "[]"); } catch { return []; }
}
function nhapQuanMoi() {
  const ds = quanMoiDaLuu();
  const co = new Set((S.eateries || []).map((e) => e.id));
  for (const q of ds) if (q && q.at && !co.has(q.id)) S.eateries.push(q);
  /* Quán của người khác từ máy chủ: nền, một lần, im lặng nếu không có. */
  if (Cloud.ready() && navigator.onLine !== false && !S.placesPulled) {
    S.placesPulled = true;
    Cloud.listPlaces({ zone: S.zone }).then((rows) => {
      const dd = new Set((S.eateries || []).map((e) => e.id));
      for (const q of rows) if (!dd.has(q.id)) S.eateries.push(q);
    }).catch(() => {});
  }
}

function openAddPlace() {
  const mine = S.me;
  openSheet(`
    <h3>${esc(T("Add a place that is missing"))}</h3>
    <p class="src">${esc(mine
      ? T("It will be pinned where you are standing now.")
      : T("Turn on location first, then stand at the place."))}</p>
    <label class="gk-lab" for="apName">${esc(T("Name"))}</label>
    <input id="apName" class="gk-in" type="text" maxlength="80" autocomplete="off">
    <label class="gk-lab" for="apKind">${esc(T("Kind"))}</label>
    <select id="apKind" class="gk-in">
      <option value="restaurant">${esc(T("Restaurant"))}</option>
      <option value="cafe">${esc(T("Cafe"))}</option>
      <option value="street">${esc(T("Street stall"))}</option></select>
        <p id="apMsg" class="gk-warn" role="alert"></p>
    <button class="btn pri" data-act="addPlaceSave"${mine ? "" : " disabled"}>${esc(T("Add here"))}</button>
    <button class="btn sec" data-act="close">${esc(T("Close"))}</button>`);
}

const LOI_QUAN_MOI = {
  name: "Give it a name of 2 to 80 characters.",
  kind: "Pick a kind.",
  position: "Turn on location first.",
  "outside-zone": "You are outside the area this region covers.",
  zone: "Pick a region first.",
  duplicate: "A place with this name is already here.",
};

function saveAddPlace() {
  const name = $("#apName")?.value || "";
  const kind = $("#apKind")?.value || "";
  const vung = Object.fromEntries(Object.entries(S.maps).map(([k, z]) => [k, { bbox: z.bbox }]));
  const kq = DiaDiemMoi.kiemTra({ name, kind, at: S.me, zone: S.zone },
    { vung, quans: (S.eateries || []).filter((e) => e.zone === S.zone) });
  const msg = $("#apMsg");
  if (!kq.ok) {
    if (msg) msg.textContent = T(LOI_QUAN_MOI[kq.loi[0]] || "Could not add it.")
      + (kq.trung ? ` (${kq.trung.quan.name}, ${kq.trung.m} m)` : "");
    return;
  }
  const q = DiaDiemMoi.dungQuan({ name: kq.ten, kind, at: S.me, zone: S.zone }, { luc: Date.now() });
  try { localStorage.setItem(KHO_QUAN_MOI, JSON.stringify([q, ...quanMoiDaLuu()].slice(0, 50))); }
  catch { /* bị chặn: quán vẫn hiện trong phiên này */ }
  S.eateries.push(q);
  /* Đã đăng nhập thì thử đẩy lên máy chủ để người khác thấy; lỗi (bảng chưa chạy,
     mất mạng, quá 3 quán/giờ) thì quán vẫn ở lại trên máy, không báo lỗi giả. */
  if (Cloud.ready() && Auth.signedIn() && navigator.onLine !== false) Cloud.createPlace(q).catch(() => {});
  closeSheet();
  toast(T("Place added"));
  if (S.tab === "me") renderMe();
}

/* Điểm đóng góp: số đếm, hệ số công khai, không xếp hạng. Bài đọc từ sổ tay trên máy. */
function contribHTML() {
  const mine = quanMoiDaLuu().length;
  const posts = S.notes ?? 0;
  const d = DiaDiemMoi.diemDongGop({ post: posts, place: mine });
  if (!d.tong) return "";
  const ten = { post: "posts", place: "places added" };
  return `<p class="src" style="margin-top:8px">${esc(T("Your contribution"))}: <b>${d.tong}</b>
    — ${d.chiTiet.filter((x) => x.so).map((x) => `${x.so} × ${x.he} (${esc(T(ten[x.k] || x.k))})`).join(" + ")}.
    ${esc(T("A count of what you did, not a ranking."))}</p>`;
}

function openPhieu() {
  const nguon = S.preorder?.rows || [];
  if (!nguon.length) return toast(T("Scan a menu first"));
  PhieuUI.open({
    host: $("#v-phieu"),
    rows: nguon.map((r) => ({
      id: r.id, label: r.label, name: r.name,
      price: r.price,
      /* Đơn vị đọc từ CHÍNH dòng menu, không đọc từ mã món: hai quán bán
         cùng một món có thể một bên tính phần, một bên tính cân. */
      unit: Units.detectUnit(r.name || r.label || ""),
      soPhan: r.qty > 0 ? r.qty : 1,
    })),
    surcharges: S.preorder?.surcharges || [],
    onConfirm: (ph) => { S.phieu = ph; },
    onClose: (ph) => { if (ph) S.phieu = ph; },
  });
}

function openSurvey() {
  const z = zone();
  SurveyUI.open({
    host: $("#v-survey"),
    zone: S.zone,
    zoneName: zoneEn(),
    dishes: S.dishes,
    places: S.places.filter((p) => p.zone === S.zone),
    prices: S.prices[S.zone],
    soQuan: soQuanTheoMon(),
    toast,
    onClose: () => { refreshTally().then(renderMe); },
    onApply: (what) => (what === "export" ? exportSurvey() : buildPriceTable()),
  });
}

/** Tải một Blob về máy. Dùng chung cho ba chỗ xuất dữ liệu. */
function download(obj, name) {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  // Thu hồi ngay là Safari huỷ luôn lượt tải chưa kịp bắt đầu.
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

async function exportSurvey() {
  const doc = await Survey.exportAll();
  if (!doc.rows.length) return toast(T("Nothing surveyed yet"));
  download(doc, `non-la-survey-${new Date().toISOString().slice(0, 10)}.json`);
  toast(`${doc.rows.length} prices downloaded`);
}

/* Dựng bảng giá mới và CHO XEM TRƯỚC, không ghi đè gì cả.
   prices.json là tệp ship kèm app — trình duyệt không ghi vào nó được, và
   kể cả ghi được thì cũng không nên: đây là lúc một người phải nhìn vào
   danh sách "50k → 70k" và tự chịu trách nhiệm về nó. */
async function buildPriceTable() {
  const { doc, changed, pending } = await Survey.buildPrices(
    { zones: S.prices, _fx: S.fx });
  if (!changed.length && !pending.length) return toast(T("Nothing surveyed yet"));
  const dn = (id) => dishById(id)?.vi || id;
  setEdge(null);
  openSheet(`
    <h3>${esc(T("Price table from your survey"))}</h3>
    <p class="src">${changed.length} dish${changed.length === 1 ? "" : "es"} ready
      · ${pending.length} still collecting</p>
    ${wave()}
    ${changed.length ? `<h2 class="sect">${esc(T("Would change"))}</h2>
      ${changed.map((c) => `<div class="row">
        <span><span class="nm">${esc(dn(c.dishId))}</span>
          <span class="note">${esc(S.prices[c.zone]?.en || c.zone)} · ${c.n} samples</span></span>
        <span class="amt">${c.from ? fmtVND(c.from) : "—"} → ${fmtVND(c.to)}</span>
      </div>`).join("")}` : ""}
    ${pending.length ? `<h2 class="sect">${esc(T("Not enough samples yet"))}</h2>
      ${pending.map((p) => `<div class="row">
        <span><span class="nm">${esc(dn(p.dishId))}</span>
          <span class="note">${esc(S.prices[p.zone]?.en || p.zone)}</span></span>
        <span class="amt">${p.have}/${Survey.MIN_SAMPLES}<small>${p.need} more</small></span>
      </div>`).join("")}` : ""}
    ${/* Hai lối ra, và lối MẶC ĐỊNH là lối dùng được ngay trên máy.
         Trước bản này chỉ có nút tải về, tức là số khảo sát chỉ dùng được
         bởi người có quyền deploy — người đang đứng ở Hội An thì không. */""}
    ${changed.length ? `<div class="warnbox okbox"><div>These ${changed.length}
      range${changed.length === 1 ? "" : "s"} replace the shipped estimates on
      <b>this phone only</b>, and stay through updates. You can put the shipped
      ones back at any time in You → Your data.</div></div>
    <button class="btn pri" data-act="surveyApply">${esc(T("Use these prices here"))}</button>` : ""}
    <div class="warnbox infobox">${I.shield}<span>Downloading gives you a full
      <code>prices.json</code> to send back, so everyone else gets these numbers
      too — that needs a redeploy, which this app cannot do to itself.</span></div>
    <button class="btn sec" data-act="surveyDownload">${esc(T("Download prices.json"))}</button>
    <button class="btn sec" data-act="close">${esc(T("Close"))}</button>`);
  S._builtPrices = doc;
  S._builtChanged = changed;
}

/* ── mục "Dữ liệu của bạn" ────────────────────────────────────
   Ba câu hỏi, theo đúng thứ tự người dùng hỏi:
     1. app đang giữ gì của tôi?
     2. nó có rời khỏi máy này không?
     3. làm sao lấy về, làm sao xoá đi?

   Con số ở đây ĐẾM THẬT từ IndexedDB, không ước lượng. Một màn hình về
   quyền riêng tư mà trưng số liệu áng chừng thì hỏng đúng thứ nó sinh ra
   để làm.

   stats() bất đồng bộ còn renderMe() phải vẽ xong trong một lượt — nên
   đếm MỘT lần rồi nhớ vào S và tự gọi vẽ lại, cùng khuôn với noteCount().
   Trong lúc chờ thì hiện dấu gạch, không hiện số 0: số 0 giả là một câu
   nói dối nhỏ về dữ liệu của chính họ. */
const KIND_LABEL = {
  scan: "Scans", place: "Places opened", sight: "Sights opened",
  post: "Notes written", route: "Routes started", zone: "Area switches",
  tax: "Menus compared",
};

/* Nhận bảng vừa dựng làm bảng đang chạy, trên MÁY NÀY. */
function applyLocalPrices() {
  const zones = LocalPrices.extract(S._builtPrices, S._builtChanged || []);
  const n = LocalPrices.count({ zones }, S.shipped);
  if (!n) return toast(T("Nothing ready to apply yet"));
  if (!LocalPrices.save(zones, new Date().toISOString())) {
    return toast(T("This browser will not let the app save anything"));
  }
  S.localPrices = LocalPrices.load();
  S.prices = LocalPrices.merge(S.shipped, S.localPrices);
  closeSheet();
  refreshTally().then(() => { if (S.tab === "me") renderMe(); });
  toast(`${n} range${n === 1 ? "" : "s"} now come from your survey`);
}

/* Hoàn nguyên về bảng ship kèm. Có mặt vì phải có: người dùng vừa được
   trao quyền thay số tiền mà app nói ra, và một quyền không rút lại được
   thì không phải một quyền, nó là một cái bẫy. */
function dropLocalPrices() {
  LocalPrices.clear();
  S.localPrices = LocalPrices.load();
  S.prices = S.shipped;
  renderMe();
  toast(T("Back to the prices that shipped with the app"));
}

function dataStats() {
  if (S.dataStats) return S.dataStats;
  if (!S.dataRun) {
    S.dataRun = true;
    History.stats().then(async (st) => {
      let quota = null;
      try { quota = await navigator.storage?.estimate?.(); } catch { /* không hỗ trợ */ }
      S.dataStats = { ...st, usage: quota?.usage || 0 };
      S.dataRun = false;
      if (S.tab === "me") renderMe();
    }).catch(() => { S.dataRun = false; });
  }
  return null;
}

const fmtBytes = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB`
  : n >= 1024 ? `${Math.round(n / 1024)} KB` : `${n} B`);

function dataHTML() {
  const st = dataStats();
  const dash = "—";
  const when = (t) => (t ? new Date(t).toLocaleDateString("en-GB",
    { day: "2-digit", month: "short", year: "numeric" }) : dash);

  /* Ba trạng thái, ba câu khác nhau. Gộp thành một câu "đồng bộ khi đăng
     nhập" là để người dùng đoán xem mình đang ở trạng thái nào. */
  const cloud = !Auth.isConfigured()
    ? { cls: "", txt: `<b>${esc(T("This phone only."))}</b> ${esc(T("No server is connected to this build, so nothing here has ever left the device."))}` }
    : !Auth.signedIn()
    ? { cls: "", txt: `<b>${esc(T("This phone only."))}</b> ${esc(T("Sign in above and your history starts syncing — and comes back if you reinstall or switch phones."))}` }
    : { cls: "ok", txt: `<b>${esc(T("Syncing to your account."))}</b> ${st && st.pending
        ? `${st.pending} ${esc(T(st.pending === 1 ? "entry waiting to send" : "entries waiting to send"))}`
        : esc(T("Everything here is on the server too."))}${S.sync.at
        ? ` ${esc(T("Last sync"))} ${new Date(S.sync.at).toLocaleTimeString(curLang() === "vi" ? "vi-VN" : "en-GB",
            { hour: "2-digit", minute: "2-digit" })}.` : ""}` };

  const rows = Object.entries(KIND_LABEL).map(([k, label]) => `
    <div class="drow"><span>${esc(T(label))}</span><b>${st ? (st.by[k] || 0) : dash}</b></div>`).join("");

  // Đếm những dải ĐANG có hiệu lực, không phải những dải đã lưu.
  const mine = LocalPrices.count(S.localPrices, S.shipped);

  return `<div class="card dcard">
    <div class="dgrid">
      ${rows}
      <div class="drow tot"><span>${esc(T("Total kept"))}</span><b>${st ? st.total : dash}</b></div>
      ${/* navigator.storage.estimate() đo CẢ ORIGIN: tile bản đồ, tranh
            món, cache của service worker — không phải riêng lịch sử. Đặt
            nhãn "On this device" cạnh bảng đếm lịch sử là để người dùng
            đọc ra "36 MB nhật ký", rồi hoảng. Nói đúng nó là gì. */""}
      <div class="drow"><span>${esc(T("App storage in total"))}</span><b>${st ? fmtBytes(st.usage) : dash}</b></div>
      <div class="drow"><span>${esc(T("First entry"))}</span><b>${st ? when(st.first) : dash}</b></div>
    </div>

    ${/* LUÔN dùng infobox. .warnbox trần là kiểu cảnh báo nền hồng chữ
          đỏ son — dành cho "giá vượt khoảng thường gặp". Câu "dữ liệu chỉ
          nằm trên máy này" là một SỰ THẬT DỄ CHỊU, thậm chí là điều nhiều
          người muốn; tô đỏ nó là dạy người dùng sợ đúng cái tính năng bảo
          vệ họ. Khác biệt giữa hai trạng thái nằm ở icon và ở chữ. */""}
    <div class="warnbox infobox" style="margin-top:12px">
      ${cloud.cls === "ok" ? I.check : I.shield}<span>${cloud.txt}</span></div>

    ${/* Khảo sát giá đặt trong mục Dữ liệu, không phải một tab riêng: nó
          là việc của người DỰNG dữ liệu, không phải của khách du lịch, và
          một tab thứ năm cho một việc mà 99% người dùng không làm là lấy
          chỗ của bốn tab họ dùng hằng ngày. */""}
    <button class="btn sec" data-act="surveyOpen" style="margin-top:12px">
      ${I.camera}${esc(T("Survey prices here"))}</button>
    <button class="btn sec" data-act="gkOpen" style="margin-top:12px">${esc(T("Record a deal"))}</button>
    <button class="btn sec" data-act="addPlaceOpen" style="margin-top:12px">${esc(T("Add a place that is missing"))}</button>
    ${contribHTML()}
    
    ${/* Phần đè giá phải HIỆN RA ở đây, kèm đường hoàn nguyên. Người dùng
          vừa được trao quyền thay số tiền mà app nói ra — một thay đổi vô
          hình và không rút lại được thì không phải một quyền, nó là một
          cái bẫy: sáu tháng sau họ sẽ thấy app nói một con số lạ và không
          có cách nào biết chính mình đã đặt nó vào đó. */""}
    ${mine ? `<div class="warnbox okbox" style="margin-top:12px"><div>
        <b>${mine} price range${mine === 1 ? "" : "s"} on this phone come from your
        own survey</b>, not from the estimates that shipped${S.localPrices?.at
          ? `, since ${when(Date.parse(S.localPrices.at))}` : ""}.
        Updates to the app still reach every other dish.</div></div>
      <button class="btn sec" data-act="localDrop" style="margin-top:8px">
        Put the shipped prices back</button>` : ""}

    <div class="ic-actions" style="margin-top:12px">
      <button class="btn sec" data-act="dataExport">${I.external}Download my data</button>
      ${Auth.signedIn() ? `<button class="btn sec" data-act="dataSync"${S.sync.busy ? " disabled" : ""}>
        ${S.sync.busy ? "Syncing…" : "Sync now"}</button>` : ""}
    </div>
    ${/* Nút xoá đứng RIÊNG và ở cuối, không xếp cạnh hai nút kia: nó là
          việc không hoàn tác được, và một nút không hoàn tác được nằm
          ngang hàng với "Tải về" là một cái bẫy ngón tay. */""}
    <button class="btn sec danger" data-act="dataWipe" style="margin-top:8px">${esc(T("Erase my history"))}</button>
    <p class="src" style="margin-top:8px">Downloads a JSON file with every entry above.
      Erasing removes it from this phone${Auth.signedIn() ? " and from your account" : ""},
      and cannot be undone. Your written notes are kept separately and are not touched.
      Storage in total covers everything the app has cached — maps, artwork, photos —
      not just the entries above.</p>
  </div>`;
}

/* Số bài đã viết nằm trong IndexedDB nên chỉ đọc được bất đồng bộ, còn
   renderMe() phải vẽ xong ngay trong một lượt. Đếm MỘT lần rồi nhớ vào S
   và tự gọi vẽ lại — cho tới lúc đó ô đó hiện dấu gạch chứ không hiện 0.
   Số 0 giả trong một giây là một câu nói dối nhỏ về công của người dùng. */
function noteCount() {
  if (S.notes != null) return S.notes;
  if (!S.notesRun) {
    S.notesRun = true;
    const done = (n) => { S.notes = n; S.notesRun = false; if (S.tab === "me") renderMe(); };
    Local.count().then(done, () => done(0));
  }
  return null;
}

/* Mọi con số trên tab You rút từ nhật ký quét trên máy và kho bài trên
   máy. Không có ô nào là số trang trí: một app đi nói hộ người dùng
   chuyện giá cả mà tự bịa "24 địa điểm đã lưu" thì mất luôn quyền nói
   những câu còn lại. */
function meStats() {
  const j = journal.all();
  const eaten = j.filter((e) => e.mode !== "cash" && e.id);
  const tally = {};
  for (const e of eaten) tally[e.id] = (tally[e.id] || 0) + 1;
  let top = null;
  for (const [id, n] of Object.entries(tally))
    if (!top || n > top.n) top = { id, n, label: eaten.find((e) => e.id === id)?.label || id };
  return {
    scans: j.length,
    dishes: new Set(eaten.map((e) => e.id)).size,
    zones: new Set(j.map((e) => e.zone).filter(Boolean)).size,
    fair: j.filter((e) => e.level === "ok").length,
    notes: noteCount(),
    top,
  };
}

/* Huy hiệu chỉ là một cách đọc khác của CHÍNH mấy con số trên, nên ngưỡng
   phải nói ra được và tiến độ phải là tiến độ thật. Huy hiệu chưa mở hiện
   còn thiếu bao nhiêu — một ô xám không giải thích gì chỉ là mực thừa. */
const BADGES = [
  { name: "First read",          of: "scans",  need: 1,  icon: () => I.camera,
    hint: (n) => `${n}/1 scan` },
  { name: "Fair-price explorer", of: "scans",  need: 20, icon: () => I.shield,
    hint: (n) => `${n}/20 scans` },
  { name: "Full table",          of: "dishes", need: 10, icon: () => I.bowl,
    hint: (n) => `${n}/10 dishes` },
  { name: "Community helper",    of: "notes",  need: 5,  icon: () => I.speech,
    hint: (n) => (n == null ? "counting…" : `${n}/5 notes`) },
];

function badgeHTML(b, st) {
  const have = st[b.of];
  const on = have != null && have >= b.need;
  const pct = have == null ? 0 : Math.min(100, Math.round((have / b.need) * 100));
  return `<div class="you-badge" data-on="${on ? 1 : 0}">
    <span class="you-hex" aria-hidden="true"><i>${b.icon()}</i></span>
    <span><span class="bn">${esc(b.name)}</span>
      <span class="bs">${on ? "Earned" : esc(b.hint(have))}</span>
      <span class="bp"><i style="width:${pct}%"></i></span></span>
  </div>`;
}

/* Một hàng cài đặt. `value` và `extra` nhận HTML đã dựng sẵn, `label` và
   `sub` là chữ thô — trộn hai loại vào một tham số là cách chắc chắn nhất
   để một cái tên người dùng tự đặt biến thành lỗ chèn thẻ. */
const youRow = ({ icon, label, sub = "", value = "", act = "", tag = "button", extra = "", chev = true }) =>
  `<${tag} class="you-row"${act ? ` data-act="${act}"` : ""}>
    ${icon}
    <span><span class="lb">${esc(label)}</span>${sub ? `<span class="sub">${esc(sub)}</span>` : ""}</span>
    <span class="val">${value ? `<span>${value}</span>` : ""}${chev ? I.chevron : ""}</span>
    ${extra}</${tag}>`;

/* ── hồ sơ: khung, ảnh đại diện, bài của tôi ─────────────────────
   Khung chọn ở máy này luôn được nhớ trong localStorage; khi đã đăng nhập thì
   khung và ảnh nằm trên máy chủ (profiles.frame, profiles.avatar_path) và là
   thứ được hiển thị ở mọi nơi có tên người dùng. */
const KHUNG_MAY = "nl.frame";
function khungMay() {
  try { return frameOk(localStorage.getItem(KHUNG_MAY) || "none"); } catch { return "none"; }
}
function youFrame() {
  return Auth.signedIn() && S.hoSo ? frameOk(S.hoSo.frame) : khungMay();
}

async function setFrame(id) {
  const k = frameOk(id);
  // Khung chưa mở khoá: nói còn thiếu bao nhiêu bài, không đổi gì.
  if (!moKhoa(k, S.soBai)) {
    return toast(`Post ${MO_KHOA[k] - S.soBai} more to unlock this frame`);
  }
  try { localStorage.setItem(KHUNG_MAY, k); } catch { /* riêng tư */ }
  if (S.hoSo) S.hoSo.frame = k;
  renderMe();
  if (Auth.signedIn()) {
    try { await Cloud.updateMyProfile({ frame: k }); }
    catch { toast(T("Could not save the frame — check your connection")); }
  }
}

async function doiAnhDaiDien(file, input) {
  if (input) input.value = "";
  if (!file || !Auth.signedIn()) return;
  busy(true, "Saving…");
  try {
    const c = await compress(file, 512, 0.85);     // bỏ EXIF: canvas không mang theo nó
    const path = await Cloud.uploadAvatar(c.blob, Auth.user().id);
    await Cloud.updateMyProfile({ avatarPath: path });
    if (S.hoSo) S.hoSo.avatarPath = path;
    toast(T("Photo updated"));
    renderMe();
  } catch (e) {
    // Kèm lý do máy chủ trả về để biết đúng chỗ hỏng (kho ảnh, quyền, phiên…).
    toast(`${T("Could not change the photo — try again")} (${e.message || e.status || "?"})`);
  } finally { busy(false); }
}

/** Kéo hồ sơ và bài của chính mình về rồi vẽ lại chỗ cần thiết. Không chặn gì. */
async function loadHoSo() {
  if (!Auth.signedIn() || !Cloud.ready()) return;
  try {
    const uid = Auth.user().id;
    const hs = await Cloud.getProfile(uid);
    if (hs && JSON.stringify(hs) !== JSON.stringify(S.hoSo)) {
      S.hoSo = hs;
      return renderMe();                   // vẽ lại một lần; lần này hs không đổi nên không lặp
    }
    const bai = await Cloud.listMyPosts(uid, { limit: 200 });
    S.soBai = bai.length;                  // mở khoá khung theo số bài đã đăng
    S.thongKe = thongKeCua(bai);
    const box = $("#myPosts");
    if (box) box.innerHTML = myPostsHTML(bai);
    capNhatHoSo();
  } catch { /* offline: vẫn hiện như cũ */ }
}

/* Thống kê của chính người dùng, tính từ bài họ đã đăng — mỗi lần đăng thêm là
   số tự tăng ở đây, không cần thao tác nào. */
function thongKeCua(bai) {
  const anh = bai.reduce((n, p) => n + ((p.photoPaths || []).length || (p.photoPath ? 1 : 0)), 0);
  const quan = new Set(bai.map((p) => p.placeId).filter(Boolean)).size;
  return { bai: bai.length, anh, quan };
}

function thongKeHTML() {
  const t = S.thongKe;
  if (!t) return "";
  // Khung kế tiếp cần thêm bao nhiêu bài: đó là lý do để đăng thêm.
  const ke = Object.entries(MO_KHOA)
    .filter(([id, min]) => min > t.bai && FRAMES.some(([k]) => k === id))
    .sort((a, b) => a[1] - b[1])[0];
  const ten = ke && FRAMES.find(([k]) => k === ke[0])[1];
  return `<div class="hs-stats">
      <div class="hs-stat"><b>${t.bai}</b><span>Posts</span></div>
      <div class="hs-stat"><b>${t.anh}</b><span>Photos</span></div>
      <div class="hs-stat"><b>${t.quan}</b><span>Places</span></div>
    </div>`
    + (ke ? `<p class="you-next">Post ${ke[1] - t.bai} more to unlock “${esc(ten)}”.</p>` : `<p class="you-next">Every frame is unlocked.</p>`);
}

function khungHTML() {
  return FRAMES.map(([id, label]) => {
    const on = youFrame() === id, khoa = !moKhoa(id, S.soBai);
    return `<button class="you-chip${on ? " on" : ""}${khoa ? " khoa" : ""}" data-act="frame" data-frame="${id}" aria-pressed="${on}">${esc(T(label))}${khoa ? ` <small>· ${MO_KHOA[id]} posts</small>` : ""}</button>`;
  }).join("");
}

/* Vẽ lại phần thống kê và các khung sau khi số bài đổi (không vẽ lại cả trang). */
function capNhatHoSo() {
  const f = $("#youFrames"), s = $("#youStats");
  if (f) f.innerHTML = khungHTML();
  if (s) s.innerHTML = thongKeHTML();
}

/* Chia sẻ hồ sơ: dùng bảng chia sẻ của máy nếu có, không thì chép vào bộ nhớ tạm. */
async function shareHoSo() {
  const n = S.thongKe?.bai || 0;
  const text = n
    ? `I've shared ${n} place${n === 1 ? "" : "s"} on Nón Lá. What did you eat, and what did you pay?`
    : "Travel Vietnam without guessing — what locals pay on Nón Lá.";
  const url = location.origin + location.pathname;
  try {
    if (navigator.share) return await navigator.share({ title: "Nón Lá", text, url });
    await navigator.clipboard.writeText(`${text} ${url}`);
    toast("Copied — paste it anywhere to share");
  } catch (e) {
    if (e?.name !== "AbortError") toast("Could not share right now");
  }
}

function myPostsHTML(bai) {
  if (!bai.length) {
    return `<p class="you-note"><span>${esc(T("No posts yet. Your posts show up here."))}</span></p>`;
  }
  return `<div class="sect-row"><span class="spark" aria-hidden="true">${I.spark}</span>
      <h2>${esc(T("Your posts"))}</h2><span class="rule" aria-hidden="true"></span>
      <span class="act">${bai.length}</span></div>`
    + bai.map((p) => `
      <article class="you-post">
        <div class="you-post-top">
          <b>${p.paidVnd ? fmtVND(p.paidVnd) : esc(T("No price"))}</b>
          <small>${esc(new Date(p.createdAt).toLocaleDateString("vi-VN"))}</small>
        </div>
        ${p.body ? `<p>${esc(p.body.slice(0, 160))}</p>` : ""}
      </article>`).join("");
}

function openBargainSheet(quoted = 300000, catId = "souvenir", qty = 1) {
  const fmtVndShort = (v) => `${Math.round(Number(v) || 0).toLocaleString("en-US")}₫`;
  const hintMoney = (v) => { const fx = fmtFX(v, S.fx); return `${fmtVND(v)}${fx ? ` (${fx})` : ""}`; };
  const res = Bargain.calcBargain(quoted, catId, qty);
  openSheet(`
    <h3>${esc(T("Market bargain helper"))}</h3>
    <p class="src">${esc(T("Gentle counter-offer ranges for night markets and stalls — fixed-price shops do not bargain."))}</p>
    <div class="bargain-box">
      <label class="fld"><span>${esc(T("Market category"))}</span>
        <select id="bgCat">${Bargain.BARGAIN_CATS.map((c) => `<option value="${esc(c.id)}"${c.id === catId ? " selected" : ""}>${esc(T(c.label))}</option>`).join("")}</select>
      </label>
      <div class="bargain-row">
        <label class="fld"><span>${esc(T("Seller quoted (VND)"))}</span>
          <input id="bgQuote" type="number" inputmode="numeric" min="5000" max="100000000" value="${res.quoted || 300000}">
        </label>
        <label class="fld"><span>${esc(T("Quantity"))}</span>
          <input id="bgQty" type="number" inputmode="numeric" min="1" max="20" value="${res.qty || 1}">
        </label>
      </div>
      <div id="bgResult" class="bargain-res">
        ${res.valid ? `
          <div><span>${esc(T("Polite opening offer"))}</span><b>${esc(hintMoney(res.opening))}</b></div>
          <div><span>${esc(T("Target fair range"))}</span><b>${esc(fmtVndShort(res.fairLow))} – ${esc(hintMoney(res.fairHigh))}</b></div>
          ${res.qty > 1 ? `<div><span>${esc(T("Bundle offer"))}</span><b>${esc(hintMoney(res.bundleOffer))}</b></div>` : ""}
        ` : `<p class="src">${esc(T("Enter a quoted price above 5,000₫."))}</p>`}
      </div>
      <button type="button" class="btn pri" data-act="bargainShow" data-offer="${res.qty > 1 ? res.bundleOffer : res.opening}" data-qty="${res.qty || 1}">
        ${I.speech}${esc(T("Show polite Vietnamese phrases (180°)"))}</button>
    </div>
    <button class="btn sec" data-act="close">${esc(T("Close"))}</button>`);

  const syncBg = () => {
    const qVal = Number($("#bgQuote")?.value);
    const cVal = $("#bgCat")?.value || "souvenir";
    const qtyVal = Number($("#bgQty")?.value) || 1;
    const r2 = Bargain.calcBargain(qVal, cVal, qtyVal);
    const box = $("#bgResult");
    const btn = $("[data-act='bargainShow']");
    if (box) {
      box.innerHTML = r2.valid ? `
        <div><span>${esc(T("Polite opening offer"))}</span><b>${esc(hintMoney(r2.opening))}</b></div>
        <div><span>${esc(T("Target fair range"))}</span><b>${esc(fmtVndShort(r2.fairLow))} – ${esc(hintMoney(r2.fairHigh))}</b></div>
        ${r2.qty > 1 ? `<div><span>${esc(T("Bundle offer"))}</span><b>${esc(hintMoney(r2.bundleOffer))}</b></div>` : ""}
      ` : `<p class="src">${esc(T("Enter a quoted price above 5,000₫."))}</p>`;
    }
    if (btn) {
      btn.dataset.offer = String(r2.valid ? (r2.qty > 1 ? r2.bundleOffer : r2.opening) : 0);
      btn.dataset.qty = String(r2.qty || 1);
    }
  };
  $("#bgCat")?.addEventListener("change", syncBg);
  $("#bgQuote")?.addEventListener("input", syncBg);
  $("#bgQty")?.addEventListener("input", syncBg);
}

function passportCardHTML() {
  const stamps = Passport.mergeStampsFromHistory(S.history || []);
  const collected = Passport.stampCount(stamps);
  const rank = Passport.passportRank(collected);
  return `
    <div class="sect-row">
      <span class="spark" aria-hidden="true">${I.spark}</span>
      <h2>${esc(T("Vietnam Stamp Passport"))}</h2>
      <span class="rule" aria-hidden="true"></span>
      <span class="act">${collected}/14</span>
    </div>
    <section class="passport-card">
      <div class="passport-head">
        <div>
          <p class="kicker" style="margin:0">${esc(T(rank))}</p>
          <p class="src" style="margin:4px 0 0">${collected}/14 ${esc(T("areas stamped"))}</p>
        </div>
        <button type="button" class="btn sec passport-share-btn" data-act="passportShare">${I.share}<span>${esc(T("Share passport card"))}</span></button>
      </div>
      <div class="passport-bar"><i style="width:${Math.round((collected / 14) * 100)}%"></i></div>
      <div class="passport-grid">
        ${Passport.PASSPORT_ZONES.map((z) => {
          const hit = Boolean(stamps[z.id]);
          const lbl = curLang() === "vi" ? z.vi : z.en;
          return `<span class="passport-stamp${hit ? " on" : ""}" style="--z:${z.color}" title="${esc(lbl)}">
            <b>${esc(z.code)}</b><small>${esc(lbl)}</small></span>`;
        }).join("")}
      </div>
    </section>`;
}

function renderMe() {
  loadHoSo();
  const st = meStats();
  const p = Auth.profile();
  const nm = (p?.name || Local.name() || "").trim();
  const c = Img.counts();
  const earned = BADGES.filter((b) => st[b.of] != null && st[b.of] >= b.need).length;
  const activeCur = activeCurrencyCode();
  const curSpec = getCurrency(activeCur);

  const record = st.scans === 0
    ? `Nothing scanned yet — every number here starts moving the first time you
       point the camera at a menu.`
    : `${st.top ? `Most scanned: <b>${esc(st.top.label)}</b> · ${st.top.n} time${st.top.n > 1 ? "s" : ""}. ` : ""}
       <b>${st.fair}</b> of ${st.scans} came back at a fair price${
         st.zones > 1 ? `, across ${st.zones} areas` : ""}.`;

  $("#meBody").innerHTML = `
    <div class="you-mandala" aria-hidden="true"></div>

    <div class="eat-top you-top">
      <span class="hd-av" aria-hidden="true">${meInitial()}</span>
      <span class="eat-zone you-zone"><span class="kick"><span class="pag" aria-hidden="true">${I.pagoda}</span><span>${esc(zoneEn())}</span></span></span>
      <button class="iconbtn" aria-label="Notifications" data-act="notif">${I.bell}</button>
    </div>

    <header class="you-hero">
      ${Vui.heroMascot("me", { cls: "vui-hero-m you-mascot" })}
      <div class="you-medal">
        ${/* Chưa có tên và chưa có ảnh thì đặt nón lá vào giữa huy chương. */""}
        ${!nm && !S.hoSo?.avatarPath
          ? `<img src="assets/motifs/non-la.webp" alt="" aria-hidden="true" onerror="this.hidden=true">`
          : avatarHtml({ name: nm, url: S.hoSo?.avatarPath ? Cloud.avatarUrl(S.hoSo.avatarPath) : "",
              frame: youFrame(), cls: "you-av" })}
        <button class="you-edit" data-act="editName"
          aria-label="${nm ? "Change your display name" : "Add a display name"}">${I.pencil}</button>
      </div>
      <div class="you-avtools">
        <button class="you-chip" data-act="avatar">${esc(T("Change photo"))}</button>
        <input type="file" id="avatarFile" accept="image/*" hidden>
      </div>
      <div class="you-frames" id="youFrames" role="group" aria-label="${esc(T("Frame"))}">${khungHTML()}</div>
      <div id="youStats">${thongKeHTML()}</div>
      <div class="you-shareRow"><button class="you-chip" data-act="shareProfile">Share my profile</button></div>
      <h1 class="you-name">${nm ? esc(nm) : "You"}</h1>
      <p class="you-where">${I.pinSm}${esc(zoneEn())}</p>
          </header>

    <div class="you-stats">
      <div class="you-stat"><span class="ic" data-t="a" aria-hidden="true">${Vui.statArt("icon-scan")}</span>
        <b>${st.scans}</b><small>${esc(T("Scans"))}</small></div>
      <div class="you-stat"><span class="ic" data-t="b" aria-hidden="true">${Vui.statArt("icon-pho")}</span>
        <b>${st.dishes}</b><small>${esc(T("Dishes"))}</small></div>
      <div class="you-stat"><span class="ic" data-t="c" aria-hidden="true">${Vui.statArt("sticker-xinchao")}</span>
        <b>${st.notes == null ? "—" : st.notes}</b><small>${esc(T("Notes shared"))}</small></div>
    </div>
    <p class="you-note">${I.spark}<span>${record}</span></p>

    ${lichSapToiHTML()}

    ${ChuyenDi.cardHTML(T, esc)}

    <div class="sect-row">
      <span class="spark" aria-hidden="true">${I.spark}</span>
      <h2>${esc(T("Achievements"))}</h2>
      <span class="rule" aria-hidden="true"></span>
      <span class="act">${earned}/${BADGES.length}</span>
    </div>
    <div class="you-badges">${BADGES.map((b) => badgeHTML(b, st)).join("")}</div>

    <div id="myPosts" class="you-posts"></div>

    ${/* Bưu thiếp nằm NGAY DƯỚI phần huy hiệu, trên mục Cài đặt: cả hai
         khối này nói về cùng một thứ — chuyến đi đã đi tới đâu — còn Cài
         đặt là chỗ người ta vào để sửa một thứ, không phải để nhớ lại.
         Chỉ hiện khi đã có gì để đếm: một tấm bưu thiếp trống là một lời
         mời tới chỗ thất vọng. */""}
    ${st.scans ? `<button class="pc-card" data-act="pcOpen">
      <span class="pc-ic" aria-hidden="true">${I.share}</span>
      <span><b>${esc(T("Make a postcard"))}</b>
        <small>${st.dishes} dish${st.dishes === 1 ? "" : "es"} and ${st.scans}
          price${st.scans === 1 ? "" : "s"} on one card you can send home</small></span>
    </button>` : ""}
    ${/* Trang hành trình đứng cạnh bưu thiếp vì cùng một khoảnh khắc —
         lúc ngồi ở sân bay nhớ lại — nhưng KHÔNG thay nhau. Bưu thiếp
         là một tấm ảnh để đăng lên mạng: một khổ, vài con số, xong.
         Trang này có chữ, có ngày âm, có chuyện của từng món đã ăn, và
         đọc được sau ba năm khi máy chủ của dự án có thể đã không còn.
         Gộp hai thứ vào một nút là buộc người ta chọn giữa thứ để khoe
         và thứ để giữ. */""}
    ${st.scans ? `<button class="pc-card" data-act="tripOpen">
      <span class="pc-ic" aria-hidden="true">${I.spark}</span>
      <span><b>${esc(T("Save your trip as a page"))}</b>
        <small>${esc(T("Day by day, with the lunar date and the story behind each dish you ate. One file, opens anywhere, works offline."))}</small></span>
    </button>` : ""}

    ${passportCardHTML()}

    <div class="sect-row">
      <span class="spark" aria-hidden="true">${I.spark}</span>
      <h2>${esc(T("Settings"))}</h2>
      <span class="rule" aria-hidden="true"></span>
    </div>
    <div class="you-list">
      ${/* Đặt NGAY ĐẦU mục Cài đặt, trên cả lịch sử quét. Người cần hàng
           này nhất là người không đọc được thứ tiếng đang hiện — họ phải
           tìm thấy nó mà không phải đọc dòng nào. Và giá trị hiện ra là
           TÊN BẢN ĐỊA ("한국어", không phải "Korean"): một danh sách ngôn
           ngữ viết toàn tiếng Anh thì đúng nhóm người đó không nhận ra
           dòng của mình. */""}
      ${youRow({ icon: I.globe, label: T("Language"), tag: "div",
        value: esc(LANGS.find((l) => l.code === curLang())?.native || "English"),
        extra: `<select id="langSel" aria-label="${esc(T("Language"))}">
          ${LANGS.map((l) => `<option value="${l.code}"${l.code === curLang() ? " selected" : ""}
            >${esc(l.native)}</option>`).join("")}
        </select>` })}
      ${curLang() === "en" ? "" : `<p class="src" style="margin:-2px 0 8px 4px">${esc(T(LANG_NOTE))}</p>`}

      ${youRow({ icon: I.coins, label: T("Currency"), tag: "div",
        value: esc(curSpec ? `${curSpec.code} (${curSpec.symbol})` : activeCur),
        extra: `<select id="currencySel" aria-label="${esc(T("Currency"))}">
          ${CURRENCY_LIST.map((cur) => `<option value="${cur.code}"${cur.code === activeCur ? " selected" : ""}
            >${esc(cur.code)} · ${esc(cur.symbol)} — ${esc(cur.name)}</option>`).join("")}
        </select>` })}
      <p class="src fx-note">${esc(T("Reference estimate only — not bank rate"))} (${esc(S.fx?.asOf || FX_META.asOf)})</p>

      ${youRow({ icon: I.clock, label: T("Scan history"), act: "openJournal",
        sub: "Every scan you make, saved on this phone",
        value: st.scans ? `${st.scans} entr${st.scans === 1 ? "y" : "ies"}` : "Empty" })}

      ${/* <select> THẬT phủ trong suốt lên cả hàng: vẽ lại một trình chọn
           bằng div thì mất bánh xe chọn của hệ điều hành, mất bàn phím và
           mất cả trình đọc màn hình — đổi lấy một mũi tên đẹp hơn. Và hàng
           này phải là <div>: một <select> nằm trong <button> là HTML sai,
           trình duyệt tự gỡ ra và cú chạm rơi vào nút. */""}
      ${/* Tên vùng ở đây viết như mọi chỗ khác trong giao diện tiếng Anh:
           dòng thương hiệu ngay phía trên đã ghi "Hoi An · Old Town", mà
           hàng này ghi "Hội An · Phố cổ" thì đọc ra là hai nơi khác nhau. */""}
      ${youRow({ icon: I.pinSm, label: T("Where you are"), tag: "div",
        value: esc(zoneEn()),
        extra: `<select id="zoneSel" aria-label="Where you are">
          ${Object.entries(S.prices).map(([id, z]) =>
            `<option value="${id}"${id === S.zone ? " selected" : ""}>${esc(z.en || z.name)}</option>`).join("")}
        </select>` })}

      ${youRow({ icon: I.crosshair, label: T("Use my location"), act: "locate",
        sub: "Picks the nearest area for you" })}

      ${youRow({ icon: I.alert, label: T("Warn me while I walk"), act: "nearbyWatch",
        sub: S.watch
          ? "On — your position stays on this phone, nothing is sent anywhere"
          : "Say something when I'm about to sit down somewhere priced above the local range",
        value: S.watch ? T("On") : T("Off") })}

      ${/* Hàng này chỉ BÁO trạng thái, không mở gì. Mũi tên ở đây là lời hứa
           suông: người dùng chạm vào và không có gì xảy ra. */""}
      ${youRow({ icon: I.shield, label: "Works offline", tag: "div", chev: false,
        sub: "Prices, dishes and the reader live here. Nothing you scan is uploaded.",
        value: `<span id="cacheState">Checking…</span>` })}

      ${youRow({ icon: I.shield, label: "Storage used", tag: "div", chev: false,
        sub: "Everything this app keeps on this phone: maps, artwork, photos, your history",
        value: `<span id="storeUse">Checking…</span>` })}

      ${youRow({ icon: I.play, label: "Replay the tour", act: "replayIntro",
        sub: "The six screens from the first launch" })}

      ${youRow({ icon: I.check, label: T("Before you fly (72h checklist)"), act: "preflightOpen",
        sub: T("Passport 6-month check, official e-visa, eSIM, ATMs"),
        value: `${loadChecklist().length}/${PREFLIGHT_ITEMS.length}` })}

      ${youRow({ icon: I.coins, label: T("Market bargain helper"), act: "bargainOpen",
        sub: T("Gentle night-market counter-offers & 180° Vietnamese phrases") })}

      ${youRow({ icon: I.shield, label: T("Offline area pack"), act: "packArea",
        sub: Bargain.areaPackStatus(S.zone)
          ? `${T("Area saved offline")} (${Bargain.areaPackStatus(S.zone).count})`
          : T("Save this area for offline"),
        value: `<span id="packAreaVal">${Bargain.areaPackStatus(S.zone) ? esc(T("Saved")) : esc(T("Download"))}</span>` })}

      ${!Bargain.isStandalone() && (Bargain.canPromptNativeInstall() || Bargain.isIosSafari()) ? youRow({
        icon: I.share, label: T("Install Nón Lá"), act: "pwaInstall",
        sub: T("Use Nón Lá offline from your home screen"),
      }) : ""}

      ${/* Xưởng icon dài hơn tất cả phần còn lại của màn cộng lại. Mở sẵn
           thì tài khoản và cách đọc phán quyết rơi khỏi tầm cuộn. */""}
      <details class="you-fold">
        <summary>${youRow({ icon: I.pencil, label: "Illustrated icons", tag: "div",
          sub: "Redraw the map and dish art with your own API key",
          value: `${c.done}/${c.total} drawn` })}</summary>
        <div class="fold-in">${iconStudioHTML()}</div>
      </details>

      <details class="you-fold">
        <summary>${youRow({ icon: I.coins, label: T("How verdicts work"), tag: "div",
          sub: T("What “fair price” is measured against") })}</summary>
        <div class="fold-in"><p class="muted" style="font-size:13px">${esc(T("A price is compared with the spread of prices recorded nearby for the same item. At or below the 75th percentile it reads fair. Between the 75th and 95th it reads above 75% of places. Above the 95th it shows how far past the local median it sits. Nón Lá never labels a business dishonest — it reports the gap and the sample size."))}</p></div>
      </details>
    </div>

    <div class="sect-row">
      <span class="spark" aria-hidden="true">${I.spark}</span>
      <h2>${esc(T("Account"))}</h2>
      <span class="rule" aria-hidden="true"></span>
    </div>
    ${accountHTML()}

    <div class="sect-row">
      <span class="spark" aria-hidden="true">${I.spark}</span>
      <h2>${esc(T("Your data"))}</h2>
      <span class="rule" aria-hidden="true"></span>
    </div>
    ${dataHTML()}

    <div class="sect-row">
      <span class="spark" aria-hidden="true">${I.spark}</span>
      <h2>${esc(T("Legal & privacy"))}</h2>
      <span class="rule" aria-hidden="true"></span>
    </div>
    <div class="you-list you-legal">
      <a class="you-row" href="web/privacy.html" target="_blank" rel="noopener">
        ${I.shield}
        <span><span class="lb">${esc(T("Privacy Policy"))}</span></span>
        <span class="val">${I.chevron}</span>
      </a>
      <a class="you-row" href="web/terms.html" target="_blank" rel="noopener">
        ${I.spark}
        <span><span class="lb">${esc(T("Terms of Use"))}</span></span>
        <span class="val">${I.chevron}</span>
      </a>
    </div>

    <p class="seedwarn">Reference prices shipping with this build are seed data, not a completed field survey. Replace <code>data/prices.json</code> with surveyed figures before using this with real travellers.</p>`;

  const ls = $("#langSel");
  if (ls) ls.onchange = () => setLang(ls.value);

  const cs = $("#currencySel");
  if (cs) cs.onchange = () => {
    const picked = getCurrency(cs.value)?.code || "USD";
    S.currency = picked;
    try { localStorage.setItem(CURRENCY_KEY, picked); } catch { /* riêng tư */ }
    toast(`${T("Currency")}: ${picked}`);
    renderMe();
  };

  const sel = $("#zoneSel");
  sel.onchange = () => { S.zone = sel.value; localStorage.setItem("nl.zone", S.zone); Passport.recordStamp(S.zone, "zone"); loadLiveRanges(S.zone); toast("Zone set to " + zoneEn()); renderMe(); };
  caches?.keys?.().then((k) => {
    $("#cacheState").textContent = k.length ? "Cached and ready" : "Not cached yet";
  }).catch(() => { $("#cacheState").textContent = "Unavailable"; });
  navigator.storage?.estimate?.().then((e) => {
    const mb = (e.usage || 0) / 1048576;
    $("#storeUse").textContent = mb < 1 ? `${Math.round(e.usage / 1024)} KB` : `${mb.toFixed(1)} MB`;
  }).catch(() => { $("#storeUse").textContent = "Unavailable"; });
  S._rk.me = meSig();
}

/* ── màn hình bản đồ chi tiết ─────────────────────────────
   Blob ở tab Nearby là hình tóm tắt; chạm vào nó mở bản đồ thật
   có kéo, phóng, lọc và định vị.                                */
/* Bản đồ ẩm thực. Mở đè lên như bản đồ chi tiết — giấu thanh nav để tranh
   chiếm trọn màn hình, và trả lại khi đóng. */
function openFoodMap() {
  const geo = S.maps[S.zone];
  if (!geo) return toast(T("No map for this area yet"));
  $("#v-foodmap").hidden = false;
  $(".tabbar").hidden = true;
  FoodMap.open({
    host: $("#v-foodmap"), geo, zoneId: S.zone, zoneName: zoneEn().replace(" · ", " "),
    places: S.places, dishes: S.dishes, lvlOf: (p) => dgOf(p).muc,
    // Chỉ quán của vùng đang mở. Trước đây truyền cả tệp — đúng khi tệp
    // chỉ có Hội An, nhưng giờ nó có sáu vùng, và bộ lọc "mở buổi tối"
    // sẽ bật lên nhờ giờ mở cửa của một quán ở Hà Nội.
    eateries: (S.eateries || []).filter((e) => e.zone === S.zone),
    assets: S.assets?.icons, icons: I,
    onOpenPlace: (id) => showPlace(id),
    onClose: () => { $("#v-foodmap").hidden = true; $(".tabbar").hidden = false; },
  });
}

/* ── KHÁM PHÁ BẰNG BẢN ĐỒ (bản đồ toàn màn hình, nền thật) ─────────
   "Open full map" mở bản đồ nền thật dùng chung với bản đồ ảnh (anhmapui.js):
     · mốc tham quan CÓ ảnh là ghim ảnh; mốc không ảnh và mọi quán là chấm;
     · chấm quán tô theo PHÁN QUYẾT GIÁ đọc từ dgOf() (xanh ngọc: giá hợp lý,
       son: trên khoảng giá, xám: chưa có lượt quét) — KHÔNG bao giờ tô màu theo
       một nhãn gán tay, cùng quy tắc với bản đồ cũ;
     · bảng thẻ kéo lên liệt kê quán và mốc trong khung nhìn.
   Bản đồ nền thật cần mạng. Mất mạng, hoặc thư viện bản đồ không tải được, thì quay
   về bản đồ vẽ tay offline cũ (openBigMapLegacy) — thứ làm app chạy được ở phố cổ
   không có sóng. */
const CULTURAL_TYPES = new Set(["bridge", "hall", "temple", "house", "museum", "church", "lake"]);
const MUC_MAU = { fair: "#2F7DE1", high: "#B0201A" };
const MUC_NEN = { fair: "#0B2A4A", high: "#8E1C17" };
const MUC_NHAN = { fair: "Fair price", high: "Above range" };

function exploreData() {
  const sights = [];
  for (const [zid, z] of Object.entries(S.maps || {})) {
    for (const l of z?.landmarks || []) {
      if (l.an || !Array.isArray(l.at)) continue;
      sights.push({ zid, zname: z.name || zid, lm: l, id: `sight:${zid}:${l.osm || l.n}` });
    }
  }
  const sightPosts = sights.map((x) => ({ id: x.id, kind: "sight", lm: x.lm, zname: x.zname, at: x.lm.at }));
  const placePosts = S.places.filter((p) => Array.isArray(p.at)).map((p) => {
    const muc = dgOf(p).muc;
    return { id: p.id, kind: "place", place: p, muc, at: p.at };
  });
  return { sightPosts, placePosts };
}

async function openExplore(geo) {
  const { sightPosts, placePosts } = exploreData();
  const zname = (zid) => S.maps[zid]?.name || zid;
  const NATURE_TYPES = new Set(["nature", "lake", "beach", "pier", "island", "mountain"]);
  const keep = {
    all: () => true,
    fair: (x) => x.kind === "place" && x.muc === "fair",
    over: (x) => x.kind === "place" && x.muc === "high",
    food: (x) => x.kind === "place",
    street: (x) => x.kind === "place" && x.place.tier === "street",
    cafe: (x) => x.kind === "place" && (x.place.known || []).some((k) => /^ca-phe/.test(k)),
    sights: (x) => x.kind === "sight",
    culture: (x) => x.kind === "sight" && CULTURAL_TYPES.has(x.lm.t),
    market: (x) => x.kind === "sight" && x.lm.t === "market",
    nature: (x) => x.kind === "sight" && NATURE_TYPES.has(x.lm.t),
    gem: (x) => x.kind === "sight" && !x.lm.star,
  };
  // Mốc là KHUNG ĐỊNH HƯỚNG: lọc theo giá thì giữ nguyên ảnh mốc trên bản đồ; lọc loại MỐC thì
  // thu hẹp chúng; lọc loại QUÁN (ăn, cà phê) thì ảnh mốc ẩn đi để chỉ còn nhãn dán quán.
  const PIN_THEO_MOC = new Set(["sights", "culture", "market", "nature", "gem"]);
  const PIN_AN = new Set(["food", "street", "cafe"]);
  const keepPin = (x, k) => (PIN_THEO_MOC.has(k) ? keep[k](x) : !PIN_AN.has(k));
  const keepRow = (x, k) => (keep[k] || keep.all)(x);
  /* Loại nhãn dán (img) hiện thành dải nút trên bản đồ; chip không có img chỉ ở bảng dưới. */
  const chips = [
    { k: "food", label: "Eat", img: "s:pho" },
    { k: "street", label: "Street food", img: "assets/food/banh-mi.webp" },
    { k: "cafe", label: "Cafés", img: "s:ca-phe" },
    { k: "sights", label: "Sights", img: "s:sight" },
    { k: "culture", label: "Culture", img: "s:pagoda" },
    { k: "market", label: "Markets", img: "s:market" },
    { k: "nature", label: "Nature", img: "s:nature" },
    { k: "fair", label: "In range", color: "#2F7DE1" },
    { k: "over", label: "Above range", color: "#B0201A" },
    { k: "gem", label: "Hidden gems", color: "#0284C7" },
  ];

  const pins = sightPosts.filter((x) => x.lm.img).map((x) => ({ id: x.id, at: x.at, post: x }));
  const rows = [...pins, ...sightPosts.filter((x) => !x.lm.img).map((x) => ({ id: x.id, at: x.at, post: x })),
    ...placePosts.map((x) => ({ id: x.id, at: x.at, post: x }))];

  const dotOf = (x) => x.kind === "place"
    ? { id: x.id, name: x.place.name, at: x.at, kind: "place", cat: "", color: MUC_MAU[x.muc] || "#8E8A7E", lvl: x.muc || "", ico: icoDiaDiem(x.place) }
    : { id: x.id, name: x.lm.n, en: x.lm.en || "", at: x.at, kind: "sight", cat: "", color: "#D9A227", ico: icoDiaDiem(x.lm) };
  const norm = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").toLowerCase();
  const dotsFor = (k, qq) => {
    const kk = norm(qq).trim();
    return [...placePosts, ...sightPosts.filter((x) => !x.lm.img)]
      .filter((x) => keepRow(x, k))
      .filter((x) => !kk || norm(x.kind === "place" ? x.place.name : `${x.lm.n} ${x.lm.en || ""}`).includes(kk))
      .map(dotOf);
  };

  const here = S.places.filter((p) => p.zone === S.zone);
  const nFair = here.filter((p) => dgOf(p).muc === "fair").length;
  const nHigh = here.filter((p) => dgOf(p).muc === "high").length;
  const zoneCenters = Object.entries(S.maps).map(([id, z]) => ({ id, c: z.center })).filter((z) => Array.isArray(z.c));

  return AnhUI.show($("#app"), {
    kicker: "Explore by map", placeholder: "Search places, dishes, sights…", unit: "place",
    wideTitle: "Across Vietnam", noSample: true,
    note: `${nFair} fair-price · ${nHigh} above range in ${zoneEn().replace(" · ", " ")}`,
    start: { center: geo.center, zoom: 14.2 },
    pins, rows, chips, keepPin, keepRow, dots: dotsFor("", ""), dotsFor, showDots: true,
    imgOf: (x) => {
      if (x.kind === "sight") return x.lm?.img ? `assets/sights/${x.lm.img}.jpg` : "";
      const p = x.place || x;
      // 1. Ảnh thật của quán (x.place.photo hoặc từ photoOfId)
      const real = p?.photo || (p?.id ? photoOfId(p.id) : "");
      if (real) return real;
      // 2. Không có ảnh quán: lấy tranh món đầu tiên đã biết
      const k = (p?.known || [])[0];
      if (k) return `assets/food-tile/${k}.jpg`;
      // 3. Không có ảnh nào của chính quán/món: để trống — thẻ sẽ tự vẽ ô màu + chữ cái đầu
      //    (ba tranh minh hoạ chung lặp lại hàng chục lần trông như ảnh trùng)
      return "";
    },
    cardOf: (x) => {
      if (x.kind === "sight") return { title: x.lm.n, sub: x.zname, bg: "#5B4A1E" };
      const p = x.place, d = dgOf(p).muc;
      const dc = p.street || (p.ganPho ? `near ${p.ganPho}` : zname(p.zone));
      return { title: p.name, sub: `${MUC_NHAN[d] || "Not scanned yet"} · ${dc}`, bg: MUC_NEN[d] || "#4A6178" };
    },
    areaOf: (c) => {
      if (!c) return "";
      let best = null;
      for (const z of zoneCenters) {
        const m = distance(c, z.c);
        if (m < 12000 && (!best || m < best.m)) best = { m, id: z.id };
      }
      return best ? zname(best.id) : "";
    },
    onClose: () => AnhUI.destroy(),
    onOpenRow: (x) => (x.kind === "place" ? showPlace(x.id) : showMark(x.lm)),
    onOpenPin: (x) => (Array.isArray(x) ? null : (x.kind === "place" ? showPlace(x.id) : showMark(x.lm))),
    onOpenDot: (d) => {
      if (d.kind === "place") return showPlace(d.id);
      const x = sightPosts.find((y) => y.id === d.id);
      if (x) showMark(x.lm);
    },
    onOpenIsland: (q) => openSheet(Community.islandSheet(q)),
  });
}

async function openBigMap() {
  const geo = S.maps[S.zone];
  if (!geo) return toast(T("No map for this area yet"));
  if (navigator.onLine !== false) {
    try {
      if (await openExplore(geo)) return;
    } catch { /* thư viện bản đồ hoặc dữ liệu hỏng: rơi về bản đồ offline */ }
    AnhUI.destroy();
  }
  openBigMapLegacy(geo);
}

function openBigMapLegacy(geo) {
  $("#v-bigmap").hidden = false;
  $(".tabbar").hidden = true;
  BigMap.open({
    zoneId: S.zone, zone: zone(), geo, places: S.places, icons: I,
    iconOf: markIcon, lvlOf: (p) => dgOf(p).muc,
    // Lớp quán ăn OSM riêng đã trùng với lớp quán (places.json sinh từ OSM).
    eateries: [],
    onOpenPlace: (id, m) => showPlace(id, m),
    onOpenMark: (lm, m) => showMark(lm, m),
    onOpenEat: (e, m) => showEatery(e, m),
  });
}

/* Thẻ một quán lấy từ OpenStreetMap.
   Quán ở lớp này CHƯA được quét giá lần nào, nên thẻ không có nhãn phán
   quyết, không có khoảng giá, và nói thẳng điều đó. Đây là chỗ dễ trượt
   nhất của cả tính năng: chỉ cần mượn cái pill "Fair Price" cho đẹp là
   app bịa ra một tuyên bố mà không có một lần quét nào chống lưng. */
/* Món quán này nhiều khả năng bán, suy từ chính tên quán. Đây là SUY LUẬN
   từ biển hiệu, không phải thực đơn đã đọc — nên nó dẫn người dùng sang dải
   giá của vùng, và không bao giờ nói quán này bán bao nhiêu tiền. */
const likelyDishesHTML = anToan(function (e) {
  const hits = inferDishes(e, S.dishes || []).filter((h) => h.confidence >= 0.6).slice(0, 4);
  if (!hits.length) return "";
  return `
    <h2 class="sect">${esc(T("Probably serves"))}</h2>
    ${hits.map(({ id, confidence }) => {
      const d = dishById(id), st = stat(id);
      return `<button class="row" data-dish="${esc(id)}">
        <span class="dot" data-l="${st ? "ok" : "unknown"}"></span>
        <span><span class="nm">${esc(d?.vi || id)}</span>
          <span class="note">${esc(d?.en || "")} · ${esc(T("from the name"))}${
            confidence < 0.9 ? ` · ${esc(T("less sure"))}` : ""}</span></span>
        <span class="amt">${st ? moneyRange(st.p25, st.p75) : "—"}<small>${
          esc(T("local range"))}</small></span>
      </button>`;
    }).join("")}
    <p class="src">${esc(T("Worked out from the name on the sign, not from a menu we have read."))}</p>`;
});

/* Khối đánh giá Google của một quán. Lấy lúc mở thẻ, không lưu (điều khoản Google
   chỉ cho giữ place_id lâu dài). Lỗi hay chưa bật khoá thì khối đơn giản không hiện. */
async function ratingBlock(e) {
  const el = $("#gRate");
  const r = await layDanhGia(e, globalThis.fetch, S.places);
  if (!el?.isConnected) return;
  if (!r || r.sao == null || !el) return;
  const tag = nhanDanhGia(r);
  el.hidden = false;
  el.innerHTML = `<div class="grate">
      <span class="grate-n">${r.sao.toFixed(1)}</span>
      <span class="grate-t">${esc(T("on Google"))} · ${r.luot.toLocaleString()} ${esc(T("reviews"))}</span>
      ${tag === "good" ? `<span class="pill ok">${esc(T("Well reviewed"))}</span>`
        : tag === "few" ? `<span class="pill unknown">${esc(T("Few reviews"))}</span>` : ""}
      ${r.uri ? `<a class="grate-l" href="${esc(r.uri)}" target="_blank" rel="noopener noreferrer">${esc(T("Google Maps"))}</a>` : ""}
    </div>
    <p class="seedwarn">${esc(T("Rating and review count from Google, shown as Google reports them. Nón Lá does not score places."))}</p>`;
}

function showEatery(e, metres = null) {
  setEdge(null);
  const KIND = { restaurant: "Restaurant", cafe: "Café", street: "Street food" };
  const addr = [e.no, e.street].filter(Boolean).join(" ");
  const tracked = (S.places || []).find(
    (p) => p.at && distance(e.at, p.at) < 40 && p.zone === S.zone);

  openSheet(`
    <h3>${esc(e.name)}</h3>
    <p class="src">${esc(KIND[e.kind] || "Eatery")}${addr ? ` · ${esc(addr)}` : ""}${
      e.cuisine ? ` · ${esc(e.cuisine.replace(/[_;]/g, " "))}` : ""}${
      metres != null ? ` · ${fmtDistance(metres)} away` : ""}</p>
    <div style="margin-top:9px">${
      tracked ? `<span class="pill unknown">${I.question}Price data under “${esc(tracked.name)}”</span>`
              : `<span class="pill unknown">${I.question}No price data yet</span>`}</div>
    <div id="gRate" hidden></div>
    ${compassHTML(e)}
    ${wave()}
    ${likelyDishesHTML(e)}
    ${e.hours ? `<h2 class="sect">${esc(T("Opening hours"))}</h2>
      <p class="muted">${esc(e.hours)}</p>` : ""}
    ${e.veg ? `<div class="warnbox infobox">${I.check}<span>${esc(T("Tagged as serving vegetarian food."))}</span></div>` : ""}

    <div class="warnbox infobox">${I.clock}<span>${esc(T("Nón Lá has never scanned a menu here, so it has nothing to say about this place's prices — and nothing to say about whether the food is good. Scan a menu to start a record."))}</span></div>

    ${tracked ? `<h2 class="sect">${esc(T("Tracked as"))}</h2>
      <button class="row" data-place="${esc(tracked.id)}">
        <span class="dot" data-l="${CoSo.nhan(dgOf(tracked)).lvl}"></span>
        <span><span class="nm">${esc(tracked.name)}</span>
          <span class="note">${esc(CoSo.dong(dgOf(tracked)))}</span></span>
        <span class="amt">→</span>
      </button>` : ""}

    ${/* Quán OSM có sẵn số nhà và tên phố — đúng thứ Google cần để khớp
          ra một cơ sở thật thay vì thả ghim xuống toạ độ. */""}
    ${outsideHTML({ name: e.name, at: e.at, kind: "eatery", web: e.web || null,
      addr: [e.no, e.street].filter(Boolean).join(" "),
      tags: [e.name, e.cuisine || ""] })}
    <p class="seedwarn">Name, address and position from OpenStreetMap contributors (ODbL),
      not from Nón Lá. Details can be out of date — shops in the old town change hands often.</p>
    <button class="btn sec" data-act="close">${esc(T("Close"))}</button>`);

  ratingBlock(e);
}

/* Thẻ một điểm tham quan. Tên Việt để to nhất — đó là thứ viết trên biển
   ngoài phố và là thứ khách phải chỉ vào khi hỏi đường; tên tiếng Anh chỉ
   để nhận ra mình đang đứng trước cái gì. */
/* Phải phủ HẾT giá trị `t` có trong maps.json. Thiếu một loại thì thẻ
   hiện chữ "Sight" chung chung — không sai, nhưng vứt đi thông tin mà
   dữ liệu vốn đã có. Ba loại church/civic/heritage đến từ đợt nhập
   OpenStreetMap, không có trong bản viết tay ban đầu. */
const MARK_KIND = {
  bridge: "Bridge", hall: "Assembly hall", house: "Old house", temple: "Temple",
  market: "Market", pier: "Boat pier", museum: "Museum", well: "Well",
  craft: "Workshop", lake: "Lake", church: "Church", civic: "Civic building",
  heritage: "Heritage site", sight: "Sight",
};
/* Culture Lens: phép tắc phổ biến của LOẠI nơi này. Không có nội dung cho loại
   đó thì không có khối — luật 1 của ungxu.js. Dòng cuối khai giới hạn. */
function ungxuHTML(lm) {
  const cb = S.ungxu && UngXu.canhBao(lm, S.ungxu);
  if (!cb) return "";
  return `<h2 class="sect">${esc(T("Etiquette"))}</h2>
    <div class="warnbox infobox" style="display:block">
      <ul class="ux-list">${cb.ghiChu.map((g) => `<li>${esc(T(g.en))}</li>`).join("")}</ul>
      <p class="src" style="margin-top:6px">${esc(T(cb.gioiHan.en))}</p>
    </div>`;
}

/* Local Compass: chỉ số SUY RA, kèm lý do. Không đủ tín hiệu thì không hiện gì. */
function compassHTML(p) {
  if (!p.at) return "";
  const moc = Object.values(S.maps || {}).flatMap((z) => z.landmarks || []).filter((l) => l.star);
  const dg = BanDia.danhGia(p, moc);
  if (!dg.nhan) return "";
  const nh = BanDia.NHAN[dg.nhan];
  const lyDo = dg.tinHieu.filter((t) => t.diem !== 0).map((t) => t.en);
  return `<details class="compass"><summary><b>${esc(T(nh.en))}</b>
      <small>${esc(T("inferred, not measured"))}</small></summary>
    <ul class="ux-list">${lyDo.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
      </details>`;
}

function showMark(lm, metres = null) {
  setEdge(null);
  History.add("sight", { id: lm.img || lm.n, label: lm.n, kindOf: lm.t, zone: S.zone })
    .then(scheduleSync);
  const kind = MARK_KIND[lm.t] || "Sight";
  const near = S.places
    .filter((p) => p.zone === S.zone && p.at)
    .map((p) => ({ p, m: distance(lm.at, p.at) }))
    .filter((x) => x.m <= 260)
    .sort((a, b) => a.m - b.m)
    .slice(0, 3);

  openSheet(`
    <h3>${esc(lm.n)}</h3>
    <p class="src">${esc(kind)}${lm.en ? ` · ${esc(lm.en)}` : ""}${metres != null ? ` · ${fmtDistance(metres)} away` : ""}</p>
    ${/* Tranh riêng của điểm này, không phải icon theo loại. Ảnh hỏng thì
          bỏ hẳn khung — một khung xám có chữ "không tải được ảnh" chiếm
          đúng bằng chỗ của bức tranh mà không thay được nó. */""}
    ${lm.img ? `<figure class="ph sight-hero" style="aspect-ratio:16/10">
      <img src="assets/sights/${esc(lm.img)}.jpg" alt="${esc(lm.n)}"
        loading="lazy" decoding="async" onerror="this.closest('figure').remove()">
      <figcaption>${esc(lm.n)}</figcaption></figure>` : ""}
    ${wave()}
    ${lm.note ? `<p class="muted" style="margin-top:2px">${esc(lm.note)}</p>` : ""}

    ${near.length ? `<h2 class="sect">Tracked places within ${fmtDistance(260)}</h2>
      ${near.map(({ p, m }) => `<button class="row" data-place="${esc(p.id)}">
        <span class="dot" data-l="${CoSo.nhan(dgOf(p)).lvl}"></span>
        <span><span class="nm">${esc(p.name)}</span>
          <span class="note">${esc(p.known.map((k) => dishById(k)?.vi || k).join(" · ")) || "—"}</span></span>
        <span class="amt">${fmtDistance(m)}<small>away</small></span>
      </button>`).join("")}`
      : `<div class="warnbox infobox">${I.clock}<span>${esc(T("No place near this sight is being tracked yet. That means no price data — not that the food here is bad."))}</span></div>`}

    ${ungxuHTML(lm)}
    ${outsideHTML({ name: lm.n, at: lm.at, kind: "sight", addr: lm.en || "",
      tags: [lm.n, lm.en || ""] })}
    <button class="btn sec" data-act="shareThing" data-name="${esc(lm.n)}"
      data-sub="${esc(lm.en || kind)}" data-tags="${esc([lm.n, lm.en || ""].join("|"))}">
      ${I.share}Share this sight</button>
    <p class="seedwarn">Nón Lá does not rank sights or recommend restaurants. ${
      lm.src === "osm" && lm.neo
        ? `OpenStreetMap has no separate point for this, so it is anchored to ${esc(lm.neo)} (<b>${esc(T("OpenStreetMap"))}</b> ${esc(lm.osm || "")})`
        : lm.src === "osm"
          ? `This position comes from <b>${esc(T("OpenStreetMap"))}</b> (${esc(lm.osm || "")})`
          : lm.src === "gmaps"
            ? "This position comes from the <b>Google Maps</b> listing of the place"
            : "This position is a <b>hand-placed estimate</b>, not a survey"
    } — good enough to orient by, not to navigate by.</p>
    <button class="btn sec" data-act="close">${esc(T("Close"))}</button>`);
}
/* Mở tuyến đi bộ của vùng đang chọn. Vùng nào chưa có tuyến thì nói thẳng,
   không mở ra một màn hình trống rồi để người dùng tự đoán. */
function openWalk() {
  const geo = S.maps[S.zone];
  const def = geo?.routes?.[0];
  if (!def) return toast(T("No walking route for this area yet"));
  const route = resolveRoute(def, geo, S.places);
  if (!route) return toast(T("That route is missing its stops"));
  $("#v-bigmap").hidden = false;
  $(".tabbar").hidden = true;
  BigMap.openRoute({
    zoneId: S.zone, zone: zone(), geo, places: S.places, icons: I, route, iconOf: markIcon,
    lvlOf: (p) => dgOf(p).muc,
    onOpenStop: null,
  });
}

/* Lộ trình MỘT NGÀY của một chuyến (chuyendiui.js) mở trên bản đồ tuyến đi bộ
   có sẵn. Truyền đúng vùng của chuyến, không phải vùng đang chọn ở tab Nearby. */
function openTripRoute(zid, route) {
  const geo = S.maps[zid];
  if (!geo || !S.prices[zid]) return;
  $("#v-bigmap").hidden = false;
  $(".tabbar").hidden = true;
  BigMap.openRoute({
    zoneId: zid, zone: S.prices[zid], geo, places: S.places, icons: I, route, iconOf: markIcon,
    lvlOf: (p) => dgOf(p).muc,
    onOpenStop: null,
  });
}

/* Bối cảnh đưa cho màn Chuyến đi: nó chỉ vẽ, mọi thứ của app đi qua đây. */
const cdCtx = () => ({
  S, T, esc, openSheet, closeSheet, toast, fmtVND, fmtFX, fmtDistance,
  curLang, journal: () => journal.all(), openRoute: openTripRoute,
});

/* Đọc chữ trong ảnh đính kèm của trang Plan with AI — chạy hoàn toàn trên máy (Tesseract), ảnh không rời máy. */
async function khOcrAnh(file) {
  const bm = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(bm.width, bm.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(bm.width * k)); c.height = Math.max(1, Math.round(bm.height * k));
  c.getContext("2d").drawImage(bm, 0, 0, c.width, c.height);
  bm.close?.();
  return (await ocr(c)).text || "";
}
const khCtx = () => ({ ...cdCtx(), openSight: (zid, i) => { const lm = (S.maps[zid]?.landmarks || [])[i]; if (lm) showMark(lm, S.me ? distance(S.me, lm.at) : null); }, tenNguoi: () => (Auth.profile()?.name || Local.name() || ""), ocrImage: khOcrAnh });

function closeBigMap() {
  BigMap.close();
  $("#v-bigmap").hidden = true;
  $(".tabbar").hidden = false;
  $("#v-bigmap").innerHTML = "";
}

/* ── định tuyến ───────────────────────────────────────────── */
const TABS = [
  { id: "map", label: "Nearby", icon: '<path d="M8 2 2 4v12l6-2 6 2 6-2V2l-6 2Z"/><path d="M8 2v12M14 4v12"/>' },
  { id: "eat", label: "Eat", icon: '<path d="M2.5 9.5h13a6.5 6.5 0 0 1-13 0Z"/><path d="M5.8 7c0-1.1.9-1.1.9-2.2M9 6.6c0-1.1.9-1.1.9-2.2"/><path d="M12.4 8.4 18.6 3M13.6 9.4 19.4 4.6"/>' },
  { id: "scan", label: "", icon: "" },
  // Journal chuyển vào tab You. Nó là lịch sử của riêng người dùng, cùng bản
  // chất "về tôi" với You — gộp vào đó là đúng chỗ, không phải chữa cháy vì
  // hết ô trống. Sáu tab trên máy 360px thì phải cắt chữ mới vừa.
  { id: "community", label: "Community", icon: '<circle cx="7" cy="7" r="2.8"/><circle cx="14" cy="6" r="2.2"/><path d="M2.5 16a4.5 4.5 0 0 1 9 0"/><path d="M12.5 16a4 4 0 0 1 5-3.6"/>' },
  { id: "me", label: "You", icon: '<circle cx="10" cy="6.5" r="3.5"/><path d="M3.5 17a6.5 6.5 0 0 1 13 0"/>' },
];
/* Vài nhãn nằm thẳng trong index.html chứ không do JS dựng. Chúng không
   tự đổi theo ngôn ngữ, nên phải viết lại bằng tay ở đây — chỗ duy nhất
   biết ngôn ngữ vừa đổi. */
function syncStaticText() {
  const b = $(".sayhere");
  if (b) b.textContent = T("Say it in Vietnamese");
  const sp = $(".scanpick span");
  if (sp) sp.textContent = T("Choose a photo");
  const modes = $(".modes");
  if (modes) modes.setAttribute("aria-label", T("Scan mode"));
  for (const m of $$(".mode")) {
    const key = { menu: "Menu", cash: "Cash", bill: "Bill", dish: "Dish" }[m.dataset.mode];
    if (key) m.textContent = T(key);
  }
  setMode(S.mode);
  const bt = $("#busyTxt");
  if (bt && /^(Reading…|Đang đọc…)/.test(bt.textContent.trim())) bt.textContent = T("Reading…");
  const dh = $(".deskhint");
  if (dh) {
    const bEl = dh.querySelector("b");
    const spEl = dh.querySelector("span");
    const iEl = dh.querySelector("i");
    if (bEl) bEl.textContent = T("You're on a wide screen.");
    if (spEl) spEl.textContent = T("Nón Lá has a desktop layout with the map, the price ranges and the community side by side.");
    if (iEl) iEl.textContent = T("Open it");
  }
}

function renderTabs() {
  syncStaticText();
  /* Chuyển tab KHÔNG được dựng lại cả thanh: mỗi lần dựng lại là một lượt
     thay DOM + tải lại biểu tượng, và nó nằm ngay trên đường đi của mọi cú
     chạm. Chỉ dựng khi nhãn đổi (đổi ngôn ngữ); còn lại chỉ đổi aria-current. */
  const bar = $("#tabbar");
  const khoa = TABS.map((t) => T(t.label)).join("|") + T("Scan");
  if (bar.dataset.khoa !== khoa) {
    bar.innerHTML = TABS.map((t) => t.id === "scan"
      ? `<button class="scanbtn" id="scanBtn" aria-label="Scan"><img src="icon-192.png?v=205" alt="" width="68" height="68" decoding="async"><span>${esc(T("Scan"))}</span></button>`
      : `<button class="tab" data-tab="${t.id}"><svg viewBox="0 0 20 20" aria-hidden="true">${t.icon}</svg><span>${esc(T(t.label))}</span></button>`).join("");
    bar.dataset.khoa = khoa;
  }
  for (const b of bar.querySelectorAll("[data-tab]")) {
    if (b.dataset.tab === S.tab) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  }
  const sb = $("#scanBtn");
  if (sb) {
    if (S.tab === "scan") sb.setAttribute("aria-current", "page");
    else sb.removeAttribute("aria-current");
  }
}
function openSharedSpotFromFriends(item) {
  if (item === "pick") {
    const picks = [
      ...(S.famous || []).filter((x) => x.zone === S.zone).slice(0, 6),
      ...(S.hotels || []).filter((x) => x.zone === S.zone).slice(0, 4).map((h) => ({ ...h, id: `gmaps-${h.place_id}`, photo: h.photo_url, street: h.address })),
      ...S.places.filter((x) => x.zone === S.zone && x.known?.length).slice(0, 4),
    ];
    const seen = new Set();
    const uniq = picks.filter((x) => { const k = x.name; if (!k || seen.has(k)) return false; seen.add(k); return true; }).slice(0, 10);
    openSheet(`
      <h3>${esc(T("Share a spot with Friends"))}</h3>
      <p class="src">${esc(zoneEn())}</p>
      <input id="frNoteIn" type="text" maxlength="140" placeholder="${esc(T("Add a quick tip for friends (optional)…"))}" style="width:100%;margin:10px 0 12px;padding:11px 14px;border-radius:16px;border:1px solid var(--line);background:#F8FBFF">
      <div class="fr-pick-list">
        ${uniq.map((x) => `<button type="button" class="row" data-frsharepick="1" data-id="${esc(x.id || "")}" data-name="${esc(x.name)}" data-sub="${esc(x.street || x.address || "")}" data-zone="${esc(x.zone || S.zone)}" data-photo="${esc(x.photo || x.photo_url || "")}" data-rating="${esc(x.rating ?? "")}">
          <span class="dot" data-l="ok"></span>
          <span><span class="nm">${esc(x.name)}</span><span class="note">${esc(x.street || x.address || "")}</span></span>
          <span class="amt">${I.share}</span>
        </button>`).join("")}
      </div>
      <button class="btn sec" style="margin-top:12px" data-act="close">${esc(T("Close"))}</button>
    `);
    return;
  }
  if (item.placeId && S.places.some((p) => p.id === item.placeId)) {
    return showPlace(item.placeId);
  }
  const detail = {
    name: item.name,
    address: item.street || item.zone || "",
    photo_url: item.photo || "assets/illus/quan-restaurant.jpg",
    rating: item.rating,
    description: item.note || "",
    sub_type: item.by ? `${T("Shared by")} ${item.by}` : T("Friend"),
    maps_url: item.name ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.name)}` : "",
  };
  const gmRev = SuKien.gmapsReviewsForPlace({ id: item.placeId, name: item.name, zone: item.zone }, S.gmapsTopReviews || []);
  openSheet(SuKien.suKienDetailHTML(detail, T, esc) + (gmRev ? SuKien.gmapsReviewsHTML(gmRev, { T, esc }) : ""));
}

function renderCommunity() {
  const alerts = S.socialInsights ? CanhBao.canhBaoChoVung(S.zone, S.socialInsights) : [];
  Community.open({
    host: $("#communityBody"),
    zone: S.zone,
    zoneName: zoneEn(),
    alerts,
    tiktoks: S.tiktokReviews || [],
    events: S.events || [],
    places: S.places,
    dishes: S.dishes,
    onOpenPlace: (id) => showPlace(id),
    onNewPost: (at) => openComposer("", at),
    onReport: (id) => reportPost(id),
    onThread: (id) => openThread(id),
    maps: S.maps,
    onOpenPin: (posts) => openSheet(Community.pinSheet(posts)),
    /* Chấm quán mở thẻ quán sẵn có; chấm mốc chỉ có tên, nhóm và ghi chú. */
    onOpenDot: (d) => (d.kind === "place" ? showPlace(d.id) : openSheet(Community.sightSheet(d))),
    onOpenIsland: (q) => openSheet(Community.islandSheet(q)),
    onOpenSharedSpot: openSharedSpotFromFriends,
    onToast: (m) => toast(m),
    onOpenSample: (p) => openSheet(Community.sampleSheet(p)),
    /* Đưa thẳng tới thẻ Account và cuộn tới nó, không chỉ đổi tab: tab You
       dài hơn một màn hình, và bỏ người dùng ở đầu trang với lời dặn "tìm
       mục Account" là bắt họ làm nốt việc mà mình vừa hứa sẽ làm hộ. */
    onConnect: () => {
      go("me");
      setTimeout(() => $("#acct")?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
    },
  });
}

const REASONS = [
  ["spam", "Spam or advertising"],
  ["offensive", "Offensive content"],
  ["wrong-place", "Wrong place"],
  ["fake-price", "Made-up price"],
  ["other", "Something else"],
];

/* Ba người KHÁC NHAU báo cáo thì trigger bên Postgres tự ẩn bài. Client không
   biết ngưỡng đó và cũng không cần biết — để nó ở một chỗ nghĩa là không có
   hai con số phải giữ cho khớp nhau. */
async function reportPost(id) {
  if (!(await needAuth())) return;
  openSheet(`
    <h3>${esc(T("Report this post"))}</h3>
    <p class="src">${esc(T("Reports are private. Nobody, including us, can see who sent one."))}</p>
    ${REASONS.map(([v, label]) =>
      `<button class="row" data-report="${esc(id)}" data-reason="${esc(v)}">
        <span><span class="nm">${esc(label)}</span></span></button>`).join("")}
    <button class="btn sec" data-act="close">${esc(T("Cancel"))}</button>`);
}

/* app.js chưa có helper bận/rảnh — hai chỗ trong ocr() bật tắt #busy bằng tay.
   Hai luồng dưới đây cần đúng hành vi đó, nên rút thành một hàm thay vì chép
   lần thứ ba. KHÔNG sửa ocr(): nó còn cập nhật phần trăm tiến trình, gộp vào
   đây sẽ kéo theo một tham số chỉ một chỗ dùng. */
function busy(on, msg = "") {
  $("#busy").classList.toggle("on", !!on);
  if (on) { $("#busyTxt").textContent = msg; $("#busyPct").textContent = ""; }
}

/* Đăng nhập hỏi ĐÚNG lúc cần: người dùng đã gõ xong nhận xét rồi mới thấy ô
   email, chứ không phải thấy nó trước khi biết mình sẽ được gì. */
/* Đăng nhập giữa chừng, khi một hành động THẬT SỰ cần máy chủ.

   Bản trước dùng prompt() hai lần. prompt() BỊ CHẶN trong PWA đã cài ra
   màn hình chính và trong nhiều trình duyệt nhúng — nó không trả null mà
   NÉM "prompt() is not supported", nên cả nhánh này chết lặng: người dùng
   bấm nút và không có gì xảy ra, không có cả một dòng báo lỗi. Đã dựng
   lại thành form thật trong màn tài khoản, dùng chung với màn mở đầu.

   Trả về Promise<boolean>: true khi đã đăng nhập xong, false khi người
   dùng đi ra bằng cửa khác — và nhánh false phải im lặng, vì thoát ra là
   một lựa chọn hợp lệ chứ không phải một lỗi. */
function needAuth() {
  if (Auth.signedIn()) return Promise.resolve(true);
  /* Máy chủ có, nhưng đăng ký đóng hoặc dự án còn bắt xác nhận email (mà
     gói free không gửi được thư ra ngoài nhóm) thì màn đăng nhập là một
     ngõ cụt — nhánh "lưu vào máy này" mới là đường đi được. Auth.thamDo()
     hỏi máy chủ, app không tự chép một cờ vào mã. */
  if (!Auth.sanSangMatKhau()) {
    toast(T("Accounts are off in this build — it saved to this phone instead"));
    return Promise.resolve(false);
  }
  return new Promise((resolve) => {
    closeSheet();
    Welcome.open({
      host: $("#v-welcome"),
      step: Welcome.ACCOUNT_STEP,
      onDone: async () => {
        if (Auth.signedIn()) {
          const em = Auth.profile()?.email || "";
          await Cloud.ensureProfile((em.split("@")[0] || "Traveller").slice(0, 32))
            .catch(() => { /* hồ sơ tạo sau cũng được, đừng chặn hành động */ });
        }
        resolve(Auth.signedIn());
      },
    });
  });
}

/* ── luồng bàn luận dưới bài ─────────────────────────────────
   Bài trên thẻ quán được nạp riêng (paintPlaceCommunity), không nằm trong
   feed của community.js — nên giữ chúng ở đây để openThread() tìm ra. */
const THREAD_EXTRA = [];

async function openThread(id) {
  const post = Community.findPost(id, THREAD_EXTRA);
  if (!post) return toast(T("That post is no longer here"));
  openSheet(`<h3>${esc(T("Discussion"))}</h3><p class="src">Loading…</p>`);
  const t = await Community.loadThread(post);
  openSheet(Community.threadHtml(post, t));
}

async function sendComment(postId) {
  const body = $("#ccBody")?.value?.trim() || "";
  const err = $("#ccErr");
  const bao = (m) => { if (err) { err.hidden = false; err.textContent = m; } };
  if (body.length < 2) return bao("Write a little more before posting.");
  if (body.length > 500) return bao("Keep it under 500 characters.");
  const post = Community.findPost(postId, THREAD_EXTRA);
  if (!post || post.seed) return;
  if (post.local) {
    await Local.saveComment(post.id, body);
  } else {
    /* Hỏi đăng nhập ĐÚNG lúc cần, sau khi đã gõ xong — cùng lẽ với đăng bài.
       needAuth() đóng sheet để mở màn tài khoản, nên giữ lời vừa gõ lại và
       mở lại luồng sau khi đăng nhập, không bắt người ta gõ lại từ đầu. */
    if (!(await needAuth())) return;
    busy(true, "Posting…");
    try {
      await Cloud.createComment(post.id, body);
    } catch (e) {
      busy(false);
      if (e.status === 403 && e.code === "42501") return toast(T("You've commented 20 times this hour. Try again later."));
      return toast(T("Could not post that comment — please try again."));
    }
    busy(false);
  }
  post.commentCount = (Number(post.commentCount) || 0) + 1;
  toast(T("Comment posted"));
  await openThread(post.id);
  if (S.tab === "community") Community.refresh();
}

async function deleteComment(id, local) {
  try {
    if (local) await Local.removeComment(id);
    else await Cloud.deleteComment(id);
  } catch { return toast(T("Could not delete that comment")); }
  const postId = $("[data-cact='csend']")?.dataset.post;
  toast(T("Comment deleted"));
  if (postId) {
    const post = Community.findPost(postId, THREAD_EXTRA);
    if (post) post.commentCount = Math.max(0, (Number(post.commentCount) || 1) - 1);
    await openThread(postId);
  }
  if (S.tab === "community") Community.refresh();
}

async function reportComment(id) {
  if (!(await needAuth())) return;
  openSheet(`
    <h3>${esc(T("Report this comment"))}</h3>
    <p class="src">${esc(T("Reports are private. Three reports from different people hide a comment."))}</p>
    ${REASONS.map(([v, label]) =>
      `<button class="row" data-ccid="${esc(id)}" data-ccreason="${esc(v)}">
        <span><span class="nm">${esc(label)}</span></span></button>`).join("")}
    <button class="btn sec" data-act="close">${esc(T("Cancel"))}</button>`);
}

async function sendCommentReport(id, reason) {
  closeSheet();
  try {
    await Cloud.reportComment(id, reason);
    toast(T("Reported — thank you"));
  } catch (e) {
    toast(e.status === 409 ? "You already reported this comment" : "Could not send the report");
  }
}

function openComposer(placeId = "", mapAt = null, initialMood = "") {
  CF_FILES = [];                                // soạn bài mới: chưa có ảnh nào
  const cho = S.places.filter((p) => p.zone === S.zone || p.id === placeId);
  openSheet(Community.composer({
    // Hàng trăm quán thật mỗi vùng: chỉ liệt kê vùng đang mở (và quán đang chọn).
    places: cho,
    dishes: S.dishes,
    events: S.events || [],
    friends: Social.listFriends(),
    place: placeId,
    initialMood,
  }));
  const shBody = $("#sheet");
  const cfBody = $("#cfBody"), cfCnt = $("#cfCount");
  if (cfBody && cfCnt) {
    cfBody.addEventListener("input", () => {
      cfCnt.textContent = `${cfBody.value.length}/600`;
    });
  }
  if (shBody) {
    shBody.addEventListener("click", (ev) => {
      const mBtn = ev.target.closest("[data-cfmood]");
      if (mBtn) {
        const inp = $("#cfMood");
        const val = mBtn.dataset.cfmood || "";
        const next = inp?.value === val ? "" : val;
        if (inp) inp.value = next;
        shBody.querySelectorAll("[data-cfmood]").forEach((x) => x.classList.toggle("on", x.dataset.cfmood === next));
        return;
      }
      const htBtn = ev.target.closest("[data-cfht]");
      if (htBtn && cfBody) {
        const tag = htBtn.dataset.cfht || "";
        const cur = cfBody.value.trim();
        cfBody.value = (cur ? `${cur} ${tag}` : tag).slice(0, 600);
        if (cfCnt) cfCnt.textContent = `${cfBody.value.length}/600`;
        return;
      }
      const sBtn = ev.target.closest("[data-cfstar]");
      if (sBtn) {
        const n = Number(sBtn.dataset.cfstar || 0);
        const sel = $("#cfStars");
        if (sel) sel.value = String(n);
        shBody.querySelectorAll("[data-cfstar]").forEach((x) => x.classList.toggle("on", Number(x.dataset.cfstar) <= n));
        return;
      }
      const fBtn = ev.target.closest("[data-cfflt]");
      if (fBtn) {
        const f = fBtn.dataset.cfflt || "none";
        const inp = $("#cfFilter");
        if (inp) inp.value = f;
        shBody.querySelectorAll("[data-cfflt]").forEach((x) => x.classList.toggle("on", x.dataset.cfflt === f));
        shBody.querySelectorAll("#cfPreview img").forEach((im) => im.setAttribute("data-filter", f));
        return;
      }
      const tBtn = ev.target.closest("[data-cftag]");
      if (tBtn) {
        const inp = $("#cfTagged");
        const cur = (inp?.value || "").split("|").filter(Boolean);
        const nm = tBtn.dataset.cftag;
        const idx = cur.indexOf(nm);
        if (idx >= 0) cur.splice(idx, 1); else cur.push(nm);
        if (inp) inp.value = cur.join("|");
        tBtn.classList.toggle("on", idx < 0);
      }
    });
  }
  /* Ô tìm quán: lọc lại danh sách theo tên và địa chỉ mỗi lần gõ. Giữ quán
     đang chọn trong danh sách để gõ tiếp không làm mất lựa chọn đã có. */
  const q = $("#cfPlaceQ");
  if (q) q.oninput = () => {
    const sel = $("#cfPlace");
    const cu = sel?.value || "";
    sel.innerHTML = Community.placeOptions(cho, q.value, cu);
    if (!cu && q.value.trim() && sel.options.length === 2) {
      sel.selectedIndex = 1;                    // một kết quả thì chọn luôn
      sel.onchange?.();
    }
  };
  /* composer() chỉ dựng #cfDish MỘT LẦN lúc mở, theo đúng placeId truyền vào lúc
     đó. Đường vào từ tab Community luôn mở với placeId="", nên nếu không nghe
     sự kiện đổi Place thì #cfDish đứng yên ở "—" mãi mãi — đúng cái làm mất hẳn
     đường ghi giá theo món cho bất kỳ ai không mở form từ thẻ quán. */
  const sel = $("#cfPlace");
  if (sel) sel.onchange = () => {
    $("#cfDish").innerHTML = Community.dishOptionsFor(sel.value, { places: S.places, dishes: S.dishes });
  };

  /* Chọn ảnh xong thì chỉ ra các quán quanh nơi chụp trên một bản đồ nhỏ.
     Toạ độ lấy từ EXIF của ảnh; ảnh không có thì dùng vị trí máy nếu có.
     Chạm một quán để chọn nó làm Place. Mọi thứ tính trên máy. */
  S.cfGeo = Array.isArray(mapAt) && mapAt.length === 2 ? mapAt : null;
  const ph = $("#cfPhoto"), near = $("#cfNear");
  /* Ô "Show where I took this": bật thì xin vị trí máy NẾU ảnh không có toạ độ.
     Bị từ chối thì tự bỏ tick và nói rõ — không giữ một ô đã tick mà không có gì sau nó. */
  const loc = $("#cfLoc");
  if (S.cfGeo) {
    if (loc) loc.checked = true;
    if (near) near.innerHTML = Community.photoNearHtml(quanGanToaDo(S.places, S.cfGeo), "device", fmtDistance, project, S.cfGeo);
  }
  if (loc) loc.onchange = () => {
    /* Ảnh có toạ độ riêng thì dùng nó. Không có thì LUÔN xin vị trí mới: S.me có thể
       là vị trí của lần xin trước, ở một thành phố khác — người đang đi du lịch. */
    if (!loc.checked || S.cfGeo) return;
    if (!navigator.geolocation) { loc.checked = false; return toast(T("Location not available on this device")); }
    navigator.geolocation.getCurrentPosition(
      (pos) => { S.me = [pos.coords.latitude, pos.coords.longitude]; },
      () => { loc.checked = false; toast(T("Location not available on this device")); },
      { enableHighAccuracy: false, maximumAge: 60_000, timeout: 15_000 },
    );
  };
  if (ph && near) {
    ph.onchange = async () => {
      await nhoAnhChon(ph);
      veAnhChon();
      const f = CF_FILES[0];
      if (!f) { near.innerHTML = ""; S.cfGeo = null; return; }
      let origin = await readExifGps(f), nguon = origin ? "photo" : null;
      S.cfGeo = origin || null;
      if (!origin && S.me) { origin = S.me; nguon = "device"; }
      if (CF_FILES[0] !== f) return;             // người dùng đã chọn ảnh khác trong lúc chờ
      near.innerHTML = Community.photoNearHtml(quanGanToaDo(S.places, origin), nguon, fmtDistance, project, origin);
    };
    near.onclick = (e) => {
      const el = e.target.closest("[data-cnear]");
      if (!el) return;
      const s = $("#cfPlace"), id = el.dataset.cnear;
      if (![...s.options].some((o) => o.value === id)) {
        const p = S.places.find((x) => x.id === id);
        if (!p) return;
        s.insertAdjacentHTML("beforeend", `<option value="${esc(id)}">${esc(p.name)}</option>`);
      }
      s.value = id;
      s.onchange?.();
      toast("Place chosen");
    };
  }
}

/* Xem trước ảnh THẬT đã chọn (thay cho tên tệp): mỗi ảnh một ô, và nút bỏ hết.
   Object URL được thu hồi mỗi lần vẽ lại để không rò bộ nhớ. */
/* Ảnh đang soạn. Tệp chọn từ thư viện trên điện thoại có thể mất quyền đọc khi
   trang làm mới hoặc đổi tab — lúc đó nén ảnh báo "không đọc được". Nên chép ảnh
   vào bộ nhớ ngay khi chọn, và mọi chỗ đọc ảnh dùng bản chép này. */
let CF_FILES = [];
async function nhoAnhChon(ph) {
  const goc = [...(ph.files || [])];
  try {
    CF_FILES = await Promise.all(goc.map(async (f) =>
      new File([await f.arrayBuffer()], f.name, { type: f.type || "image/jpeg" })));
  } catch {
    CF_FILES = goc;                       // không chép được thì dùng tệp gốc
  }
}

function veAnhChon() {
  const box = $("#cfPreview"), ph = $("#cfPhoto"), fltRow = $("#cfFilterRow");
  if (!box || !ph) return;
  for (const u of (box._urls || [])) URL.revokeObjectURL(u);
  const fs = CF_FILES;
  const boCuc = $("#cfLayout")?.value || "grid";           // giữ bố cục đã chọn khi thêm/bớt ảnh
  const flt = $("#cfFilter")?.value || "none";
  box._urls = fs.map((f) => URL.createObjectURL(f));
  box.hidden = !fs.length;
  if (fltRow) fltRow.hidden = !fs.length;
  box.innerHTML = fs.length
    ? `<div class="cpv-grid${fs.length === 1 ? " one" : ""}">${box._urls.map((u) => `<img src="${u}" data-filter="${esc(flt)}" alt="">`).join("")}</div>
       <p class="cpv-bar"><span>${fs.length} photo${fs.length > 1 ? "s" : ""}, one post</span>
       <button type="button" class="btn sec" id="cfPvClear">Remove photos</button></p>
       ${fs.length > 1 ? `<label class="fld cpv-lay"><span>Layout</span>
         <select id="cfLayout">
           <option value="grid"${boCuc === "grid" ? " selected" : ""}>Grid</option>
           <option value="feature"${boCuc === "feature" ? " selected" : ""}>One big, rest small</option>
           <option value="row"${boCuc === "row" ? " selected" : ""}>Swipe row</option>
           <option value="stack"${boCuc === "stack" ? " selected" : ""}>Stacked</option>
         </select></label>` : ""}`
    : "";
  const b = $("#cfPvClear");
  if (b) b.onclick = () => { ph.value = ""; ph.dispatchEvent(new Event("change")); };
}

function readDraft() {
  const num = (id) => { const v = $(id)?.value?.trim(); return v ? Number(v) : null; };
  const evSel = $("#cfEvent");
  const eventId = evSel?.value || "";
  const eventName = eventId ? (evSel.options[evSel.selectedIndex]?.textContent || "").trim() : "";
  return {
    placeId: $("#cfPlace")?.value || "",
    zone: S.zone,
    dishId: $("#cfDish")?.value || null,
    paidVnd: num("#cfPaid"),
    stars: num("#cfStars"),
    worthReturn: $("#cfReturn")?.checked || null,
    body: $("#cfBody")?.value?.trim() || null,
    photo: CF_FILES[0] || null,
    photos: [...CF_FILES],
    layout: $("#cfLayout")?.value || "grid",
    filter: $("#cfFilter")?.value || "none",
    mood: $("#cfMood")?.value || "",
    audience: $("#cfAudience")?.value || "public",
    eventId,
    eventName,
    taggedFriends: ($("#cfTagged")?.value || "").split("|").filter(Boolean),
    coords: null,
    category: $("#cfCat")?.value || null,
    recommend: !!$("#cfRcm")?.checked,
    ...viTriBai(),
  };
}

/* VỊ TRÍ TRÊN BẢN ĐỒ ẢNH — chỉ khi người dùng tick ô "Show where I took this".
   Ưu tiên toạ độ trong chính ảnh (S.cfGeo, đặt khi chọn ảnh), rồi tới vị trí máy.
   Luôn làm tròn vào lưới ~33 m TRƯỚC khi vào bài; không tick thì không có gì
   được ghi lại và ghim rơi về toạ độ quán. */
function viTriBai() {
  if (!$("#cfLoc")?.checked) return { lat: null, lng: null, locWanted: false };
  const c = lamTronToaDo(S.cfGeo || S.me);
  return { lat: c ? c[0] : null, lng: c ? c[1] : null, locWanted: true };
}

/* Kiểm duyệt trước khi đăng: lớp luật (offline) rồi AI đọc chữ + ảnh. Trả về
   câu nói với người dùng khi bài bị giữ, hoặc null khi được đi tiếp.
   - "chan" thì dừng hẳn; "cho" dừng MỘT lần: bấm Post lại với đúng nội dung
     đó là người dùng xác nhận và bài đi tiếp (AI có thể đoán sai).
   - AI không trả lời được (mạng, hạn mức, chưa bật) thì chỉ còn lớp luật. */
async function kiemDuyetBai(draft, c = null) {
  const luat = luatBaiDang(draft);
  let ai = null;
  if (!luat.length || draft.photo) {
    try {
      let image = null;
      if (draft.photo) {
        // c = ảnh đã nén sẵn từ submitPost (không nén lại); thiếu thì nén ở đây.
        const blob = c ? c.blob : (await compress(draft.photo)).blob;
        const url = await new Promise((ok, no) => {
          const r = new FileReader();
          r.onload = () => ok(String(r.result)); r.onerror = no; r.readAsDataURL(blob);
        });
        if (url.length <= 700_000) image = url;
      }
      if (draft.body || image) {
        const r = await fetch(diemKiemDuyet(), {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ body: draft.body || "", image }),
          signal: AbortSignal.timeout(8000),
        });
        if (r.ok) ai = await r.json();
      }
    } catch { ai = null; }
  }
  const q = quyetDinh(luat, ai && ["ok", "cho", "chan"].includes(ai.verdict)
    ? { verdict: ai.verdict, reasons: Array.isArray(ai.reasons) ? ai.reasons : [] } : null);
  return q.status === "ok" ? [] : q.reasons;
}

async function submitPost() {
  const draft = readDraft();
  const v = validatePost(draft);
  if (!v.ok) { const e = $("#cfErr"); e.hidden = false; e.textContent = v.errors.join(" · "); return; }
  if (draft.locWanted && draft.lat == null) {
    const e = $("#cfErr"); e.hidden = false;
    e.textContent = "No location is available for this post. Allow location access, or turn off “Show where I took this”.";
    return;
  }
  if ((draft.photos || []).length > 1) return dangNhieuAnh(draft, draft.photos);
  /* Kiểm duyệt KHÔNG chặn bài: bài đi lên ngay, còn lý do do lớp luật/AI tìm
     ra được ghi kèm (cột posts.review) để người duyệt xem lại sau. */
  /* Chưa có máy chủ hoặc người dùng chọn "Chỉ mình tôi" thì lưu thẳng xuống máy. */
  if (!Cloud.ready() || draft.audience === "only_me") {
    const review = await kiemDuyetBai(draft).catch(() => []);
    return submitPostLocally({ ...draft, review: review.length ? review.join(",") : null });
  }

  if (!(await needAuth())) {
    const review = await kiemDuyetBai(draft).catch(() => []);
    return submitPostLocally({ ...draft, review: review.length ? review.join(",") : null });
  }

  busy(true, "Posting…");
  let draftCuoi = { ...draft, review: null };
  try {
    // Nén ảnh MỘT lần. Kiểm duyệt AI và upload ảnh chạy SONG SONG, không xếp hàng.
    let c = null;
    if (draft.photo) {
      try {
        c = await compress(draft.photo);
      } catch {
        // compress() ném ĐÚNG một lý do: trình duyệt không giải mã nổi file
        // này. Thử lại trong hàng chờ sẽ ném lại y hệt, mãi mãi — không phải
        // lỗi mạng nên không được đẩy vào hàng chờ. Nói thẳng và dừng ở đây,
        // sheet vẫn mở, draft vẫn nguyên: người dùng chọn ảnh khác rồi bấm
        // Post lại.
        toast(T("That photo could not be read"));
        return;
      }
    }
    const [review, photoPath] = await Promise.all([
      kiemDuyetBai(draft, c).catch(() => []),
      c ? Cloud.uploadPhoto(c.blob, Auth.user().id, c.hash.slice(0, 24)) : Promise.resolve(null),
    ]);
    draftCuoi = { ...draft, review: review.length ? review.join(",") : null };
    const coords = c ? c.coords : null;
    const photoHash = c ? c.hash : null;
    const place = S.places.find((p) => p.id === draft.placeId);
    const far = farFrom(place, coords || S.me);
    await Cloud.createPost({ ...draft, photo: null }, { photoPath, photoHash, far, review: draftCuoi.review });
    closeSheet();
    toast(T("Posted — thank you"));
    renderCommunity();
    loadHoSo();                          // số bài, ảnh, quán và khung mở khoá cập nhật ngay
  } catch (e) {
    // Vượt rate limit là lỗi RLS, không phải lỗi mạng — nói đúng chuyện. Khớp
    // CẢ status lẫn code Postgres, không chỉ status: uploadPhoto giờ cũng gắn
    // .status (xem cloud.js), và một lỗi 403 từ Storage không liên quan gì tới
    // giới hạn đăng bài — gộp chung sẽ báo sai lý do.
    if (e.status === 403 && e.code === "42501") {
      // Máy chủ từ chối bài (chính sách RLS). Nói đúng lý do máy chủ trả về,
      // không đoán là giới hạn giờ nữa.
      toast(`Could not post: ${e.message || "not allowed by the server"}`);
    } else if (e.status != null && e.status >= 400 && e.status < 500) {
      // 4xx còn lại là lỗi CỐ ĐỊNH của chính yêu cầu (Storage từ chối tệp,
      // token hỏng…) — thử lại y hệt trong hàng chờ sẽ hỏng y hệt. Nói thẳng,
      // đừng chôn nó vào hàng chờ chỉ để nó âm thầm hỏng lần nữa.
      // Kèm lý do máy chủ trả về, để biết đúng chỗ hỏng thay vì đoán.
      toast(`${T("Could not post that — please try again.")} (${e.message || e.status})`);
    } else {
      // Còn lại mới thật sự là "có thể tự khỏi": mất mạng, hoặc máy chủ lỗi
      // tạm thời (5xx). Chỉ nhóm này đáng để hàng chờ thử lại giúp.
      await Outbox.queue({ ...draftCuoi });
      toast(T("No connection — saved to send later"));
      closeSheet();
      renderCommunity();
    }
  } finally { busy(false); }
}

/* Nhiều ảnh trong MỘT lần đăng: mỗi ảnh thành một bài riêng, dùng chung chữ,
   quán, món và giá. Đi tuần tự để không dồn cùng lúc; một ảnh lỗi thì bỏ qua
   ảnh đó, còn lại vẫn đăng. Chạm giới hạn 5 bài/giờ thì dừng và báo đã đăng
   được bao nhiêu. Không có máy chủ thì lưu từng ảnh xuống máy. */
async function dangNhieuAnh(draft, fotos) {
  if (!Cloud.ready()) {
    const blobs = [];
    for (const f of fotos.slice(0, 6)) {
      try { blobs.push(await compress(f)); } catch {}
    }
    const place = S.places.find((p) => p.id === draft.placeId);
    const far = farFrom(place, blobs[0]?.coords || S.me);
    await Local.savePost({
      ...draft, zone: S.zone, photo: null, photos: null, review: null,
      extraPhotos: blobs.slice(1).map((x) => x.blob),
    }, { photo: blobs[0]?.blob || null, far });
    History.add("post", { id: draft.placeId, label: draft.placeId, local: 1, zone: S.zone }).then(scheduleSync);
    S.notes = null;
    closeSheet();
    toast(T("Saved to this phone"));
    renderCommunity();
    return;
  }
  if (!(await needAuth())) return;
  busy(true, "Posting…");
  try {
    // Nén mọi ảnh, rồi tải lên song song; kiểm duyệt dùng ảnh đầu. Tất cả thành MỘT bài.
    const anh = [];
    for (let i = 0; i < fotos.length; i++) {
      try { anh.push(await compress(fotos[i])); }
      catch { toast(`Photo ${i + 1} could not be read — left out`); }
    }
    if (!anh.length) return;
    const [review, ...paths] = await Promise.all([
      kiemDuyetBai({ ...draft, photo: fotos[0] }, anh[0]).catch(() => []),
      ...anh.map((c) => Cloud.uploadPhoto(c.blob, Auth.user().id, c.hash.slice(0, 24))),
    ]);
    const place = S.places.find((p) => p.id === draft.placeId);
    const far = farFrom(place, anh[0].coords || S.me);
    await Cloud.createPost({ ...draft, photo: null, photos: null }, {
      photoPath: paths[0], photoPaths: paths, layout: draft.layout,
      photoHash: anh[0].hash, far, review: review.length ? review.join(",") : null,
    });
    closeSheet();
    toast(`Posted ${paths.length} photos — thank you`);
    renderCommunity();
    loadHoSo();
  } catch (e) {
    // Giữ nguyên form để người dùng sửa và bấm lại; không đưa nhiều ảnh vào hàng chờ.
    toast(`Could not post: ${e.message || e.status || "try again"}`);
  } finally { busy(false); }
}

/* Đường đi khi không có máy chủ: nén ảnh, xoá EXIF, ghi xuống IndexedDB.
   Dùng LẠI đúng compress() của đường đi lên máy chủ — cùng một lời hứa về
   quyền riêng tư phải đúng ở cả hai nhánh, và một bản nén thứ hai viết
   riêng cho nhánh này là chỗ để hai lời hứa trôi khỏi nhau. */
async function submitPostLocally(draft) {
  busy(true, "Saving…");
  try {
    let blob = null, coords = null;
    if (draft.photo) {
      try {
        const c = await compress(draft.photo);
        blob = c.blob; coords = c.coords;
      } catch {
        toast(T("That photo could not be read"));
        return;
      }
    }
    const place = S.places.find((p) => p.id === draft.placeId);
    const far = farFrom(place, coords || S.me);
    await Local.savePost({ ...draft, zone: S.zone, photo: null }, { photo: blob, far });
    History.add("post", { id: draft.placeId, label: draft.placeId, local: 1, zone: S.zone })
      .then(scheduleSync);
    // Ô "Notes shared" ở tab You đọc từ bộ đếm nhớ trong S. Không xoá ở đây
    // thì viết bài xong mở tab You vẫn thấy con số cũ cho tới lần tải lại.
    S.notes = null;
    closeSheet();
    toast(T("Saved to this phone"));
    renderCommunity();
  } catch (e) {
    // IndexedDB đầy hoặc bị chặn (chế độ riêng tư). Nói ra chứ đừng im lặng
    // — người dùng phải biết bài vừa gõ không được giữ lại.
    toast(e?.name === "QuotaExceededError"
      ? "This phone is out of storage for photos"
      : "Could not save that on this device");
  } finally { busy(false); }
}

async function flushOutbox() {
  busy(true, "Sending…");
  const r = await Outbox.flush(async (d) => {
    let photoPath = null, photoHash = null, coords = null;
    if (d.photo) {
      const c = await compress(d.photo);
      coords = c.coords; photoHash = c.hash;
      photoPath = await Cloud.uploadPhoto(c.blob, Auth.user().id, c.hash.slice(0, 24));
    }
    const place = S.places.find((p) => p.id === d.placeId);
    await Cloud.createPost({ ...d, photo: null },
      { photoPath, photoHash, far: farFrom(place, coords || S.me) });
  }, { force: true });
  busy(false);
  toast(r.sent ? `Sent ${r.sent}` : "Still no connection");
  renderCommunity();
}
function go(tab) {
  // Thẻ kết quả và viền cảnh báo nằm ở cấp #app nên chúng KHÔNG tự biến mất
  // khi đổi tab nữa. Trước đây chúng nằm trong #v-scan và được `hidden` che hộ;
  // sau khi tách ra, một cảnh báo đỏ từ lần quét trước còn treo trên tab Eat.
  closeSheet();
  // Bản đồ xem trước giữ một ResizeObserver; rời tab mà không gỡ thì mỗi lần
  // quay lại lại chồng thêm một cái nữa và khung vẽ lại nhiều lần mỗi frame.
  if (tab !== "map") { S.exMap?.destroy(); S.exMap = null; }
  // Reels và Tin là lớp phủ ở cấp #app: rời tab Community thì phải gỡ.
  if (tab !== "community") Community.leave();
  const prev = S.tab;
  S.tab = tab;
  for (const t of ["scan", "eat", "map", "journal", "community", "me"]) $("#v-" + t).hidden = t !== tab;
  // Chuyển tab: đặt lại cuộn đầu trang ngay, trượt theo chiều thứ tự tab mà không ép layout reflow.
  if (prev && prev !== tab) {
    const order = ["scan", "eat", "map", "journal", "community", "me"];
    const v = $("#v-" + tab);
    v.scrollTop = 0;
    window.scrollTo(0, 0);
    v.style.setProperty("--dir", order.indexOf(tab) > order.indexOf(prev) ? 1 : -1);
    v.classList.remove("tr-in", "tr-cards");
    requestAnimationFrame(() => {
      v.classList.add("tr-in");
    });
    const xong = (e) => { if (e.target === v) { v.classList.remove("tr-in"); v.removeEventListener("animationend", xong); } };
    v.addEventListener("animationend", xong);
  }
  renderTabs();
  TroLy.syncTab(tab);
  if (tab === "scan") {
    startCam();                            // không await: xin quyền có thể treo
    /* Nạp trước máy đọc chữ. Người dùng báo "ấn chụp xong chờ lâu" — cái
       chậm không phải camera mà là Tesseract: lần quét đầu phải kéo ~5MB
       traineddata tiếng Việt về. Kéo ngay lúc MỞ tab thì nó tải trong lúc
       người ta còn đang ngắm thực đơn, tới khi bấm là sẵn sàng.
       Không await và nuốt lỗi: đây là tối ưu, hỏng thì đường quét cũ vẫn
       tự nạp như trước. */
    if (!S.worker && !S._ocrWarm) {
      S._ocrWarm = true;
      warmOCR().catch(() => { S._ocrWarm = false; });
    }
  }
  if (tab === "eat" && S._rk.eat !== eatSig("")) renderEat();
  if (tab === "map") {
    if (S._rk.map !== mapSig()) renderMap();
    else if (!S.exMap) mountPreviewMap();
  }
  if (tab === "journal") renderJournal();
  if (tab === "community") renderCommunity();
  if (tab === "me" && S._rk.me !== meSig()) renderMe();
}

/* ── sự kiện ──────────────────────────────────────────────── */
/* Enter = lưu. Gắn ở cấp document vì surveyui.js dựng lại toàn bộ DOM của
   nó sau mỗi lần lưu — một listener gắn vào chính ô nhập sẽ chết ngay lần
   vẽ lại đầu tiên, và người dùng gõ giá thứ hai xong bấm Enter thì không
   có gì xảy ra. */
document.addEventListener("keydown", (ev) => { SurveyUI.handleKey(ev); });
/* Phím tắt cho máy tính: 1–5 đổi tab, Esc đóng thẻ chi tiết. Bỏ qua khi đang gõ chữ. */
document.addEventListener("keydown", (ev) => {
  if (ev.ctrlKey || ev.metaKey || ev.altKey || !matchMedia("(min-width:1100px)").matches) return;
  const el = ev.target;
  if (el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable)) return;
  if (ev.key === "Escape") { $("#sheet.open .sheetx")?.click(); return; }
  const k = ev.key >= "1" && ev.key <= "5" ? TABS[Number(ev.key) - 1] : null;
  if (k && $("#v-welcome").hidden && !$("#sheet")?.classList.contains("open")) go(k.id);
});

/* Ô chọn tệp nằm trong tấm sheet, mà sheet bị dựng lại bằng innerHTML
   sau mỗi lần mở — một listener gắn thẳng vào ô sẽ chết ở lần mở thứ
   hai. Nên nghe ở cấp document, đúng lối của mọi sự kiện khác trong tệp
   này. */
document.addEventListener("change", (ev) => {
  if (ev.target?.id === "avatarFile") return doiAnhDaiDien(ev.target.files?.[0], ev.target);
  // mFile (trong sheet) và scanFile (màn Quét) dùng chung một đường đọc ảnh.
  if (ev.target?.id !== "mFile" && ev.target?.id !== "scanFile") return;
  const f = ev.target.files?.[0];
  ev.target.value = "";        // chọn lại đúng tấm ảnh vừa chọn vẫn phải chạy
  quetTepAnh(f);
});

document.addEventListener("click", async (ev) => {
  const el = (s) => ev.target.closest(s);

  // Màn mở đầu phủ toàn màn hình: nó phải được hỏi TRƯỚC mọi định tuyến
  // khác, không thì một cú chạm xuyên qua nó rơi vào tab đang nằm dưới.
  if (await Welcome.handleClick(ev.target)) return;
  /* Màn khảo sát phủ toàn màn hình như hai màn bản đồ, nên nó phải được
     hỏi TRƯỚC mọi định tuyến theo tab: lúc nó đang mở, S.tab vẫn là "me",
     và mọi nhánh phụ thuộc tab sẽ im lặng nuốt cú chạm. */
  if (await SurveyUI.handleClick(ev.target)) return;

  /* LUỒNG BÀN LUẬN mở được từ HAI chỗ — feed Community và thẻ quán (tab
     `map`) — và bản thân luồng nằm trong sheet cấp #app. Nên các nút của nó
     được bắt TRƯỚC mọi định tuyến theo tab, giống form đăng bài bên dưới. */
  const th = el("[data-cthread]");
  if (th) return openThread(th.dataset.cthread);
  const ccd = el("[data-ccdel]");
  if (ccd) return deleteComment(ccd.dataset.ccdel, ccd.dataset.local === "1");
  const ccr = el("[data-ccreport]");
  if (ccr) return reportComment(ccr.dataset.ccreport);
  const ccrr = el("[data-ccreason]");
  if (ccrr) return sendCommentReport(ccrr.dataset.ccid, ccrr.dataset.ccreason);

  // Phần tử của feed đi qua community.js…
  if (S.tab === "community" && Community.handleClick(ev.target)) return;
  // …còn nút của form đăng bài thì KHÔNG phụ thuộc tab nào đang mở, vì form
  // mở được cả từ thẻ quán khi tab đang là `map`.
  const ca = el("[data-cact]");
  if (ca) {
    if (ca.dataset.cact === "flush") return flushOutbox();
    if (ca.dataset.cact === "submit") return submitPost();
    if (ca.dataset.cact === "csend") return sendComment(ca.dataset.post);
    if (ca.dataset.cact === "storynew" || ca.dataset.cact === "reelnew") {
      if (ca.closest("#sheet")) closeSheet();
      if (Community.handleClick(ca)) return;
    }
    if (ca.dataset.cact === "compose-checkin") return openComposer(ca.dataset.place || "", null, "📍 Check-in");
    return openComposer(ca.dataset.place || "");
  }

  const aiRes = el("[data-ai-research]");
  if (aiRes) {
    const q = aiRes.dataset.aiResearch || "";
    const z = aiRes.dataset.aiZone || S.zone;
    closeSheet();
    TroLy.research(q, { zone: z });
    return;
  }

  if (el("#scanBtn")) {
    if (S.tab !== "scan") return go("scan");
    return doScan();
  }
  const tb = el("[data-tab]"); if (tb) return go(tb.dataset.tab);

  const md = el(".mode");
  if (md) { setMode(md.dataset.mode); closeSheet(); return; }

  if (el("[data-act='close']")) return closeSheet();

  // Kiểm trước [data-place]: nút này mang cả hai thuộc tính, nên phải chặn
  // ở đây trước khi rơi xuống nhánh mở lại thẻ quán.
  const rv = el("[data-act='review']");
  if (rv) { closeSheet(); return openComposer(rv.dataset.place); }

  /* Cùng lý do với nhánh trên, và tôi đã mắc đúng cái bẫy này: nút mở
     bảng khai mang CẢ data-act lẫn data-place, nên nếu để nó rơi xuống
     nhánh [data-place] phía dưới thì chạm vào chỉ mở lại thẻ quán đang
     mở — không lỗi nào hiện ra, chỉ là không có gì xảy ra. */
  const hc = el("[data-act='hcOpen']");
  if (hc) { closeSheet(); return openHoChieu(hc.dataset.place); }

  const sy = el("[data-say]"); if (sy) return say(sy.dataset.say);

  /* Kiểm TRƯỚC [data-dish]: nút "Show this to the seller" trong thẻ món
     mang data-showdish, và nếu nhánh [data-dish] phía dưới bắt được nó
     trước thì chạm vào chỉ mở lại đúng cái thẻ đang mở. */
  const shw = el("[data-act='show']");
  if (shw) return openShow(shw.dataset.showdish || null);
  if (el("[data-act='allergyShow']")) return openShowAllergy();

  /* Đếm tiền thối. Mọi nhánh đều đọc ô hoá đơn về state trước khi vẽ
     lại — người dùng thường gõ số hoá đơn rồi chạm thẳng vào mệnh giá mà
     không rời ô, và bỏ qua bước này sẽ tính bằng con số của lần trước. */
  const cn = el("[data-chnote]");
  if (cn) {
    const [which, val] = cn.dataset.chnote.split(":");
    syncChangeBill();
    S.chg[which].push(Number(val));
    return renderChange();
  }
  const cd = el("[data-chdrop]");
  if (cd) {
    /* Chạm vào một mệnh giá đã cộng thì BỚT MỘT TỜ, không xoá cả cụm:
       cách sửa một lần chạm thừa là bỏ đúng lần chạm ấy ra. */
    const [which, val] = cd.dataset.chdrop.split(":");
    const i = S.chg[which].lastIndexOf(Number(val));
    if (i >= 0) S.chg[which].splice(i, 1);
    syncChangeBill();
    return renderChange();
  }
  if (el("[data-act='surveyApply']")) return applyLocalPrices();
  if (el("[data-act='localDrop']")) return dropLocalPrices();
  if (el("[data-act='pcOpen']")) { closeSheet(); return openPostcard(); }
  if (el("[data-act='cdOpen']")) return ChuyenDi.open(cdCtx());
  if (el("[data-act='planOpen']")) return KeHoach.open(khCtx(), () => ChuyenDi.open(cdCtx()));
  if (el("[data-act='tripOpen']")) { closeSheet(); return openTrip(); }
  if (el("[data-act='tripSave']")) return saveTrip();
  if (el("[data-act='pcSave']")) return savePostcard();
  if (el("[data-act='taxStart']")) return taxStart(S.taxRows || []);
  if (el("[data-act='taxSwap']")) { S.tax.swapped = !S.tax.swapped; return renderTax(); }
  if (el("[data-act='emPhrases']")) {
    return openShow(null, { extraPhrases: EMERGENCY_PHRASES, pickId: "em-hosp", flip: true });
  }
  if (el("[data-act='preflightOpen']")) return openPreflight();
  if (el("[data-act='bargainOpen']")) return openBargainSheet();
  const bgShow = el("[data-act='bargainShow']");
  if (bgShow) {
    const offer = Number(bgShow.dataset.offer) || 0;
    const qty = Number(bgShow.dataset.qty) || 1;
    const phrases = Bargain.bargainPhrases(offer, qty);
    return openShow(null, { extraPhrases: phrases, pickId: phrases[0]?.id || "bargain-soft", flip: true });
  }
  if (el("[data-act='passportShare']")) {
    const stamps = Passport.mergeStampsFromHistory(S.history || []);
    const nm = (Auth.profile()?.name || Local.name() || "Traveller").trim();
    return Passport.shareOrDownloadPassportCard({ name: nm, stamps })
      .then((res) => { if (res === "downloaded") toast(T("Passport card saved")); })
      .catch(() => toast(T("Could not share right now")));
  }
  if (el("[data-act='packArea']")) {
    const valEl = $("#packAreaVal");
    if (valEl) valEl.textContent = "…";
    return Bargain.downloadAreaPack(S.zone, { prices: S.prices, dishes: S.dishes }, ({ done, total }) => {
      if (valEl) valEl.textContent = `${done}/${total}`;
    }).then((meta) => {
      if (valEl) valEl.textContent = T("Saved");
      toast(`${T("Area saved offline")} (${meta.count})`);
      if (S.tab === "me") renderMe();
    }).catch(() => toast(T("Could not save offline right now")));
  }
  if (el("[data-act='pwaDismiss']")) {
    Bargain.dismissInstall();
    $("#installBar")?.remove();
    return;
  }
  if (el("[data-act='pwaInstall']")) {
    return Bargain.triggerInstall().then((res) => {
      if (res === "ios") {
        openSheet(`<h3>${esc(T("Install Nón Lá"))}</h3>
          <p class="src">${esc(T("Tap Safari Share, then choose Add to Home Screen to use Nón Lá offline."))}</p>
          <button class="btn pri" data-act="close">${esc(T("Close"))}</button>`);
      } else if (res === "accepted") {
        $("#installBar")?.remove();
      } else if (res === "unavailable") {
        toast(T("Open your browser menu to install Nón Lá"));
      }
    });
  }
  const pfBtn = el("[data-pf-toggle]");
  if (pfBtn) {
    const pfId = pfBtn.dataset.pfToggle;
    toggleChecklistItem(pfId);
    openPreflight();
    if (S.tab === "me") renderMe();
    document.querySelector(`[data-pf-toggle="${CSS.escape(pfId)}"]`)?.focus();
    return;
  }
  if (el("[data-act='chOpen']")) {
    const total = (S.billRows || S.session).reduce((a, r) => a + r.price, 0);
    return openChange(total);
  }
  if (el("[data-act='chScan']")) {
    syncChangeBill();
    S.chg.wantScan = true;
    closeSheet();
    go("scan");
    setMode("cash");
    toast(T("Point at the change and tap the shutter"));
    return;
  }

  const pl = el("[data-place]");
  if (pl && pl.dataset.place) return showPlace(pl.dataset.place);

  const dd = el("[data-dish]");
  if (dd && dd.dataset.dish) return showDish(dd.dataset.dish);

  /* Thẻ điểm tham quan ở khay "Worth seeing here". Chỉ số trỏ vào mảng
     landmarks của ĐÚNG vùng đang mở — đổi vùng là khay dựng lại nên chỉ
     số không bao giờ trỏ sang vùng khác. Khoảng cách để null: người dùng
     chưa bấm định vị thì không có gì để đo, và bịa một con số ở đây là
     nói dối về thứ họ sắp đi bộ tới. */
  const lmEl = el("[data-lm]");
  if (lmEl) {
    const lm = (S.maps[S.zone]?.landmarks || [])[Number(lmEl.dataset.lm)];
    if (lm) return showMark(lm, S.me ? distance(S.me, lm.at) : null);
  }

  if (el("[data-act='allPlaces']")) { S.showAll = !S.showAll; renderMap(); return; }

  // ── tab Nearby: bộ lọc và định vị ──
  const exf = el("[data-exf]");
  if (exf) {
    if (exf.dataset.exf === S.exFilter) return;
    S.exFilter = exf.dataset.exf;
    renderMap();
    return;
  }
  // ── tuyến đi bộ ──
  if (el("[data-act='openRoute']")) {
    History.add("route", { id: S.zone, label: "walking route", zone: S.zone }).then(scheduleSync);
    return openWalk();
  }
  if (el("[data-act='rtPlay']")) {
    const on = BigMap.toggleRun();
    return toast(on ? "Walking — a stop every few seconds" : "Paused");
  }
  const stp = el("[data-stop]");
  if (stp) return BigMap.setStop(Number(stp.dataset.stop));
  if (el("[data-act='rtAudio']")) return toast(T("Audio guide arrives with the community layer"));
  if (el("[data-act='rtSave']")) {
    const st = BigMap.routeState();
    if (!st) return;
    S.saved.has(st.route.id) ? S.saved.delete(st.route.id) : S.saved.add(st.route.id);
    return toast(S.saved.has(st.route.id) ? "Saved to My List" : "Removed from My List");
  }
  if (el("[data-act='rtShare']")) {
    const st = BigMap.routeState();
    if (!st) return;
    const txt = `${st.route.name} — ${st.route.stops.length} stops, ${st.route.totalMin} min\n`
      + st.route.stops.map((s, i) => `${i + 1}. ${s.name}`).join("\n");
    // Web Share API chỉ có trên một số trình duyệt; không có thì chép vào
    // clipboard. Im lặng không làm gì là cách tệ nhất.
    if (navigator.share) return navigator.share({ title: st.route.name, text: txt }).catch(() => {});
    return navigator.clipboard?.writeText(txt)
      .then(() => toast(T("Route copied")), () => toast(T("Could not share on this device")));
  }

  /* Chỉ đường tới một địa điểm. Có vị trí người dùng thì gửi cả điểm đầu,
     không thì chỉ gửi điểm đến — app bản đồ của máy tự lấy vị trí hiện tại.
     Lược đồ geo: là cách hợp lệ duy nhất để có chỉ đường thật mà không
     nhúng bản đồ bên thứ ba; máy nào không nhận thì rơi về OpenStreetMap. */
  const go2 = el("[data-goto]");
  if (go2) {
    const [la, lo] = go2.dataset.goto.split(",").map(Number);
    const name = go2.dataset.goname || "";
    const web = S.me
      ? `https://www.openstreetmap.org/directions?engine=fossgis_osrm_foot&route=${S.me[0]},${S.me[1]};${la},${lo}`
      : `https://www.openstreetmap.org/?mlat=${la}&mlon=${lo}#map=18/${la}/${lo}`;
    const a = document.createElement("a");
    a.href = `geo:${la},${lo}?q=${la},${lo}(${encodeURIComponent(name)})`;
    a.rel = "noopener";
    a.click();
    setTimeout(() => { if (!document.hidden) window.open(web, "_blank", "noopener"); }, 700);
    if (S.me) toast(`${fmtDistance(distance(S.me, [la, lo]))} away — opening directions`);
    return;
  }

  // ── bản đồ ẩm thực ──
  if (el("[data-act='foodMap']")) return openFoodMap();
  if (!$("#v-foodmap").hidden && FoodMap.tap(el)) return;

  // ── tài khoản ──
  if (el("[data-act='authCfg']")) {
    const u = $("#sbUrl")?.value, k = $("#sbKey")?.value;
    if (!Auth.configure(u, k)) return toast(T("Need a project URL and an anon key"));
    Auth.thamDo().then(renderMe);
    renderMe();
    return toast(T("Project connected"));
  }
  if (el("[data-act='authForget']")) { Auth.configure("", ""); renderMe(); return toast(T("Project disconnected")); }
  if (el("[data-act='authIn']") || el("[data-act='authUp']")) {
    const up = !!el("[data-act='authUp']");
    const em = $("#acctEmail")?.value?.trim(), pw = $("#acctPass")?.value || "";
    if (!em || pw.length < 6) return toast(T("Email and a password of 6+ characters"));
    renderMe();
    try {
      if (up) {
        const r = await Auth.signUp(em, pw, $("#acctName")?.value?.trim(), $("#acctPhone")?.value?.trim() || "");
        /* needsEmailConfirm = tài khoản đã tạo nhưng chưa dùng được, và lá
           thư xác nhận thì gói free không gửi ra ngoài nhóm dự án. Mời người
           ta đi xem hộp thư là mời họ chờ một thứ không tới. */
        toast(r.needsEmailConfirm
          ? "Account created, but this project still requires email confirmation"
          : "Account created");
      } else { await Auth.signIn(em, pw); toast(T("Signed in")); }
      /* Đăng nhập xong: KÉO VỀ trước, ĐẨY LÊN sau.
         Kéo trước để máy mới có ngay lịch sử cũ — đó là toàn bộ lý do
         người ta chịu đăng nhập. Đẩy sau để những gì họ vừa làm trên máy
         này (có thể là hàng tuần, lúc chưa có tài khoản) không bị bản
         trên máy chủ nuốt mất. */
      const got = await pullHistory().catch(() => 0);
      S.dataStats = null;
      await syncData({ quiet: false });
      if (got) toast(`${got} earlier entries restored`);
    } catch (e) { toast(e.message || "Could not sign in"); }
    renderMe();
    return;
  }
  if (el("[data-act='authSave']")) {
    try { await Auth.updateProfile({ name: $("#acctName")?.value?.trim() || "" }); toast(T("Saved")); }
    catch (e) { toast(e.message || "Could not save"); }
    renderMe();
    return;
  }
  if (el("[data-act='authOut']")) { await Auth.signOut(); renderMe(); return toast(T("Signed out")); }
  if (el("[data-act='pwChange']")) {
    const a = $("#pwNew")?.value || "", b = $("#pwNew2")?.value || "";
    if (a.length < 6) return toast(T("Use a password of 6+ characters"));
    if (a !== b) return toast(T("The two passwords do not match"));
    try { await Auth.changePassword(a); toast(T("Password changed")); }
    catch (e) { toast(e.message || "Could not change password"); }
    renderMe();
    return;
  }
  if (el("[data-act='pwForgot']")) {
    const em = $("#acctEmail")?.value?.trim();
    if (!em) return toast(T("Type your email above first"));
    try { await Auth.forgotPassword(em); toast(T("If that email has an account, a reset link is on its way")); }
    catch (e) { toast(e.message || "Could not send the reset email"); }
    return;
  }
  if (el("[data-act='saveLocalName']")) {
    const n = Local.setName($("#localName")?.value || "");
    renderMe();
    return toast(n ? `Saved — you're ${n}` : "Name cleared");
  }
  /* Bút chì trên huy chương không mở một hộp thoại riêng: ô nhập tên đã có
     sẵn trong thẻ Account ở cuối màn. Cuộn tới đúng ô đó và đặt con trỏ vào
     — dựng thêm một hộp thoại thứ hai sửa cùng một trường là hai chỗ để
     lệch nhau về sau. */
  if (el("[data-act='editName']")) {
    const inp = $("#acctName") || $("#localName");
    if (!inp) return;
    inp.scrollIntoView({ block: "center", behavior: "smooth" });
    inp.focus({ preventScroll: true });
    inp.select?.();
    return;
  }
  // Ảnh đại diện và khung: chỉ đổi được khi đã có tài khoản (ảnh nằm trên máy chủ).
  if (el("[data-act='avatar']")) {
    if (!Auth.signedIn()) return toast(T("Sign in to change your photo"));
    return $("#avatarFile")?.click();
  }
  const kh = el("[data-act='frame']");
  if (kh) return setFrame(kh.dataset.frame);
  if (el("[data-act='shareProfile']")) return shareHoSo();
  if (el("[data-act='replayIntro']")) {
    // Mở lại từ màn ĐẦU: người bấm vào đây muốn xem lại phần giới thiệu,
    // không phải nhảy thẳng tới ô nhập tên.
    Welcome.forget();
    return Welcome.open({ host: $("#v-welcome"), onDone: () => go("me") });
  }

  // ── xưởng icon ──
  if (el("[data-act='aiSave']")) {
    const k = $("#aiKey")?.value || "";
    if (k.trim().length < 9) return toast(T("Paste an API key first"));
    Img.setKey(k, $("#aiBase")?.value);
    // Xoá ô ngay sau khi nhận: khoá không nên nằm lại trong DOM để một
    // ảnh chụp màn hình hay một extension đọc được.
    $("#aiKey").value = "";
    renderMe();
    return toast(T("Key accepted — kept in memory only"));
  }
  if (el("[data-act='aiGen']")) {
    const r = Img.generate();
    return toast(r.queued ? `Drawing ${r.queued} images…`
      : r.reason === "no-key" ? "Add a key first" : "All images already drawn");
  }
  const gg = el("[data-gengroup]");
  if (gg) {
    if (!Img.hasKey()) return toast(T("Add a key first"));
    const g = gg.dataset.gengroup;
    const keys = Img.ICON_SET.filter((i) => i.group === g).map((i) => i.key);
    const pending = keys.filter((k) => Img.statusOf(k) !== "done");
    // Nhóm đã xong hết thì bấm lần nữa nghĩa là VẼ LẠI — đó là tiêu tiền
    // lần hai, nên phải hỏi trước chứ không lặng lẽ chạy.
    if (!pending.length) {
      if (!confirm(`Redraw all ${keys.length} images in this group? That's ${keys.length} new API calls.`))
        return;
      const r = Img.generate(keys, { force: true });
      return toast(`Redrawing ${r.queued} images…`);
    }
    const r = Img.generate(pending);
    return toast(`Drawing ${r.queued} images…`);
  }
  if (el("[data-act='aiClear']")) {
    if (!confirm("Delete every saved image from this device? You'll pay to draw them again."))
      return;
    Img.clearStore().then(() => { renderMe(); toast(T("Saved images deleted")); });
    return;
  }
  const rg = el("[data-regen]");
  if (rg) {
    if (!Img.hasKey()) return toast(T("Add a key first"));
    Img.generate([rg.dataset.regen], { force: true });
    return toast(T("Redrawing…"));
  }

  if (el("[data-act='exFilterInfo']")) {
    return toast(T("Filters read your scans: badge, above-range, drinks and street stalls"));
  }
  if (el("[data-act='exLocate']")) {
    if (!navigator.geolocation) return toast(T("This device has no location"));
    toast(T("Finding you…"));
    return navigator.geolocation.getCurrentPosition(
      (pos) => {
        S.me = [pos.coords.latitude, pos.coords.longitude];
        S.exMap?.setMe(S.me);
        // Ở nhà cách vùng 800km thì chấm định vị nằm ngoài khung — nói thẳng
        // ra thay vì để người dùng đi tìm một chấm không bao giờ xuất hiện.
        const far = distance(S.me, S.maps[S.zone]?.center || S.me) > 20000;
        toast(far ? "You're outside this area — map stayed put" : "Found you");
      },
      () => toast(T("Could not get your location")),
      { timeout: 8000, enableHighAccuracy: true });
  }

  // ── màn hình bản đồ ──
  if (el("[data-act='bigMap']")) return openBigMap();
  if (el("[data-act='bmClose']")) return closeBigMap();
  if (el("[data-act='bmIn']")) return BigMap.zoom(1.5);
  if (el("[data-act='bmOut']")) return BigMap.zoom(1 / 1.5);
  if (el("[data-act='bmLocate']")) {
    toast(T("Finding you…"));
    return BigMap.locate().then(
      ({ far }) => toast(far ? "You're outside this area — map stayed put" : "Found you"),
      () => toast(T("Could not get your location")));
  }
  const bmf = el("[data-bmf]");
  if (bmf) return BigMap.setFilter(bmf.dataset.bmf);
  const pin = el("[data-pin]");
  if (pin) return BigMap.select(pin.dataset.pin);
  const mark = el("[data-mark]");
  if (mark) return BigMap.selectMark(Number(mark.dataset.mark));
  if (el("[data-act='dishPick']")) {
    const id = $("#dishPick")?.value;
    if (id) return showDish(id);
  }
  if (el("[data-act='bmTile']")) {
    /* Đổi nền là việc thấy ngay bằng mắt, nhưng nền mới phải tải tile nên
       có một nhịp trống: nói tên nền để người dùng biết nút đã ăn. */
    const r = BigMap.nextTile();
    return toast(r.tile === "vetinh" ? "Satellite imagery — Esri"
      : r.tile === "nhat" ? "Quiet background — app pins stand out"
      : "Street map — CARTO");
  }
  if (el("[data-act='bmMode']")) {
    const r = BigMap.toggleMode();
    if (r.mode !== "3d") return toast(T("Flat view — best for reading street names"));
    // Tự phóng thì phải nói, không thì người dùng tưởng bản đồ nhảy lung tung.
    return toast(r.zoomed ? "3D view — zoomed in so the buildings fit"
                          : "3D view — tilted, shows buildings");
  }
  if (el("[data-act='bmEat']")) {
    const r = BigMap.toggleEat();
    // Bật lớp ở mức thu xa thì chưa vẽ gì. Nói ra lý do, đừng để người dùng
    // bấm rồi tưởng nút hỏng.
    if (r.on && !r.zoomedEnough) toast(T("Zoom in to see eateries"));
    return;
  }
  const eat = el("[data-eat]");
  if (eat) return BigMap.selectEat(Number(eat.dataset.eat));
  // Liên kết geo: chỉ mở được khi máy có app bản đồ. Không có thì rơi
  // về OpenStreetMap trên web — không im lặng nuốt cú chạm của người dùng.
  const om = el("[data-act='openMaps']");
  if (om) {
    const web = om.dataset.web;
    setTimeout(() => { if (!document.hidden) window.open(web, "_blank", "noopener"); }, 700);
    return;
  }
  // ── đi trong ngày ──
  const tp = el("[data-trip]");
  if (tp) return showTrip(tp.dataset.trip);
  const gz = el("[data-act='gotoZone']");
  if (gz) {
    const z = gz.dataset.zone;
    if (!S.prices[z]) return toast(T("No data for that area yet"));
    S.zone = z;
    localStorage.setItem("nl.zone", z);
    Passport.recordStamp(S.zone, "zone");
    loadLiveRanges(S.zone);
    History.add("zone", { id: z, label: S.prices[z].en || S.prices[z].name }).then(scheduleSync);
    closeSheet();
    /* Ở tab Ăn gì, đổi vùng nghĩa là "xem món vùng khác" chứ không phải "mở bản
       đồ vùng khác" — nhảy sang bản đồ là vứt mất đúng cái người ta đang đọc. */
    go(S.tab === "eat" ? "eat" : "map");
    return toast("Now showing " + (S.prices[z].en || S.prices[z].name));
  }

  // ── chia sẻ ──
  const sh = el("[data-act='shareThing']");
  if (sh) {
    return shareThing({
      id: sh.dataset.id || "",
      name: sh.dataset.name || "",
      sub: sh.dataset.sub || "",
      zone: sh.dataset.zone || "",
      photo: sh.dataset.photo || "",
      rating: sh.dataset.rating || null,
      tags: (sh.dataset.tags || "").split("|").filter(Boolean),
    });
  }
  const s2f = el("[data-act='shareToFriends']");
  if (s2f) {
    Social.sharePlace({
      placeId: s2f.dataset.id || "",
      name: s2f.dataset.name || "",
      street: s2f.dataset.sub || "",
      zone: s2f.dataset.zone || S.zone,
      photo: s2f.dataset.photo || "",
      rating: s2f.dataset.rating ? Number(s2f.dataset.rating) : null,
      by: Local.name() || "You",
      byMe: true,
    });
    closeSheet();
    return toast(T("Shared spot to Friends"));
  }
  const frSp = el("[data-frsharepick]");
  if (frSp) {
    const note = ($("#frNoteIn")?.value || "").trim();
    Social.sharePlace({
      placeId: frSp.dataset.id || "",
      name: frSp.dataset.name || "",
      street: frSp.dataset.sub || "",
      zone: frSp.dataset.zone || S.zone,
      photo: frSp.dataset.photo || "",
      rating: frSp.dataset.rating ? Number(frSp.dataset.rating) : null,
      note,
      by: Local.name() || "You",
      byMe: true,
    });
    closeSheet();
    toast(T("Shared spot to Friends"));
    if (S.tab === "community") Community.refresh();
    return;
  }
  const cp = el("[data-act='copyShare']");
  if (cp) {
    return navigator.clipboard?.writeText(cp.dataset.text || "")
      .then(() => toast(T("Caption copied")), () => toast(T("Could not copy on this device")));
  }
  // Nút chia sẻ ở đầu tab Eat: chia sẻ CHỖ đang được tiến cử, không phải
  // chia sẻ cả ứng dụng. Chưa có chỗ nào được tiến cử thì nói ra, đừng mở
  // một thẻ chia sẻ trống.
  if (el("[data-act='share']")) {
    const f = featured();
    if (!f) return toast(T("Nothing badged here yet to share"));
    return shareThing({
      id: f.place.id,
      name: f.place.name, sub: f.place.street, zone: f.place.zone, photo: f.place.photo,
      tags: f.place.known.map((k) => dishById(k)?.vi || k),
    });
  }
  /* Lối vào lưới món khi không có gì để quét. Không phụ thuộc tab nào đang
     mở, vì tình huống này xảy ra ở bất cứ đâu người dùng đang đứng. */
  if (el("[data-act='noMenu']")) return openSheet(noMenuHTML());
  if (el("[data-act='dishFromLast']")) {
    const c = S.khungMau;
    if (!c) return toast(T("Take the photo again in Dish mode"));
    closeSheet();
    if (!Img.hasKey() && !(await Img.mayChuNhanMon())) {
      return openSheet(`<h3>${esc(T("Dish recognition is not on yet"))}</h3>
        <p class="src">${esc(T("You can still pick the dish by hand."))}</p>
        ${dishPickerHTML()}
        <button class="btn sec" data-act="close">${esc(T("Close"))}</button>`);
    }
    return doDishKhung(c);
  }

  if (el("[data-act='poOpen']")) return openSheet(preorderHTML());
  const qpBtn = el("[data-act='quickPrice']");
  if (qpBtn) {
    const dishId = qpBtn.dataset.qpdish || qpBtn.dataset.dish;
    const rawVal = Number($("#qpInput")?.value);
    if (!Number.isFinite(rawVal) || rawVal < 1000 || rawVal > 50000000) {
      return toast(T("Enter a valid VND price"));
    }
    const price = Math.round(rawVal);
    const d = dishById(dishId);
    Passport.recordStamp(S.zone, "price");
    await History.add("scan", { id: dishId, label: d?.vi || dishId, price, zone: S.zone }).then(scheduleSync).catch(() => {});
    S.history = await History.list({ kind: "scan", limit: 2000 }).catch(() => S.history);
    if (Cloud.ready() && Auth.signedIn()) {
      qpBtn.disabled = true;
      try {
        await Cloud.pushPrices([{ id: Date.now(), zone: S.zone, dishId, price, placeId: "", src: "hand", ts: Date.now() }]);
        loadLiveRanges(S.zone);
      } catch { /* đã lưu trên máy */ }
    }
    toast(T("Price recorded — thank you"));
    showDish(dishId);
    return;
  }
  const spBtn = el("[data-act='sharePrices']");
  if (spBtn) {
    if (!Cloud.ready()) return toast(T("Could not share prices right now"));
    if (!Auth.signedIn()) {
      const ok = await needAuth();
      if (!ok) return;
    }
    const now = Date.now();
    const payload = (S.lastScanRows || [])
      .filter((r) => r.id && Number.isFinite(r.price) && r.price > 0)
      .map((r, i) => ({
        id: now + i,
        zone: S.zone,
        dishId: r.id,
        price: Math.round(r.price),
        placeId: "",
        src: "scan",
        ts: now,
      }));
    if (!payload.length) return toast(T("Could not share prices right now"));
    spBtn.disabled = true;
    try {
      await Cloud.pushPrices(payload);
      spBtn.textContent = T("Prices shared");
      loadLiveRanges(S.zone);
      toast(T("Prices shared to Vietnam map"));
    } catch {
      spBtn.disabled = false;
      toast(T("Could not share prices right now"));
    }
    return;
  }
  {
    const plus = el("[data-act='poPlus']"), minus = el("[data-act='poMinus']");
    if (plus || minus) {
      const i = +(plus || minus).dataset.i;
      const r = S.preorder?.rows?.[i];
      if (r) {
        r.qty = Math.max(0, Math.min(20, r.qty + (plus ? 1 : -1)));
        openSheet(preorderHTML());   // vẽ lại để tổng đổi theo ngay
      }
      return;
    }
  }

  if (el("[data-act='save']")) {
    const pid = featured()?.place?.id;
    if (pid) {
      try {
        const cur = JSON.parse(localStorage.getItem("nl.saved") || "[]");
        const list = Array.isArray(cur) ? cur : [];
        if (!list.includes(pid)) {
          list.unshift(pid);
          localStorage.setItem("nl.saved", JSON.stringify(list));
        }
      } catch { /* riêng tư */ }
    }
    return toast(T("Saved to this device"));
  }
  if (el("[data-act='notif']") || el("[data-act='openAlerts']")) {
    const alerts = S.socialInsights ? CanhBao.canhBaoChoVung(S.zone, S.socialInsights) : [];
    if (!alerts.length) return toast(T("No alerts right now"));
    openSheet(CanhBao.canhBaoSheetHTML(alerts, zoneEn().split(" · ")[0], curLang(), T, esc));
    return;
  }
  const icCatBtn = ev.target.closest?.("[data-iconic-cat]");
  if (icCatBtn) {
    S.iconicCat = icCatBtn.dataset.iconicCat || "all";
    const sec = $("#iconicVietnamSection");
    const html = iconicSpotlightSectionHTML();
    if (sec && html) sec.outerHTML = html;
    return;
  }
  const icCardBtn = ev.target.closest?.("[data-iconic-id]");
  if (icCardBtn) {
    const id = icCardBtn.dataset.iconicId;
    const item = (S.events || []).find((x) => x && x.id === id);
    if (item) openSheet(SuKien.suKienDetailHTML(item, T, esc));
    return;
  }
  const evBtn = ev.target.closest?.("[data-ev-idx]");
  if (evBtn) {
    const items = SuKien.suKienChoVung(S.zone, S.events, S.entertainments, { limit: 8 });
    const pid = evBtn.dataset.placeId;
    const idx = parseInt(evBtn.dataset.evIdx, 10);
    const item = (pid ? items.find((x) => x.place_id === pid) : null) || items[idx];
    if (item) openSheet(SuKien.suKienDetailHTML(item, T, esc));
    return;
  }
  const stayBtn = ev.target.closest?.("[data-stay-idx]");
  if (stayBtn) {
    const items = SuKien.khachSanChoVung(S.zone, S.hotels, { limit: 10 });
    const pid = stayBtn.dataset.placeId;
    const idx = parseInt(stayBtn.dataset.stayIdx, 10);
    const item = (pid ? items.find((x) => x.place_id === pid) : null) || items[idx];
    if (item) {
      const gmRev = SuKien.gmapsReviewsForPlace(item, S.gmapsTopReviews || []);
      openSheet(SuKien.suKienDetailHTML(item, T, esc) + (gmRev ? SuKien.gmapsReviewsHTML(gmRev, { T, esc }) : ""));
    }
    return;
  }
  const famBtn = ev.target.closest?.("[data-famous-id]");
  if (famBtn) {
    const id = famBtn.dataset.famousId;
    const fm = (S.famous || []).find((x) => x.id === id);
    if (fm) {
      const item = {
        ...fm,
        address: fm.address || fm.street || fm.province || "",
        photo_url: fm.photo_url || fm.photo || "",
        maps_url: fm.mapsUrl || fm.maps_url || "",
        sub_type: fm.sub_type || fm.category || fm.source || "Google Maps",
        description: fm.note || fm.description || "",
      };
      const gmRev = SuKien.gmapsReviewsForPlace(fm, S.gmapsTopReviews || [])
        || (Array.isArray(fm.top_reviews) && fm.top_reviews.length ? fm : null);
      openSheet(SuKien.suKienDetailHTML(item, T, esc) + (gmRev ? SuKien.gmapsReviewsHTML(gmRev, { T, esc }) : ""));
    }
    return;
  }
  const ttCatBtn = ev.target.closest?.("[data-tt-cat]");
  if (ttCatBtn) {
    S.ttCat = ttCatBtn.dataset.ttCat || "all";
    const sec = $("#tiktokReviews");
    const html = tiktokRailSectionHTML();
    if (sec && html) sec.outerHTML = html;
    return;
  }
  const ttOpenBtn = ev.target.closest?.("[data-tt-open]");
  if (ttOpenBtn) {
    const id = ttOpenBtn.dataset.ttOpen;
    const item = (S.tiktokReviews || []).find((x) => x.id === id);
    if (item) openSheet(SuKien.tiktokDetailHTML(item, { T, esc }));
    return;
  }
  if (el("[data-act='ttBrowseAll']")) {
    S.ttExpCat = S.ttCat || "all"; S.ttExpQ = ""; S.ttExpSort = "views";
    renderTikTokExplorer();
    return;
  }
  const ttExpCatBtn = ev.target.closest?.("[data-tt-exp-cat]");
  if (ttExpCatBtn) {
    renderTikTokExplorer({ cat: ttExpCatBtn.dataset.ttExpCat || "all" });
    return;
  }
  const fbCatBtn = ev.target.closest?.("[data-fb-cat]");
  if (fbCatBtn) {
    S.fbCat = fbCatBtn.dataset.fbCat || "all";
    const sec = $("#fbTravelTips");
    const html = fbTipsRailSectionHTML();
    if (sec && html) sec.outerHTML = html;
    return;
  }
  const fbOpenBtn = ev.target.closest?.("[data-fb-open]");
  if (fbOpenBtn) {
    const id = fbOpenBtn.dataset.fbOpen;
    const item = (S.fbTips || []).find((x) => x.id === id);
    if (item) openSheet(SuKien.fbTipDetailHTML(item, { T, esc }));
    return;
  }
  if (el("[data-act='fbBrowseAll']")) {
    S.fbExpCat = S.fbCat || "all"; S.fbExpQ = "";
    renderFbTipsExplorer();
    return;
  }
  const fbExpCatBtn = ev.target.closest?.("[data-fb-exp-cat]");
  if (fbExpCatBtn) {
    renderFbTipsExplorer({ cat: fbExpCatBtn.dataset.fbExpCat || "all" });
    return;
  }

  /* Nút bấm mở hộp chọn tệp. Không đặt <label for> vì cùng một khối
     manualBlock() được chèn ở nhiều chỗ, và hai id trùng nhau thì nhãn
     luôn mở ô ĐẦU TIÊN trong trang — tức là ô của tấm sheet đã đóng. */
  if (el("[data-act='pickfile']")) { $("#mFile")?.click(); return; }
  if (el("[data-act='scanpick']")) { $("#scanFile")?.click(); return; }

  const mn = el("[data-act='manual']");
  if (mn) {
    const a = $("#mName").value.trim(), b = $("#mPrice").value.trim();
    if (mn.dataset.kind === "cash") {
      const denom = parsePrice(a) ?? parseInt(a.replace(/\D/g, ""), 10);
      const count = Math.max(1, parseInt(b.replace(/\D/g, ""), 10) || 1);
      if (!denom) return toast(T("Type a banknote value, e.g. 500000"));
      return showCashResult(Array(count).fill(String(denom)).join(" "));
    }
    const price = parsePrice(b);
    if (!a || !price) return toast(T("Type an item and a price, e.g. Cao lầu / 55000"));
    const rows = judgeRows([{ name: a, price }]);
    showMenuResult(rows, null); logScan(rows, "manual");
    return;
  }

  if (el("[data-act='locate']")) {
    if (!navigator.geolocation) return toast(T("Location not available"));
    navigator.geolocation.getCurrentPosition(
      (p) => {
        S.zone = pickZone(S.prices, { lat: p.coords.latitude, lng: p.coords.longitude }, S.zone);
        localStorage.setItem("nl.zone", S.zone);
        toast("Zone set to " + zone().name); renderMe();
      },
      () => toast(T("Could not get your location")), { timeout: 8000 });
    return;
  }

  if (el("[data-act='openJournal']")) return go("journal");

  if (el("[data-act='clearJournal']")) { journal.clear(); renderJournal(); return toast(T("Journal cleared")); }

  /* ── chia hoá đơn ────────────────────────────────────── */
  if (el("[data-act='splitOpen']")) return openSplit();
  const sn = el("[data-act='splitN']");
  if (sn) {
    S.split.n = Number(sn.dataset.n);
    /* Thêm người thì họ chưa thuộc dòng nào — người dùng tự chạm để thêm.
       Tự gán họ vào MỌI dòng nghe có vẻ tiện, nhưng nó âm thầm đổi số
       tiền của ba người kia mà không ai bấm gì. */
    return renderSplit();
  }
  const sw = el("[data-act='splitWho']");
  if (sw) {
    const r = S.split.rows[Number(sw.dataset.r)];
    const i = Number(sw.dataset.i);
    r.who.has(i) ? r.who.delete(i) : r.who.add(i);
    return renderSplit();
  }

  /* ── cảnh báo khi đi bộ ──────────────────────────────── */
  if (el("[data-act='nearbyWatch']")) return toggleWatch();
  if (el("[data-act='walkHide']")) { $("#walkwarn").classList.remove("on"); return; }
  const wo = el("[data-act='walkOpen']");
  if (wo) { $("#walkwarn").classList.remove("on"); return showPlace(wo.dataset.place); }

  /* ── khảo sát giá ────────────────────────────────────── */
  if (el("[data-act='surveyOpen']")) { closeSheet(); return openSurvey(); }
  if (el("[data-act='ptOpen']")) { closeSheet(); return openPhieu(); }
  if (el("[data-act='gkOpen']")) return openGhiKeo();
  if (el("[data-act='addPlaceOpen']")) return openAddPlace();
  if (el("[data-act='addPlaceSave']")) return saveAddPlace();

  /* ── mục Dữ liệu ─────────────────────────────────────── */
  if (el("[data-act='surveyDownload']")) {
    if (!S._builtPrices) return toast(T("Build the table first"));
    download(S._builtPrices, "prices.json");
    return toast(T("prices.json downloaded"));
  }

  if (el("[data-act='dataExport']")) {
    /* Tệp này phải chứa MỌI thứ app đang giữ trên máy về người dùng, không
       riêng nhật ký. Trước đây chỉ có nhật ký: giá đã đo, bài đã viết, bình
       luận, bản nháp chưa gửi, phiếu ghi kèo, quán tự thêm và các mục đã lưu
       đều không có trong tệp, dù lời hứa trên màn hình nói là "mọi thứ". */
    const rows = await History.exportAll();
    const [prices, posts, outbox] = await Promise.all([
      Survey.exportAll().catch(() => ({ rows: [] })),
      Local.listPosts({ limit: Infinity }).catch(() => []),
      Outbox.pending().catch(() => []),
    ]);
    const comments = [];
    for (const p of posts) {
      const cs = await Local.listComments(p.id).catch(() => []);
      comments.push(...cs.map((c) => ({ postId: p.id, ...c })));
    }
    const json = (k, fb) => { try { return JSON.parse(localStorage.getItem(k) ?? "null") ?? fb; } catch { return fb; } };
    const khai = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k?.startsWith("nl.khai.")) khai[k.slice(8)] = json(k, null);
      }
    } catch { /* chế độ riêng tư: không đọc được thì bỏ qua */ }
    const data = {
      app: "Nón Lá", exportedAt: new Date().toISOString(),
      name: Auth.profile()?.name || Local.name() || "",
      zone: S.zone,
      history: rows,                       // mọi hoạt động: quét, quán, bài, tuyến…
      prices: prices.rows || [],           // giá đã đo từ quét và nhập tay
      posts,                               // bài đã viết trên máy (ảnh không kèm, chỉ có dữ liệu chữ)
      comments,                            // bình luận của các bài trên
      unsent: outbox.map((x) => x.draft),  // bài đang chờ gửi khi có mạng
      deals: GhiKeoUI.layDaLuu(),          // phiếu ghi kèo
      trips: tripState?.trips || [],       // chuyến đi đã tạo trên máy
      expenses: tripState?.expenses || [], // khoản chi của các chuyến đi
      preflight: { checked: loadChecklist(), dates: S.pf },
      currency: activeCurrencyCode(),
      diets: S.eatDiets,
      placesAdded: json("nl-user-places", []), // quán tự thêm
      saved: {
        places: json("nl.saved", []),
        spots: json("nl.saved.spots", []),
        food: json("nl.food.saved", []),
      },
      declarations: khai,                  // điều kiện giá đã khai
      counts: { history: rows.length, prices: (prices.rows || []).length, posts: posts.length,
        comments: comments.length, unsent: outbox.length, trips: (tripState?.trips || []).length,
        expenses: (tripState?.expenses || []).length },
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `non-la-du-lieu-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    // Thu hồi ngay là Safari huỷ luôn lượt tải chưa kịp bắt đầu.
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
    return toast(`${rows.length} history entries and ${data.counts.prices + data.counts.posts} records downloaded`);
  }

  if (el("[data-act='dataSync']")) {
    S.sync.busy = true; renderMe();
    const r = await syncData({ quiet: false });
    renderMe();
    return toast(r.err ? r.err : r.sent ? `${r.sent} entries sent` : "Already up to date");
  }

  if (el("[data-act='dataWipe']")) {
    /* Hỏi lại bằng confirm() chứ không phải một thẻ tuỳ biến: đây là thao
       tác KHÔNG hoàn tác được, và hộp thoại của hệ điều hành là thứ người
       dùng đã biết cách đọc. Một sheet tự vẽ trông giống mọi sheet khác
       trong app, và người ta bấm qua nó theo quán tính. */
    if (!confirm("Erase your whole activity history? This cannot be undone.")) return;
    await History.clear();
    S.history = [];
    S.dataStats = null;
    if (Auth.signedIn()) {
      // Xoá trên máy mà không xoá trên máy chủ là nói dối: lần đăng nhập
      // sau nó quay về nguyên vẹn.
      await Cloud.wipeActivity().catch((e) => toast(`Server copy not erased: ${e.message}`));
      /* Giá đã đóng góp nằm ở BẢNG KHÁC, wipeActivity không chạm tới.
         Màn xin phép ở surveyui.js hứa “xoá được từ màn Dữ liệu” — dòng
         dưới là chỗ giữ lời hứa đó. Bỏ nó thì câu kia thành nói dối. */
      await Pricesync.forget().catch((e) => toast(`Prices not erased: ${e.message}`));
    }
    renderMe();
    return toast(T("History erased"));
  }

  if (el("[data-act='export']")) {
    const txt = journal.all().map((e) =>
      `${new Date(e.ts).toLocaleString("en-GB")}  ${e.label}  ${fmtVND(e.price)}  ${e.level}`).join("\n");
    navigator.clipboard?.writeText(txt).then(() => toast(T("Journal copied to clipboard")),
      () => toast(T("Copy failed — long-press to select")));
    return;
  }

  // ── báo cáo bài: nút lý do trong sheet mở từ reportPost() ──
  const rp = el("[data-report]");
  if (rp) {
    closeSheet();
    try {
      await Cloud.report(rp.dataset.report, rp.dataset.reason);
      toast(T("Reported — thank you"));
    } catch (e) {
      // 409 = unique(post_id, reporter): người này đã báo cáo bài đó rồi.
      // Nói thật thay vì giả vờ nhận thêm một lần nữa.
      toast(e.status === 409 ? "You already reported this post" : "Could not send report");
    }
    return;
  }
});

document.addEventListener("click", (ev) => {
  const c = ev.target.closest?.("[data-eatcat]");
  if (c) {
    S.eatCat = c.dataset.eatcat;
    renderEat($("#eatSearch")?.value || "");
    return;
  }
  const d = ev.target.closest?.("[data-eatdiet]");
  if (d) {
    const id = d.dataset.eatdiet;
    if (id === "all") {
      S.eatDiets = [];
    } else {
      const cur = Array.isArray(S.eatDiets) ? [...S.eatDiets] : [];
      const i = cur.indexOf(id);
      if (i >= 0) cur.splice(i, 1);
      else cur.push(id);
      S.eatDiets = cur;
    }
    saveDiets(S.eatDiets);
    renderEat($("#eatSearch")?.value || "");
  }
});

let _eatSearchTimer = null;
document.addEventListener("input", (ev) => {
  if (ev.target.id === "eatSearch") {
    const v = ev.target.value;
    if (v.trim().length >= 2) ensureVnExpanded();
    clearTimeout(_eatSearchTimer);
    _eatSearchTimer = setTimeout(() => {
      if ($("#eatSearch")?.value !== v) return;
      renderEat(v);
      const i = $("#eatSearch");
      if (i) { i.focus(); i.setSelectionRange(v.length, v.length); }
    }, 120);
  }
});

/* ── hoạ tiết nền ─────────────────────────────────────────
   Chỉ còn MỘT dấu chìm: dải mây xoắn dưới ô số liệu tab Nearby.
   Sơn một lần lúc khởi động rồi thôi — đây là ảnh nền tĩnh.

   Mặt trống đồng sau mỗi màn hình, dải răng cưa dưới thanh nav và
   mây góc thẻ đều đã GỠ. Cả ba lấy ảnh từ assets/icons/*.webp, mà
   những tệp đó lưu không kênh alpha (_shrink.py convert("RGB")) nên
   dùng làm dấu chìm thì hiện ra một khối chữ nhật đục đè lên nền —
   thấy rõ nhất ở màn Journal trống và ở mép dưới thanh nav.

   Lớp còn lại này dựng BẰNG CODE nên nền thật sự trong suốt. Đó cũng
   là lằn ranh: dấu chìm thì vẽ bằng code, ảnh sinh sẵn chỉ dùng ở chỗ
   có khung riêng (ghim bản đồ, ô ảnh món).                          */
function paintMotifs() {
  const style = document.createElement("style");
  /* Dải mây ở chân khung thống kê đã gỡ cùng dải mây đầu thẻ — người dùng
     không muốn họa tiết mây. Hàm giữ lại làm chỗ gắn họa tiết động sau này. */
  style.textContent = ``;
  document.head.appendChild(style);
}

/* Dấu nổi linh vật đặt góc trên phải của một màn hình */
const crest = (svg, w = 108, top = 4, right = -12) =>
  `<div class="crest" style="width:${w}px;top:${top}px;right:${right}px">${svg}</div>`;

/* ── khởi động ────────────────────────────────────────────── */
async function boot() {
  // cache:"no-cache" buộc kiểm lại với máy chủ trước khi dùng bản đã lưu.
  // Với app này, một file giá cũ nằm trong cache nghĩa là hiển thị SAI SỐ TIỀN
  // cho người dùng — không phải chuyện chậm vài trăm mili giây.
  const load = (u) => fetch(u, { cache: "no-cache" }).then((r) => r.json());
  // eateries.json là lớp "quanh đây có gì" lấy từ OpenStreetMap, KHÔNG phải
  // dữ liệu giá. Thiếu nó thì bản đồ vẫn chạy đủ — nên .catch về rỗng chứ
  // không để Promise.all đánh sập cả lượt khởi động vì một lớp phụ.
  const [d, p, pl, mp, ea, ax, fm, tr, mr, pv, lc, giaCongBo, fares, emergency] = await Promise.all([
    load("data/dishes.json"), load("data/prices.json"), load("data/places.json"),
    load("data/maps.json"),
    load("data/eateries.json").catch(() => ({ eateries: [] })),
    // Chỉ mục ảnh ship kèm. Thăm dò từng file bằng 72 request 404 thì vừa
    // chậm vừa làm bẩn log — một tệp chỉ mục rẻ hơn nhiều.
    load("assets/index.json").catch(() => ({ icons: [], photos: [] })),
    // Quán nổi tiếng theo báo chí — thiếu cũng không sao, app vẫn chạy đủ.
    load("data/famous.json").catch(() => ({ places: [] })),
    // Điểm đi trong ngày. Cũng là lớp phụ: thiếu thì tab Nearby vắng một
    // khối, không phải đứng hình.
    load("data/trips.json").catch(() => ({ trips: {} })),
    // Giá của những món ngoài danh mục 77 món. Thiếu thì app quay về đúng
    // hành vi cũ — khớp mờ vào danh mục — nên không được để nó chặn khởi
    // động.
    load("data/menuref.json").catch(() => ({ items: [] })),
    // Quán thuộc phân khúc cao cấp. Lớp phụ: thiếu thì tab Nearby vắng một
    // khối, không phải đứng hình.
    load("data/premium.json").catch(() => ({ venues: [] })),
    // Lịch Việt. Lớp phụ theo đúng nghĩa: thiếu nó thì app im về ngày âm,
    // và im là hành vi ĐÚNG của khối này ba trăm ngày trong năm.
    load("data/lich.json").catch(() => null),
    // Danh sách quán Google (~950 KB) KHÔNG tải ở đây: nó không cần cho màn
    // đầu tiên. Xem napQuanGoogle() — tải sau khi app đã vẽ xong.
    load("data/_crawl/gia-mien-trung.json").catch(() => []),
    // Giá tham khảo di chuyển & sinh hoạt thiết yếu theo vùng (estimate-only).
    load("./data/fares.json").catch(() => null),
    // Danh bạ bệnh viện & mẹo nhà thuốc ngoại tuyến theo vùng.
    load("./data/emergency.json").catch(() => null),
  ]);
  S.fares = fares && fares.zones ? fares : null;
  S.emergency = emergency && emergency.zones ? emergency : null;
  S.currency = loadCurrency();
  S.assets = { icons: new Set(ax.icons || []), photos: new Set(ax.photos || []), food: new Set(ax.food || []) };
  S.photoById = new Map((fm.places || []).filter(x => x.photo).map(x => [x.id, x.photo]));
  S.famous = (fm.places || []).filter(x => !String(x.id).startsWith("gmaps-"));
  S.publishedPrices = giaCongBo;
  S.maps = mp.zones;
  S.dishes = d.dishes;
  /* Giá khảo sát của chính người dùng chồng lên bảng ship kèm, NGAY ở
     đây — trước khi bất kỳ hàm vẽ nào đọc S.prices. Trộn muộn hơn một
     nhịp là màn hình đầu tiên hiện số ước lượng rồi mới nhảy sang số đo,
     và cái nháy đó đọc ra là "app vừa đổi ý về giá". */
  S.localPrices = LocalPrices.load();
  S.prices = LocalPrices.merge(p.zones, S.localPrices);
  S.shipped = p.zones;              // bản gốc, để hoàn nguyên được
  S.placesOsm = pl.places || [];
  S.places = S.placesOsm.map(x => ({ ...x }));
  S.famous = S.famous.map(x => ({ ...x, zone: zoneFor(x.at, mp.zones) }));
  S.fx = p._fx || null;
  S.menuRef = MenuRef.index(mr.items || []);
  S.menuRefAt = mr._lookupAt || "";
  S.premium = pv;
  Lich.napLich(lc);
  /* Cảnh báo ứng xử theo loại điểm (Culture Lens). Lớp phụ: thiếu thì thẻ điểm
     tham quan vắng một khối, và vắng là hành vi đúng — không điền câu chung chung. */
  S.ungxu = await load("data/ungxu.json").catch(() => null);
  /* Cảnh báo rủi ro du khách (Tourist Safety Insights). Lớp phụ: tải từ dữ liệu chọn lọc. */
  S.socialInsights = await load("data/_crawl/social_travel_insights.json").catch(() => null);
  /* Bản ghi quán ăn phải mang `zone`. Bản xuất cũ chỉ có Hội An và không
     có trường đó — nếu ai đó chạy app với tệp cũ thì lớp này sẽ biến mất
     lặng lẽ, nên suy ngược `zone` từ khung của từng vùng thay vì bỏ qua. */
  for (const e of ea.eateries || []) if (e.photo && !S.photoById.has(e.id)) S.photoById.set(e.id, e.photo);
  for (const p of S.places) if (!p.photo && photoOfId(p.id)) p.photo = photoOfId(p.id);
  S.eateries = (ea.eateries || []).map((e) => {
    if (e.zone || !e.at) return e;
    const zid = Object.entries(mp.zones).find(([, z]) => {
      const [[n, w], [s, x]] = z.bbox;
      return e.at[0] <= n && e.at[0] >= s && e.at[1] >= w && e.at[1] <= x;
    })?.[0];
    return zid ? { ...e, zone: zid } : e;
  });
  S.eatSource = ea._source || "";
  nhapQuanMoi();
  S.trips = tr.trips || {};

  /* Danh mục ảnh sinh từ CHÍNH dữ liệu, không chép tay sang imgsvc.js.
     Thêm một món vào dishes.json là nó tự có mục icon; chép tay thì bản
     sao lệch ngay lần đầu và món mới im lặng không bao giờ có ảnh. */
  Img.registerIcons([
    ...S.dishes.map((d) => ({
      key: d.id, group: "food", label: d.vi,
      subject: `a Vietnamese dish of ${d.en || d.vi}${d.desc ? `, ${d.desc}` : ""}`,
    })),
    /* KHÔNG đăng ký ảnh sinh cho từng quán nữa. places.json giờ là QUÁN THẬT
       từ OpenStreetMap: sinh một tấm ảnh "quán ăn nhỏ trên phố X" rồi gắn lên
       một quán có tên thật là cho người dùng xem một mặt tiền không có thật
       của nơi họ sắp bước vào. Bản trước còn ghi cứng "in the Hoi An old town"
       cho cả quán ở Hà Nội. Thẻ quán dùng khung giấy trống khi không có ảnh. */
  ]);
  // Ảnh của những lần chạy trước — người dùng đã trả tiền rồi, không sinh lại.
  // onChange bên trong restore() đã tự vẽ lại Icon Studio nếu đang mở.
  Img.restore();
  // Phiên đăng nhập: khôi phục ngầm, không bao giờ chặn khởi động.
  /* Cấu hình nhúng sẵn thắng ô dán tay: khách du lịch không bao giờ dán một
     Project URL vào Settings. Ô đó giữ lại để test, nên chỉ ghi đè khi
     config.js có giá trị thật. */
  if (SUPABASE_URL && SUPABASE_ANON) Auth.configure(SUPABASE_URL, SUPABASE_ANON);
  /* Hỏi máy chủ xem đăng nhập bằng mật khẩu có đi tới nơi được không. Không
     chờ: mất mạng thì màn tài khoản chỉ hiện phần chạy được trên máy, và app
     vẫn mở ra trong một nhịp. */
  Auth.thamDo();
  /* Lịch sử: chuyển nhật ký cũ sang rồi nạp bản sao đọc nhanh. Chạy
     TRƯỚC khi giao diện vẽ lần đầu, nếu không màn Journal mở ra trống
     rồi mới đầy lên — người dùng đọc cái nháy đó là "mất dữ liệu". */
  await History.migrate().catch(() => 0);
  S.history = await History.list({ kind: "scan", limit: 2000 }).catch(() => []);
  /* Các lần so hai tấm thực đơn. Nạp riêng vì chúng là một LOẠI phép đo
     khác — không phải quan sát về giá một món mà là phép đo chênh lệch
     giữa hai tấm — và trộn chung vào S.history sẽ làm mọi con số của màn
     Journal đếm lẫn hai thứ. */
  S.taxLog = await History.list({ kind: "tax", limit: 500 }).catch(() => []);
  /* Bộ đếm mẫu khảo sát. Không await: khối "Vì sao" hiện được ngay với số
     0 và tự đúng lại vài trăm mili giây sau, còn chặn khởi động vì một cái
     đếm thì màn hình đầu tiên chậm đi cho tất cả mọi người. */
  refreshTally();
  refreshCoSo();

  Auth.restore().then(async () => {
    if (S.tab === "me") renderMe();
    /* Đã đăng nhập sẵn từ phiên trước: kéo về trước, đẩy lên sau. Kéo
       trước để máy MỚI có ngay lịch sử cũ; đẩy sau để những gì vừa làm
       trên máy này không bị bản trên máy chủ nuốt mất. */
    if (canSync()) {
      const got = await pullHistory().catch(() => 0);
      if (got && S.tab === "journal") renderJournal();
      scheduleSync(1500);
    }
  });
  if (!S.prices[S.zone]) S.zone = Object.keys(S.prices)[0];
  S.ready = true;
  Passport.recordStamp(S.zone, "visit");
  Passport.mergeStampsFromHistory(S.history || []);
  Bargain.initInstallPrompt(() => {
    if (S.tab === "map") renderMap();
    if (S.tab === "me") renderMe();
  });
  loadLiveRanges(S.zone);

  /* Trợ lý hỏi giá: nút nổi trên thanh tab. Gắn SAU khi có bảng giá — nó đọc
     tên vùng đang mở, và hỏi trước khi có dữ liệu là hỏi một vùng rỗng. */
  TroLy.mount({
    host: $("#app"),
    zone: () => S.zone,
    zoneName: () => { const z = S.prices[S.zone]; return z ? (z.en || z.name) : ""; },
    getState: () => S,
  });
  TroLy.syncTab(S.tab);

  $("#reticle").innerHTML = reticleSVG();
  $("#lantern").innerHTML = lanternSVG;
  paintMotifs();

  // Đăng ký service worker TRƯỚC khi chạm vào camera. Hộp thoại xin quyền
  // camera có thể treo vô hạn và sẽ nuốt mất bước này nếu đặt sau.
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    try {
      await navigator.serviceWorker.register("sw.js");
      $("#offlineBadge").style.display = "flex";
    } catch (e) { console.warn("SW register failed:", e); }
  }

  /* Màn mở đầu chạy SAU khi dữ liệu đã nạp và service worker đã đăng ký:
     người dùng đọc bốn màn giới thiệu trong lúc phần còn lại đã sẵn sàng,
     nên bấm "Get started" là vào thẳng, không phải chờ thêm lần nữa.

     Chạy đúng một lần. Đặt nó trước boot() thì nó chặn cả lượt khởi động
     sau một cú chạm của người dùng — và trên một app hứa chạy offline,
     thứ chặn đường vào phải là ít nhất có thể. */
  /* HAI cổng chặn, không phải một. Bản trước chỉ hỏi "đã xem chưa", nên
     một người xem xong bốn màn rồi thoát ra giữa bước tài khoản sẽ vào
     thẳng app mà không có danh tính nào — và mọi bài họ viết sau đó
     không có tên để ký.

     Người đã xem rồi thì KHÔNG bắt xem lại: mở thẳng vào bước tài khoản.
     Bắt một người quay lại đọc lại bốn màn giới thiệu chỉ vì họ chưa
     điền tên là phạt họ vì một việc họ đã làm xong. */
  const host = $("#v-welcome");
  if (!Welcome.seen()) {
    Welcome.open({ host, onDone: () => go("scan") });
  } else if (!Welcome.identified()) {
    Welcome.open({ host, onDone: () => go("scan"), step: Welcome.ACCOUNT_STEP });
  } else {
    go("scan");
  }
  window.addEventListener("offline", () => toast(T("Offline — everything still works")));
  // Xử lý liên kết chia sẻ từ bạn bè (?addfriend=... / ?shareplace=...)
  try {
    const sp = new URLSearchParams(location.search);
    const addFr = sp.get("addfriend");
    const shPlace = sp.get("shareplace");
    if (addFr) {
      Social.addFriend({ name: addFr, code: sp.get("code") || "" });
      toast(`${T("Friend added")}: ${addFr}`);
    }
    if (shPlace) {
      const shName = sp.get("n") || shPlace;
      const shZone = sp.get("z") || S.zone;
      const saved = Social.sharePlace({ placeId: shPlace, name: shName, zone: shZone, by: sp.get("by") || T("Friend"), byMe: false });
      if (saved) openSharedSpotFromFriends(saved);
    }
    if (addFr || shPlace) history.replaceState(null, "", location.pathname + location.hash);
  } catch { /* bỏ qua lỗi URL */ }
  // Nạp dữ liệu theo tầng (Stage 1 nhẹ trước, Stage 2 nối tiếp, tệp toàn quốc 9 MB nạp theo nhu cầu).
  setTimeout(napSuKienVaVuiChoi, 40);
  setTimeout(napQuanGoogle, 120);
}

/* Vẽ lại đúng màn đang mở. Dùng khi dữ liệu nền vừa đến (danh sách quán
   Google) hoặc khi đổi ngôn ngữ — mọi màn đều dựng HTML từ đầu. */
function veLaiManHienTai() {
  try {
    if (!localStorage.getItem(CURRENCY_KEY)) S.currency = defaultCurrencyForLang(curLang()) || "USD";
  } catch { /* riêng tư */ }
  const again = { map: renderMap, eat: renderEat, journal: renderJournal,
    me: renderMe, community: renderCommunity };
  again[S.tab]?.();
  renderTabs();
}

/* Danh sách quán Google (data/_crawl/quan-an-google-maps.json, 1.559 quán) do
   bước thu thập tạo ra. Gộp vào S.places (ghim, cộng đồng, thẻ quán) và
   S.famous (danh sách Nearby, tìm kiếm). Chỉ gộp một lần; lỗi mạng thì để
   lần sau thử lại. Quán không khớp khu vực nào vẫn được tìm, không gán vùng. */
async function napQuanGoogle() {
  if (S.googleLoaded) return;
  S.googleLoaded = true;
  let crawl = [];
  try {
    crawl = await fetch("data/_crawl/quan-an-google-maps.json", { cache: "no-cache" }).then((r) => r.json());
  } catch {
    S.googleLoaded = false;
    return;
  }
  /* Bộ mở rộng (quan_an_mo_rong.json, 832 quán đặc sản) đều đã có trong danh sách trên;
     phần nó thêm là ảnh quán (photo_url) cho những quán danh sách chính chưa có ảnh. */
  try {
    const mr = await fetch("data/_crawl/quan_an_mo_rong.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : []));
    const anh = new Map(mr.filter((m) => m.place_id && m.photo_url).map((m) => [m.place_id, m.photo_url]));
    for (const x of crawl) if (!x.photo && anh.has(x.place_id)) x.photo = anh.get(x.place_id);
  } catch { /* thiếu bộ mở rộng thì chỉ mất ảnh bổ sung */ }
  for (const x of crawl) {
    if (!x.photo && x.photo_url) x.photo = x.photo_url;
    if (x.photo && x.place_id && !(S.photoById ||= new Map()).has(`gmaps-${x.place_id}`)) S.photoById.set(`gmaps-${x.place_id}`, x.photo);
  }
  S.places = mergeCrawled(S.placesOsm, crawl, S.maps).map(x => x.src === "google"
    ? { ...x, known: inferDishes({ ...x, cuisine: "" }, S.dishes).filter(h => h.via === "name" && h.confidence >= 0.9).map(h => h.id) }
    : x);
  for (const p of S.places) {
    const ph = p.photo || (p.googlePlaceId && photoOfId(`gmaps-${p.googlePlaceId}`)) || (p.id ? photoOfId(p.id) : "");
    if (ph) {
      p.photo = ph;
      if (p.id) (S.photoById ||= new Map()).set(p.id, ph);
    }
  }
  S.famous.push(...S.places.filter(x => x.googleSource).map(x => ({ ...x, source: "Google Maps" })));
  // Kết quả ngoài vùng bản đồ hỗ trợ vẫn tìm được, nhưng không gán vùng giả.
  S.famous.push(...crawl.filter(x => !zoneFor([x.latitude, x.longitude], S.maps)).map(x => ({
    id: `gmaps-${x.place_id}`, name: x.name, at: [x.latitude, x.longitude],
    street: x.address || "", zone: null, source: "Google Maps", rating: x.rating,
    reviews: x.reviews, phone: x.phone || "",
    ...(x.photo ? { photo: x.photo } : {})
  })));
  veLaiManHienTai();
}

async function ensureVnExpanded() {
  if (S.vnPromise) return S.vnPromise;
  S.vnPromise = fetch("data/_crawl/vietnam_places_expanded.json", { cache: "no-cache" })
    .then((r) => (r.ok ? r.json() : []))
    .then((vnExp) => {
      S.vnExpanded = Array.isArray(vnExp) ? vnExp : [];
      if (S.vnExpanded.length) {
        const seenIds = new Set((S.famous || []).map((x) => x.googlePlaceId || String(x.id || "").replace(/^gmaps-/, "")));
        for (const x of S.vnExpanded) {
          if (!x?.name) continue;
          const pid = x.place_id || "";
          if (pid && seenIds.has(pid)) continue;
          if (pid) seenIds.add(pid);
          S.famous.push({
            id: pid ? `gmaps-${pid}` : `vn-${S.famous.length}`,
            googlePlaceId: pid,
            name: x.name,
            at: Number.isFinite(x.latitude) && Number.isFinite(x.longitude) ? [x.latitude, x.longitude] : null,
            street: x.address || x.province || "",
            province: x.province || "",
            zone: (x.zone && S.maps?.[x.zone]) ? x.zone : (x.zone || "vietnam-wide"),
            category: x.sub_type || x.category || "",
            source: "Google Maps",
            rating: x.rating,
            reviews: x.reviews,
            phone: x.phone || "",
            mapsUrl: x.maps_url || "",
            opening_schedule: x.opening_schedule || "",
            ...(x.photo_url ? { photo: x.photo_url } : {}),
            ...(Array.isArray(x.top_reviews) && x.top_reviews.length ? { top_reviews: x.top_reviews } : {}),
          });
        }
      }
      if (S.tab === "eat" && $("#eatSearch")?.value?.trim()) {
        const v = $("#eatSearch").value;
        S._rk.eat = "";
        renderEat(v);
      }
      return S.vnExpanded;
    })
    .catch(() => { S.vnPromise = null; return []; });
  return S.vnPromise;
}

/* Sự kiện văn hoá và vui chơi giải trí (su_kien_vietnam.json & vui_choi_vietnam.json).
   Nạp tách 2 tầng sau khi màn đầu vẽ xong để giữ khởi động tức thì. */
async function napSuKienVaVuiChoi() {
  if (S.eventsLoaded) return;
  S.eventsLoaded = true;
  try {
    const [sk, tt, fb, ks] = await Promise.all([
      fetch("data/_crawl/su_kien_vietnam.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
      fetch("data/_crawl/tiktok_reviews.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
      fetch("data/_crawl/fb_travel_tips.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
      fetch("data/_crawl/khach_san_vietnam.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
    ]);
    S.events = sk;
    S.tiktokReviews = Array.isArray(tt) ? tt : [];
    S.fbTips = Array.isArray(fb) ? fb : [];
    S.hotels = Array.isArray(ks) ? ks : [];
    if (S.tab === "map") renderMap();
    if (S.tab === "community") Community.setTikToks(S.tiktokReviews);
    setTimeout(async () => {
      const [vc, gmRev] = await Promise.all([
        fetch("data/_crawl/vui_choi_vietnam.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
        fetch("data/_crawl/gmaps_top_reviews.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
      ]);
      S.entertainments = vc;
      S.gmapsTopReviews = Array.isArray(gmRev) ? gmRev : [];
      if (S.tab === "map") renderMap();
    }, 260);
  } catch {
    S.eventsLoaded = false;
  }
}

/* Icon sinh xong thì vẽ lại chỗ đang hiện nó. Chỉ vẽ lại tab You khi tab
   You đang mở — dựng lại một màn hình đang ẩn là công vứt đi, và nó xoá
   mất trạng thái cuộn của màn hình người dùng đang đứng. */
Img.onChange(() => {
  if (S.tab === "me") {
    const st = document.querySelector("#iconStudio");
    if (st) st.outerHTML = iconStudioHTML();
  }
  if (!$("#v-bigmap").hidden) BigMap.refreshIcons();
});

// cho phép kiểm thử pipeline mà không cần camera
/* Đổi ngôn ngữ thì vẽ lại MÀN ĐANG MỞ, không phải tải lại trang: tải lại
   sẽ mất kết quả quét đang hiện, mất vị trí cuộn, và mất cả phiên chia
   hoá đơn đang dở. Mọi màn đều dựng HTML từ đầu mỗi lần vẽ nên chỉ cần
   gọi lại đúng hàm vẽ của tab hiện tại. */
onLang(() => {
  try {
    if (!localStorage.getItem(CURRENCY_KEY)) {
      S.currency = defaultCurrencyForLang(curLang()) || "USD";
    }
  } catch {
    S.currency = defaultCurrencyForLang(curLang()) || "USD";
  }
  veLaiManHienTai();
});
batDichDom();      // lưới an toàn: chuỗi viết thẳng bằng tiếng Anh vẫn đổi theo ngôn ngữ

window.__nonla = { S, handleText, judgeRows, go, showDish, showPlace, ocr, doScan, Img,
  checkNearby, toggleWatch,
  canSync, syncData, pullHistory,
  refreshTally, refreshCoSo, dgOf,
  /* Khối lịch nhận NGÀY từ ngoài chứ không tự đọc đồng hồ, nên audit.js
     kiểm được nó ở ngày mùng một, ngày rằm và đêm 14 âm mà không phải
     chỉnh giờ máy. Đây cũng là lý do lichHTML() có tham số: một khối chỉ
     đúng vào đúng ba ngày trong tháng mà chỉ kiểm được vào đúng ba ngày
     ấy thì trên thực tế là không kiểm được. */
  lichHTML, chayLineHTML, lichSapToiHTML };

boot().catch((e) => { console.error(e); document.body.innerHTML =
  `<pre style="color:#fff;padding:20px;font:13px monospace">Failed to start: ${esc(e.message)}</pre>`; });

/* Mô tả/câu chuyện dài: mặc định cắt 2–3 dòng, chạm để mở hết. */
document.addEventListener("click", (ev) => {
  const t = ev.target.closest?.(".dd-desc, #sheetBody .story");
  if (t) t.classList.toggle("open");
});
