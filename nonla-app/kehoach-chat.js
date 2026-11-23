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

import { hieuYeuCau } from "./kehoach-parse.js";
import { SO_THICH, khungMon, conSeed, chonCucBo, kiemAI, monCuaVung } from "./khungchi.js";
import { nhomCuaDanhMuc } from "./monla.js";
import { diemTroLy } from "./tro-ly.js";
import * as CD from "./chuyendi.js";

let C = null;
let onTrips = null;
let MSG = [];           // [{role:'user'|'ai', ...}]
let busy = false;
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
  MSG = [];
  const r = root();
  r.hidden = false;
  document.body.classList.add("kh-open");
  render();
  setTimeout(() => $("#khIn")?.focus(), 80);
}

function close() {
  const r = root();
  if (r) { r.hidden = true; r.innerHTML = ""; }
  document.body.classList.remove("kh-open");
  busy = false;
}

/* ═════════ vẽ ═════════ */
function render() {
  const r = root();
  if (!r) return;
  const ten = (C.tenNguoi?.() || "").trim();
  const trong = !MSG.length;
  r.innerHTML = `
    <header class="kh-top">
      <button class="kh-rb" data-kh="close" aria-label="${esc(T("Close"))}">${ic("x")}</button>
      <b class="kh-title">${ic("spark", "kh-sp")}${esc(T("Plan with AI"))}</b>
      <button class="kh-rb" data-kh="reset" aria-label="${esc(T("New plan"))}" ${trong ? "disabled" : ""}>${ic("plus")}</button>
    </header>
    <main class="kh-main" id="khMain">
      ${trong ? hello(ten) : MSG.map(msgHtml).join("")}
    </main>
    <form class="kh-comp" data-kh="form" autocomplete="off">
      <textarea id="khIn" rows="1" maxlength="300" placeholder="${esc(T("Describe your trip…"))}" aria-label="${esc(T("Describe your trip…"))}"></textarea>
      <button type="submit" class="kh-send" id="khSend" disabled aria-label="${esc(T("Send"))}">${ic("send")}</button>
    </form>`;
  const m = $("#khMain");
  if (m && !trong) m.scrollTop = m.scrollHeight;
}

function hello(ten) {
  return `<section class="kh-hello">
    <span class="kh-orb" aria-hidden="true">${ic("spark")}</span>
    <h1><span class="l">${esc(T("Where to next,"))}</span><b>${esc(ten || zoneName(C.S.zone))}?</b></h1>
    <div class="kh-sug">${GOI_Y.map((g, i) => `<button class="kh-sg t${i}" data-kh="sug" data-i="${i}"><span class="kh-sgi">${ic(g.icon)}</span><span>${esc(T(g.label))}</span></button>`).join("")}</div>
  </section>`;
}

function msgHtml(m) {
  if (m.role === "user") return `<div class="kh-me"><p>${esc(m.text)}</p></div>`;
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

function planHtml(p) {
  const items = C.S.prices?.[p.zone]?.items || {};
  let lo = 0, hi = 0, seed = false;
  const dias = p.plan.days.map((d, i) => {
    const k = khungMon(items, d.meals);
    lo += k.lo; hi += k.hi; seed = seed || conSeed(items, k.co);
    const stops = (p.stops[i] || []).map((r) => sightName(p.zone, r)).filter(Boolean);
    return `<div class="kh-day">
      <div class="kh-dh"><b>${esc(T("Day"))} ${i + 1}</b><span>${k.co.length ? `${esc(vnd(k.lo))}–${esc(vnd(k.hi))}` : "—"}</span></div>
      ${stops.length ? `<div class="kh-stops">${stops.map((s) => `<span class="kh-stop">${ic("pin")}${esc(s)}</span>`).join("")}</div>` : ""}
      <div class="kh-meals">${k.co.map((id) => `<span class="kh-meal">${foodImg(id) ? `<img src="${esc(foodImg(id))}" alt="" loading="lazy">` : ""}<i>${esc(dishName(id))}</i></span>`).join("")}</div>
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
    ${dias}
    <p class="kh-note">${esc(T(seed ? "From Nón Lá reference ranges, not surveyed yet. Estimates, not quotes." : "From Nón Lá price ranges. Estimates, not quotes."))}</p>
    <div class="kh-act">
      <button class="kh-btn pri" data-kh="use" data-i="${p.id}">${esc(T("Use this plan"))}</button>
      <button class="kh-btn" data-kh="share" data-i="${p.id}">${ic("share")}${esc(T("Share"))}</button>
    </div>`;
}

/* ═════════ gửi yêu cầu → kế hoạch ═════════ */
const refsDe = (zone) => (C.S.maps?.[zone]?.landmarks || [])
  .map((l, i) => ({ ref: `sight:${i}`, star: !!l.star, an: !!l.an }))
  .filter((x) => !x.an).sort((a, b) => Number(b.star) - Number(a.star)).map((x) => x.ref);

async function lap(p) {
  const items = C.S.prices?.[p.zone]?.items || {};
  const tatCa = refsDe(p.zone).slice(0, 12);
  const cho = monCuaVung(p.zone, items, C.S.dishes || []);
  const local = chonCucBo({ items, nhomOf: nhomCuaDanhMuc(C.S.dishes || []), soThich: p.soThich, days: p.days, moc: tatCa, cho });
  let plan = null;
  try {
    const ctl = new AbortController(); const hen = setTimeout(() => ctl.abort(), 14_000);
    const r = await fetch(diemTroLy().replace("/api/tro-ly", "/api/ke-hoach"), {
      method: "POST", headers: { "Content-Type": "application/json" }, signal: ctl.signal,
      body: JSON.stringify({ zone: p.zone, days: p.days, soThich: p.soThich }),
    });
    clearTimeout(hen);
    if (r.ok) plan = kiemAI((await r.json()).plan, { dishIds: new Set(cho), refs: new Set(tatCa), days: p.days });
  } catch { /* mất mạng / model tắt: dùng kế hoạch cục bộ */ }
  if (!plan) plan = local;
  return { ...p, plan: { ...plan, thich: p.soThich }, stops: plan.days.map((d) => d.stops || []), id: String(Date.now()) };
}

async function gui(text) {
  const t = String(text || "").trim();
  if (!t || busy) return;
  busy = true;
  MSG.push({ role: "user", text: t });
  MSG.push({ role: "ai", typing: true });
  render();
  const zones = Object.keys(C.S.prices || {});
  const p = hieuYeuCau(t, { zoneCur: C.S.zone, zones });
  const kq = await lap(p);
  MSG = MSG.filter((m) => !m.typing);
  MSG.push({ role: "ai", plan: kq });
  busy = false;
  render();
  setTimeout(() => $("#khIn")?.focus(), 50);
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
  const items = C.S.prices?.[p.zone]?.items || {};
  const dong = p.plan.days.map((d, i) => {
    const k = khungMon(items, d.meals);
    const stops = (p.stops[i] || []).map((r) => sightName(p.zone, r)).filter(Boolean);
    return `${T("Day")} ${i + 1}: ${[...stops, ...k.co.map(dishName)].join(" · ")}${k.co.length ? ` (${vnd(k.lo)}–${vnd(k.hi)})` : ""}`;
  });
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
    if (k === "reset") { if (!busy) { MSG = []; render(); } return; }
    if (k === "sug") { const g = GOI_Y[Number(b.dataset.i)]; if (g) gui(g.text); return; }
    if (k === "use") return dungKeHoach(b.dataset.i);
    if (k === "share") return chiaSe(b.dataset.i);
  });
  document.addEventListener("input", (ev) => {
    if (ev.target.id !== "khIn") return;
    const a = ev.target;
    a.style.height = "auto"; a.style.height = Math.min(a.scrollHeight, 120) + "px";
    const s = $("#khSend"); if (s) s.disabled = !a.value.trim() || busy;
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
