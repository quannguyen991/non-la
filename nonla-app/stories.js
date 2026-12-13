/* ═══════════════════════════════════════════════════════════════
   stories.js — Tin (stories) của màn Community

   TIN Ở ĐÂY KHÔNG PHẢI "NGƯỜI NÀY ĐĂNG, NGƯỜI KIA XEM 24 GIỜ"
   Chưa có mạng xã hội thật nên chưa có người để đăng tin cho nhau, và dựng
   một hàng người giả để cho giống Facebook là bịa. Ba nguồn, đều thật:
     · của bạn   — bài ảnh của chính bạn trong 24 giờ qua (bài trên máy);
     · theo vùng — mỗi vùng một vòng: một khung GIÁ THAM KHẢO lấy từ
                   data/prices.json (p25–p75, nói rõ là tham khảo) rồi tới các
                   bài mẫu của vùng đó (nhãn Sample);
     · người bạn theo dõi — nếu họ có bài ảnh thật mới trong 24 giờ.
   Không có số người xem, không có lượt phản hồi nào được bịa ra.

   Phần dựng dữ liệu là hàm thuần (test.mjs kiểm được); phần xem là lớp phủ
   toàn màn hình gắn vào #app.
   ═══════════════════════════════════════════════════════════════ */

import { t as T } from "./i18n.js";
import * as Social from "./social.js";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export const DAY_MS = 24 * 3600e3;
export const FRAME_MS = 5500;

/* Tranh địa điểm đại diện cho từng vùng (assets/sights/<khoá>.jpg). Vùng lạ thì
   lấy mốc đầu tiên có ảnh trong maps.json. */
export const COVER = {
  "hoian-oldtown": "cho-hoi-an", "danang-hanriver": "cau-rong", "danang-mykhe": "bien-my-khe",
  "hue-citadel": "ngo-mon", "hanoi-hoankiem": "ho-hoan-kiem", "hcmc-district1": "cho-ben-thanh",
};
export const sightUrl = (k) => (k ? `assets/sights/${k}.jpg` : "");
export const dishUrl = (id) => (id ? `assets/food-tile/${id}.jpg` : "");

export function coverFor(zone, maps = {}) {
  if (COVER[zone]) return sightUrl(COVER[zone]);
  const l = (maps?.[zone]?.landmarks || []).find((x) => x.img && !x.an);
  return l ? sightUrl(l.img) : "";
}

/** "Hoi An · Old Town" → { city: "Hoi An", area: "Old Town" }. */
export function zoneLabel(cfg) {
  const [city, ...rest] = String(cfg?.en || cfg?.name || "").split("·").map((s) => s.trim());
  return { city: city || "", area: rest.join(" · ") };
}

/* Ô tròn chữ cái đầu, màu pastel cố định theo tên: cùng một người luôn cùng một màu.
   Không ảnh người nào được sinh ra — chỉ chữ cái. */
const bam = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
export const avCls = (name) => `fb-av c${(bam(name || "?") % 5) + 1}`;
export const avLetter = (name) => (String(name || "?").trim()[0] || "?").toUpperCase();
export const avHtml = (name, extra = "") =>
  `<span class="${avCls(name)}${extra ? ` ${extra}` : ""}" aria-hidden="true">${esc(avLetter(name))}</span>`;

export const kd = (n) => (Number.isFinite(n) ? `${Math.round(n / 1000)}k₫` : "");
export const range = (lo, hi) => `${Math.round(lo / 1000)}–${Math.round(hi / 1000)}k₫`;
export const vnd = (n) => `${Number(n).toLocaleString("vi-VN")}₫`;

/**
 * Ba món cho khung giá tham khảo của một vùng.
 * Ưu tiên món có trong bài mẫu của vùng (để người xem thấy cùng một món ở hai
 * chỗ) NHƯNG bỏ món nào có bài mẫu trả giá nằm ngoài p25–p75 hiện tại: dữ liệu
 * giá đã được làm mới sau khi bài mẫu được viết, và hai con số lệch nhau trên
 * cùng một vòng tin là tự mâu thuẫn. Còn thiếu thì lấy món nhiều dòng giá nhất.
 */
export function priceRows(items = {}, dishes = [], seedPosts = [], limit = 3) {
  const byId = new Map(dishes.map((d) => [d.id, d]));
  const ok = (id) => {
    const it = items[id];
    if (!it || !Number.isFinite(it.p25) || !Number.isFinite(it.p75) || it.p75 < it.p25) return false;
    return !seedPosts.some((p) => p.dishId === id && Number.isFinite(p.paidVnd) && (p.paidVnd < it.p25 || p.paidVnd > it.p75));
  };
  const picked = [];
  for (const p of seedPosts) if (ok(p.dishId) && !picked.includes(p.dishId)) picked.push(p.dishId);
  const rest = Object.keys(items).filter((id) => ok(id) && !picked.includes(id) && byId.has(id))
    .sort((a, b) => (items[b].n || 0) - (items[a].n || 0));
  return [...picked, ...rest].slice(0, limit).map((id) => {
    const d = byId.get(id);
    return { id, vi: d?.vi || id, en: d?.en || "", lo: items[id].p25, hi: items[id].p75 };
  });
}

/** Tin của một vùng: khung giá + mỗi bài mẫu một khung. null nếu không có gì để xem. */
export function zoneGroup(zone, cfg, { dishes = [], seedPosts = [], maps = {} } = {}) {
  const cover = coverFor(zone, maps);
  const rows = priceRows(cfg?.items, dishes, seedPosts);
  const byId = new Map(dishes.map((d) => [d.id, d]));
  const frames = [];
  if (rows.length) frames.push({ type: "price", id: `${zone}:price`, bg: cover, rows });
  for (const p of seedPosts) {
    const d = byId.get(p.dishId);
    frames.push({
      type: "post", id: `${zone}:${p.id}`, postId: p.id, bg: cover, img: dishUrl(p.dishId),
      who: p.authorName, country: p.authorCountry || "", paid: p.paidVnd ?? null,
      dish: d?.vi || "", dishEn: d?.en || "", body: p.body || "", sample: true,
    });
  }
  if (!frames.length) return null;
  const { city, area } = zoneLabel(cfg);
  return { id: `zone:${zone}`, kind: "zone", zone, label: city, sub: area, cover, frames, sig: String(frames.length), sample: true };
}

/** Ảnh thật hoặc story tự tạo trong 24 giờ → các khung `photo` / `custom`. */
export const MY_STORIES_KEY = "nl.stories.mine.v1";

export function loadCustomStories(now = Date.now()) {
  try {
    const raw = JSON.parse(localStorage.getItem(MY_STORIES_KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw.filter((s) => s && (now - Date.parse(s.createdAt || 0)) < DAY_MS);
  } catch { return []; }
}

function saveCustomStory(item) {
  const cur = loadCustomStories();
  cur.push(item);
  try { localStorage.setItem(MY_STORIES_KEY, JSON.stringify(cur.slice(-12))); return true; } catch { return false; }
}

export function photoFrames(posts, imgOf, now = Date.now()) {
  return (posts || [])
    .filter((p) => Date.parse(p.createdAt) > now - DAY_MS && imgOf(p))
    .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt))
    .map((p) => ({
      type: "photo", id: `p:${p.id}`, postId: p.id, img: imgOf(p), who: p.authorName || "",
      paid: p.paidVnd ?? null, body: p.body || "", at: p.createdAt,
    }));
}

/**
 * Toàn bộ hàng tin, theo thứ tự hiển thị. `follows(name)` cho biết có theo dõi
 * tên đó không. Hàm thuần: không đọc DOM, không gọi mạng.
 */
export function buildGroups({ zone, prices = {}, dishes = [], seedAll = {}, maps = {}, mine = [], customMine = [], posts = [], imgOf = () => "", follows = () => false, now = Date.now() } = {}) {
  const out = [];
  const customFrames = (customMine || [])
    .filter((c) => c && Date.parse(c.createdAt) > now - DAY_MS)
    .map((c) => ({
      type: "custom", id: `cs:${c.id}`, postId: null, img: c.img || "", bgCss: c.bgCss || "",
      who: c.who || "You", body: c.body || "", sticker: c.sticker || "", at: c.createdAt,
    }));
  const myFrames = [...photoFrames(mine, imgOf, now), ...customFrames];
  if (myFrames.length) {
    const last = myFrames[myFrames.length - 1];
    out.push({ id: "mine", kind: "mine", label: "", cover: last.img || coverFor(zone, maps), frames: myFrames, sig: last.id });
  }
  const by = new Map();
  for (const p of posts || []) {
    const n = String(p.authorName || "").trim();
    if (!n || !follows(n)) continue;
    (by.get(n) || by.set(n, []).get(n)).push(p);
  }
  for (const [n, ps] of by) {
    const fr = photoFrames(ps, imgOf, now);
    if (fr.length) out.push({ id: `follow:${n}`, kind: "follow", label: n, cover: fr[fr.length - 1].img, frames: fr, sig: fr[fr.length - 1].id });
  }
  const order = [zone, ...Object.keys(prices)].filter((z, i, a) => z && prices[z] && a.indexOf(z) === i);
  for (const z of order) {
    const g = zoneGroup(z, prices[z], { dishes, seedPosts: seedAll[z] || [], maps });
    if (g) out.push(g);
  }
  return out;
}

/* ── đã xem ─────────────────────────────────────────────────── */
const SEEN_KEY = "nl.stories.seen";
const readSeen = () => { try { return JSON.parse(localStorage.getItem(SEEN_KEY) || "{}") || {}; } catch { return {}; } };
export const daXem = (g) => readSeen()[g.id] === g.sig;
export function danhDauDaXem(g) {
  const m = readSeen(); m[g.id] = g.sig;
  try { localStorage.setItem(SEEN_KEY, JSON.stringify(m)); } catch { /* chế độ riêng tư */ }
}

/* ── nạp giá tham khảo ──────────────────────────────────────── */
let PRICES = null;
export async function loadPrices() {
  if (PRICES) return PRICES;
  try { PRICES = (await (await fetch("data/prices.json")).json()).zones || {}; } catch { PRICES = {}; }
  return PRICES;
}

/* ── HTML của hàng tin ──────────────────────────────────────── */
const IC = {
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
  photo: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="4" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="9" cy="10" r="1.8" fill="currentColor"/><path d="M4 18l5-5 4 4 3-3 4 4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5h16v11H11l-4.5 3.5v-3.5H4z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>',
  heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>',
};

export function stripHtml(groups) {
  const add = `<button class="fb-sc fb-sc-add" data-cact="storynew" aria-label="${esc(T("Your story"))}">
    <span class="fb-sc-top">${IC.photo}</span><span class="fb-sc-plus">${IC.plus}</span>
    <b>${esc(T("Your story"))}</b></button>`;
  const cards = groups.map((g, i) => `<button class="fb-sc${daXem(g) ? " seen" : ""}" data-cstory="${i}">
      ${g.cover ? `<img src="${esc(g.cover)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ""}
      <b>${g.kind === "mine" ? esc(T("Your story")) : esc(g.label)}${g.sub ? `<small>${esc(g.sub)}</small>` : ""}</b></button>`).join("");
  return `<div class="fb-strip" role="list" aria-label="${esc(T("Stories"))}">${add}${cards}</div>`;
}

/* ── trình xem ──────────────────────────────────────────────── */
let V = null;
export const isOpen = () => !!V;

export function closeViewer() {
  if (!V) return;
  clearTimeout(V.t);
  document.removeEventListener("keydown", V.key);
  V.root.remove();
  const done = V.onClose;
  V = null;
  done?.();
}

function frameHtml(f) {
  const bg = f.bg || f.img || "";
  if (f.type === "price") {
    return `<div class="stv-bg"><img src="${esc(bg)}" alt=""></div><div class="stv-shade"></div>
      <div class="stv-card">
        <h4>${esc(T("Reference prices"))}</h4>
        <ul>${f.rows.map((r) => `<li><span><b>${esc(r.vi)}</b>${r.en ? `<small>${esc(r.en)}</small>` : ""}</span><em>${esc(range(r.lo, r.hi))}</em></li>`).join("")}</ul>
        <p>${esc(T("A reference range from Nón Lá's data, not a verdict."))}</p>
      </div>`;
  }
  if (f.type === "post") {
    return `<div class="stv-bg blur"><img src="${esc(bg)}" alt=""></div><div class="stv-shade"></div>
      <div class="stv-dish"><img src="${esc(f.img)}" alt="" onerror="this.remove()"></div>
      <div class="stv-cap">
        ${f.paid ? `<span class="stv-pill">${esc(vnd(f.paid))}${f.dish ? `<small>${esc(f.dish)}</small>` : ""}</span>` : ""}
        <p>${esc(f.body)}</p>
        <span class="stv-by">${esc(f.who)}${f.country ? ` · ${esc(f.country)}` : ""}</span>
      </div>`;
  }
  if (f.type === "custom") {
    return `${f.img ? `<div class="stv-bg"><img src="${esc(f.img)}" alt=""></div>` : `<div class="stv-bg" style="background:${esc(f.bgCss || "linear-gradient(150deg,#0B2A4A,#1D6FD8)")}"></div>`}<div class="stv-shade"></div>
      <div class="stv-custom-center">
        ${f.sticker ? `<span class="stv-st-pill">${esc(f.sticker)}</span>` : ""}
        ${f.body ? `<h2>${esc(f.body)}</h2>` : ""}
      </div>`;
  }
  return `<div class="stv-bg"><img src="${esc(f.img)}" alt=""></div><div class="stv-shade"></div>
    <div class="stv-cap">
      ${f.paid ? `<span class="stv-pill">${esc(vnd(f.paid))}</span>` : ""}
      ${f.body ? `<p>${esc(f.body)}</p>` : ""}
    </div>`;
}

/**
 * Mở tin toàn màn hình.
 * @param {HTMLElement} app  phần tử #app
 * @param {object} group     một phần tử của buildGroups()
 * @param {{onThread?:(postId:string)=>void, onClose?:()=>void}} cb
 */
export function openCreator(app, { zone = "", places = [], events = [], onSaved = () => {}, onToast = () => {} } = {}) {
  if (!app) return;
  const BGS = [
    ["Sky", "linear-gradient(150deg,#0B2A4A,#2F7DE1 65%,#7CC3FF)"],
    ["Sunset", "linear-gradient(150deg,#5B1E4E,#D95B43 58%,#F3B562)"],
    ["Neon", "linear-gradient(150deg,#0F172A,#2563EB 55%,#06B6D4)"],
    ["Matcha", "linear-gradient(150deg,#114232,#2A7B62 60%,#A7E3C1)"],
    ["Gold", "linear-gradient(150deg,#2C1E0F,#8C621B 58%,#E0B93F)"],
  ];
  let chosenBg = BGS[0][1];
  let dataUrl = "";
  const spots = [
    ...(Array.isArray(events) ? events.filter((e) => e?.iconic).slice(0, 12).map((e) => e.short_name || e.name) : []),
    ...(Array.isArray(places) ? places.filter((p) => p?.zone === zone).slice(0, 16).map((p) => p.name) : []),
  ];
  const el = document.createElement("div");
  el.className = "rsh";
  el.innerHTML = `<div class="rsh-card rsh-story-studio" role="dialog" aria-label="${esc(T("Your story"))}">
    <div class="rsh-grab"></div>
    <div class="rsh-hd"><h3>${esc(T("Create 24h Story"))}</h3><button type="button" class="rsh-x" data-stx="cancel" aria-label="${esc(T("Close"))}">${IC.close}</button></div>
    <div class="stv-preview" id="stPreview" style="background:${esc(chosenBg)}">
      <img id="stPrevImg" hidden alt="">
      <div class="stv-prev-inner">
        <span class="stv-st-pill" id="stPrevTag" hidden></span>
        <p id="stPrevTxt">${esc(T("Tap to type story text…"))}</p>
      </div>
    </div>
    <div class="rsh-bgs" role="group" aria-label="Background">
      <label class="rsh-up-pill">${IC.photo}<span>${esc(T("Photo"))}</span><input id="stPhoto" type="file" accept="image/*" hidden></label>
      ${BGS.map(([nm, bg], i) => `<button type="button" class="rsh-bgdot${i === 0 ? " on" : ""}" data-stbg="${esc(bg)}" aria-label="${esc(nm)}" style="background:${esc(bg)}"></button>`).join("")}
    </div>
    <input id="stText" type="text" maxlength="140" placeholder="${esc(T("Write text on your story…"))}" aria-label="${esc(T("Write text on your story…"))}">
    <select id="stSpot" aria-label="${esc(T("Tag a place or event"))}">
      <option value="">${esc(T("Tag a place or event (optional)"))}</option>
      ${spots.map((s) => `<option value="${esc(s)}">📍 ${esc(s)}</option>`).join("")}
    </select>
    <button type="button" class="btn pri" data-stx="save">${esc(T("Publish story"))}</button>
  </div>`;
  app.append(el);
  const prevBox = el.querySelector("#stPreview");
  const prevImg = el.querySelector("#stPrevImg");
  const prevTxt = el.querySelector("#stPrevTxt");
  const prevTag = el.querySelector("#stPrevTag");
  el.querySelector("#stText").oninput = (e) => {
    const v = e.target.value.trim();
    prevTxt.textContent = v || T("Tap to type story text…");
  };
  el.querySelector("#stSpot").onchange = (e) => {
    const v = e.target.value.trim();
    prevTag.hidden = !v;
    prevTag.textContent = v ? `📍 ${v}` : "";
  };
  el.querySelector("#stPhoto").onchange = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      const im = new Image();
      im.onload = () => {
        const k = Math.min(1, 720 / Math.max(im.width, im.height, 1));
        const cv = document.createElement("canvas");
        cv.width = Math.max(1, Math.round(im.width * k));
        cv.height = Math.max(1, Math.round(im.height * k));
        cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
        dataUrl = cv.toDataURL("image/jpeg", 0.72);
        prevImg.src = dataUrl;
        prevImg.hidden = false;
      };
      im.src = String(rd.result || "");
    };
    rd.readAsDataURL(f);
  };
  el.addEventListener("click", (ev) => {
    if (ev.target === el) { el.remove(); return; }
    const bgBtn = ev.target.closest("[data-stbg]");
    if (bgBtn) {
      chosenBg = bgBtn.dataset.stbg;
      dataUrl = "";
      prevImg.hidden = true;
      prevBox.style.background = chosenBg;
      el.querySelectorAll("[data-stbg]").forEach((b) => b.classList.toggle("on", b === bgBtn));
      return;
    }
    const act = ev.target.closest("[data-stx]");
    if (!act) return;
    if (act.dataset.stx === "cancel") { el.remove(); return; }
    const body = el.querySelector("#stText").value.trim();
    const spot = el.querySelector("#stSpot").value.trim();
    if (!body && !dataUrl) { onToast(T("Add a photo or short note")); return; }
    saveCustomStory({
      id: Date.now().toString(36),
      img: dataUrl,
      bgCss: chosenBg,
      body,
      sticker: spot ? `📍 ${spot}` : "",
      zone,
      createdAt: new Date().toISOString(),
    });
    el.remove();
    onToast(T("Story shared for 24h"));
    onSaved();
  });
}

export function openViewer(app, group, cb = {}) {
  closeViewer();
  const root = document.createElement("div");
  root.className = "stv";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-label", T("Stories"));
  app.append(root);
  V = { root, group, i: 0, t: 0, onClose: cb.onClose, onThread: cb.onThread, key: null };
  danhDauDaXem(group);

  const draw = () => {
    clearTimeout(V.t);
    const f = group.frames[V.i];
    const who = group.kind === "mine" ? T("Your story") : [group.label, group.sub].filter(Boolean).join(" · ");
    const liked = f.postId != null && Social.daThich(f.postId);
    root.innerHTML = `
      <div class="stv-prog">${group.frames.map((_, k) => `<i class="${k < V.i ? "d" : k === V.i ? "c" : ""}"></i>`).join("")}</div>
      <div class="stv-head">
        ${group.cover ? `<span class="stv-av"><img src="${esc(group.cover)}" alt=""></span>` : ""}
        <b>${esc(who)}</b>
        ${f.sample ? `<span class="stv-tag">${esc(T("Sample"))}</span>` : ""}
        <button class="stv-x" data-stv="close" aria-label="${esc(T("Close"))}">${IC.close}</button>
      </div>
      <button class="stv-hit stv-prev" data-stv="prev" aria-label="${esc(T("Previous"))}"></button>
      <button class="stv-hit stv-next" data-stv="next" aria-label="${esc(T("Next"))}"></button>
      ${frameHtml(f)}
      ${f.postId != null ? `<div class="stv-bar">
        <button class="stv-reply" data-stv="thread">${IC.chat}<span>${esc(T("Comments"))}</span></button>
        <button class="stv-like${liked ? " on" : ""}" data-stv="like" aria-pressed="${liked}" aria-label="${esc(T("Like"))}">${IC.heart}</button>
      </div>` : ""}`;
    root.querySelector(".stv-prog i.c")?.style.setProperty("--ms", `${f.type === "price" ? FRAME_MS + 1500 : FRAME_MS}ms`);
    V.t = setTimeout(next, f.type === "price" ? FRAME_MS + 1500 : FRAME_MS);
  };
  const next = () => { if (!V) return; if (V.i >= group.frames.length - 1) return closeViewer(); V.i++; draw(); };
  const prev = () => { if (!V) return; if (V.i > 0) V.i--; draw(); };

  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-stv]");
    if (!b) return;
    const a = b.dataset.stv;
    if (a === "close") closeViewer();
    else if (a === "next") next();
    else if (a === "prev") prev();
    else if (a === "like") {
      const f = group.frames[V.i];
      Social.thichBai(f.postId);
      b.classList.toggle("on", Social.daThich(f.postId));
      b.setAttribute("aria-pressed", String(Social.daThich(f.postId)));
    } else if (a === "thread") {
      const id = group.frames[V.i].postId;
      const th = V.onThread;
      closeViewer();
      th?.(id);
    }
  });
  let y0 = null;
  root.addEventListener("touchstart", (e) => { y0 = e.touches[0].clientY; }, { passive: true });
  root.addEventListener("touchend", (e) => { if (y0 != null && e.changedTouches[0].clientY - y0 > 90) closeViewer(); y0 = null; }, { passive: true });
  V.key = (e) => {
    if (e.key === "Escape") closeViewer();
    else if (e.key === "ArrowRight") next();
    else if (e.key === "ArrowLeft") prev();
  };
  document.addEventListener("keydown", V.key);
  draw();
}
