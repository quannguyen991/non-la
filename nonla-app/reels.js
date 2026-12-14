/* ═══════════════════════════════════════════════════════════════
   reels.js — Reels: video dọc ngắn, cuộn từng cái một

   HAI LOẠI REEL, VÀ NHÃN CỦA TỪNG LOẠI
     · video thật — do chính người dùng quay hoặc chọn (≤ 15 giây, ≤ 8 MB).
       Lưu NGUYÊN BLOB trong IndexedDB của máy này (localdb.js), không gửi đi
       đâu: chưa có cột video hay kho chứa trên máy chủ (supabase/reels.sql là
       bản nháp, chưa chạy). Vì chỉ nằm trên máy nên không có gì để kiểm duyệt
       công khai — lớp luật vẫn ghi lý do vào `review` để dành cho ngày có máy chủ.
     · reel ảnh MẪU — mỗi bài mẫu thành một reel: tranh địa điểm + tranh món,
       chuyển chậm, kèm số tiền bài đó đã ghi. Không ship một byte video nào, và
       luôn mang nhãn Sample.
   Không có lượt xem, không có số người theo dõi: chỉ hiện bộ đếm khi nó > 0.
   ═══════════════════════════════════════════════════════════════ */

import { t as T } from "./i18n.js";
import * as Social from "./social.js";
import * as Local from "./localdb.js";
import { luatBaiDang } from "./kiemduyet.js";
import { avHtml, vnd, sightUrl, dishUrl } from "./stories.js";
import { vuiImg } from "./vui.js";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export const MAX_MS = 15_000;
export const MAX_BYTES = 8 * 1024 * 1024;
export const MAX_CAPTION = 200;
export const IG_FILTERS = [
  ["none", "Original"],
  ["warm", "Warm Film"],
  ["coastal", "Coastal"],
  ["neon", "Night Neon"],
  ["vintage", "Vintage"],
];

function extractTikTokId(url) {
  const m = String(url || "").match(/\/video\/(\d+)/i);
  return m?.[1] || "";
}

/** Video có hợp lệ không: trả mã lỗi hoặc null. Hàm thuần. */
export function kiemVideo({ bytes, ms }) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "type";
  if (bytes > MAX_BYTES) return "size";
  if (!Number.isFinite(ms) || ms <= 0) return "type";
  if (ms > MAX_MS + 400) return "long";
  return null;
}

/**
 * Danh sách reel: video thật của người dùng trước, rồi reel ảnh mẫu.
 * `locals` là bài trên máy có `video`; `seed` là bài mẫu của vùng đang mở.
 */
function cleanReelText(s) {
  return String(s || "")
    .replace(/#[\p{L}\p{N}_-]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}
function validPriceHint(h) {
  const s = String(h || "").trim();
  if (!s) return "";
  const digits = s.replace(/[^\d]/g, "");
  if (digits && Number(digits) < 1000) return "";
  return s;
}

export function reelsFrom({ locals = [], seed = [], tiktoks = [], cover = "", videoUrl = () => "", photoUrl = () => "" } = {}) {
  const real = locals.filter((p) => p?.video || p?.tiktokId).map((p) => (p.video ? {
    id: `v:${p.id}`, postId: p.id, kind: "video", local: true,
    src: videoUrl(p), poster: photoUrl(p), filter: p.filter || "none",
    who: p.authorName || "", country: "",
    paid: p.paidVnd ?? null, dish: cleanReelText(p.placeName || ""), body: cleanReelText(p.body || ""), ms: p.videoMs || 0,
  } : {
    id: `vtt:${p.id}`, postId: p.id, kind: "tiktok", local: true, sample: false,
    videoId: p.tiktokId, url: p.tiktokUrl || "", poster: cover,
    who: p.authorName || "You", country: "", category: "travel",
    paid: p.paidVnd ?? null, dish: cleanReelText(p.placeName || ""), matchedPlace: p.placeName || "",
    body: cleanReelText(p.body || ""), likes: 1,
  }));
  if (Array.isArray(tiktoks) && tiktoks.length) {
    const ttItems = tiktoks.filter((t) => t && t.url).map((t) => {
      const placeLbl = t.matched_place || t.poi_name || "";
      const titleClean = cleanReelText(t.title || "") || cleanReelText(placeLbl) || (t.author ? `@${t.author}` : "TikTok");
      return {
        id: `tt:${t.id || t.video_id}`,
        postId: `tt-${t.id || t.video_id}`,
        kind: "tiktok",
        sample: false,
        videoId: t.video_id || "",
        url: t.url,
        poster: t.thumb || cover,
        who: t.author ? `@${t.author}` : (t.author_name || "TikTok"),
        country: "",
        category: t.category || "travel",
        paid: null,
        priceHint: validPriceHint(t.price_hint),
        dish: titleClean,
        matchedPlace: placeLbl,
        mapsUrl: t.maps_url || "",
        body: cleanReelText(t.caption || ""),
        likes: Number(t.likes || 0),
      };
    });
    return [...real, ...ttItems];
  }
  const sample = seed.map((p) => ({
    id: `s:${p.id}`, postId: p.id, kind: "photo", sample: true,
    imgs: [cover, dishUrl(p.dishId)].filter(Boolean), who: p.authorName || "", country: p.authorCountry || "",
    paid: p.paidVnd ?? null, dish: p.dishVi || "", body: p.body || "",
  }));
  return [...real, ...sample];
}

const IC = {
  heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z"/></svg>',
  chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5h16v11H11l-4.5 3.5v-3.5H4z"/></svg>',
  send: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 4 3 11l7 2.5L12.5 21z"/><path d="M10 13.5 21 4"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/></svg>',
  vid: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="3.5"/><path d="M16 11l5-3v8l-5-3z"/></svg>',
  sound: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h3.5L12 18V6L7.5 10z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
  mute: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h3.5L12 18V6L7.5 10z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>',
  trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7M10 11v5M14 11v5"/></svg>',
  feed: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="7" rx="2.5"/><rect x="4" y="14" width="16" height="6" rx="2.5"/></svg>',
  reel: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3.5" width="16" height="17" rx="4.5"/><path d="M4 9h16M9.5 3.5 12 9M14.5 3.5 17 9"/></svg>',
  map: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-10.8a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21z"/><circle cx="12" cy="10" r="2.3"/></svg>',
  save: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 3.8h11v16.4l-5.5-4-5.5 4z"/></svg>',
};
export { IC as REEL_ICONS };

/** Hàng Reels cuộn ngang trong bảng tin. Chạm một thẻ mở trình xem đúng reel đó. */
export function railHtml(items, max = 8) {
  if (!items.length) return "";
  return `<div class="fb-rail">
    <button class="fb-rl fb-rl-add" data-cact="reelnew" aria-label="${esc(T("New reel"))}">
      <span class="fb-rl-add-art">${vuiImg("mascot-photo", { size: 78 })}</span>
      <span class="fb-rl-pl">${IC.vid}</span>
      <b>${esc(T("New reel"))}</b>
      <em>+ 15s</em>
    </button>
    ${items.slice(0, max).map((r, i) => {
    const bg = r.kind === "video" || r.kind === "tiktok" ? r.poster : (r.imgs[1] || r.imgs[0]);
    const tagTxt = r.kind === "tiktok" ? "TikTok" : (r.sample ? T("Sample") : "");
    return `<button class="fb-rl" data-creel="${i}" aria-label="${esc(r.dish || r.who)}">
      ${bg ? `<img src="${esc(bg)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="if(this.dataset.fb){this.remove()}else{this.dataset.fb=1;this.src='assets/illus/quan-restaurant.jpg'}">` : ""}
      <span class="fb-rl-pl">${IC.play}</span>
      ${tagTxt ? `<span class="fb-rl-tag">${esc(tagTxt)}</span>` : ""}
      <b>${esc(r.dish || r.who)}</b>
      ${r.paid ? `<em>${esc(vnd(r.paid))}</em>` : (r.priceHint ? `<em>${esc(r.priceHint)}</em>` : "")}</button>`;
  }).join("")}</div>`;
}

/* ── trình xem toàn màn hình ───────────────────────────────── */
let R = null;
export const isOpen = () => !!R;

export function destroy() {
  if (!R) return;
  R.io?.disconnect();
  R.root.remove();
  R = null;
}

function itemHtml(r, i) {
  const liked = Social.daThich(r.postId);
  const n = Social.soThich({ id: r.postId, likes: r.likes || 0 });
  const media = r.kind === "video"
    ? `<video class="rls-vid" data-filter="${esc(r.filter || "none")}" src="${esc(r.src)}" poster="${esc(r.poster)}" playsinline loop muted preload="metadata"></video>`
    : r.kind === "tiktok"
      ? `<div class="rls-photo rls-tt-wrap" data-tt-vid="${esc(r.videoId || "")}"><img src="${esc(r.poster || "assets/illus/quan-restaurant.jpg")}" alt="${esc(r.dish || "")}" referrerpolicy="no-referrer" onerror="if(this.dataset.fb){this.style.display='none'}else{this.dataset.fb=1;this.src='assets/illus/quan-restaurant.jpg'}"></div>`
      : `<div class="rls-photo">${r.imgs.map((u, k) => `<img src="${esc(u)}" alt="" style="--k:${k}">`).join("")}</div>`;
  const saved = (() => { try { return JSON.parse(localStorage.getItem("nl.saved") || "[]").includes(String(r.postId)); } catch { return false; } })();
  const badgeTxt = r.kind === "tiktok" ? "TikTok" : (r.sample ? T("Sample") : T("This phone only"));
  return `<section class="rls-item" data-i="${i}" data-rcat="${esc(r.category || "all")}">
    ${media}<div class="rls-shade"></div>
    <span class="rls-heart-pop" aria-hidden="true">${IC.heart}</span>
    ${r.kind === "video" ? `<div class="rls-bar"><i></i></div>` : ""}
    ${r.kind === "tiktok" && r.videoId ? `<button type="button" class="rls-play-tt" data-r="playtt" aria-label="${esc(T("Play video"))}">${IC.play}<span>${esc(T("Play video"))}</span></button>` : ""}
    <span class="rls-tag">${esc(badgeTxt)}</span>
    <div class="rls-side">
      <button class="rls-a${liked ? " on" : ""}" data-r="like" aria-pressed="${liked}" aria-label="${esc(T("Like"))}"><b>${IC.heart}</b>${n ? `<span>${n}</span>` : ""}</button>
      <button class="rls-a" data-r="comment" aria-label="${esc(T("Comments"))}"><b>${IC.chat}</b></button>
      <button class="rls-a${saved ? " on" : ""}" data-r="save" aria-pressed="${saved}" aria-label="${esc(T("Save"))}"><b>${IC.save}</b></button>
      <button class="rls-a" data-r="share" aria-label="${esc(T("Share"))}"><b>${IC.send}</b></button>
      ${r.kind === "video" ? `<button class="rls-a" data-r="mute" aria-label="${esc(T("Sound"))}"><b>${R?.muted === false ? IC.sound : IC.mute}</b></button>
        <button class="rls-a" data-r="del" aria-label="${esc(T("Delete"))}"><b>${IC.trash}</b></button>` : ""}
    </div>
    <div class="rls-cap">
      <div class="rls-who">${avHtml(r.who)}<span>${esc(r.who)}${r.country ? ` · ${esc(r.country)}` : ""}</span></div>
      ${r.paid ? `<span class="rls-pill">${esc(vnd(r.paid))}${r.dish ? `<small>${esc(r.dish)}</small>` : ""}</span>` : (r.priceHint ? `<span class="rls-pill">${esc(r.priceHint)}</span>` : "")}
      ${r.matchedPlace ? `<div class="rls-loc-row">${r.mapsUrl ? `<a class="rls-loc-btn" href="${esc(r.mapsUrl)}" target="_blank" rel="noopener noreferrer">${IC.map}<span>${esc(r.matchedPlace)}</span></a>` : `<span class="rls-loc-btn">${IC.map}<span>${esc(r.matchedPlace)}</span></span>`}</div>` : ""}
      ${r.body ? `<p>${esc(r.body)}</p>` : ""}
      ${r.kind === "tiktok" && r.url ? `<a class="rls-ext-tt" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(T("Open on TikTok"))} ↗</a>` : ""}
    </div>
  </section>`;
}

/**
 * Mở trình xem Reels trong `app` (#app).
 * @param {HTMLElement} app
 * @param {{items:object[], start?:number, onView:(v:string)=>void, onThread:(postId:any)=>void,
 *          onToast:(m:string)=>void, onNew:()=>void, onDeleted:()=>void}} ctx
 */
export function show(app, ctx) {
  destroy();
  const root = document.createElement("div");
  root.className = "rls";
  root.id = "reelsRoot";
  R = { root, ctx, muted: true, io: null };
  root.innerHTML = `
    <div class="rls-chips">
      <button class="rls-chip" data-rview="feed" aria-label="${esc(T("Feed"))}">${IC.feed}<span>${esc(T("Feed"))}</span></button>
      <button class="rls-chip on" data-rview="reels">${IC.reel}<span>${esc(T("Reels"))}</span></button>
      <button class="rls-chip" data-rview="map" aria-label="${esc(T("Photo map"))}">${IC.map}<span>${esc(T("Photo map"))}</span></button>
      <button class="rls-chip rls-new" data-r="new" aria-label="${esc(T("New reel"))}">${IC.vid}</button>
    </div>
    ${ctx.items.some((x) => x.kind === "tiktok") ? `
      <div class="rls-cats" role="group" aria-label="${esc(T("Filter reels"))}">
        <button class="rls-cat on" data-rfilter="all">${esc(T("All"))}</button>
        <button class="rls-cat" data-rfilter="food">${esc(T("Food & drinks"))}</button>
        <button class="rls-cat" data-rfilter="checkin">${esc(T("Check-in"))}</button>
        <button class="rls-cat" data-rfilter="travel">${esc(T("Travel"))}</button>
      </div>` : ""}
    <div class="rls-scroll">${ctx.items.map(itemHtml).join("")}</div>`;
  app.append(root);

  const items = [...root.querySelectorAll(".rls-item")];
  const vids = () => items.map((el) => el.querySelector("video"));
  R.io = new IntersectionObserver((ents) => {
    for (const e of ents) {
      const v = e.target.querySelector("video");
      e.target.classList.toggle("active", e.isIntersecting && e.intersectionRatio >= 0.6);
      if (!v) continue;
      if (e.isIntersecting && e.intersectionRatio >= 0.6) { v.muted = R.muted; v.play().catch(() => {}); }
      else v.pause();
    }
  }, { root: root.querySelector(".rls-scroll"), threshold: [0, 0.6, 1] });
  items.forEach((el) => R.io.observe(el));

  for (const v of vids()) {
    if (!v) continue;
    const bar = v.parentElement.querySelector(".rls-bar i");
    v.addEventListener("timeupdate", () => { if (bar && v.duration) bar.style.width = `${(v.currentTime / v.duration) * 100}%`; });
  }
  const start = Math.max(0, Math.min(items.length - 1, ctx.start || 0));
  if (start) root.querySelector(".rls-scroll").scrollTop = start * root.querySelector(".rls-scroll").clientHeight;

  let lastTap = 0;
  root.addEventListener("click", async (e) => {
    const rf = e.target.closest("[data-rfilter]");
    if (rf) {
      const cat = rf.dataset.rfilter || "all";
      root.querySelectorAll("[data-rfilter]").forEach((x) => x.classList.toggle("on", x === rf));
      items.forEach((el) => {
        el.hidden = cat !== "all" && el.dataset.rcat !== cat;
      });
      root.querySelector(".rls-scroll").scrollTop = 0;
      return;
    }
    const vw = e.target.closest("[data-rview]");
    if (vw) { if (vw.dataset.rview !== "reels") ctx.onView(vw.dataset.rview); return; }
    const b = e.target.closest("[data-r]");
    const item = e.target.closest(".rls-item");
    if (!b && item) {
      const now = Date.now();
      const rObj = ctx.items[Number(item.dataset.i)];
      if (now - lastTap < 280 && rObj) {
        lastTap = 0;
        if (!Social.daThich(rObj.postId)) Social.thichBai(rObj.postId);
        const lb = item.querySelector('[data-r="like"]');
        if (lb) {
          const n = Social.soThich({ id: rObj.postId, likes: rObj.likes || 0 });
          lb.classList.add("on"); lb.setAttribute("aria-pressed", "true");
          lb.querySelector("span")?.remove();
          if (n) lb.insertAdjacentHTML("beforeend", `<span>${n}</span>`);
        }
        const pop = item.querySelector(".rls-heart-pop");
        if (pop) { pop.classList.remove("go"); void pop.offsetWidth; pop.classList.add("go"); }
        return;
      }
      lastTap = now;
      const v = item.querySelector("video");
      if (v) { if (v.paused) v.play().catch(() => {}); else v.pause(); }
      return;
    }
    if (!b) return;
    const r = ctx.items[Number(item?.dataset.i)];
    const a = b.dataset.r;
    if (a === "new") return ctx.onNew();
    if (!r) return;
    if (a === "save") {
      try {
        const list = JSON.parse(localStorage.getItem("nl.saved") || "[]");
        const k = String(r.postId);
        const idx = list.indexOf(k);
        if (idx >= 0) list.splice(idx, 1); else list.push(k);
        localStorage.setItem("nl.saved", JSON.stringify(list));
        b.classList.toggle("on", idx < 0);
        b.setAttribute("aria-pressed", String(idx < 0));
        ctx.onToast(idx < 0 ? T("Saved") : T("Removed"));
      } catch {}
      return;
    }
    if (a === "playtt") {
      const wrap = item.querySelector(".rls-tt-wrap");
      if (wrap && r.videoId && !wrap.querySelector("iframe")) {
        b.hidden = true;
        wrap.innerHTML = `<iframe class="rls-iframe" src="https://www.tiktok.com/embed/v2/${encodeURIComponent(r.videoId)}?autoplay=1" allow="autoplay; encrypted-media; fullscreen" allowfullscreen loading="lazy" title="${esc(r.dish || "TikTok video")}"></iframe>`;
      }
      return;
    }
    if (a === "like") {
      Social.thichBai(r.postId);
      const on = Social.daThich(r.postId), n = Social.soThich({ id: r.postId, likes: r.likes || 0 });
      b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on));
      b.querySelector("span")?.remove();
      if (n) b.insertAdjacentHTML("beforeend", `<span>${n}</span>`);
    } else if (a === "comment") {
      if (r.kind === "tiktok") {
        Social.sharePlace({ placeId: r.postId, name: r.matchedPlace || r.dish || "TikTok Pick", zone: ctx.zone || "", photo: r.poster, note: r.body || r.dish, by: Local.name() || "You", byMe: true });
        ctx.onToast(T("Shared spot to Friends"));
      } else {
        ctx.onThread(r.postId);
      }
    } else if (a === "share") {
      const shareUrl = r.url || location.origin;
      const text = `${r.dish || r.who}${r.body ? ` — ${r.body.slice(0, 120)}` : ""} — Nón Lá`;
      if (navigator.share) navigator.share({ title: r.dish || "Nón Lá", text, url: shareUrl }).catch(() => {});
      else navigator.clipboard?.writeText(`${text}\n${shareUrl}`).then(() => ctx.onToast(T("Copied"))).catch(() => {});
    } else if (a === "mute") {
      R.muted = !R.muted;
      for (const v of vids()) if (v) v.muted = R.muted;
      root.querySelectorAll('[data-r="mute"] b').forEach((x) => { x.innerHTML = R.muted ? IC.mute : IC.sound; });
    } else if (a === "del") {
      if (!window.confirm(T("Delete this reel from this phone?"))) return;
      await Local.removePost(r.postId).catch(() => {});
      ctx.onDeleted();
    }
  });
}

/* ── thêm reel: chọn / quay video, kiểm tra, lấy khung poster ── */

/** Đọc thời lượng và khung poster của một tệp video. Từ chối bằng mã lỗi chuỗi. */
export function docVideo(file) {
  return new Promise((ok, no) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    v.preload = "metadata"; v.muted = true; v.playsInline = true; v.src = url;
    const fail = (c) => { URL.revokeObjectURL(url); no(c); };
    const timer = setTimeout(() => fail("type"), 8000);
    v.onerror = () => { clearTimeout(timer); fail("type"); };
    v.onloadedmetadata = () => {
      const ms = Math.round((v.duration || 0) * 1000);
      const bad = kiemVideo({ bytes: file.size, ms });
      if (bad) { clearTimeout(timer); return fail(bad); }
      v.onseeked = () => {
        clearTimeout(timer);
        try {
          const k = Math.min(1, 720 / Math.max(v.videoWidth, v.videoHeight, 1));
          const c = document.createElement("canvas");
          c.width = Math.max(1, Math.round(v.videoWidth * k)); c.height = Math.max(1, Math.round(v.videoHeight * k));
          c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
          c.toBlob((poster) => { URL.revokeObjectURL(url); poster ? ok({ ms, poster }) : no("type"); }, "image/jpeg", 0.72);
        } catch { fail("type"); }
      };
      v.currentTime = Math.min(0.4, (v.duration || 0) / 2);
    };
  });
}

const LOI = {
  type: "This browser can't play that video.",
  size: "That video is over 8 MB.",
  long: "Reels are up to 15 seconds.",
  full: "You can keep up to 5 reels on this phone. Delete one first.",
};
export const loiVideo = (code) => T(LOI[code] || LOI.type);

/**
 * Mở hộp chọn video; có tệp hợp lệ thì hiện tờ xem trước + chú thích rồi lưu trên máy.
 * @param {HTMLElement} app
 * @param {{zone:string, onToast:(m:string)=>void, onSaved:()=>void}} ctx
 */
export async function themReel(app, ctx) {
  if ((await Local.countVideos()) >= Local.MAX_VIDEOS) return ctx.onToast(loiVideo("full"));
  openStudio(app, ctx);
}

function openStudio(app, ctx) {
  let mode = "file";
  let file = null;
  let info = null;
  let objUrl = "";
  let filter = "none";
  const HASHTAGS = ["#Vietnam2027", "#CheckIn", "#AnNgon", "#Concert", "#LeHoi", "#ReviewThat"];
  const el = document.createElement("div");
  el.className = "rsh";
  el.innerHTML = `<div class="rsh-card rsh-reel-studio" role="dialog" aria-label="${esc(T("New reel"))}">
    <div class="rsh-grab"></div>
    <div class="rsh-hd"><h3>${esc(T("New reel"))}</h3><button type="button" class="rsh-x" data-rsh="cancel" aria-label="${esc(T("Close"))}">${IC.vid}</button></div>
    <div class="rsh-tabs" role="tablist">
      <button type="button" class="rsh-tab on" data-rmode="file">${esc(T("Upload video"))} (≤15s)</button>
      <button type="button" class="rsh-tab" data-rmode="tiktok">${esc(T("Attach TikTok link"))}</button>
    </div>
    <div id="rshFilePane">
      <label class="rsh-drop" id="rshDrop">
        ${IC.vid}<b>${esc(T("Pick a short clip (≤15s, ≤8MB)"))}</b>
        <input id="rshVidIn" type="file" accept="video/*" hidden>
      </label>
      <video id="rshVidPrev" hidden playsinline muted loop controls preload="metadata"></video>
      <div class="rsh-filters" id="rshFilters" hidden>
        ${IG_FILTERS.map(([k, lb]) => `<button type="button" class="rsh-fchip${k === "none" ? " on" : ""}" data-rflt="${k}">${esc(lb)}</button>`).join("")}
      </div>
    </div>
    <div id="rshTtPane" hidden>
      <input id="rshTtUrl" type="url" placeholder="https://www.tiktok.com/@.../video/..." aria-label="TikTok URL">
    </div>
    <textarea id="rshBody" maxlength="${MAX_CAPTION}" rows="2" placeholder="${esc(T("Write a caption"))}"></textarea>
    <div class="rsh-tags">${HASHTAGS.map((h) => `<button type="button" class="rsh-ht" data-rht="${h}">${h}</button>`).join("")}</div>
    <div class="rsh-2col">
      <input id="rshPlace" type="text" maxlength="60" placeholder="${esc(T("Place name or dish (optional)"))}">
      <input id="rshPaid" type="number" inputmode="numeric" placeholder="${esc(T("What you paid (optional)"))}">
    </div>
    <label class="rsh-chk"><input id="rshFriend" type="checkbox" checked><span>${esc(T("Also share caption to Friends"))}</span></label>
    <p class="rsh-note">${esc(T("It stays on this phone."))}</p>
    <p class="rsh-err" id="rshErr" hidden></p>
    <button class="btn pri" data-rsh="save">${esc(T("Save to this phone"))}</button>
    <button class="btn sec" data-rsh="cancel">${esc(T("Cancel"))}</button>
  </div>`;
  app.append(el);
  const close = () => { if (objUrl) URL.revokeObjectURL(objUrl); el.remove(); };
  el.querySelector("#rshVidIn").onchange = async (ev) => {
    const f = ev.target.files?.[0];
    if (!f) return;
    const err = el.querySelector("#rshErr");
    try {
      info = await docVideo(f);
      file = f;
      if (objUrl) URL.revokeObjectURL(objUrl);
      objUrl = URL.createObjectURL(f);
      const v = el.querySelector("#rshVidPrev");
      v.src = objUrl; v.poster = URL.createObjectURL(info.poster); v.hidden = false;
      el.querySelector("#rshDrop").hidden = true;
      el.querySelector("#rshFilters").hidden = false;
      err.hidden = true;
    } catch (c) {
      err.hidden = false; err.textContent = loiVideo(c);
    }
  };
  el.addEventListener("click", async (e) => {
    const rm = e.target.closest("[data-rmode]");
    if (rm) {
      mode = rm.dataset.rmode;
      el.querySelectorAll("[data-rmode]").forEach((x) => x.classList.toggle("on", x === rm));
      el.querySelector("#rshFilePane").hidden = mode !== "file";
      el.querySelector("#rshTtPane").hidden = mode !== "tiktok";
      return;
    }
    const rf = e.target.closest("[data-rflt]");
    if (rf) {
      filter = rf.dataset.rflt || "none";
      el.querySelectorAll("[data-rflt]").forEach((x) => x.classList.toggle("on", x === rf));
      const v = el.querySelector("#rshVidPrev");
      if (v) v.setAttribute("data-filter", filter);
      return;
    }
    const ht = e.target.closest("[data-rht]");
    if (ht) {
      const tb = el.querySelector("#rshBody");
      const cur = tb.value.trim();
      tb.value = (cur ? `${cur} ${ht.dataset.rht}` : ht.dataset.rht).slice(0, MAX_CAPTION);
      return;
    }
    const b = e.target.closest("[data-rsh]");
    if (!b) { if (e.target === el) close(); return; }
    if (b.dataset.rsh === "cancel") return close();
    const body = el.querySelector("#rshBody").value.trim();
    const placeName = (el.querySelector("#rshPlace")?.value || "").trim();
    const paidRaw = el.querySelector("#rshPaid").value.trim();
    const paid = paidRaw ? Number(paidRaw) : null;
    const err = el.querySelector("#rshErr");
    if (paid != null && !(Number.isFinite(paid) && paid >= 1000 && paid <= 10_000_000)) {
      err.hidden = false; err.textContent = T("That price doesn't look right"); return;
    }
    if (mode === "file" && (!file || !info)) {
      err.hidden = false; err.textContent = T("Pick a short clip (≤15s, ≤8MB)"); return;
    }
    const ttUrl = mode === "tiktok" ? (el.querySelector("#rshTtUrl")?.value || "").trim() : "";
    const ttId = mode === "tiktok" ? extractTikTokId(ttUrl) : "";
    if (mode === "tiktok" && !ttId) {
      err.hidden = false; err.textContent = T("Paste a valid TikTok video link"); return;
    }
    b.disabled = true;
    try {
      const draft = {
        placeId: "", placeName, zone: ctx.zone, body, paidVnd: paid, filter,
        ...(ttId ? { tiktokUrl: ttUrl, tiktokId: ttId } : {}),
      };
      await Local.savePost(
        { ...draft, review: luatBaiDang(draft).join(",") },
        mode === "file" ? { photo: info.poster, video: file, videoMs: info.ms } : { photo: null, video: null }
      );
      if (el.querySelector("#rshFriend")?.checked && (placeName || body)) {
        Social.sharePlace({ name: placeName || body.slice(0, 48), zone: ctx.zone, note: body, by: Local.name() || "You", byMe: true });
      }
      close();
      ctx.onToast(T("Saved to this phone"));
      ctx.onSaved();
    } catch { b.disabled = false; err.hidden = false; err.textContent = T("Could not save on this phone"); }
  });
}
