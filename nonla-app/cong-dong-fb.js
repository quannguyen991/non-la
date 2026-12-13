/* ═══════════════════════════════════════════════════════════════
   cong-dong-fb.js — giao diện bảng tin kiểu Facebook của tab Community

   Chỉ DỰNG HTML từ dữ liệu community.js đã có; không gọi mạng, không giữ
   trạng thái. Bố cục "ảnh trước, chữ sau" (docs/community-facebook-spec.md,
   hướng B + thanh tạo bài của A):
     · hàng tin → hàng Reels cuộn ngang → thanh tạo bài → thẻ bài;
     · thẻ bài là ảnh lớn, tên người ở góc trên, huy hiệu GIÁ (số tiền người
       đó đã trả) ở góc dưới, chữ ghi chú nằm dưới ảnh, tối đa 3 dòng;
     · bộ đếm thích/bình luận CHỈ hiện khi lớn hơn 0 — không có số nào để làm
       đẹp trang.
   ═══════════════════════════════════════════════════════════════ */

import { heroMascot, vuiImg } from "./vui.js";
import { t as T } from "./i18n.js";
import * as Social from "./social.js";
import * as Local from "./localdb.js";
import { avatarHtml } from "./frames.js";
import { avatarUrl, commentsOn } from "./cloud.js";
import { categoryLabel } from "./posts.js";
import { avHtml, vnd } from "./stories.js";
import { REEL_ICONS as RI } from "./reels.js";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/** "now" / "5m" / "3h" / "2d": ngắn, cùng một kiểu ở mọi ngôn ngữ. */
export function ago(iso, now = Date.now()) {
  const s = (now - new Date(iso).getTime()) / 1000;
  if (!Number.isFinite(s) || s < 90) return T("Just now");
  if (s < 5400) return `${Math.round(s / 60)}m`;
  if (s < 86400) return `${Math.round(s / 3600)}h`;
  return `${Math.round(s / 86400)}d`;
}

const I = {
  ...RI,
  friends: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8.5" r="3"/><path d="M3.5 19c.6-3.2 2.7-4.8 5.5-4.8s4.9 1.6 5.5 4.8"/><circle cx="17" cy="9.5" r="2.3"/><path d="M18.5 14.5c1.3.6 2 1.9 2.3 3.7"/></svg>',
  save: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 3.8h11v16.4l-5.5-4-5.5 4z"/></svg>',
  more: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.5" fill="currentColor"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><circle cx="19" cy="12" r="1.5" fill="currentColor"/></svg>',
  photo: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="4"/><circle cx="9" cy="10" r="1.8" fill="currentColor" stroke="none"/><path d="M4 18l5-5 4 4 3-3 4 4"/></svg>',
  story: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-10.8a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21z"/><circle cx="12" cy="10" r="2.3"/></svg>',
};

export function topHtml() {
  /* Cùng hàng đầu với Nearby/Eat/You: avatar chữ cái đầu + chuông, tiêu đề bên dưới. */
  const ini = ((Local.name() || "").trim()[0] || "N").toUpperCase();
  const bell = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 17v-6a6 6 0 0 1 12 0v6l2 2H4z"/><path d="M10 21.5h4"/></svg>';
  return `<div class="fb-top"><div class="fb-hd"><span class="hd-av" aria-hidden="true">${esc(ini)}</span><span class="fb-hd-sp"></span><button class="iconbtn" data-act="notif" aria-label="Notifications">${bell}</button></div><h1 class="fb-h1">${esc(T("Community"))}</h1>${heroMascot("community")}</div>`;
}

export function chipsHtml(view) {
  const c = (v, ic, label) => `<button role="tab" class="fb-chip" data-cview="${v}" aria-selected="${view === v}">${ic}<span>${esc(T(label))}</span></button>`;
  return `<div class="fb-chips" role="tablist" aria-label="${esc(T("Community"))}">
    ${c("feed", I.feed, "Feed")}${c("reels", I.reel, "Reels")}${c("friends", I.friends, "Friends")}${c("map", I.map, "Photo map")}</div>`;
}

export function friendsPaneHtml({ friends = [], shared = [], activeFriend = "all", myCode = "NL-2026" } = {}) {
  return `
    <section class="fr-hero glass" aria-label="${esc(T("Friends & shared spots"))}">
      <div class="fr-hero-top">
        <div class="fr-hero-copy">
          <span class="fr-kicker">${esc(T("Travel circle"))} · <b>${esc(myCode)}</b></span>
          <h2>${esc(T("Friends & shared spots"))}</h2>
          <p>${esc(T("Connect with friends and trade places worth visiting across Vietnam."))}</p>
        </div>
        ${vuiImg("sticker-friends", { cls: "fr-hero-st", size: 92, eager: true })}
      </div>
      <div class="fr-hero-acts">
        <button type="button" class="btn pri" data-cact="copyinvite">${esc(T("Copy invite link"))}</button>
        <button type="button" class="btn sec" data-cact="sharequick">${esc(T("Share a spot"))}</button>
      </div>
      <div class="fr-add">
        <input id="frNameIn" type="text" maxlength="40" placeholder="${esc(T("Friend's name or code…"))}" aria-label="${esc(T("Friend's name or code…"))}">
        <button type="button" class="btn pri" data-cact="addfriend">${esc(T("Add friend"))}</button>
      </div>
    </section>

    <div class="fr-pills" role="group" aria-label="${esc(T("Filter by friend"))}">
      <button type="button" class="fr-pill" data-frpick="all" aria-pressed="${String(activeFriend === "all")}">${esc(T("All"))}</button>
      <button type="button" class="fr-pill" data-frpick="me" aria-pressed="${String(activeFriend === "me")}">${esc(T("Shared by me"))}</button>
      ${friends.map((f) => `<button type="button" class="fr-pill" data-frpick="${esc(f.id)}" aria-pressed="${String(activeFriend === f.id)}">
        <span class="fr-dot">${esc((f.name || "?")[0].toUpperCase())}</span>
        <span>${esc(f.name)}${f.city ? ` · ${esc(f.city)}` : ""}</span>
      </button>`).join("")}
    </div>

    <div class="fr-list">
      ${shared.length ? shared.map((it) => `
        <article class="fr-card">
          <div class="fr-card-hd">
            ${avHtml(it.by || "Friend")}
            <div class="fr-card-who">
              <b>${esc(it.by || T("Friend"))}</b>
              <small>${esc(ago(it.createdAt))}${it.street ? ` · ${esc(it.street)}` : ""}</small>
            </div>
            ${it.sample ? `<span class="fb-tag">${esc(T("Sample"))}</span>` : ""}
          </div>
          ${it.photo ? `<img class="fr-card-ph" src="${esc(it.photo)}" alt="${esc(it.name)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="if(this.dataset.fb){this.remove()}else{this.dataset.fb=1;this.src='assets/illus/quan-restaurant.jpg'}">` : ""}
          <div class="fr-card-body">
            <h3>${esc(it.name)}${it.rating ? ` <small class="fr-rate">★ ${Number(it.rating).toFixed(1)}</small>` : ""}</h3>
            ${it.note ? `<p class="fr-card-note">“${esc(it.note)}”</p>` : ""}
            <div class="fr-card-acts">
              <button type="button" class="btn pri" data-frplace="${esc(it.id)}">${esc(T("Open spot"))}</button>
              <button type="button" class="btn sec" data-frshare="${esc(it.id)}">${esc(T("Share"))}</button>
              ${!it.sample ? `<button type="button" class="fr-del" data-frdel="${esc(it.id)}" aria-label="${esc(T("Delete"))}">×</button>` : ""}
            </div>
          </div>
        </article>
      `).join("") : `<p class="cempty">${esc(T("No shared spots yet — tap Share a spot on any place or add a friend above."))}</p>`}
    </div>
  `;
}

export function sectionHtml(title, actionHtml = "") {
  return `<div class="fb-sec"><h2>${esc(title)}</h2>${actionHtml}</div>`;
}

/** Thanh tạo bài kiểu Facebook/Instagram: 2 tầng kính mờ + 4 lối tắt. */
export function composerBarHtml() {
  const ten = (Local.name() || "You").trim();
  return `<div class="fb-comp-card">
    <div class="fb-comp-top">
      ${avHtml(ten)}
      <button class="fb-comp-ph" data-cact="compose">${esc(T("Where are you? Share photos, eats, or events…"))}</button>
    </div>
    <div class="fb-comp-acts" role="group" aria-label="${esc(T("Create post"))}">
      <button type="button" class="fb-qact ph" data-cact="compose">${I.photo}<span>${esc(T("Photo"))}</span></button>
      <button type="button" class="fb-qact vd" data-cact="reelnew">${I.vid}<span>${esc(T("Reels"))}</span></button>
      <button type="button" class="fb-qact st" data-cact="storynew">${I.story}<span>${esc(T("Your story"))}</span></button>
      <button type="button" class="fb-qact ck" data-cact="compose-checkin">${I.pin}<span>${esc(T("Check in"))}</span></button>
    </div>
  </div>`;
}

/* Tiêu đề bài: tên quán (bấm mở thẻ quán) hoặc tên món. Cùng luật với
   community.js — bài mẫu KHÔNG gắn một quán có thật. */
function titleHtml(p, ctx) {
  const place = ctx.places.find((x) => x.id === p.placeId);
  if (place) {
    const dc = place.street || (place.ganPho ? `${T("near")} ${place.ganPho}` : "");
    return `<button class="fb-place" data-cplace="${esc(place.id)}">${esc(place.name)}</button>${dc ? `<span class="fb-addr">${esc(dc)}</span>` : ""}`;
  }
  const d = ctx.dishes.find((x) => x.id === p.dishId);
  if (d) return `<span class="fb-place">${esc(d.vi)}</span><span class="fb-addr">${esc(d.en)}</span>`;
  if (p.category && !p.placeId) return `<span class="fb-place">${esc(categoryLabel(p.category))}</span>`;
  return p.placeId ? `<span class="fb-place">${esc(T("A place no longer on the map"))}</span>` : "";
}

function menuHtml(p) {
  const id = esc(String(p.id));
  const theo = p.authorName && p.authorName !== "You" && !p.seed;
  const items = [];
  if (theo) {
    const on = Social.dangTheoDoi(p.authorName);
    items.push(`<button data-cfollow="${esc(p.authorName)}">${esc(T(on ? "Following" : "Follow"))}</button>`);
  }
  if (!p.seed) items.push(`<button data-crepost="${id}">${esc(T("Repost"))}</button>`);
  if (!p.seed) items.push(p.local
    ? `<button class="bad" data-cdel="${id}">${esc(T("Delete"))}</button>`
    : `<button class="bad" data-creport="${id}">${esc(T("Report"))}</button>`);
  if (!items.length) return "";
  return `<details class="fb-more"><summary aria-label="${esc(T("More"))}">${I.more}</summary><div class="fb-menu">${items.join("")}</div></details>`;
}

function actionsHtml(p, ctx, onImage) {
  const id = esc(String(p.id));
  const liked = Social.daThich(p.id);
  const emoji = Social.getReaction(p.id);
  const n = Social.soThich(p);
  const k = Number(p.commentCount) || 0;
  const canComment = p.commentCount != null || p.local || p.seed || commentsOn();
  const saved = ctx.isSaved(p.id);
  const rxBtns = (Social.REACTIONS || [["❤️", "Like"], ["🔥", "Fire"], ["😋", "Yum"], ["😍", "Love"], ["👍", "Helpful"]])
    .map(([em]) => `<button type="button" class="fb-rx-em${emoji === em ? " on" : ""}" data-creact="${em}" data-pid="${id}">${em}</button>`).join("");
  return `<div class="fb-act${onImage ? " on-img" : ""}">
    <div class="fb-react-wrap">
      <button class="fb-ab${liked ? " on" : ""}" data-clike="${id}" aria-pressed="${liked}" aria-label="${esc(T("Like"))}">${emoji && emoji !== "❤️" ? `<span class="fb-emj">${emoji}</span>` : I.heart}${n ? `<span>${n}</span>` : ""}</button>
      <div class="fb-react-tray" role="group" aria-label="${esc(T("Reactions"))}">${rxBtns}</div>
    </div>
    ${canComment ? `<button class="fb-ab" data-cthread="${id}" aria-label="${esc(T("Comments"))}">${I.chat}${k ? `<span>${k}</span>` : ""}</button>` : ""}
    <button class="fb-ab" data-fshare="${id}" data-ptitle="${esc(p.dishId || p.authorName || "")}" aria-label="${esc(T("Share"))}">${I.send}</button>
    <button class="fb-ab${saved ? " on" : ""}" data-fsave="${id}" aria-pressed="${saved}" aria-label="${esc(T("Save"))}">${I.save}</button>
    ${menuHtml(p)}
  </div>`;
}

export function postCardHtml(p, ctx) {
  const img = ctx.imgOf(p);
  const allImgs = typeof ctx.imgsOf === "function" ? ctx.imgsOf(p) : (img ? [img] : []);
  const multi = allImgs.length > 1 ? allImgs : [];
  const flt = esc(p.filter || "none");
  const gallery = !p.seed && !p.local && (p.photoPaths || []).length > 1 ? p.photoPaths.length : (multi.length > 1 ? multi.length : 0);
  const ri = p.video ? ctx.reelIndex(p) : -1;
  const who = p.authorAvatar || p.authorFrame
    ? avatarHtml({ name: p.authorName, url: p.authorAvatar ? avatarUrl(p.authorAvatar) : "", frame: p.authorFrame, cls: "av av-sm" })
    : avHtml(p.authorName);
  const aud = p.audience === "friends" ? T("Friends") : p.audience === "only_me" ? T("Only me") : "";
  const meta = [p.authorCountry, ago(p.createdAt), aud].filter(Boolean).join(" · ");
  const tags = `${p.seed ? `<span class="fb-tag">${esc(T("Sample"))}</span>` : ""}${p.local ? `<span class="fb-tag warm">${esc(T("This phone only"))}</span>` : ""}${p.far ? `<span class="fb-tag warm">${esc(T("Posted away from the venue"))}</span>` : ""}`;
  const head = `<header class="fb-ph">${who}<div class="fb-who"><b>${esc(p.authorName)}${p.mood ? ` <span class="fb-mood">· ${esc(p.mood)}</span>` : ""}${Array.isArray(p.taggedFriends) && p.taggedFriends.length ? ` <span class="fb-with">· ${esc(T("with"))} ${esc(p.taggedFriends.slice(0, 2).join(", "))}</span>` : ""}</b><small>${esc(meta)}</small></div>${tags}</header>`;
  const strip = (inner) => (inner.trim() ? `<div class="fb-strip-tx">${inner}</div>` : "");
  const body = [
    titleHtml(p, ctx) ? `<div class="fb-title">${titleHtml(p, ctx)}</div>` : "",
    p.eventName ? `<span class="fb-ev-pill">🎉 ${esc(p.eventName)}</span>` : "",
    p.stars ? `<span class="fb-stars" aria-label="${p.stars}/5">${"★".repeat(p.stars)}<i>${"★".repeat(5 - p.stars)}</i></span>` : "",
    p.repostOf ? `<p class="fb-repost">${esc(T("Reposted"))}${p.repostAuthor ? ` · ${esc(p.repostAuthor)}` : ""}</p>` : "",
    p.body ? `<p class="fb-tx">${esc(p.body)}</p>` : "",
  ].join("");

  if (img || multi.length) {
    const id = esc(String(p.id));
    const mediaEl = multi.length
      ? `<div class="fb-car" data-filter="${flt}">${multi.map((u) => `<img src="${esc(u)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">`).join("")}</div><div class="fb-car-dots">${multi.map((_, idx) => `<i class="${idx === 0 ? "on" : ""}"></i>`).join("")}</div>`
      : `<img src="${esc(img)}" data-filter="${flt}" alt="" loading="lazy" decoding="async" onerror="this.remove()">`;
    return `<article class="fb-post has-img${p.seed ? " seed" : ""}">
      <div class="fb-pic" data-dblike="${id}"${ri >= 0 ? ` data-creel="${ri}" role="button" tabindex="0"` : ""}>
        ${mediaEl}
        <span class="fb-heart-pop" aria-hidden="true">${I.heart}</span>
        ${head}
        ${ri >= 0 ? `<span class="fb-play">${I.play}</span>` : ""}
        ${gallery ? `<span class="fb-more-n">+${gallery - 1}</span>` : ""}
        ${p.paidVnd ? `<span class="fb-price">${esc(vnd(p.paidVnd))}</span>` : ""}
        ${actionsHtml(p, ctx, true)}
      </div>
      ${strip(body)}
    </article>`;
  }
  return `<article class="fb-post no-img${p.seed ? " seed" : ""}">
    ${head}
    ${strip(body)}
    ${p.paidVnd ? `<span class="fb-price flat">${esc(vnd(p.paidVnd))}</span>` : ""}
    ${actionsHtml(p, ctx, false)}
  </article>`;
}
