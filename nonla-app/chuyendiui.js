/* ═══════════════════════════════════════════════════════════════
   chuyendiui.js — màn hình "Chuyến đi & Chi tiêu"

   Bản phác đã chọn: khung B (sổ chi tiêu: số lớn, vòng theo loại, cột theo ngày)
   cộng màn lộ trình của C (mốc có ảnh, phút đi bộ giữa các mốc, nút mở bản đồ).
   Spec: docs/chi-tieu-chuyen-di-spec.md. Lõi tính toán nằm ở chitieu.js,
   lotrinh.js, khungchi.js (thuần, có phép thử); kho ở chuyendi.js; trang xuất ở
   chuyendi-trang.js. Tệp này CHỈ vẽ và nối sự kiện.

   Số hiện ra chỉ có ba nguồn: khoản người dùng ghi, ngân sách người dùng đặt,
   và khoảng giá tham khảo của app (luôn gắn nhãn ước tính). Không có chữ nào
   phán đoán chuyến đi.

   Chuỗi giao diện đi qua T() — bản dịch ở i18n-chuyen-di.js.
   ═══════════════════════════════════════════════════════════════ */
import * as CD from "./chuyendi.js";
import { LOAI, tong, theoLoai, theoNgay, conLai, phanTram, nhapNgoaiTe, tuLuotQuet, ngan } from "./chitieu.js";
import { giaiNgay, tomTatNgay, themMoc, boMoc, doiCho } from "./lotrinh.js";
import { SO_THICH, khungMon, conSeed, chonCucBo, kiemAI, monCuaVung } from "./khungchi.js";
import { dungView, trangHTML, tenTep } from "./chuyendi-trang.js";
import { nhomCuaDanhMuc } from "./monla.js";
import { diemTroLy } from "./tro-ly.js";

/* CSS nạp ngay khi module được import (không đợi mở màn): thẻ lối vào ở tab You
   dùng chung tệp này và hiện ra trước khi người dùng mở chuyến nào. */
if (typeof document !== "undefined" && !document.querySelector('link[href="chuyendi.css"]')) {
  const l = document.createElement("link");
  l.rel = "stylesheet"; l.href = "chuyendi.css"; document.head.appendChild(l);
}

let C = null;                                   // bối cảnh do app.js đưa vào mỗi lần mở
const V = { tripId: null, day: 1 };             // đang xem chuyến nào, ngày nào
let wired = false;

const KEY_CUR = "nl.trip.cur";
const $ = (s, r = document) => r.querySelector(s);
const T = (s) => C.T(s);
const esc = (s) => C.esc(s);

/* ── icon nét một màu (24px) ─────────────────────────────── */
const P = {
  back: '<path d="m14.5 6-6 6 6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  spark: '<path d="M10.5 4l1.8 5.2L17.5 11l-5.2 1.8L10.5 18l-1.8-5.2L3.5 11l5.2-1.8Z"/><path d="M18.5 15.5l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7Z"/>',
  food: '<path d="M3 11h18a9 9 0 0 1-18 0Z"/><path d="M8 7c0-1.5 1-1.5 1-3M12 7c0-1.5 1-1.5 1-3"/>',
  move: '<rect x="4" y="4" width="16" height="13" rx="3"/><path d="M4 11h16M8 21v-4M16 21v-4"/>',
  ticket: '<path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4Z"/><path d="M14.5 7v2M14.5 11v2M14.5 15v2"/>',
  stay: '<path d="M3 18V6M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="1.8"/>',
  shop: '<path d="M5 8h14l-1 12H6Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
  wallet: '<path d="M3.5 7.5h15a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2Z"/><path d="M3.5 7.5 6 4.5h10"/><path d="M16 13.5h2.5"/>',
  walk: '<circle cx="13.5" cy="4.5" r="1.7"/><path d="m10 21 2.2-6-2.7-2.6.9-4 3.2 1.4 2.4 2.8M8 12 6.5 9"/>',
  route: '<circle cx="6" cy="18.5" r="2"/><circle cx="18" cy="5.5" r="2"/><path d="M8 18.5h6a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h6"/>',
  dl: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14"/>',
  pin: '<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11Z"/><circle cx="12" cy="10" r="2.4"/>',
  trash: '<path d="M5 7h14M9 7V5h6v2M7 7l1 13h8l1-13"/>',
  up: '<path d="m6 14 6-6 6 6"/>',
  down: '<path d="m6 10 6 6 6-6"/>',
  cal: '<rect x="4" y="5.5" width="16" height="14" rx="3"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  recv: '<path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2Z"/><path d="M9.5 8h5M9.5 12h5"/>',
  coffee: '<path d="M5 9h11v5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4Z"/><path d="M16 10h1.5a2 2 0 0 1 0 4H16"/><path d="M8 3.5v2.5M12 3.5v2.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  map: '<path d="M8 3 3 5v15l5-2 8 2 5-2V3l-5 2Z"/><path d="M8 3v15M16 5v15"/>',
};
const ic = (k, c = "") => `<svg class="cd-i ${c}" viewBox="0 0 24 24" aria-hidden="true">${P[k] || ""}</svg>`;
/** Icon dùng ngoài màn Chuyến đi (nút ở tab Nearby). */
export const icon = (k) => ic(k);
const TILE = { food: "food", move: "move", ticket: "ticket", stay: "stay", shop: "shop" };
const DONUT = { food: "#F4A261", move: "#5EA8F5", ticket: "#9B7BE8", stay: "#38BDF8", shop: "#EE7FA2" };
const TEN_LOAI = { food: "Food", move: "Transport", ticket: "Tickets", stay: "Stay", shop: "Shopping" };
const TEN_THICH = { noodles: "Noodles", rice: "Rice", snack: "Snacks", coffee: "Coffee", sweet: "Sweets", seafood: "Seafood" };
const ICON_THICH = { noodles: "food", rice: "food", snack: "food", coffee: "coffee", sweet: "food", seafood: "food" };

/* ── tiện ích ─────────────────────────────────────────────── */
const vnd = (n) => C.fmtVND(n);
const usd = (n) => C.fmtFX(n, C.S.fx);
const trip = () => CD.tripById(V.tripId);
const geoOf = (t) => C.S.maps?.[t.zone] || null;
const itemsOf = (t) => C.S.prices?.[t.zone]?.items || {};
const zoneEn = (zid) => C.S.prices?.[zid]?.en || C.S.prices?.[zid]?.name || zid;
const dishName = (id) => C.S.dishes?.find((d) => d.id === id)?.vi || id;
const hoje = () => { const d = new Date(); const p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
const ngayShort = (t, d) => CD.ngayThu(t, d).toLocaleDateString(C.curLang() === "vi" ? "vi-VN" : "en-GB", { day: "numeric", month: "short" });
const iconMon = (id) => (C.S.assets?.food?.has(id) ? `assets/food/${id}.webp` : C.S.assets?.icons?.has(id) ? `assets/icons/${id}.webp` : null);

function stopInfo(t, ref) {
  if (ref.startsWith("sight:")) {
    const l = geoOf(t)?.landmarks?.[Number(ref.slice(6))];
    return l ? { name: l.n, en: l.en || "", img: l.img ? `assets/sights/${l.img}.jpg` : null } : null;
  }
  const p = C.S.places?.find((x) => x.id === ref.slice(6));
  return p ? { name: p.name, en: "", img: null } : null;
}

/* ═════════ vỏ màn hình ═════════ */
function root() {
  let r = $("#v-chuyendi");
  if (!r) {
    r = document.createElement("section");
    r.id = "v-chuyendi"; r.hidden = true; r.setAttribute("aria-label", "Trips");
    ($("#app") || document.body).appendChild(r);
  }
  return r;
}

export function cardHTML(T = (s) => s, escf = (s) => s) {
  return `<button class="cd-entry" data-act="cdOpen">
    <span class="cd-tile ai">${ic("wallet")}</span>
    <span><b>${escf(T("Trips & spending"))}</b><small>${escf(T("Plan days and log what you spend"))}</small></span>
    ${ic("back", "cd-chev")}</button>`;
}

export async function open(ctx) {
  C = ctx;
  const r = root();
  wire();
  r.hidden = false;
  r.innerHTML = "";
  await CD.load();
  let id = null;
  try { id = localStorage.getItem(KEY_CUR); } catch { /* modo privado */ }
  if (id && CD.tripById(id)) { V.tripId = id; V.day = 1; return renderTrip(); }
  if (CD.state.trips.length) return renderList();
  renderList();
  openNew();
}

function close() {
  const r = $("#v-chuyendi");
  if (r) { r.hidden = true; r.innerHTML = ""; }
  C?.closeSheet();
}

/* ═════════ danh sách chuyến ═════════ */
function renderList() {
  V.tripId = null;
  const ts = CD.state.trips;
  root().innerHTML = `
    <div class="cd-wrap">
      <div class="cd-top"><button class="cd-circ" data-cd="close" aria-label="${esc(T("Close"))}">${ic("back")}</button>
        <b class="cd-h">${esc(T("Trips"))}</b>
        <button class="cd-circ dark" data-cd="new" aria-label="${esc(T("New trip"))}">${ic("plus")}</button></div>
      ${ts.length ? ts.map((t) => {
        const ks = CD.khoanCua(t.id);
        return `<button class="cd-trip" data-cd="pick" data-id="${esc(t.id)}">
          <span class="cd-tile ai">${ic("pin")}</span>
          <span class="cd-trip-n"><b>${esc(t.name)}</b><small>${esc(ngayShort(t, 1))} · ${t.days} ${esc(T(t.days === 1 ? "day" : "days"))}</small></span>
          <span class="cd-trip-a">${vnd(tong(ks))}</span></button>`;
      }).join("") : `<div class="cd-empty"><span class="cd-tile big">${ic("wallet", "l")}</span>
        <button class="cd-btn" data-cd="new">${ic("plus")}${esc(T("Start a trip"))}</button></div>`}
      ${CD.state.luu ? "" : `<p class="cd-note">${esc(T("Private mode: trips are lost when you close the app"))}</p>`}
    </div>`;
}

/* ═════════ chuyến mới ═════════ */
let NEW = null;
function openNew() {
  NEW = { zone: C.S.zone, days: 3 };
  const zs = Object.keys(C.S.prices || {});
  C.openSheet(`
    <h3>${esc(T("New trip"))}</h3>
    <label class="cd-lab">${esc(T("Trip name"))}<input id="cdName" class="cd-in" maxlength="40" value="${esc(zoneEn(NEW.zone))}"></label>
    <div class="cd-lab">${esc(T("Area"))}</div>
    <div class="cd-chips scroll" id="cdZones">${zs.map((z) => `<button class="cd-chip${z === NEW.zone ? " on" : ""}" data-cd="nzone" data-v="${esc(z)}">${esc(zoneEn(z))}</button>`).join("")}</div>
    <label class="cd-lab">${esc(T("Start date"))}<input id="cdStart" type="date" class="cd-in" value="${hoje()}"></label>
    <div class="cd-lab">${esc(T("Days"))}</div>
    <div class="cd-step"><button class="cd-circ" data-cd="ndays" data-v="-1" aria-label="-">−</button><b id="cdNDays">${NEW.days}</b><button class="cd-circ" data-cd="ndays" data-v="1" aria-label="+">+</button></div>
    <label class="cd-lab">${esc(T("Budget (optional)"))}<input id="cdBud" class="cd-in" inputmode="numeric" placeholder="2.000.000₫"></label>
    <button class="cd-btn" data-cd="create">${esc(T("Create"))}</button>`);
}

const soTien = (s) => Number(String(s || "").replace(/[^\d]/g, "")) || 0;

function create() {
  const t = CD.themChuyen({
    name: $("#cdName")?.value.trim() || zoneEn(NEW.zone), zone: NEW.zone,
    start: $("#cdStart")?.value || hoje(), days: NEW.days,
    budgetVnd: soTien($("#cdBud")?.value) || null,
  });
  if (!t) return C.toast(T("Enter an amount"));
  C.closeSheet();
  V.tripId = t.id; V.day = 1;
  try { localStorage.setItem(KEY_CUR, t.id); } catch { /* bỏ qua */ }
  renderTrip();
}

/* ═════════ màn chuyến ═════════ */
function donutHTML(loai, total) {
  const R = 44, CIR = 2 * Math.PI * R;
  let off = 0;
  const seg = total > 0 ? LOAI.filter((l) => loai[l] > 0).map((l) => {
    const len = (loai[l] / total) * CIR;
    const s = `<circle cx="59" cy="59" r="${R}" stroke="${DONUT[l]}" stroke-dasharray="${len.toFixed(1)} ${(CIR - len).toFixed(1)}" stroke-dashoffset="${(-off).toFixed(1)}"/>`;
    off += len; return s;
  }).join("") : "";
  return `<div class="cd-donut"><svg viewBox="0 0 118 118" aria-hidden="true"><g fill="none" stroke-width="16"><circle cx="59" cy="59" r="${R}" stroke="#EAF2FB"/>${seg}</g></svg><div class="cd-donut-c">${ic("wallet", "l")}</div></div>`;
}

function stopsHTML(t, g, di) {
  const geo = geoOf(t);
  const route = geo ? giaiNgay(g.stops, geo, C.S.places) : null;
  const leg = new Map((route?.stops || []).map((s) => [s.ref, s.legMin]));
  if (!g.stops.length) return `<p class="cd-note">${esc(T("No stops yet"))}</p>`;
  return `<div class="cd-stops">${g.stops.map((ref, i) => {
    const s = stopInfo(t, ref);
    if (!s) return "";
    return `${i && leg.get(ref) ? `<div class="cd-walk"><i></i>${ic("walk", "s")}${leg.get(ref)} ${esc(T("min"))}</div>` : ""}
      <div class="cd-stop">${s.img ? `<img src="${esc(s.img)}" alt="" loading="lazy" onerror="this.remove()">` : `<span class="cd-tile ai">${ic("pin")}</span>`}
        <span class="cd-stop-n">${esc(s.name)}${s.en ? `<small>${esc(s.en)}</small>` : ""}</span>
        <span class="cd-ctl"><button data-cd="mvup" data-ref="${esc(ref)}" aria-label="${esc(T("Move up"))}" ${i === 0 ? "disabled" : ""}>${ic("up", "s")}</button><button data-cd="mvdn" data-ref="${esc(ref)}" aria-label="${esc(T("Move down"))}" ${i === g.stops.length - 1 ? "disabled" : ""}>${ic("down", "s")}</button><button data-cd="rmstop" data-ref="${esc(ref)}" aria-label="${esc(T("Remove"))}">${ic("x", "s")}</button></span></div>`;
  }).join("")}</div>`;
}

function mealsHTML(t, di) {
  const ids = t.plan?.days?.[di]?.meals || [];
  const items = itemsOf(t);
  const k = khungMon(items, ids);
  if (!k.co.length) return "";
  const max = Math.max(...k.co.map((id) => items[id].p95)) * 1.05;
  return `<div class="cd-h3">${ic("food", "s")}${esc(T("Food"))}<span class="cd-est">${esc(T("Estimate"))}</span></div>
    ${k.co.map((id) => {
    const it = items[id], img = iconMon(id);
    return `<div class="cd-meal"><span class="cd-ico">${img ? `<img src="${esc(img)}" alt="">` : ic("food")}</span>
      <span class="cd-meal-m"><b>${esc(dishName(id))}</b><span class="cd-bar"><i style="left:${(it.p25 / max * 100).toFixed(1)}%;width:${((it.p95 - it.p25) / max * 100).toFixed(1)}%"></i><u style="left:${(it.p50 / max * 100).toFixed(1)}%"></u></span></span>
      <span class="cd-meal-r">${ngan(it.p25)}–${ngan(it.p95)}</span></div>`;
  }).join("")}
    <div class="cd-sum"><b>${vnd(k.lo)}–${vnd(k.hi)}</b><small>${esc(T(t.plan.nguon === "ai" ? "Made by AI" : "Made on this device"))}</small></div>
    <p class="cd-note">${esc(T(conSeed(items, k.co) ? "From Nón Lá reference ranges, not surveyed yet. Estimates, not quotes." : "From Nón Lá price ranges. Estimates, not quotes."))}</p>`;
}

function renderTrip() {
  const t = trip();
  if (!t) return renderList();
  try { localStorage.setItem(KEY_CUR, t.id); } catch { /* bỏ qua */ }
  if (V.day > t.days) V.day = 1;
  const ks = CD.khoanCua(t.id);
  const total = tong(ks), loai = theoLoai(ks), cl = conLai(t.budgetVnd, ks), pt = phanTram(t.budgetVnd, ks);
  const { ngay } = theoNgay(ks, t.days);
  const maxN = Math.max(1, ...ngay);
  const di = V.day - 1, g = t.ngay[di];
  const sum = geoOf(t) ? tomTatNgay(g.stops, geoOf(t), C.S.places) : { n: 0, m: 0, min: 0 };
  const dks = ks.filter((x) => x.day === V.day);
  const fxs = usd(total);

  root().innerHTML = `
  <div class="cd-wrap">
    <div class="cd-top">
      <button class="cd-circ" data-cd="list" aria-label="${esc(T("Trips"))}">${ic("back")}</button>
      <span class="cd-pill">${ic("wallet", "s")}${esc(t.name)}</span>
      <button class="cd-circ dark" data-cd="add" aria-label="${esc(T("Add expense"))}">${ic("plus")}</button>
    </div>

    <div class="cd-card cd-total">
      <div class="cd-total-l">
        <small>${esc(T("Spent"))}</small>
        <div class="cd-amt">${vnd(total)}</div>
        <small>${fxs ? `≈ ${esc(fxs)}` : ""}${t.budgetVnd ? `${fxs ? " · " : ""}${esc(T("of"))} ${vnd(t.budgetVnd)}` : ""}</small>
        ${t.budgetVnd ? `<div class="cd-bud"><i style="width:${Math.min(100, Math.max(0, pt))}%"></i></div>
          <small class="cd-left">${vnd(Math.abs(cl))} ${esc(T(cl >= 0 ? "left" : "over"))}</small>` : ""}
      </div>
      ${donutHTML(loai, total)}
    </div>

    <div class="cd-cats">${LOAI.map((l) => `<div class="cd-cat${loai[l] ? "" : " zero"}"><span class="cd-tile ${TILE[l]}" title="${esc(T(TEN_LOAI[l]))}">${ic(l)}</span><b>${loai[l] ? ngan(loai[l]) : "—"}</b></div>`).join("")}</div>

    ${t.days > 1 ? `<div class="cd-card cd-bars">${ngay.map((n, i) => `<button class="cd-col${i + 1 === V.day ? " on" : ""}" data-cd="day" data-v="${i + 1}"><em>${n ? ngan(n) : "—"}</em><span class="cd-bb" style="height:${n ? Math.max(8, Math.round(n / maxN * 78)) : 6}px"></span><span>D${i + 1}</span></button>`).join("")}</div>` : ""}

    <div class="cd-actions">
      <button class="cd-pillbtn sea" data-cd="plan">${ic("spark", "s")}${esc(T("Make a plan"))}</button>
      <button class="cd-pillbtn" data-cd="export">${ic("dl", "s")}${esc(T("Trip page"))}</button>
    </div>

    <div class="cd-days">${t.ngay.map((_, i) => `<button class="cd-day${i + 1 === V.day ? " on" : ""}" data-cd="day" data-v="${i + 1}">${esc(T("Day"))}<b>${i + 1}</b></button>`).join("")}</div>

    <div class="cd-card cd-daycard">
      <div class="cd-dayhead"><b>${esc(T("Day"))} ${V.day} · ${esc(ngayShort(t, V.day))}</b>
        ${sum.n >= 2 ? `<button class="cd-circ sm" data-cd="map" aria-label="${esc(T("Map"))}">${ic("map", "s")}</button>` : ""}</div>
      ${sum.n >= 2 ? `<div class="cd-meta"><span>${ic("route", "s")}${C.fmtDistance(sum.m)}</span><span>${ic("walk", "s")}${sum.min} ${esc(T("min"))}</span><span>${ic("pin", "s")}${sum.n}</span></div>` : ""}
      ${stopsHTML(t, g, di)}
      <button class="cd-pillbtn light" data-cd="addstop">${ic("plus", "s")}${esc(T("Add a stop"))}</button>
      ${mealsHTML(t, di)}
      ${dks.length ? `<div class="cd-h3">${ic("wallet", "s")}${esc(T("Spent"))}</div>${dks.map((x) => `<div class="cd-ent"><span class="cd-tile ${TILE[x.cat]}">${ic(x.cat)}</span>
        <span class="cd-ent-n">${esc(x.label || T(TEN_LOAI[x.cat]))}${x.src === "scan" ? `<small>${ic("recv", "s")}${esc(T("From a scan"))}</small>` : ""}</span>
        <span class="cd-ent-a">${vnd(x.vnd)}</span><button class="cd-x" data-cd="rmkhoan" data-rid="${x.rid}" aria-label="${esc(T("Remove"))}">${ic("x", "s")}</button></div>`).join("")}` : ""}
    </div>
    <p class="cd-note">${esc(T(CD.state.luu ? "Stored on this phone only. Nothing is uploaded." : "Private mode: trips are lost when you close the app"))}</p>
    <button class="cd-link" data-cd="del">${ic("trash", "s")}${esc(T("Delete trip"))}</button>
  </div>`;
}

/* ═════════ ghi khoản ═════════ */
let F = null;
function openAdd() {
  const t = trip();
  F = { cat: "food", day: V.day, cur: "vnd", label: "" };
  const rows = (C.journal() || []).map((r) => tuLuotQuet(r, dishName)).filter(Boolean).slice(0, 3);
  C.openSheet(`
    <div class="cd-bigin"><input id="cdAmt" class="cd-bigamt" inputmode="decimal" autocomplete="off" placeholder="0">
      ${C.S.fx ? `<div class="cd-cur"><button class="on" data-cd="cur" data-v="vnd">₫</button><button data-cd="cur" data-v="usd">${esc(C.S.fx.symbol || "$")}</button></div>` : ""}</div>
    <div class="cd-conv" id="cdConv"></div>
    <div class="cd-cgrid">${LOAI.map((l) => `<button class="cd-cg${l === F.cat ? " on" : ""}" data-cd="cat" data-v="${l}"><span class="cd-tile ${TILE[l]}">${ic(l)}</span><b>${esc(T(TEN_LOAI[l]))}</b></button>`).join("")}</div>
    <div class="cd-chips wrap" id="cdDays">${t.ngay.map((_, i) => `<button class="cd-chip${i + 1 === F.day ? " on" : ""}" data-cd="aday" data-v="${i + 1}">${esc(T("Day"))} ${i + 1}</button>`).join("")}</div>
    ${rows.length ? `<div class="cd-chips wrap">${rows.map((r, i) => `<button class="cd-chip scan" data-cd="fromscan" data-i="${i}">${ic("recv", "s")}${esc(r.label)} · ${ngan(r.vnd)}</button>`).join("")}</div>` : ""}
    <input id="cdLabel" class="cd-in" maxlength="60" placeholder="${esc(T("What was it for?"))}">
    <button class="cd-btn" data-cd="save">${esc(T("Save"))}</button>`);
  F.rows = rows;
  setTimeout(() => $("#cdAmt")?.focus(), 250);
}

function amountVnd() {
  const raw = $("#cdAmt")?.value || "";
  if (F.cur === "usd") {
    const a = parseFloat(raw.replace(",", "."));
    return nhapNgoaiTe(a, C.S.fx?.code || "USD", C.S.fx);
  }
  const v = soTien(raw);
  return v > 0 ? { vnd: v, orig: null } : null;
}

function convLine() {
  const el = $("#cdConv"); if (!el) return;
  const a = amountVnd();
  if (!a) { el.textContent = ""; return; }
  el.textContent = F.cur === "usd" ? `≈ ${vnd(a.vnd)}` : (usd(a.vnd) ? `≈ ${usd(a.vnd)}` : "");
  if (C.S.fx) el.textContent += ` · ${T("Reference rate")} ${C.S.fx.asOf || ""}`;
}

async function save() {
  const a = amountVnd();
  if (!a) return C.toast(T("Enter an amount"));
  const k = await CD.themKhoan({
    vnd: a.vnd, orig: a.orig, cat: F.cat, day: F.day, src: F.fromScan ? "scan" : "manual",
    label: $("#cdLabel")?.value || "", scanRid: F.scanRid ?? null,
  }, V.tripId);
  if (!k) return C.toast(T("Enter an amount"));
  C.closeSheet();
  V.day = F.day;
  renderTrip();
}

/* ═════════ điểm dừng ═════════ */
function openAddStop() {
  const t = trip(), geo = geoOf(t);
  const co = new Set(t.ngay[V.day - 1].stops);
  const ls = (geo?.landmarks || []).map((l, i) => ({ l, ref: `sight:${i}` })).filter((x) => !co.has(x.ref));
  C.openSheet(`<h3>${esc(T("Add a stop"))}</h3>
    ${ls.length ? ls.map(({ l, ref }) => `<button class="cd-pick" data-cd="stopadd" data-ref="${ref}">
      ${l.img ? `<img src="assets/sights/${esc(l.img)}.jpg" alt="" loading="lazy">` : `<span class="cd-tile ai">${ic("pin")}</span>`}
      <span><b>${esc(l.n)}</b>${l.en ? `<small>${esc(l.en)}</small>` : ""}</span></button>`).join("") : `<p class="cd-note">${esc(T("No stops yet"))}</p>`}`);
}

function setStops(refs) {
  const t = trip();
  const ngay = t.ngay.map((g, i) => (i === V.day - 1 ? { stops: refs } : g));
  CD.suaChuyen(t.id, { ngay });
}

/* ═════════ kế hoạch ═════════ */
let PL = null;
function openPlan() {
  const t = trip();
  PL = { thich: new Set(["noodles", "snack", "coffee"]), plan: null, busy: false };
  C.openSheet(`
    <div class="cd-sheet-h"><span class="cd-tile ai">${ic("spark")}</span><h3>${esc(T("Make a plan"))}</h3></div>
    <div class="cd-lab">${esc(T("Interests"))}</div>
    <div class="cd-chips wrap">${Object.keys(SO_THICH).map((k) => `<button class="cd-chip${PL.thich.has(k) ? " on2" : ""}" data-cd="thich" data-v="${k}">${ic(ICON_THICH[k], "s")}${esc(T(TEN_THICH[k]))}</button>`).join("")}</div>
    <button class="cd-btn" id="cdPlanGo" data-cd="plango">${ic("spark")}${esc(T("Make plan"))}</button>
    <div id="cdPlanRes"></div>`);
}

const refsDe = (t) => (geoOf(t)?.landmarks || []).map((l, i) => ({ ref: `sight:${i}`, star: !!l.star })).sort((a, b) => Number(b.star) - Number(a.star)).map((x) => x.ref);

async function planGo() {
  if (PL.busy) return;
  const t = trip(), items = itemsOf(t);
  PL.busy = true;
  const go = $("#cdPlanGo");
  if (go) { go.disabled = true; go.lastChild.textContent = T("Planning…"); }
  const thich = [...PL.thich];
  const tatCa = refsDe(t);
  const cho = monCuaVung(t.zone, items, C.S.dishes || []);
  const dishIds = new Set(cho);
  const local = chonCucBo({ items, nhomOf: nhomCuaDanhMuc(C.S.dishes || []), soThich: thich, days: t.days, moc: tatCa.slice(0, 12), cho });
  let plan = null, tb = false;
  try {
    const ctl = new AbortController(); const hen = setTimeout(() => ctl.abort(), 28_000);
    const r = await fetch(diemTroLy().replace("/api/tro-ly", "/api/ke-hoach"), {
      method: "POST", headers: { "Content-Type": "application/json" }, signal: ctl.signal,
      body: JSON.stringify({ zone: t.zone, days: t.days, soThich: thich }),
    });
    clearTimeout(hen);
    if (r.ok) {
      const j = await r.json();
      // Kiểm LẠI phía máy khách: lời một hàm máy chủ cũng chỉ là dữ liệu.
      plan = kiemAI(j.plan, { dishIds, refs: new Set(tatCa), days: t.days });
    } else if (r.status !== 503) tb = true;
  } catch { tb = true; }
  if (!plan) { plan = local; if (tb) C.toast(T("Could not reach the AI. Planned on this device instead.")); }
  PL.plan = { ...plan, thich }; PL.busy = false;
  const res = $("#cdPlanRes");
  if (go) { go.disabled = false; go.lastChild.textContent = T("Make plan"); }
  if (res) res.innerHTML = planPreview(t, PL.plan);
}

function planPreview(t, plan) {
  const items = itemsOf(t);
  let lo = 0, hi = 0, seed = false;
  const dias = plan.days.map((d, i) => {
    const k = khungMon(items, d.meals);
    lo += k.lo; hi += k.hi; seed = seed || conSeed(items, k.co);
    return `<div class="cd-pday"><div class="cd-pday-h"><b>${esc(T("Day"))} ${i + 1}</b><span>${k.co.length ? `${ngan(k.lo)}–${ngan(k.hi)}` : "—"}</span></div>
      <div class="cd-pm">${k.co.map((id) => `<span class="cd-pmi">${iconMon(id) ? `<img src="${esc(iconMon(id))}" alt="">` : ""}${esc(dishName(id))}</span>`).join("")}</div>
      ${d.why ? `<small>${esc(d.why)}</small>` : ""}</div>`;
  }).join("");
  return `<div class="cd-res"><div class="cd-res-h"><span class="cd-est">${esc(T("Estimate"))}</span><small>${esc(T(plan.nguon === "ai" ? "Made by AI" : "Made on this device"))}</small></div>
    <div class="cd-amt sm">${vnd(lo)}–${vnd(hi)}</div>
    ${t.budgetVnd ? `<small>${esc(T("Budget"))} ${vnd(t.budgetVnd)}</small>` : ""}
    ${dias}
    <p class="cd-note">${esc(T(seed ? "From Nón Lá reference ranges, not surveyed yet. Estimates, not quotes." : "From Nón Lá price ranges. Estimates, not quotes."))}</p>
    <button class="cd-btn" data-cd="planuse">${esc(T("Use this plan"))}</button></div>`;
}

function planUse() {
  const t = trip(), plan = PL?.plan;
  if (!plan) return;
  const ngay = t.ngay.map((g, i) => (g.stops.length ? g : { stops: plan.days[i]?.stops || [] }));
  CD.suaChuyen(t.id, { plan: { nguon: plan.nguon, thich: plan.thich, days: plan.days }, ngay });
  C.closeSheet(); renderTrip(); C.toast(T("Plan saved"));
}

/* ═════════ xuất trang ═════════ */
async function exportPage() {
  const t = trip();
  const lang = C.curLang() === "vi" ? "vi" : "en";
  const view = dungView(t, { geo: geoOf(t), places: C.S.places || [], items: itemsOf(t), dishes: C.S.dishes || [], khoan: CD.khoanCua(t.id), fx: C.S.fx });
  const html = trangHTML(view, { lang });
  const name = tenTep(view, lang);
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const file = new File([blob], name, { type: "text/html" });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: "Nón Lá" }); return; } catch { /* rơi xuống tải về */ }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
  C.toast(T("Trip page saved"));
}

/* ═════════ sự kiện ═════════ */
function onClick(e) {
  const b = e.target.closest("[data-cd]");
  if (!b || !C) return;
  const a = b.dataset.cd, v = b.dataset.v;
  const t = V.tripId ? trip() : null;
  switch (a) {
    case "close": return close();
    case "list": try { localStorage.removeItem(KEY_CUR); } catch { /* bỏ qua */ } return renderList();
    case "new": return openNew();
    case "pick": V.tripId = b.dataset.id; V.day = 1; return renderTrip();
    case "day": V.day = Number(v); return renderTrip();
    case "add": return openAdd();
    case "map": {
      const geo = geoOf(t); const r = geo && giaiNgay(t.ngay[V.day - 1].stops, geo, C.S.places, `${T("Day")} ${V.day}`);
      return r ? C.openRoute(t.zone, r) : null;
    }
    case "addstop": return openAddStop();
    case "stopadd": setStops(themMoc(t.ngay[V.day - 1].stops, b.dataset.ref)); C.closeSheet(); return renderTrip();
    case "rmstop": setStops(boMoc(t.ngay[V.day - 1].stops, b.dataset.ref)); return renderTrip();
    case "mvup": case "mvdn": {
      const s = t.ngay[V.day - 1].stops;
      setStops(doiCho(s, s.indexOf(b.dataset.ref), a === "mvup" ? -1 : 1)); return renderTrip();
    }
    case "rmkhoan": CD.xoaKhoan(Number(b.dataset.rid)); return renderTrip();
    case "plan": return openPlan();
    case "thich": {
      PL.thich.has(v) ? PL.thich.delete(v) : PL.thich.add(v);
      b.classList.toggle("on2", PL.thich.has(v)); return;
    }
    case "plango": return planGo();
    case "planuse": return planUse();
    case "export": return exportPage();
    case "del":
      return C.openSheet(`<h3>${esc(T("Delete trip"))}</h3><p class="cd-note">${esc(T("Delete this trip and its expenses? This cannot be undone."))}</p>
        <button class="cd-btn danger" data-cd="delok">${esc(T("Delete trip"))}</button><button class="cd-btn light" data-act="close">${esc(T("Close"))}</button>`);
    case "delok": CD.xoaChuyen(V.tripId); C.closeSheet(); try { localStorage.removeItem(KEY_CUR); } catch { /* bỏ qua */ } return renderList();
    // ── trong ngăn kéo ──
    case "nzone": NEW.zone = v; b.parentNode.querySelectorAll(".cd-chip").forEach((x) => x.classList.toggle("on", x === b)); {
      const n = $("#cdName"); if (n && Object.keys(C.S.prices).some((z) => zoneEn(z) === n.value)) n.value = zoneEn(v);
    } return;
    case "ndays": NEW.days = Math.min(14, Math.max(1, NEW.days + Number(v))); $("#cdNDays").textContent = NEW.days; return;
    case "create": return create();
    case "cur": F.cur = v; b.parentNode.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b)); return convLine();
    case "cat": F.cat = v; b.parentNode.querySelectorAll(".cd-cg").forEach((x) => x.classList.toggle("on", x === b)); return;
    case "aday": F.day = Number(v); b.parentNode.querySelectorAll(".cd-chip").forEach((x) => x.classList.toggle("on", x === b)); return;
    case "fromscan": {
      const r = F.rows[Number(b.dataset.i)]; if (!r) return;
      F.cur = "vnd"; F.cat = r.cat; F.fromScan = true; F.scanRid = r.scanRid;
      $("#cdAmt").value = new Intl.NumberFormat("vi-VN").format(r.vnd); $("#cdLabel").value = r.label;
      document.querySelectorAll("#sheetBody .cd-cg").forEach((x) => x.classList.toggle("on", x.dataset.v === r.cat));
      document.querySelectorAll("#sheetBody .cd-cur button").forEach((x) => x.classList.toggle("on", x.dataset.v === "vnd"));
      return convLine();
    }
    case "save": return save();
  }
}

function wire() {
  if (wired) return;
  wired = true;
  document.addEventListener("click", onClick);
  document.addEventListener("input", (e) => { if (e.target?.id === "cdAmt" && F) convLine(); });
}
