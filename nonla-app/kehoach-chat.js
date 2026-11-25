/* ═══════════════════════════════════════════════════════════════
   kehoach-chat.js — trang "Plan with AI" kiểu Gemini / ChatGPT

   Một ô nhập lớn: gõ "3 ngày Đà Nẵng, hải sản và chè, 5 triệu" → trang trả về
   kế hoạch theo ngày (món + mốc + khoảng chi). Dùng NGUYÊN bộ lập kế hoạch của
   mục Chuyến đi (khungchi.js, api/ke-hoach.js), nên giữ nguyên luật nội dung:

   · Lời người dùng KHÔNG đi tới model. kehoach-parse.js đọc nó tại chỗ thành
     tham số từ tập đóng (vùng, số ngày, sở thích); model, nếu bật, chỉ chọn
     MÃ món/mốc trong danh sách hợp lệ, và lời nó được kiểm lại ở máy khách.
   · Mọi con số là khoảng p25–p95 tính từ prices.json, gắn nhãn Estimate; ô còn
     `seed` thì nói là tham khảo chưa khảo sát. Chỉ tính MÓN ĂN, mỗi người.
   · Không nói về tiền tiết kiệm hay phán xét giá: chỉ nói khoảng này nằm
     trong / vượt / chạm ngân sách bạn gõ.
   · Cuộc trò chuyện chỉ nằm trong bộ nhớ trang; đóng là mất, không lưu ở đâu.
   ═══════════════════════════════════════════════════════════════ */

import { hieuYeuCau, docMucTieu } from "./kehoach-parse.js";
import { SO_THICH, khungMon, conSeed, chonCucBo, kiemAI, monCuaVung, WHY_MAX_SAU } from "./khungchi.js";
import { nhomCuaDanhMuc } from "./monla.js";
import { diemTroLy } from "./tro-ly.js";
import * as CD from "./chuyendi.js";
import { lichNgay, lapNganSach } from "./kehoach-chitiet.js";

let C = null;
let onTrips = null;
let MSG = [];           // [{role:'user'|'ai', ...}]
let busy = false;
let DEEP = false;       // chế độ Deep research
let ATT = [];           // tệp đính kèm [{id,name,kind,url,text,busy}]
let khTick = 0;
const BUOC_SAU = ["Reading your request", "Checking price ranges", "Reasoning over the data", "Ranking places by rating", "Verifying against the data"];
let wired = false;

const $ = (s, r = document) => r.querySelector(s);
const T = (s) => C.T(s);
const esc = (s) => C.esc(s);
const root = () => $("#v-kehoach");

const P = {
  spark: '<path d="M10.5 4l1.8 5.2L17.5 11l-5.2 1.8L10.5 18l-1.8-5.2L3.5 11l5.2-1.8Z"/><path d="M18.5 15.5l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7Z"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  send: '<path d="M12 19V6M6.5 11.5 12 6l5.5 5.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  pin: '<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11Z"/><circle cx="12" cy="10" r="2.4"/>',
  share: '<path d="M12 15V4M8 8l4-4 4 4M5 12v7h14v-7"/>',
  noodle: '<path d="M3 11h18a9 9 0 0 1-18 0Z"/><path d="M8 7c0-1.5 1-1.5 1-3M12 7c0-1.5 1-1.5 1-3"/>',
  coffee: '<path d="M5 9h11v5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4Z"/><path d="M16 10h1.5a2 2 0 0 1 0 4H16"/><path d="M8 3.5v2.5M12 3.5v2.5"/>',
  cal: '<rect x="4" y="5.5" width="16" height="14" rx="3"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z"/>',
  walk: '<circle cx="13" cy="5" r="1.8"/><path d="M10 21l2-6-2.5-2.5L11 8l3 2 3 1M12 15l3 2.5V21"/>',
  star: '<path d="M12 4l2.5 5 5.5.8-4 3.9.9 5.5L12 16.6 7.1 19.2 8 13.7 4 9.8 9.5 9Z"/>',
  clip: '<path d="M20 11.5 12.2 19.3a5 5 0 0 1-7-7l8-8a3.3 3.3 0 0 1 4.7 4.7l-8 8a1.7 1.7 0 0 1-2.4-2.4l7.3-7.3"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  fish: '<path d="M3 12c3-5 9-6 14-2l4-3v10l-4-3c-5 4-11 3-14-2Z"/><circle cx="8" cy="11" r=".6"/>',
};
const ic = (k, c = "") => `<svg class="kh-i ${c}" viewBox="0 0 24 24" aria-hidden="true">${P[k] || ""}</svg>`;

const vnd = (n) => C.fmtVND(n);
const dishName = (id) => (C.S.dishes || []).find((d) => d.id === id)?.vi || id;
const foodImg = (id) => (C.S.assets?.food?.has(id) ? `assets/food/${id}.webp` : "");
const zoneName = (z) => String(C.S.prices?.[z]?.en || C.S.prices?.[z]?.name || z).split(" · ")[0];
const sightName = (zone, ref) => {
  const i = Number(String(ref).split(":")[1]);
  return C.S.maps?.[zone]?.landmarks?.[i]?.n || "";
};

/* ── gợi ý: nhãn dịch được, nội dung gửi đi luôn là câu chuẩn đọc được ── */
const GOI_Y = [
  { icon: "noodle", label: "Noodle crawl", text: "2 days in Hội An, noodles and coffee" },
  { icon: "cal", label: "Weekend, small budget", text: "A weekend in Hà Nội, noodles and snacks, 1 million" },
  { icon: "fish", label: "Seafood & sweets", text: "3 days in Đà Nẵng, seafood and sweets" },
  { icon: "coffee", label: "Street food day", text: "1 day in Sài Gòn, street food and coffee" },
];

/* ═════════ mở / đóng ═════════ */
export function open(ctx, openTrips) {
  C = ctx;
  onTrips = openTrips || null;
  wire();
  MSG = []; ATT = []; DEEP = false;
  const r = root();
  r.hidden = false;
  document.body.classList.add("kh-open");
  shell();
  renderMsgs();
  setTimeout(() => $("#khIn")?.focus(), 80);
}

function close() {
  const r = root();
  if (r) { r.hidden = true; r.innerHTML = ""; }
  document.body.classList.remove("kh-open");
  for (const a of ATT) if (a.url) URL.revokeObjectURL(a.url);
  ATT = [];
  busy = false;
}

/* ═════════ vẽ ═════════
   Khung (đầu trang + ô nhập) dựng MỘT lần; chỉ vùng tin nhắn và hàng tệp đính kèm
   được vẽ lại. Gõ chữ, tiêu điểm và con trỏ không bao giờ bị phá, và thẻ kế hoạch
   cũ không bị dựng lại mỗi lần bước tiến độ đổi. */
function shell() {
  const r = root();
  if (!r) return;
  r.innerHTML = `
    <header class="kh-top">
      <button class="kh-rb" data-kh="close" aria-label="${esc(T("Close"))}">${ic("x")}</button>
      <b class="kh-title">${ic("spark", "kh-sp")}${esc(T("Plan with AI"))}</b>
      <button class="kh-rb" id="khReset" data-kh="reset" aria-label="${esc(T("New plan"))}" disabled>${ic("plus")}</button>
    </header>
    <main class="kh-main" id="khMain"></main>
    <form class="kh-comp" data-kh="form" autocomplete="off">
      <div class="kh-att" id="khAtt" hidden></div>
      <div class="kh-row">
        <button type="button" class="kh-pl" data-kh="attach" aria-label="${esc(T("Attach a photo or file"))}">${ic("clip")}</button>
        <textarea id="khIn" rows="1" maxlength="300" placeholder="${esc(T("Describe your trip…"))}" aria-label="${esc(T("Describe your trip…"))}"></textarea>
        <button type="submit" class="kh-send" id="khSend" disabled aria-label="${esc(T("Send"))}">${ic("send")}</button>
      </div>
      <div class="kh-modes"><button type="button" class="kh-deep" id="khDeep" data-kh="deep" aria-pressed="false">${ic("spark")}${esc(T("Deep research"))}</button></div>
      <input type="file" id="khFile" accept="image/*,.txt,.md,.csv,.json,text/plain" multiple hidden>
    </form>`;
}

function renderMsgs() {
  const m = $("#khMain");
  if (!m) return;
  const trong = !MSG.length;
  const ten = (C.tenNguoi?.() || "").trim();
  m.innerHTML = trong ? hello(ten) : MSG.map(msgHtml).join("");
  const rb = $("#khReset"); if (rb) rb.disabled = trong;
  if (!trong) m.scrollTop = m.scrollHeight;
}

/** Chỉ thay tin tiến độ (tin cuối), không dựng lại cả hội thoại. */
function setTyping(tp) {
  const m = $("#khMain");
  const last = m?.lastElementChild;
  if (!last) return;
  last.outerHTML = msgHtml(tp);
  m.scrollTop = m.scrollHeight;
}

function renderAtt() {
  const el = $("#khAtt");
  if (!el) return;
  el.hidden = !ATT.length;
  el.innerHTML = ATT.map((a) => `<span class="kh-ac${a.busy ? " busy" : ""}">${a.kind === "image" && a.url ? `<img src="${esc(a.url)}" alt="">` : ic("clip")}
    <i>${esc(a.name)}</i>${a.busy ? `<em>${esc(T("Reading…"))}</em>` : ""}<button type="button" data-kh="rmatt" data-i="${esc(a.id)}" aria-label="${esc(T("Remove"))}">${ic("x")}</button></span>`).join("");
  sendOk();
}
function sendOk() {
  const s = $("#khSend"), a = $("#khIn");
  if (s) s.disabled = busy || ATT.some((x) => x.busy) || !((a?.value || "").trim() || ATT.length);
}

function hello(ten) {
  return `<section class="kh-hello">
    <span class="kh-orb" aria-hidden="true">${ic("spark")}</span>
    <h1><span class="l">${esc(T("Where to next,"))}</span><b>${esc(ten || zoneName(C.S.zone))}?</b></h1>
    <div class="kh-sug">${GOI_Y.map((g, i) => `<button class="kh-sg t${i}" data-kh="sug" data-i="${i}"><span class="kh-sgi">${ic(g.icon)}</span><span>${esc(T(g.label))}</span></button>`).join("")}</div>
  </section>`;
}

function msgHtml(m) {
  if (m.role === "user") {
    const att = (m.att || []).map((x) => `<span class="kh-ac sent">${x.kind === "image" && x.url ? `<img src="${esc(x.url)}" alt="">` : ic("clip")}<i>${esc(x.name)}</i></span>`).join("");
    return `<div class="kh-me">${att ? `<div class="kh-atts">${att}</div>` : ""}${m.text ? `<p>${esc(m.text)}</p>` : ""}</div>`;
  }
  if (m.typing && m.deep) {
    return `<div class="kh-ai"><div class="kh-card kh-steps" aria-live="polite"><p class="kh-lead">${esc(T("Deep research"))}</p>
      <ol>${BUOC_SAU.map((k, i) => `<li class="${i < m.step ? "done" : i === m.step ? "now" : ""}"><span class="kh-sd">${i < m.step ? ic("check") : ""}</span>${esc(T(k))}</li>`).join("")}</ol></div></div>`;
  }
  if (m.typing) return `<div class="kh-ai"><span class="kh-av">${ic("spark")}</span><div class="kh-dots" aria-label="…"><i></i><i></i><i></i></div></div>`;
  return `<div class="kh-ai"><span class="kh-av">${ic("spark")}</span><div class="kh-card">${planHtml(m.plan)}</div></div>`;
}

function chips(p) {
  const out = [`<span class="kh-ch">${ic("pin")}${esc(zoneName(p.zone))}</span>`,
    `<span class="kh-ch">${ic("cal")}${p.days} ${esc(T("Days"))}</span>`];
  if (p.people > 1) out.push(`<span class="kh-ch">${p.people} ${esc(T("people"))}</span>`);
  if (p.budgetVnd) out.push(`<span class="kh-ch">≤ ${esc(vnd(p.budgetVnd))}</span>`);
  for (const k of p.soThich.slice(0, 3)) out.push(`<span class="kh-ch">${esc(T(THICH_LABEL[k] || k))}</span>`);
  return `<div class="kh-chs">${out.join("")}</div>`;
}
const THICH_LABEL = { noodles: "Noodles", rice: "Rice", snack: "Snacks", coffee: "Coffee", sweet: "Sweets", seafood: "Seafood" };

const BUOI_ICON = { morning: "sun", lunch: "noodle", afternoon: "coffee", dinner: "moon" };
const BUOI_NHAN = { morning: "Morning", lunch: "Lunch", afternoon: "Afternoon", dinner: "Dinner" };

const mapsLink = (q) => q.mapsUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([q.name, q.street].filter(Boolean).join(" "))}`;
const saoHtml = (q) => q.rating ? `<span class="kh-rt">${ic("star")}${q.rating.toFixed(1)}${q.reviews ? ` <em>(${q.reviews.toLocaleString("en-US")} ${esc(T("reviews"))})</em>` : ""}</span>` : "";

function quanHtml(q, them = []) {
  if (!q) return `<p class="kh-q none">${esc(T("No shop tracked yet"))}</p>`;
  return `<div class="kh-q">
    <small>${esc(T(q.match === "near" ? "Popular nearby" : "Where to eat"))}</small>
    <b>${esc(q.name)}</b>${saoHtml(q)}
    ${q.street ? `<span class="kh-ad">${ic("pin")}${esc(q.street)}</span>` : ""}
    <a class="kh-map" href="${esc(mapsLink(q))}" target="_blank" rel="noopener noreferrer">${esc(T("Open in Maps"))}</a>
    ${them.length ? `<div class="kh-alt"><small>${esc(T("More top-rated places"))}</small>${them.map((x) => `<a href="${esc(mapsLink(x))}" target="_blank" rel="noopener noreferrer"><b>${esc(x.name)}</b>${saoHtml(x)}<span>${esc(x.street)}</span></a>`).join("")}</div>` : ""}
  </div>`;
}

function itemHtml(it) {
  if (it.kind === "sight") {
    return `<li class="kh-it sight">
      ${it.walkMin ? `<span class="kh-wk">${ic("walk")}${it.walkMin} ${esc(T("min walk"))}</span>` : ""}
      <b>${it.star ? ic("star", "kh-st") : ""}${esc(it.name)}</b>
      ${it.en && it.en !== it.name ? `<small>${esc(it.en)}</small>` : ""}
      ${it.note ? `<p>${esc(it.note)}</p>` : ""}
    </li>`;
  }
  if (it.kind === "premium") {
    return `<li class="kh-it eat">
      <div class="kh-eh"><b>${esc(it.name)}</b><span>${esc(vnd(it.lo))}–${esc(vnd(it.hi))}</span></div>
      <div class="kh-q"><small>${esc(T("Fine dining"))}</small><span class="kh-ad">${esc(it.segment || "")}</span>
        <span class="kh-ad">${esc(T("Price published by the venue"))}${it.src ? ` · <a href="${esc(it.src)}" target="_blank" rel="noopener noreferrer">${esc(T("Source"))}</a>` : ""}</span></div>
    </li>`;
  }
  const img = foodImg(it.dishId);
  return `<li class="kh-it eat">
    <div class="kh-eh">${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : ""}<b>${esc(dishName(it.dishId))}</b>
      <span>${it.gia ? `${esc(vnd(it.gia.lo))}–${esc(vnd(it.gia.hi))}` : "—"}</span></div>
    ${quanHtml(it.quan, it.them || [])}
  </li>`;
}

function checksHtml(p) {
  const qs = (p.lich || []).flatMap((L) => L.buoi.flatMap((b) => b.meals.flatMap((m) => (m.quan ? [m.quan, ...(m.them || [])] : []))));
  const rated = qs.filter((q) => q.rating);
  const cao = rated.filter((q) => q.rating >= 4).length;
  const tb = rated.length ? rated.reduce((s, q) => s + q.rating, 0) / rated.length : 0;
  const walk = (p.lich || []).map((L) => L.buoi.reduce((s, b) => s + b.stops.reduce((t, x) => t + (x.walkMin || 0), 0), 0));
  const tbWalk = walk.length ? Math.round(walk.reduce((a, b) => a + b, 0) / walk.length) : 0;
  const hi = (p.lich || []).reduce((s, L) => s + L.hi, 0);
  const dong = [
    rated.length ? `${cao}/${rated.length} ${T("places rated 4.0 or higher")}` : "",
    tb ? `${T("Average rating")}: ${tb.toFixed(1)}` : "",
    tbWalk ? `${T("Walking per day")}: ${tbWalk} ${T("min")}` : "",
    p.budgetVnd && hi ? `${T("Budget used")}: ${Math.round(hi / p.budgetVnd * 100)}%` : "",
    T("All prices come from Nón Lá price ranges"),
  ].filter(Boolean);
  return `<section class="kh-chk"><h4>${ic("check")}${esc(T("How this plan was checked"))}</h4><ul>${dong.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
    ${p.plan?.nguon === "local" ? `<p class="kh-warn">${esc(T("The model did not answer, so this plan uses local data only"))}</p>` : ""}
    ${p.doc?.length ? `<p class="kh-doc">${esc(T("Read from your attachments"))}: ${p.doc.map((x) => esc(x)).join(" · ")}</p>` : ""}</section>`;
}

function planHtml(p) {
  let lo = 0, hi = 0, seed = false;
  const items = C.S.prices?.[p.zone]?.items || {};
  const dias = (p.lich || []).map((L, i) => {
    lo += L.lo; hi += L.hi; seed = seed || conSeed(items, L.co);
    return `<div class="kh-day">
      <div class="kh-dh"><b>${esc(T("Day"))} ${i + 1}</b><span>${L.hi > 0 ? `${esc(vnd(L.lo))}–${esc(vnd(L.hi))}` : "—"}</span></div>
      ${p.plan.days[i]?.why ? `<p class="kh-why">${esc(p.plan.days[i].why)}</p>` : ""}
      ${L.buoi.map((b) => `<section class="kh-bu"><h4>${ic(BUOI_ICON[b.key])}${esc(T(BUOI_NHAN[b.key]))}</h4>
        <ul class="kh-tl">${[...(b.key === "afternoon" ? [...b.stops, ...b.meals] : [...b.meals, ...b.stops])].map(itemHtml).join("")}</ul></section>`).join("")}
    </div>`;
  }).join("");
  let fit = "";
  if (p.budgetVnd && hi > 0) {
    const b = p.budgetVnd;
    const [cls, t] = hi <= b ? ["ok", "Within your budget"] : lo > b ? ["hi", "Above your budget"] : ["mid", "Partly within budget"];
    fit = `<span class="kh-fit ${cls}">${esc(T(t))}</span>`;
  }
  return `
    <p class="kh-lead">${esc(T("Here is your plan"))}</p>
    ${chips(p)}
    <div class="kh-sum"><div><small>${esc(T("Food, per person"))}</small><b>${hi > 0 ? `${esc(vnd(lo))}–${esc(vnd(hi))}` : "—"}</b></div><span class="kh-est">${esc(T("Estimate"))}</span></div>
    ${fit}
    ${p.budgetVnd && hi > 0 && hi < p.budgetVnd ? `<p class="kh-left">${esc(T("Left for stay, transport and tickets"))}: <b>${esc(vnd(p.budgetVnd - hi))}</b>+</p>` : ""}
    ${dias}
    ${p.deep ? checksHtml(p) : ""}
    <p class="kh-note">${esc(T("Food and dining only. Stay, transport and tickets are not included."))} ${esc(T(seed ? "From Nón Lá reference ranges, not surveyed yet. Estimates, not quotes." : "From Nón Lá price ranges. Estimates, not quotes."))}</p>
    <div class="kh-act">
      <button class="kh-btn pri" data-kh="use" data-i="${p.id}">${esc(T("Use this plan"))}</button>
      <button class="kh-btn" data-kh="share" data-i="${p.id}">${ic("share")}${esc(T("Share"))}</button>
    </div>`;
}

/* ═════════ gửi yêu cầu → kế hoạch ═════════ */
const refsDe = (zone) => (C.S.maps?.[zone]?.landmarks || [])
  .map((l, i) => ({ ref: `sight:${i}`, star: !!l.star, an: !!l.an }))
  .filter((x) => !x.an).sort((a, b) => Number(b.star) - Number(a.star)).map((x) => x.ref);

async function lap(p, { deep = false, must = null, onStep = () => {} } = {}) {
  const items = C.S.prices?.[p.zone]?.items || {};
  const tatCa = refsDe(p.zone).slice(0, 12);
  const cho = monCuaVung(p.zone, items, C.S.dishes || []);
  const geo = C.S.maps?.[p.zone];
  // Nơi người dùng đã nhắc trong tệp/tin nhắn được cho vào tập hợp lệ để kế hoạch dùng được.
  const refs = [...new Set([...tatCa, ...(must?.sights || [])])];
  onStep(1);
  const local = chonCucBo({ items, nhomOf: nhomCuaDanhMuc(C.S.dishes || []), soThich: p.soThich, days: p.days, moc: tatCa, cho });
  let plan = null;
  onStep(2);
  try {
    const ctl = new AbortController(); const hen = setTimeout(() => ctl.abort(), deep ? 55_000 : 14_000);
    const r = await fetch(diemTroLy().replace("/api/tro-ly", "/api/ke-hoach"), {
      method: "POST", headers: { "Content-Type": "application/json" }, signal: ctl.signal,
      body: JSON.stringify({ zone: p.zone, days: p.days, soThich: p.soThich, ...(deep ? { deep: true } : {}) }),
    });
    clearTimeout(hen);
    if (r.ok) plan = kiemAI((await r.json()).plan, { dishIds: new Set(cho), refs: new Set(refs), days: p.days, ...(deep ? { whyMax: WHY_MAX_SAU } : {}) });
  } catch { /* mất mạng / model tắt: dùng kế hoạch cục bộ */ }
  if (!plan) plan = local;
  onStep(3);
  const nhomOf = nhomCuaDanhMuc(C.S.dishes || []);
  // Món/nơi đã nhắc trong tệp đính kèm: thêm vào ngày còn ít nhất nếu chưa có.
  const days = plan.days.map((d) => ({ ...d, meals: [...(d.meals || [])], stops: [...(d.stops || [])] }));
  const dau = [];
  for (const r of must?.sights || []) {
    if (days.some((d) => d.stops.includes(r))) continue;
    const d = days.filter((x) => x.stops.length < 5).sort((a, b) => a.stops.length - b.stops.length)[0];
    if (d) { d.stops.push(r); dau.push(sightName(p.zone, r)); }
  }
  for (const id of must?.dishes || []) {
    if (days.some((d) => d.meals.includes(id)) || !items[id]) continue;
    const d = days.filter((x) => x.meals.length < 5).sort((a, b) => a.meals.length - b.meals.length)[0];
    if (d) { d.meals.push(id); dau.push(dishName(id)); }
  }
  // Có ngân sách: thêm món/bữa cao cấp cho tới khi cận trên tiền ăn gần ngân sách (không vượt).
  const day = lapNganSach({ days, items, dishes: C.S.dishes || [], nhomOf, soThich: p.soThich, budget: p.budgetVnd || 0,
    zone: p.zone, venues: C.S.premium?.venues || [] });
  plan = { ...plan, days: day.days };
  const dung = new Set();                 // một quán không xuất hiện hai lần trong cả kế hoạch
  const lich = plan.days.map((d) => lichNgay({ meals: d.meals, stops: d.stops || [], zone: p.zone, geo, items, dishes: C.S.dishes || [],
    nhomOf, places: C.S.places || [], famous: C.S.famous || [], dung, premium: d.premium || null, soQuan: deep ? 3 : 1 }));
  onStep(4);
  return { ...p, deep, doc: dau, plan: { ...plan, thich: p.soThich }, lich, stops: lich.map((L) => L.refs), id: String(Date.now()) };
}

let MEM = null;                         // điều đã hiểu từ các tin trước trong cuộc trò chuyện

async function gui(text) {
  const t = String(text || "").trim();
  if ((!t && !ATT.length) || busy || ATT.some((x) => x.busy)) return;
  busy = true;
  const att = ATT; ATT = [];
  const deep = DEEP;
  MSG.push({ role: "user", text: t, att: att.map((a) => ({ name: a.name, kind: a.kind, url: a.url })) });
  const tp = { role: "ai", typing: true, deep, step: 0 };
  MSG.push(tp);
  renderMsgs(); renderAtt();
  const dungBuoc = (i) => { if (deep) { tp.step = i; setTyping(tp); } };
  const full = [t, ...att.map((a) => a.text)].join("\n").slice(0, 12_000);
  const zones = Object.keys(C.S.prices || {});
  /* Nhớ cuộc trò chuyện: điều người dùng đã nói ở tin trước (nơi đi, số ngày, ngân sách, sở thích)
     giữ nguyên cho tới khi họ nói điều khác. Tin chỉ nói "ngân sách 3tr" vẫn là kế hoạch Hà Nội cũ. */
  const p = hieuYeuCau(full, { zoneCur: MEM?.zone || C.S.zone, zones });
  if (MEM) {
    if (p.doan.includes("zone")) p.zone = MEM.zone;
    if (p.zone === MEM.zone) {
      if (p.doan.includes("days")) p.days = MEM.days;
      else if (/(^|\s)(thêm|them|more|another|extra|nữa)(\s|$)/i.test(t)) p.days = Math.min(7, MEM.days + p.days);   // "thêm 1 ngày" cộng vào số ngày cũ
      if (p.doan.includes("thich")) p.soThich = MEM.soThich;
      if (!p.budgetVnd) p.budgetVnd = MEM.budgetVnd;
      if (p.people === 1 && MEM.people > 1) p.people = MEM.people;
    }
  }
  const geo = C.S.maps?.[p.zone];
  const moi = docMucTieu(full, { landmarks: geo?.landmarks || [], dishes: C.S.dishes || [], items: C.S.prices?.[p.zone]?.items || {} });
  const cu = MEM && MEM.zone === p.zone ? MEM.must : { sights: [], dishes: [] };
  const must = { sights: [...new Set([...cu.sights, ...moi.sights])].slice(0, 8), dishes: [...new Set([...cu.dishes, ...moi.dishes])].slice(0, 8) };
  MEM = { zone: p.zone, days: p.days, budgetVnd: p.budgetVnd || null, soThich: p.soThich, people: p.people, must };
  const kq = await lap(p, { deep, must: must.sights.length || must.dishes.length ? must : null, onStep: dungBuoc });
  MSG = MSG.filter((m) => !m.typing);
  MSG.push({ role: "ai", plan: kq });
  busy = false;
  renderMsgs();
  sendOk();
  setTimeout(() => $("#khIn")?.focus(), 50);
}

/* ═════════ tệp đính kèm: đọc TẠI MÁY, không gửi đi đâu ═════════ */
async function themTep(files) {
  for (const f of [...files]) {
    if (ATT.length >= 3) break;
    const anh = /^image\//.test(f.type);
    if (!anh && !/\.(txt|md|csv|json)$/i.test(f.name) && f.type !== "text/plain") { C.toast(T("Could not read that file")); continue; }
    if (f.size > (anh ? 10_000_000 : 400_000)) { C.toast(T("Could not read that file")); continue; }
    const a = { id: `a${++khTick}`, name: f.name.slice(0, 40), kind: anh ? "image" : "text", url: anh ? URL.createObjectURL(f) : "", text: "", busy: true };
    ATT.push(a); renderAtt();
    try {
      a.text = anh ? String((await C.ocrImage?.(f)) || "") : (await f.text()).slice(0, 10_000);
      if (anh && !a.text.trim()) C.toast(T("No readable text in that image"));
    } catch { C.toast(T("Could not read that file")); }
    a.busy = false; renderAtt();
  }
}

/* ═════════ hành động ═════════ */
const hom = () => { const d = new Date(); const p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };

async function dungKeHoach(id) {
  const m = MSG.find((x) => x.plan?.id === id);
  if (!m) return;
  const p = m.plan;
  await CD.load();
  const ngay = Array.from({ length: p.days }, (_, i) => ({ stops: p.stops[i] || [] }));
  const t = CD.themChuyen({
    name: `${zoneName(p.zone)} · ${p.days}`.slice(0, 40), zone: p.zone, start: hom(), days: p.days,
    budgetVnd: p.budgetVnd || null, ngay, plan: { nguon: p.plan.nguon, thich: p.soThich, days: p.plan.days },
  });
  if (!t) return C.toast(T("Could not save"));
  try { localStorage.setItem("nl.trip.cur", t.id); } catch { /* chế độ riêng tư */ }
  C.toast(T("Plan saved"));
  close();
  onTrips?.();
}

async function chiaSe(id) {
  const m = MSG.find((x) => x.plan?.id === id);
  if (!m) return;
  const p = m.plan;
  const dong = (p.lich || []).flatMap((L, i) => [`${T("Day")} ${i + 1}${L.co.length ? ` (${vnd(L.lo)}–${vnd(L.hi)})` : ""}`,
    ...L.buoi.map((b) => `  ${T(BUOI_NHAN[b.key])}: ${[...(b.key === "afternoon" ? [...b.stops, ...b.meals] : [...b.meals, ...b.stops])]
      .map((it) => it.kind === "sight" || it.kind === "premium" ? it.name : `${dishName(it.dishId)}${it.quan ? ` @ ${it.quan.name}` : ""}`).join(" → ")}`)]);
  const text = `Nón Lá · ${zoneName(p.zone)} · ${p.days} ${T("Days")}\n${dong.join("\n")}\n${T("From Nón Lá price ranges. Estimates, not quotes.")}`;
  try {
    if (navigator.share) { await navigator.share({ text }); return; }
    await navigator.clipboard.writeText(text);
    C.toast(T("Copied"));
  } catch { /* người dùng huỷ chia sẻ */ }
}

/* ═════════ nối sự kiện (một lần) ═════════ */
function wire() {
  if (wired) return;
  wired = true;
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest?.("#v-kehoach [data-kh]");
    if (!b) return;
    const k = b.dataset.kh;
    if (k === "close") return close();
    if (k === "reset") { if (!busy) { MSG = []; MEM = null; renderMsgs(); } return; }
    if (k === "attach") return $("#khFile")?.click();
    if (k === "deep") { DEEP = !DEEP; b.setAttribute("aria-pressed", String(DEEP)); return; }
    if (k === "rmatt") { const i = ATT.findIndex((a) => a.id === b.dataset.i); if (i >= 0) { if (ATT[i].url) URL.revokeObjectURL(ATT[i].url); ATT.splice(i, 1); renderAtt(); } return; }
    if (k === "sug") { const g = GOI_Y[Number(b.dataset.i)]; if (g) gui(g.text); return; }
    if (k === "use") return dungKeHoach(b.dataset.i);
    if (k === "share") return chiaSe(b.dataset.i);
  });
  document.addEventListener("input", (ev) => {
    if (ev.target.id !== "khIn") return;
    const a = ev.target;
    a.style.height = "auto"; a.style.height = Math.min(a.scrollHeight, 120) + "px";
    sendOk();
  });
  document.addEventListener("change", (ev) => {
    if (ev.target.id !== "khFile") return;
    const fs = ev.target.files;
    if (fs?.length) themTep(fs);
    ev.target.value = "";
  });
  document.addEventListener("submit", (ev) => {
    if (ev.target.dataset?.kh !== "form") return;
    ev.preventDefault();
    const a = $("#khIn");
    const v = a?.value || "";
    if (a) { a.value = ""; a.style.height = "auto"; }
    gui(v);
  });
  document.addEventListener("keydown", (ev) => {
    if (ev.target.id !== "khIn" || ev.key !== "Enter" || ev.shiftKey || ev.isComposing) return;
    ev.preventDefault();
    $("#v-kehoach form")?.requestSubmit();
  });
}
