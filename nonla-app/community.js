/* ═══════════════════════════════════════════════════════════════
   community.js — màn hình Cộng đồng

   Theo đúng khuôn bigmap.js / foodmap.js: một file tự chứa, mở bằng
   open({ host, ... }), không biết gì về app.js ngoài các callback được
   truyền vào.

   ĐỌC ĐƯỢC KHI CHƯA ĐĂNG NHẬP. Khách phải xem được nội dung trước khi
   quyết định có đăng ký hay không — hỏi email trước khi cho xem là cách
   chắc chắn nhất để không ai xem cả.
   ═══════════════════════════════════════════════════════════════ */

import { listPosts, listComments, listPhotoPins, photoUrl, ready, commentsOn, avatarUrl } from "./cloud.js";
import { avatarHtml } from "./frames.js";
import { pending, drop, MAX_TRIES } from "./outbox.js";
import * as Local from "./localdb.js";
import { CATEGORIES, CATEGORY_COLOR, categoryLabel, diemAnh, diemDiaDiem, rankRecommended } from "./posts.js";
import * as Social from "./social.js";
import * as AnhUI from "./anhmapui.js";
import * as Stories from "./stories.js";
import * as Reels from "./reels.js";
import * as Fb from "./cong-dong-fb.js";
import { shareOrDownloadCard } from "./sharecard.js";
import { t as T } from "./i18n.js";
import { tiktokChoVung } from "./sukien.js";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const M = { host: null, posts: [], seed: [], seedAll: null, seedComments: {}, places: [], dishes: [], events: [], zone: "", zoneName: "", alerts: [], tiktoks: [], cb: {},
  view: "feed", cat: "", pinPosts: [], allPins: [], maps: {}, dots: null, showDots: false,
  stories: [], localReels: [], reelAt: 0, activeFriend: "all", wiredDbl: false };

/* ── bài mẫu ship kèm app ─────────────────────────────────────
   VÌ SAO CÓ CHÚNG
   Một feed trống ở lần mở đầu tiên không nói lên được màn này dùng để làm
   gì. Người dùng nhìn thấy "chưa có bài nào" rồi đóng lại, và không bao
   giờ biết thứ họ đáng lẽ viết vào đây là mẹo đi lại với số tiền đã trả.
   Cùng một lý lẽ với prices.json: app ship sẵn dữ liệu seed để màn hình
   soi giá có gì mà so, chứ không đợi người dùng tự quét đủ 30 lần.

   VÌ SAO CHÚNG PHẢI TỰ NHẬN LÀ MẪU
   Và đây là chỗ khác hẳn: giá seed là số liệu, còn bài viết là LỜI CỦA
   MỘT NGƯỜI. Trưng ra một cái tên, một lá cờ và một câu nhận xét về một
   quán CÓ THẬT, rồi để người đọc tưởng đó là khách thật vừa ăn xong, là
   nói dối họ về đúng thứ họ dùng để quyết định ăn ở đâu — và là nói dối
   thay mặt một cơ sở kinh doanh có thật, không hỏi ý họ.

   Nên ba ràng buộc, và không cái nào được bỏ:
     · mỗi bài mang nhãn "sample" nhìn thấy được, không phải một dòng chữ
       nhỏ ở cuối trang;
     · chúng nằm trong KHỐI RIÊNG dưới bài thật, không trộn chung danh sách;
     · nội dung chỉ là mẹo, giờ giấc, món nên gọi và số tiền đã trả — không
       một lời chê nào nhắm vào một quán có tên. Cái app này báo giá cao
       bằng dữ liệu, không bằng lời kể bịa ra.

   Thời điểm tính từ hoursAgo lúc nạp chứ không phải một mốc ISO ghi cứng:
   một feed mẫu mà bài nào cũng "412d ago" thì đọc ra là app đã chết. */
async function loadSeed() {
  if (M.seedAll) return M.seedAll;
  try {
    const res = await fetch("data/community.json");
    const j = await res.json();
    M.seedAll = j.posts || {};
    M.seedComments = j.comments || {};
  } catch { M.seedAll = {}; M.seedComments = {}; }
  return M.seedAll;
}

function seedFor(all, zone) {
  const now = Date.now();
  return (all[zone] || []).map((p) => ({
    ...p, seed: true,
    createdAt: new Date(now - (p.hoursAgo || 1) * 3600e3).toISOString(),
    photo: p.dishId ? `assets/food-tile/${p.dishId}.jpg` : "",
    commentCount: (M.seedComments[p.id] || []).length,
  }));
}

const money = (n) => Number.isFinite(n) ? `${Math.round(n / 1000)}k₫` : "";

/** "2h ago" / "3d ago". Ngày giờ tuyệt đối vô nghĩa với người đang đi du lịch. */
function ago(iso) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 90) return "just now";
  if (s < 5400) return `${Math.round(s / 60)}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  return `${Math.round(s / 86400)}d ago`;
}

const stars = (n) => Number.isFinite(n)
  ? `<span class="cstars">${"★".repeat(n)}<span data-empty="1">${"★".repeat(5 - n)}</span></span>`
  : "";

/* TIÊU ĐỀ BÀI. Bài thật gắn một quán: tên quán kèm địa chỉ, bấm mở thẻ quán.
   Bài mẫu KHÔNG gắn quán nào — quán trên bản đồ là quán thật OSM, và gắn một
   lời nhận xét viết sẵn vào một cơ sở có thật là nói thay họ — nên hiện tên
   MÓN. Bản trước in thẳng mã quán ("ba-be", "banh-mi-goc") khi quán không còn
   trong dữ liệu: người đọc thấy một chuỗi mã mà không hiểu vì sao. */
function tieuDe(p, place) {
  if (place) {
    const dc = place.street || (place.ganPho ? `near ${place.ganPho}` : "");
    return `<button class="cplace" data-cplace="${esc(place.id)}">${esc(place.name)}</button>
      ${dc ? `<span class="caddr">${esc(dc)}</span>` : ""}`;
  }
  const d = M.dishes.find((x) => x.id === p.dishId);
  if (d) return `<span class="cplace cdish">${esc(d.vi)}<small>${esc(d.en)}</small></span>`;
  if (!p.placeId && p.category) return `<span class="cplace cdish">${esc(categoryLabel(p.category))}</span>`;
  return p.placeId ? `<span class="cplace cgone">${esc(T("A place no longer on the map"))}</span>` : "";
}

/** Nút mở luồng bàn luận. commentCount null = máy chủ chưa bật bình luận. */
function nutBinhLuan(p) {
  const n = p.commentCount;
  if (n == null && !p.local && !p.seed && !commentsOn()) return "";
  const k = Number(n) || 0;
  const nhan = k ? `${k} comment${k === 1 ? "" : "s"}` : "Comment";
  return `<button class="ccomments" data-cthread="${esc(String(p.id))}">
    <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 4.5h13v8.5h-7l-4 3v-3h-2z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>
    <span>${nhan}</span></button>`;
}

/* Hàng hành động dưới bài: thích, bình luận, đăng lại, theo dõi người viết.
   Bài mẫu chỉ được thích và xem; không đăng lại được (không phải bài của người dùng). */
function hanhDong(p) {
  const liked = Social.daThich(p.id);
  const n = Social.soThich(p);
  const theo = p.authorName && p.authorName !== "You" && !p.seed;
  return `<div class="chanh">
    <button class="cact${liked ? " on" : ""}" data-clike="${esc(String(p.id))}" aria-pressed="${liked}">
      ${liked ? "♥" : "♡"} <span>${n}</span></button>
    ${nutBinhLuan(p)}
    ${p.seed ? "" : `<button class="cact" data-crepost="${esc(String(p.id))}">↻ <span>${esc(T("Repost"))}</span></button>`}
    ${theo ? `<button class="cact${Social.dangTheoDoi(p.authorName) ? " on" : ""}" data-cfollow="${esc(p.authorName)}">${
      Social.dangTheoDoi(p.authorName) ? "Following" : "Follow"}</button>` : ""}
  </div>`;
}

/** Các ảnh của một bài nhiều ảnh, xếp theo bố cục (grid, feature, row, stack). */
function galleryHtml(p) {
  const lay = ["grid", "feature", "row", "stack"].includes(p.layout) ? p.layout : "grid";
  return `<div class="cgal cgal-${lay}">${p.photoPaths.map((x) =>
    `<img src="${esc(photoUrl(x))}" alt="" loading="lazy" onerror="this.remove()">`).join("")}</div>`;
}

function postHtml(p) {
  const place = M.places.find((x) => x.id === p.placeId);
  /* Ảnh của bài trên máy chủ là một đường dẫn; ảnh của bài trên máy là một
     Blob. Hỏi đúng nguồn cho đúng loại bài — gọi photoUrl() của cloud.js
     cho một Blob sẽ ra một URL vô nghĩa và khung ảnh trống không báo gì. */
  /* Ba nguồn ảnh, ba loại bài. Bài mẫu dùng lại TRANH MÓN đã ship trong
     assets/dishes/ — không sinh thêm một bộ ảnh thứ hai chỉ để nằm ở đây,
     và cũng không giả làm ảnh chụp: đó là tranh minh hoạ, đúng như mọi
     chỗ khác trong app dùng nó. */
  const img = p.seed ? p.photo
    : p.local ? Local.photoUrl(p)
    : (p.photoPath ? photoUrl(p.photoPath) : "");
  const goiY = p.recommend ? `<span class="cgoi">${esc(T("Recommended by a traveller"))}</span>` : "";
  // Bài nhiều ảnh (trên máy chủ): xếp theo bố cục người đăng đã chọn.
  const nhieu = !p.seed && !p.local && (p.photoPaths || []).length > 1;
  return `<article class="cpost${p.seed ? " cseed" : ""}">
    ${nhieu ? galleryHtml(p) : img ? `<img src="${esc(img)}" alt="" loading="lazy"
       onerror="this.remove()">` : ""}
    <div class="cbody">
      <div class="cwho">
        ${p.authorAvatar || p.authorFrame ? avatarHtml({ name: p.authorName,
          url: p.authorAvatar ? avatarUrl(p.authorAvatar) : "", frame: p.authorFrame, cls: "av av-sm" }) : ""}
        <span>${esc(p.authorName)}</span>
        ${p.authorCountry ? `<span>· ${esc(p.authorCountry)}</span>` : ""}
        <span>· ${esc(ago(p.createdAt))}</span>
        ${p.seed ? `<span class="ctag">sample</span>` : ""}
        ${goiY}
        ${p.category && p.placeId ? `<span class="ctag">${esc(categoryLabel(p.category))}</span>` : ""}
        ${p.local ? `<span class="conly">this phone only</span>` : ""}
        ${p.far ? `<span class="cfar">posted away from the venue</span>` : ""}
      </div>
      ${tieuDe(p, place)}
      ${stars(p.stars)}
      ${p.paidVnd ? `<div class="cpaid">Paid ${esc(money(p.paidVnd))}</div>` : ""}
      ${p.repostOf ? `<p class="crepost">Reposted${p.repostAuthor ? ` from ${esc(p.repostAuthor)}` : ""}</p>` : ""}
      ${p.body ? `<p class="cnote">${esc(p.body)}</p>` : ""}
      ${hanhDong(p)}
      ${/* Bài mẫu không có nút nào. Không xoá được vì nó không nằm trên máy
            người dùng, và không báo cáo được vì báo cáo là để tố một người
            THẬT viết sai — gửi một báo cáo về một bài do chính app ship ra
            là để người dùng tốn công vào một cái hộp không có ai đọc. */""}
      ${p.seed ? ""
        : p.local
        ? `<button class="creport" data-cdel="${esc(p.id)}">${esc(T("Delete"))}</button>`
        : `<button class="creport" data-creport="${esc(p.id)}">${esc(T("Report"))}</button>`}
    </div>
  </article>`;
}

async function paint() {
  if (M.view !== "map") AnhUI.destroy();          // rời bản đồ toàn màn hình khi không còn ở chế độ bản đồ
  if (M.view !== "reels") Reels.destroy();        // rời trình xem Reels
  const all = await pending().catch(() => []);
  // Một bài đã hỏng đủ MAX_TRIES lần sẽ hỏng y hệt ở lần thử kế tiếp — auto-flush
  // đã thôi tự đụng vào nó, nên nó phải tách khỏi "đang chờ" và có lối thoát,
  // không thì nó nằm mãi trong hàng chờ mà người dùng không biết vì sao.
  const stuck = all.filter((q) => q.tries >= MAX_TRIES);
  const waiting = all.length - stuck.length;
  M.host.innerHTML = `
    ${Fb.topHtml()}
    ${waiting ? `<div class="coutbox">
      <span>${waiting} post${waiting > 1 ? "s" : ""} waiting to send</span>
      <button class="btn sec" data-cact="flush">${esc(T("Send now"))}</button></div>` : ""}
    ${stuck.length ? `<div class="coutbox stuck">
      <span>${stuck.length} post${stuck.length > 1 ? "s" : ""} could not be sent</span>
      <button class="btn sec" data-cdiscard>${esc(T("Discard"))}</button></div>` : ""}
    ${/* Banner này trước đây là NGÕ CỤT: nó nói "không có máy chủ" rồi
          dừng lại, không nói ai bật được và bật ở đâu. Giờ nó mang theo đường
          đi — nút dẫn thẳng tới thẻ Account trong tab You. */""}
    ${ready() ? "" : `<div class="clocal"><b>${esc(T("Notebook mode"))}</b>
      <span>No server is connected yet, so what you write here stays on this phone —
        yours to keep, but not a feed anyone else can see.
        Connect a project in <em>${esc(T("You → Account"))}</em> and these notes start syncing.</span>
      <button class="btn sec" data-cact="connect">${esc(T("Set it up"))}</button></div>`}
    ${Fb.chipsHtml(M.view)}
    ${M.view === "map" ? mapPane() : M.view === "friends" ? Fb.friendsPaneHtml({
      friends: Social.listFriends(),
      shared: Social.listSharedPlaces(M.activeFriend),
      activeFriend: M.activeFriend,
      myCode: Social.myInviteCode(),
    }) : feedPane()}`;
  if (M.view === "map") await mountMap();
  if (M.view === "reels") mountReels();
}

/* Ảnh của một bài: ba nguồn, ba loại bài (xem chú thích ở postHtml). */
const imgOf = (p) => (p.seed ? p.photo : p.local ? Local.photoUrl(p) : (p.photoPath ? photoUrl(p.photoPath) : ""));
const imgsOf = (p) => (p.seed ? (p.photo ? [p.photo] : []) : p.local ? Local.photoUrls(p) : (Array.isArray(p.photoPaths) && p.photoPaths.length ? p.photoPaths.map(photoUrl) : (p.photoPath ? [photoUrl(p.photoPath)] : [])));

/** Reel = video thật trên máy trước, rồi reel ảnh mẫu của vùng đang mở. */
function reelItems() {
  const zoneTt = tiktokChoVung(M.zone, M.tiktoks || [], { limit: 30 });
  return Reels.reelsFrom({
    locals: M.localReels,
    seed: M.seed.map((p) => ({ ...p, dishVi: M.dishes.find((d) => d.id === p.dishId)?.vi || "" })),
    tiktoks: zoneTt,
    cover: Stories.coverFor(M.zone, M.maps),
    videoUrl: Local.videoUrl, photoUrl: Local.photoUrl,
  });
}

const postCtx = () => ({
  places: M.places, dishes: M.dishes, imgOf, imgsOf, isSaved: AnhUI.isSaved,
  reelIndex: (p) => reelItems().findIndex((r) => r.kind === "video" && String(r.postId) === String(p.id)),
});

function mountReels() {
  const app = document.getElementById("app");
  const items = reelItems();
  if (!app || !M.host) return;
  if (!items.length) { M.view = "feed"; return void paint(); }
  Reels.show(app, {
    items, start: M.reelAt || 0, zone: M.zone,
    onView: (v) => { M.view = v === "map" ? "map" : "feed"; M.reelAt = 0; Reels.destroy(); paint(); },
    onThread: (id) => { M.lastThread = String(id); M.cb.onThread?.(id); },
    onToast: (m) => M.cb.onToast?.(m),
    onNew: () => Reels.themReel(app, { zone: M.zone, onToast: (m) => M.cb.onToast?.(m), onSaved: () => { M.reelAt = 0; refresh(); } }),
    onDeleted: () => { M.reelAt = 0; refresh(); },
  });
}

/* Danh sách của người dùng: quán được gợi ý nhiều nhất trong các bài của
   khu vực này. Đếm số lượt, không chấm điểm — chữ trên khối nói đúng như vậy. */
function rcmPane() {
  const top = rankRecommended(M.posts).slice(0, 5);
  if (!top.length) return "";
  return `${Fb.sectionHtml(T("Recommended by travellers"))}
    <ol class="crcm">${top.map((r, i) => {
      const pl = M.places.find((x) => x.id === r.placeId);
      return `<li><span class="crcm-n">${i + 1}</span>
        <span class="crcm-t">${esc(pl ? pl.name : "A place no longer on the map")}</span>
        <span class="crcm-c">${r.count} ${r.count === 1 ? "recommendation" : "recommendations"}</span></li>`;
    }).join("")}</ol>`;
}

/* Đăng lại: một bài mới trên máy, trỏ về bài gốc. Ảnh không được chép (ảnh
   của bài gốc là một Blob riêng); nội dung chữ, quán, giá và sao thì chép đủ. */
async function repostPost(id) {
  const orig = M.posts.find((x) => String(x.id) === String(id)) || M.seed.find((x) => String(x.id) === String(id));
  if (!orig) return;
  try {
    await Local.savePost({
      placeId: orig.placeId || "", zone: orig.zone || M.zone, dishId: orig.dishId || null,
      paidVnd: orig.paidVnd ?? null, stars: orig.stars ?? null, worthReturn: orig.worthReturn ?? null,
      body: orig.body || "", category: orig.category || "", recommend: orig.recommend === true,
      repostOf: String(orig.id), repostAuthor: orig.authorName || "", lat: null, lng: null,
    }, { photo: null, far: false });
    M.cb?.onToast?.("Reposted to this phone");
    paint();
  } catch { M.cb?.onToast?.("Could not repost on this phone"); }
}

function momentHeroHtml() {
  const radar = M.alerts?.length
    ? `<button type="button" class="nl-radar-btn" data-act="openAlerts">
         <span class="nl-radar-badge">${esc(String(M.alerts.length))}</span>
         <span class="nl-radar-txt">${esc(M.alerts[0].topic_en || M.alerts[0].topic || T("Safety radar"))}</span>
       </button>`
    : "";
  return `<section class="nl-moment-hero" aria-label="${esc(T("Vietnam Moment Map"))}">
    <div class="nl-moment-copy">
      <p class="nl-moment-kicker">${esc(T("Vietnam Moment Map"))}</p>
      <h2 class="nl-moment-title">${esc(T("Explore real spots across 14 areas"))}</h2>
      <div class="nl-moment-actions">
        <button type="button" class="btn pri" data-cview="map">${esc(T("Open photo map"))}</button>
        <button type="button" class="btn sec" data-cact="compose">${esc(T("Share a moment"))}</button>
      </div>
    </div>
    ${radar ? `<div class="nl-radar-strip">${radar}</div>` : ""}
  </section>`;
}

function feedPane() {
  const reels = reelItems();
  const ctx = postCtx();
  return `${momentHeroHtml()}
    ${Stories.stripHtml(M.stories)}
    ${reels.length ? `${Fb.sectionHtml(T("Reels"), `<button class="fb-seeall" data-cview="reels">${esc(T("See all"))}</button>`)}${Reels.railHtml(reels)}` : ""}
    ${Fb.composerBarHtml()}
    ${rcmPane()}${M.posts.length
      ? `<div class="fb-feed">${Social.uuTienTheoDoi(M.posts).map((p) => Fb.postCardHtml(p, ctx)).join("")}</div>`
      : `<p class="cempty">${ready()
          ? T("No posts here yet. Be the first — photograph what you ate, and what you paid for it.")
          : "Nothing written down yet. Photograph what you ate and what you paid — it saves to this phone."}</p>`}
    ${/* Khối riêng, tiêu đề riêng, và nhãn Sample trên từng thẻ: bài mẫu không
          bao giờ trộn chung vào danh sách bài thật. */""}
    ${M.seed.length ? `
      ${Fb.sectionHtml(T("What this looks like in use"))}
      <div class="fb-feed">${M.seed.map((p) => Fb.postCardHtml(p, ctx)).join("")}</div>` : ""}`;
}

/* ── BẢN ĐỒ ẢNH ───────────────────────────────────────────────
   Mỗi bài có ảnh thành một ghim hình tròn mang chính tấm ảnh (xem anhmap.js).
   Bài mẫu KHÔNG lên bản đồ: chúng không phải ảnh người thật chụp ở đó. */
function mapPane() {
  /* Bản đồ ảnh là một lớp toàn màn hình gắn vào #app (xem anhmapui.js), không nằm
     trong luồng của trang. Ở đây chỉ để lại một dòng cho lúc người dùng đóng nó. */
  return `<p class="cempty">${esc(T("The photo map is open. Tap ‹ to come back."))}</p>`;
}

/** Tên + địa chỉ trên thẻ ảnh của một bài thật. */
function cardOfPost(p) {
  const place = M.places.find((x) => x.id === p.placeId);
  const dc = place ? (place.street || (place.ganPho ? `near ${place.ganPho}` : "")) : "";
  if (place) return { title: place.name, sub: dc || categoryLabel(p.category) || "Vietnam" };
  /* Bài "điểm chụp" không gắn quán: tên thẻ là câu đầu của ghi chú (nếu có), để hai
     dòng trên thẻ không lặp lại cùng tên nhóm. */
  const cau = String(p.body || "").trim().split(/(?<=[.!?])\s/)[0].slice(0, 46).trim();
  const d = M.dishes.find((x) => x.id === p.dishId);
  const nhom = categoryLabel(p.category);
  return { title: d?.en || cau || nhom || "A spot", sub: nhom || "Shared by a traveller" };
}

async function mountMap() {
  const app = document.getElementById("app");
  if (!app || !M.host) return;
  let posts = [];
  try {
    posts = ready()
      ? await listPhotoPins({ limit: 300 })
      : await Local.listPosts({ limit: 100 });      // bản đồ là cả nước, không chỉ vùng đang mở
  } catch { posts = []; }
  if (M.view !== "map" || !M.host?.isConnected) return;       // người dùng đã chuyển đi trong lúc chờ
  M.pinPosts = posts;
  M.dots = M.dots || diemDiaDiem(M.places, M.maps);
  await AnhUI.show(app, {
    pins: diemAnh(posts, M.places), dots: M.dots, maps: M.maps, showDots: M.showDots,
    imgOf: (p) => (p.local ? Local.photoUrl(p) : (p.photoPath ? photoUrl(p.photoPath) : "")),
    cardOf: cardOfPost,
    onClose: () => { M.view = "feed"; paint(); },
    onNewPost: (at) => {
      M.view = "feed";
      AnhUI.destroy();
      paint();
      M.cb.onNewPost?.(at);
    },
    onOpenPin: (p) => M.cb.onOpenPin?.(p),
    onOpenSample: (p) => M.cb.onOpenSample?.(p),
    onOpenDot: (d) => M.cb.onOpenDot?.(d),
    onOpenIsland: (q) => M.cb.onOpenIsland?.(q),
  });
}

const PI = {
  dir: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.4 3.6 3.9 10.5c-.9.4-.8 1.7.2 2l6.2 1.7 1.7 6.2c.3 1 1.6 1.1 2 .2l6.9-16.5c.4-.9-.6-1.8-1.5-1.5z" fill="currentColor"/></svg>`,
  save: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 3.8h11v16.4l-5.5-4-5.5 4z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>`,
  share: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.8m0 0L8.2 7.6M12 3.8l3.8 3.8M6.5 11H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};

/**
 * Thẻ chi tiết của MỘT ảnh, kiểu thẻ địa điểm của Apple Maps: ảnh lớn bo góc,
 * nhãn nhóm, tên cỡ lớn, ba nút hành động (chỉ đường, lưu, chia sẻ), rồi ghi chú.
 * Dùng cho cả ảnh MẪU (nói rõ là mẫu) và bài thật của khách.
 */
export function placeCard(p) {
  const c = p.sample ? { title: p.title, sub: p.sub } : cardOfPost(p);
  const place = M.places.find((x) => x.id === p.placeId);
  const img = p.sample ? p.photo : p.local ? Local.photoUrl(p) : (p.photoPath ? photoUrl(p.photoPath) : "");
  const at = (p.lat != null && p.lng != null) ? [p.lat, p.lng] : (Array.isArray(place?.at) ? place.at : null);
  const col = CATEGORY_COLOR[p.category] || "#8E8E93";
  const id = esc(String(p.id));
  const saved = AnhUI.isSaved(p.id);
  const real = !p.sample;
  return `<div class="pcard">
    ${img ? `<div class="pcard-hero"><img src="${esc(img)}" alt="" onerror="this.parentNode.remove()">
        <i class="pcard-c tl"></i><i class="pcard-c tr"></i><i class="pcard-c bl"></i><i class="pcard-c br"></i></div>` : ""}
    <div class="pcard-body">
      <p class="pcard-tags">
        <span class="pcard-tag" style="--c:${col}"><i></i>${esc(categoryLabel(p.category) || "A spot")}</span>
        ${p.sample ? `<span class="pcard-tag pcard-sample">${esc(T("Sample"))}</span>` : ""}
        ${p.far ? `<span class="pcard-tag pcard-sample">${esc(T("Posted away from the venue"))}</span>` : ""}
      </p>
      <h3 class="pcard-title">${esc(c.title)}</h3>
      <p class="pcard-sub">${esc(p.sample && p.en ? `${c.sub} · ${p.en}` : c.sub)}</p>
      <div class="pcard-actions">
        ${at ? `<a class="pcard-act pcard-primary" href="https://www.google.com/maps/dir/?api=1&amp;destination=${at[0]},${at[1]}" target="_blank" rel="noopener">${PI.dir}<span>${esc(T("Directions"))}</span></a>` : ""}
        <button class="pcard-act" type="button" data-psave="${id}" aria-pressed="${saved}">${PI.save}<span>${saved ? "Saved" : "Save"}</span></button>
        <button class="pcard-act" type="button" data-pshare="${id}" data-ptitle="${esc(c.title)}" data-psub="${esc(c.sub)}" data-pimg="${esc(img)}" data-ptag="${esc(categoryLabel(p.category) || "")}" data-pprice="${esc(p.paidVnd ? money(p.paidVnd) : "")}" data-pbody="${esc(p.body || p.note || "")}">${PI.share}<span>${esc(T("Share"))}</span></button>
      </div>
      ${real && (p.paidVnd || p.stars != null) ? `<div class="pcard-facts">
        ${p.paidVnd ? `<div><span>${esc(T("Paid"))}</span><b>${esc(money(p.paidVnd))}</b></div>` : ""}
        ${p.stars != null ? `<div><span>${esc(T("Rating"))}</span><b>${stars(p.stars)}</b></div>` : ""}
        ${p.authorName ? `<div><span>${esc(T("Shared by"))}</span><b>${esc(p.authorName)}${p.authorCountry ? ` · ${esc(p.authorCountry)}` : ""}</b></div>` : ""}
        ${p.createdAt ? `<div><span>${esc(T("When"))}</span><b>${esc(ago(p.createdAt))}</b></div>` : ""}
      </div>` : ""}
      ${p.body || p.note ? `<p class="pcard-note">${esc(p.body || p.note)}</p>` : ""}
      <div class="pcard-band" aria-hidden="true"></div>
      ${p.sample ? `<p class="pcard-foot">${esc(T("A sample photo that ships with the app, not posted by a traveller."))}</p>` : ""}
      ${real ? nutBinhLuan(p) : ""}
      ${real ? (p.local
        ? `<button class="creport" data-cdel="${id}">${esc(T("Delete"))}</button>`
        : `<button class="creport" data-creport="${id}">${esc(T("Report"))}</button>`) : ""}
    </div>
  </div>`;
}

/** Cho tương thích với chỗ gọi cũ: ảnh mẫu dùng thẻ chi tiết chung. */
export const sampleSheet = placeCard;

/** Một hoặc nhiều bài, dựng thành khối HTML cho sheet khi chạm ghim. */
export function pinSheet(posts) {
  const ps = Array.isArray(posts) ? posts : [posts];
  if (ps.length === 1) return placeCard(ps[0]);
  return `<h3>${ps.length} photos here</h3>
    <div class="cfeed">${ps.map(postHtml).join("")}</div>
    <button class="btn sec" data-act="close">${esc(T("Close"))}</button>`;
}

/** Vứt mọi bài đã hỏng đủ MAX_TRIES lần. Gọi từ nút Discard trong banner hàng chờ. */
async function discardStuck() {
  const all = await pending().catch(() => []);
  for (const item of all) {
    if (item.tries >= MAX_TRIES) await drop(item.id).catch(() => { /* đã mất thì thôi */ });
  }
  await paint();
}

export async function open({ host, zone, zoneName = "", alerts = [], tiktoks = [], events = [], places = [], dishes = [], maps = {}, onOpenPlace, onCompose, onNewPost, onReport, onConnect, onThread, onOpenPin, onOpenSample, onOpenDot, onOpenIsland, onOpenSharedSpot, onToast }) {
  M.host = host; M.zone = zone; M.zoneName = zoneName || zone; M.alerts = Array.isArray(alerts) ? alerts : [];
  M.tiktoks = Array.isArray(tiktoks) ? tiktoks : [];
  M.events = Array.isArray(events) ? events : [];
  M.places = places; M.dishes = dishes; M.maps = maps; M.dots = null;
  M.view = "feed";                  // quay lại tab Cộng đồng luôn bắt đầu ở bảng tin, không tự mở bản đồ
  M.cb = { onOpenPlace, onCompose, onNewPost, onReport, onConnect, onThread, onOpenPin, onOpenSample, onOpenDot, onOpenIsland, onOpenSharedSpot, onToast };
  M.posts = []; M.seed = []; M.pinPosts = []; M.stories = []; M.localReels = []; M.reelAt = 0; M.activeFriend = "all";
  if (host && !M.wiredDbl) {
    M.wiredDbl = true;
    let lastTapTime = 0, lastTapId = "";
    host.addEventListener("click", (ev) => {
      const pic = ev.target.closest(".fb-pic[data-dblike]");
      if (!pic || ev.target.closest("button, a, summary, .fb-react-tray")) return;
      const now = Date.now(), id = pic.dataset.dblike;
      if (id === lastTapId && now - lastTapTime < 300) {
        lastTapTime = 0;
        if (!Social.daThich(id)) {
          Social.setReaction(id, "❤️");
          const btn = pic.querySelector(`[data-clike="${CSS.escape(id)}"]`);
          const p = findPost(id);
          if (btn) {
            btn.classList.add("on"); btn.setAttribute("aria-pressed", "true");
            btn.querySelector("span")?.remove();
            const n = p ? Social.soThich(p) : 1;
            if (n) btn.insertAdjacentHTML("beforeend", `<span>${n}</span>`);
          }
        }
        const pop = pic.querySelector(".fb-heart-pop");
        if (pop) { pop.classList.remove("go"); void pop.offsetWidth; pop.classList.add("go"); }
      } else {
        lastTapTime = now; lastTapId = id;
      }
    });
  }
  await paint();                       // vẽ khung ngay, đừng để màn hình trắng
  await refresh();
}

export function setTikToks(list = []) {
  M.tiktoks = Array.isArray(list) ? list : [];
  if (M.host && (M.view === "feed" || M.view === "reels")) paint();
}

export async function refresh() {
  if (!M.host) return;
  try {
    /* Một nguồn duy nhất mỗi lần, chọn theo cấu hình. KHÔNG trộn hai nguồn
       vào một feed: bài trên máy chủ và bài trong sổ tay riêng có mức
       hiển-thị-với-ai khác hẳn nhau, và một danh sách trộn lẫn sẽ khiến
       người dùng đọc cả hai như thể chúng cùng loại. */
    M.posts = ready()
      ? await listPosts({ limit: 20 })          // mọi vùng: ai mở app cũng thấy bài của mọi người
      : await Local.listPosts({ zone: M.zone, limit: 20 });
    // Bài trong sổ tay: đếm bình luận trên máy bằng MỘT lượt đọc cho cả feed.
    if (!ready() && M.posts.length) {
      const dem = await Local.commentCounts(M.posts.map((p) => p.id)).catch(() => ({}));
      for (const p of M.posts) p.commentCount = dem[p.id] ?? 0;
    }
  } catch { /* im lặng — Community là lớp tuỳ chọn */ }
  /* Bài mẫu nạp SAU và trong try riêng: chúng là phần trang trí, hỏng thì
     màn hình mất một khối chứ không được kéo theo bài thật của người dùng
     xuống theo. */
  try { M.seed = seedFor(await loadSeed(), M.zone); } catch { M.seed = []; }
  /* Video thật nằm ở máy này dù có máy chủ hay không (chưa có kho video trên
     máy chủ), nên đọc riêng. Tin: dựng từ giá tham khảo + bài mẫu + bài ảnh thật. */
  let moi = [];
  try {
    const hetCa = await Local.listPosts({ limit: 100 });
    M.localReels = hetCa.filter((p) => p.video);
    moi = hetCa.filter((p) => !p.video);
  } catch { M.localReels = []; }
  try {
    M.stories = Stories.buildGroups({
      zone: M.zone, prices: await Stories.loadPrices(), dishes: M.dishes, seedAll: await loadSeed(),
      maps: M.maps, mine: moi, customMine: Stories.loadCustomStories(), posts: M.posts.filter((p) => !p.video), imgOf, follows: Social.dangTheoDoi,
    });
  } catch { M.stories = []; }
  await paint();
}

export function close() { M.host = null; M.posts = []; AnhUI.destroy(); leave(); }

/** Rời tab: gỡ các lớp phủ toàn màn hình (Reels, Tin) kẻo chúng che các tab khác. */
export function leave() { Reels.destroy(); Stories.closeViewer(); }

/* ── LUỒNG BÀN LUẬN ───────────────────────────────────────────
   Mỗi bài gắn một quán, nên bình luận dưới bài là chỗ bàn về quán đó. Ba
   nguồn, cùng một hình dạng:
     seed  — bình luận MẪU ship kèm app: đọc được, không trả lời được, vì
             chẳng có ai ở đầu kia đọc câu trả lời;
     local — sổ tay trên máy khi chưa có máy chủ: chỉ người này đọc;
     cloud — máy chủ: ai cũng đọc được phần đang hiện.
   Luồng mở trong sheet dùng chung ở cấp #app (xem composer()), nên hàm ở đây
   chỉ trả dữ liệu và HTML; app.js mở sheet và bắt các nút. */

/** Bài trong feed hoặc trong khối mẫu, theo id dạng chuỗi. */
export function findPost(id, extra = []) {
  const k = String(id);
  return [...M.posts, ...M.pinPosts, ...M.seed, ...M.localReels, ...extra].find((p) => String(p.id) === k) || null;
}

export async function loadThread(post) {
  if (!post) return { mode: "none", comments: [] };
  if (post.seed) {
    const now = Date.now();
    return {
      mode: "seed",
      comments: (M.seedComments[post.id] || []).map((c) => ({
        ...c, seed: true, createdAt: new Date(now - (c.hoursAgo || 1) * 3600e3).toISOString(),
      })),
    };
  }
  if (post.local) return { mode: "local", comments: await Local.listComments(post.id) };
  try {
    return { mode: "cloud", comments: await listComments(post.id) };
  } catch (e) {
    return { mode: e.code === "no-comments" ? "off" : "error", comments: [], error: e.message };
  }
}

/* Một bình luận: ô tròn chữ cái đầu bên trái, tên và giờ trên một dòng, nội dung
   bên dưới, các nút nhỏ thẳng hàng ở cuối. Đọc lướt được như mạng xã hội. */
function commentHtml(c) {
  const liked = Social.daThichBinhLuan(c.id);
  const chu = (String(c.authorName || "?").trim()[0] || "?").toUpperCase();
  return `<div class="ccomment${c.seed ? " cseed" : ""}">
    <span class="cc-av" aria-hidden="true">${esc(chu)}</span>
    <div class="cc-main">
      <div class="cc-bub">
        <div class="cc-top">
          <b>${esc(c.authorName)}</b>
          ${c.authorCountry ? `<small>${esc(c.authorCountry)}</small>` : ""}
          ${c.seed ? `<span class="ctag">sample</span>` : ""}
        </div>
        <p class="cc-text">${esc(c.body)}</p>
      </div>
      <div class="cc-acts"><small class="cc-time">${esc(ago(c.createdAt))}</small>
        ${c.seed ? "" : `<button class="cc-like${liked ? " on" : ""}" data-clikec="${esc(String(c.id))}" aria-pressed="${liked}">${liked ? "♥" : "♡"} ${Social.soThichBinhLuan(c) || ""}</button>`}
        ${c.seed ? ""
          : c.mine ? `<button class="cc-more" data-ccdel="${esc(String(c.id))}" data-local="${c.local ? 1 : 0}">${esc(T("Delete"))}</button>`
          : `<button class="cc-more" data-ccreport="${esc(String(c.id))}">${esc(T("Report"))}</button>`}
      </div>
    </div>
  </div>`;
}

export function threadHtml(post, t) {
  const n = t.comments.length;
  const ghiChu = {
    seed: "These replies are samples shipped with the app, so there is nobody to answer. Post about a real place to start a real discussion.",
    local: "Notebook mode: replies stay on this phone, next to your post.",
    off: "Comments are not switched on on the server yet.",
    error: "Could not load the discussion — check your connection and try again.",
  }[t.mode];
  const viet = t.mode === "cloud" || t.mode === "local";
  return `
    <div class="cthd">
      <div class="cthd-top"><h3>Comments</h3><span class="cthd-n">${n}</span></div>
      <div class="cthd-post">${postHtml(post).replace(/<button class="ccomments"[\s\S]*?<\/button>/, "")}</div>
      ${n ? "" : `<p class="cthd-empty">No comments yet. Ask about prices, opening hours, or what to order.</p>`}
      <div class="cthread">${Social.dayBinhLuanLen(t.comments).map(commentHtml).join("")}</div>
      ${ghiChu ? `<p class="seedwarn">${esc(ghiChu)}</p>` : ""}
      <p class="cerr" id="ccErr" hidden></p>
    </div>
    ${viet ? `
      <form class="ccomposer" onsubmit="return false">
        <span class="cc-av cc-me" aria-hidden="true">${esc(((Local.name() || "").trim()[0] || "N").toUpperCase())}</span>
        <textarea id="ccBody" maxlength="500" rows="1" aria-label="Write a comment"
          placeholder="Write a comment…"
          oninput="this.style.height='auto';this.style.height=Math.min(this.scrollHeight,120)+'px';this.form.querySelector('.ccsend').disabled=!this.value.trim()"></textarea>
        <button type="button" class="ccsend" disabled data-cact="csend" data-post="${esc(String(post.id))}" aria-label="Post"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg></button>
      </form>` : ""}
    <button class="btn sec cthd-close" data-act="close">${esc(T("Close"))}</button>`;
}

/* ── chọn quán trong form đăng bài ────────────────────────────
   Hàng trăm quán thật mỗi vùng: một <select> dài 370 dòng là không dùng được
   trên điện thoại. Ô tìm lọc theo tên VÀ địa chỉ (bỏ dấu), để người dùng gõ
   "tran phu" cũng ra quán trên Trần Phú. Nhãn mỗi dòng kèm địa chỉ, vì hai
   quán cùng tên "Cơm gà" chỉ phân biệt được bằng con phố. */
const boDau = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "")
  .replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
export function placeOptions(places, q = "", selected = "") {
  const k = boDau(q).trim();
  const dc = (p) => p.street || (p.ganPho ? `near ${p.ganPho}` : "");
  const hop = places.filter((p) => p.id === selected || !k || boDau(`${p.name} ${dc(p)}`).includes(k));
  const top = hop.slice(0, 150);
  return `<option value="">${k ? `${hop.length} match${hop.length === 1 ? "" : "es"} — pick one…` : "Pick one…"}</option>`
    + top.map((p) => `<option value="${esc(p.id)}"${selected === p.id ? " selected" : ""}>${esc(p.name)}${dc(p) ? ` — ${esc(dc(p))}` : ""}</option>`).join("");
}

/**
 * Options HTML cho <select id="cfDish">, theo món "known" của MỘT quán.
 *
 * Xuất riêng vì composer() chỉ dựng HTML một lần lúc mở form — nó không tự
 * nghe sự kiện gì cả. Khi người dùng đổi Place sau khi form đã mở (đường vào
 * từ tab Community luôn bắt đầu với place=""), app.js phải gọi lại hàm này
 * để nạp #cfDish, và nó dùng LẠI đúng logic ở đây thay vì chép lần hai.
 */
export function dishOptionsFor(placeId, { places = [], dishes = [] } = {}) {
  const sel = places.find((p) => p.id === placeId);
  const opts = (sel?.known || []).map((k) => {
    const d = dishes.find((x) => x.id === k);
    return `<option value="${esc(k)}">${esc(d?.vi || k)}</option>`;
  }).join("");
  return `<option value="">—</option>${opts}`;
}

/**
 * HTML của form đăng bài. Trả chuỗi chứ không tự gắn vào DOM: app.js mở nó
 * trong sheet dùng chung, và sheet đó nằm ở cấp #app — chứ KHÔNG nằm trong
 * #v-community. Đây đúng là cái bẫy README kể: thẻ mở bên trong một khối
 * đang hidden thì bấm mà không thấy gì.
 */
export function composer({ places = [], dishes = [], events = [], friends = [], place = null, initialMood = "" } = {}) {
  const ten = (Local.name() || "You").trim();
  const chan = ready() ? "Public · Travellers" : "Public · This phone";
  const MOODS = [
    "📍 Check-in", "🍜 Eating good", "🎶 Concert", "🌅 Sunset", "☕ Café chill", "🎉 Festival",
  ];
  const FILTERS = [
    ["none", "Original"],
    ["warm", "Warm Film"],
    ["coastal", "Coastal"],
    ["neon", "Night Neon"],
    ["vintage", "Vintage"],
  ];
  const HASHTAGS = ["#Vietnam2027", "#CheckIn", "#AnNgon", "#Concert", "#LeHoi", "#ReviewThat"];
  const evList = (Array.isArray(events) && events.length ? events : M.events || [])
    .filter((e) => e && (e.iconic || e.ongoing || e.upcoming)).slice(0, 30);
  const frList = Array.isArray(friends) && friends.length ? friends : Social.listFriends();
  const ic = {
    photo: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="9" cy="10" r="2" fill="currentColor"/><path d="M4 18l5-5 4 4 3-3 4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    place: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6-5.6-6-10.5a6 6 0 1 1 12 0C18 15.4 12 21 12 21z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="10.5" r="2.2" fill="currentColor"/></svg>',
    price: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9.5 9.5h5M9.5 13h5M12 7v11" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16.1 7.1 18.7l1.1-5.4-4-3.7 5.4-.6z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
    thumb: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11v8H4.5v-8zM7 11l4-7c1.6 0 2.5 1 2.3 2.6L13 10h5.2c1.1 0 1.9 1 1.7 2.1l-1.2 6.2c-.2 1-1 1.7-2 1.7H7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
    more: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="18" cy="12" r="1.8" fill="currentColor"/></svg>',
  };
  return `
    <div class="fb-studio-head">
      <h3 class="fbh">${esc(T("Create post"))}</h3>
      <div class="fb-st-modes" role="tablist">
        <button type="button" class="fb-st-m on" aria-selected="true">${esc(T("Post"))}</button>
        <button type="button" class="fb-st-m" data-cact="storynew">${esc(T("Your story"))}</button>
        <button type="button" class="fb-st-m" data-cact="reelnew">${esc(T("Reels"))}</button>
      </div>
    </div>
    <div class="fbwho">
      <span class="fbav" aria-hidden="true">${esc(ten[0].toUpperCase())}</span>
      <span class="fbwho-m"><b>${esc(ten)}</b>
        <span class="fbwho-row">
          <select id="cfAudience" class="fbaud-sel" aria-label="${esc(T("Audience"))}">
            <option value="public">🌐 ${esc(T("Public"))} · ${esc(chan.split("·")[1]?.trim() || "App")}</option>
            <option value="friends">👥 ${esc(T("Friends"))}</option>
            <option value="only_me">🔒 ${esc(T("Only me"))}</option>
          </select>
        </span>
      </span>
    </div>
    <input type="hidden" id="cfMood" value="${esc(initialMood)}">
    <input type="hidden" id="cfFilter" value="none">
    <input type="hidden" id="cfTagged" value="">
    <div class="fb-moods" role="group" aria-label="${esc(T("Mood & activity"))}">
      ${MOODS.map((m) => `<button type="button" class="fb-mchip${initialMood === m ? " on" : ""}" data-cfmood="${esc(m)}">${esc(m)}</button>`).join("")}
    </div>
    <textarea id="cfBody" class="fbtext" maxlength="600" rows="3"
      placeholder="${esc(T("Share photos, what you paid, or an event check-in…"))}"></textarea>
    <div class="fb-body-meta">
      <div class="fb-hashtags">${HASHTAGS.map((h) => `<button type="button" class="fb-ht" data-cfht="${h}">${h}</button>`).join("")}</div>
      <span id="cfCount" class="fb-cnt">0/600</span>
    </div>

    <div id="cfPreview" class="cpreview" hidden></div>
    <div id="cfFilterRow" class="fb-flt-row" hidden>
      ${FILTERS.map(([k, lb]) => `<button type="button" class="fb-fchip${k === "none" ? " on" : ""}" data-cfflt="${k}">${esc(lb)}</button>`).join("")}
    </div>

    <div class="fb-star-row" role="group" aria-label="${esc(T("Rating"))}">
      <span>${esc(T("Rating"))}:</span>
      <div class="fb-stars-in" id="cfStarBtns">${[1,2,3,4,5].map((n) => `<button type="button" class="fb-sb" data-cfstar="${n}" aria-label="${n} stars">★</button>`).join("")}</div>
    </div>

    <div id="cfNear" class="cnear" aria-live="polite"></div>

    <div class="fbadd" role="group" aria-label="Add to your post">
      <span class="fbadd-t">${esc(T("Add to your post"))}</span>
      <label class="fbtool fbtool-ph" title="Photo" aria-label="Photo">${ic.photo}
        <input id="cfPhoto" type="file" accept="image/*" multiple hidden></label>
      <details class="fbtool">
        <summary aria-label="Place" title="Place">${ic.place}</summary>
        <div class="fbtray">
          <label class="fld"><span>Place <small>optional</small></span>
            <input id="cfPlaceQ" type="search" autocomplete="off" placeholder="Search a name or a street">
            <select id="cfPlace">${placeOptions(places, "", place || "")}</select></label>
          ${evList.length ? `<label class="fld"><span>${esc(T("Event"))} <small>optional</small></span>
            <select id="cfEvent"><option value="">—</option>
              ${evList.map((ev) => `<option value="${esc(ev.id)}">${esc(ev.short_name || ev.name)}</option>`).join("")}
            </select></label>` : ""}
          <label class="fld"><span>Type of place <small>optional</small></span>
            <select id="cfCat"><option value="">—</option>
              ${CATEGORIES.map(([id, label]) => `<option value="${id}">${esc(label)}</option>`).join("")}
            </select></label>
          <label class="fld"><span>Dish <small>optional</small></span>
            <select id="cfDish">${dishOptionsFor(place, { places, dishes })}</select></label>
        </div>
      </details>
      <details class="fbtool">
        <summary aria-label="Price" title="Price">${ic.price}</summary>
        <div class="fbtray">
          <label class="fld"><span>What you paid <small>optional</small></span>
            <input id="cfPaid" type="number" inputmode="numeric" placeholder="50000"></label>
        </div>
      </details>
      <details class="fbtool">
        <summary aria-label="Rating" title="Rating">${ic.star}</summary>
        <div class="fbtray">
          <label class="fld"><span>Rating <small>optional</small></span>
            <select id="cfStars"><option value="">—</option>
              ${[5,4,3,2,1].map((n) => `<option value="${n}">${"★".repeat(n)}</option>`).join("")}
            </select></label>
        </div>
      </details>
      <details class="fbtool">
        <summary aria-label="Recommend" title="Recommend">${ic.thumb}</summary>
        <div class="fbtray">
          ${frList.length ? `<div class="fld"><span>${esc(T("Tag friends"))} <small>optional</small></span>
            <div class="fb-tag-chips">${frList.map((f) => `<button type="button" class="fb-mchip" data-cftag="${esc(f.name)}">@${esc(f.name)}</button>`).join("")}</div>
          </div>` : ""}
          <label class="fld row2"><input id="cfRcm" type="checkbox"><span>Recommend this place to other travellers
            <small>counts toward the travellers' list, not a score from Nón Lá</small></span></label>
          <label class="fld row2"><input id="cfReturn" type="checkbox"><span>${esc(T("I'd come back"))}</span></label>
        </div>
      </details>
      <details class="fbtool">
        <summary aria-label="More" title="More">${ic.more}</summary>
        <div class="fbtray">
          <label class="fld row2"><input id="cfLoc" type="checkbox"><span>${esc(T("Show where I took this on the photo map"))}</span></label>
          <p class="src" id="cfLocNote">Off by default. If you turn it on, the pin sits within about 30 m of where the photo was taken —
            from the photo's own location, or your phone's if the photo has none (your phone will ask permission).
            Left off, the pin sits at the place you chose.</p>
        </div>
      </details>
    </div>

    <p class="cerr" id="cfErr" hidden></p>
    <button class="btn pri fbpost" data-cact="submit">${esc(T("Post"))}</button>
    <button class="btn sec" data-act="close">${esc(T("Cancel"))}</button>`;
}

/**
 * app.js gọi lại khi có click. CHỈ nhận phần tử của feed.
 *
 * Nút trong form đăng bài (`data-cact`) cố ý KHÔNG đi qua đây: form mở được
 * cả từ thẻ quán, lúc đó tab đang là `map` chứ không phải `community`, và
 * mọi định tuyến phụ thuộc tab sẽ im lặng bỏ qua cú bấm. app.js bắt chúng
 * trực tiếp, không phụ thuộc tab nào đang mở.
 */
export function handleClick(target) {
  const psv = target.closest("[data-psave]");
  if (psv) {
    const on = AnhUI.toggleSaved(psv.dataset.psave);
    psv.setAttribute("aria-pressed", String(on));
    const lb = psv.querySelector("span"); if (lb) lb.textContent = on ? "Saved" : "Save";
    return true;
  }
  const psh = target.closest("[data-pshare]");
  if (psh) {
    const post = findPost(psh.dataset.pshare);
    const card = post ? (post.sample ? { title: post.title, sub: post.sub } : cardOfPost(post)) : { title: psh.dataset.ptitle || "A spot on Nón Lá", sub: psh.dataset.psub || "" };
    const imgUrl = psh.dataset.pimg || (post ? imgOf(post) : "");
    shareOrDownloadCard({
      title: psh.dataset.ptitle || card.title,
      sub: psh.dataset.psub || card.sub,
      price: psh.dataset.pprice || (post?.paidVnd ? money(post.paidVnd) : ""),
      zone: M.zoneName || M.zone || "Vietnam",
      imgUrl,
      tag: psh.dataset.ptag || (post?.category ? categoryLabel(post.category) : ""),
      body: psh.dataset.pbody || post?.body || post?.note || "",
    }).then((res) => {
      if (res === "downloaded") M.cb.onToast?.(T("Moment card saved"));
    }).catch(() => {
      const title = psh.dataset.ptitle || card.title;
      const text = `${title} — Nón Lá`;
      if (navigator.share) navigator.share({ title, text, url: location.origin }).catch(() => {});
      else navigator.clipboard?.writeText(text).then(() => M.cb.onToast?.(T("Copied"))).catch(() => {});
    });
    return true;
  }
  const vw = target.closest("[data-cview]");
  if (vw) {
    const v = vw.dataset.cview;
    M.view = v === "map" ? "map" : v === "reels" ? "reels" : v === "friends" ? "friends" : "feed";
    M.reelAt = 0;
    if (M.view !== "map") AnhUI.destroy();
    paint();
    return true;
  }
  const frPick = target.closest("[data-frpick]");
  if (frPick) {
    M.activeFriend = frPick.dataset.frpick || "all";
    paint();
    return true;
  }
  if (target.closest("[data-cact='addfriend']")) {
    const nm = document.getElementById("frNameIn")?.value?.trim();
    if (!nm) { M.cb.onToast?.(T("Enter a friend's name or code")); return true; }
    Social.addFriend({ name: nm, code: /^NL-/i.test(nm) ? nm : "" });
    M.cb.onToast?.(T("Friend added"));
    paint();
    return true;
  }
  if (target.closest("[data-cact='copyinvite']")) {
    const me = (Local.name() || "Traveller").trim();
    const url = `${location.origin}/?addfriend=${encodeURIComponent(me)}&code=${encodeURIComponent(Social.myInviteCode())}`;
    const txt = `${T("Connect with me on Nón Lá")}: ${url}`;
    if (navigator.share) navigator.share({ title: "Nón Lá", text: txt, url }).catch(() => {});
    else navigator.clipboard?.writeText(url).then(() => M.cb.onToast?.(T("Invite link copied"))).catch(() => {});
    return true;
  }
  if (target.closest("[data-cact='sharequick']")) {
    M.cb.onOpenSharedSpot?.("pick");
    return true;
  }
  const frPl = target.closest("[data-frplace]");
  if (frPl) {
    const item = Social.listSharedPlaces("all").find((x) => x.id === frPl.dataset.frplace);
    if (item) M.cb.onOpenSharedSpot?.(item);
    return true;
  }
  const frSh = target.closest("[data-frshare]");
  if (frSh) {
    const item = Social.listSharedPlaces("all").find((x) => x.id === frSh.dataset.frshare);
    if (item) {
      const url = `${location.origin}/?shareplace=${encodeURIComponent(item.placeId || item.name)}&by=${encodeURIComponent(item.by || "Friend")}&z=${encodeURIComponent(item.zone || M.zone)}`;
      if (navigator.share) navigator.share({ title: item.name, text: item.note || item.name, url }).catch(() => {});
      else navigator.clipboard?.writeText(`${item.name} — ${url}`).then(() => M.cb.onToast?.(T("Copied"))).catch(() => {});
    }
    return true;
  }
  const frDel = target.closest("[data-frdel]");
  if (frDel) {
    Social.removeSharedPlace(frDel.dataset.frdel);
    paint();
    return true;
  }
  const st = target.closest("[data-cstory]");
  if (st) {
    const g = M.stories[Number(st.dataset.cstory)];
    if (g) Stories.openViewer(document.getElementById("app"), g, {
      onThread: (id) => { M.lastThread = String(id); M.cb.onThread?.(id); },
      onClose: () => paint(),
    });
    return true;
  }
  const rl = target.closest("[data-creel]");
  /* Ảnh của một bài video là vùng bấm để mở Reels, nhưng các nút thích/bình luận/menu
     nằm ĐÈ LÊN ảnh đó: chúng phải tự xử lý, không được bị vùng ảnh nuốt cú bấm. */
  if (rl && (rl.classList.contains("fb-rl") || !target.closest(".fb-act, .fb-ph, button, summary, a"))) {
    M.reelAt = Number(rl.dataset.creel) || 0; M.view = "reels"; paint(); return true;
  }
  if (target.closest("[data-cact='reelnew']")) {
    const app = document.getElementById("app");
    Reels.themReel(app, { zone: M.zone, onToast: (m) => M.cb.onToast?.(m), onSaved: () => { M.reelAt = 0; refresh(); } });
    return true;
  }
  if (target.closest("[data-cact='storynew']")) {
    const app = document.getElementById("app");
    Stories.openCreator(app, { zone: M.zone, places: M.places, events: M.events, onToast: (m) => M.cb.onToast?.(m), onSaved: () => refresh() });
    return true;
  }
  const rxBtn = target.closest("[data-creact]");
  if (rxBtn) {
    const id = rxBtn.dataset.pid, em = rxBtn.dataset.creact;
    const chosen = Social.setReaction(id, em);
    const wrap = rxBtn.closest(".fb-react-wrap");
    const likeEl = wrap?.querySelector("[data-clike]");
    const p = findPost(id);
    if (likeEl) {
      likeEl.classList.toggle("on", !!chosen);
      likeEl.setAttribute("aria-pressed", String(!!chosen));
      likeEl.querySelector("svg, .fb-emj")?.remove();
      likeEl.insertAdjacentHTML("afterbegin", chosen && chosen !== "❤️"
        ? `<span class="fb-emj">${chosen}</span>`
        : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z"/></svg>');
      likeEl.querySelector("span:not(.fb-emj)")?.remove();
      const n = p ? Social.soThich(p) : (chosen ? 1 : 0);
      if (n) likeEl.insertAdjacentHTML("beforeend", `<span>${n}</span>`);
    }
    wrap?.querySelectorAll("[data-creact]").forEach((x) => x.classList.toggle("on", x.dataset.creact === chosen));
    return true;
  }
  const fsh = target.closest("[data-fshare]");
  if (fsh) {
    const p = findPost(fsh.dataset.fshare);
    const d = M.dishes.find((x) => x.id === p?.dishId);
    const pl = M.places.find((x) => x.id === p?.placeId);
    const title = pl?.name || d?.vi || p?.authorName || "Nón Lá Moment";
    const sub = pl ? (pl.street || pl.ganPho || "") : (d?.en || "");
    const imgUrl = p ? imgOf(p) : "";
    shareOrDownloadCard({
      title,
      sub,
      price: p?.paidVnd ? money(p.paidVnd) : "",
      zone: M.zoneName || M.zone || "Vietnam",
      imgUrl,
      tag: p?.category ? categoryLabel(p.category) : (p?.seed ? T("sample") : ""),
      body: p?.body || "",
    }).then((res) => {
      if (res === "downloaded") M.cb.onToast?.(T("Moment card saved"));
    }).catch(() => {
      const text = `${d?.vi || p?.authorName || "Nón Lá"} — Nón Lá`;
      if (navigator.share) navigator.share({ title: "Nón Lá", text, url: location.origin }).catch(() => {});
      else navigator.clipboard?.writeText(text).then(() => M.cb.onToast?.(T("Copied"))).catch(() => {});
    });
    return true;
  }
  const fsv = target.closest("[data-fsave]");
  if (fsv) {
    const on = AnhUI.toggleSaved(fsv.dataset.fsave);
    fsv.classList.toggle("on", on);
    fsv.setAttribute("aria-pressed", String(on));
    return true;
  }
  const place = target.closest("[data-cplace]");
  if (place) return M.cb.onOpenPlace?.(place.dataset.cplace), true;
  const th = target.closest("[data-cthread]");
  if (th) { M.lastThread = th.dataset.cthread; return M.cb.onThread?.(th.dataset.cthread), true; }

  // Thích / đăng lại / theo dõi: làm ở trên máy, rồi vẽ lại đúng chỗ đang xem.
  const lk = target.closest("[data-clike]");
  if (lk) {
    Social.thichBai(lk.dataset.clike);
    /* Thẻ kiểu mới cập nhật tại chỗ (không vẽ lại cả trang, khỏi nháy và khỏi
       mất chỗ đang cuộn); thẻ cũ trong sheet bản đồ vẫn vẽ lại như trước. */
    if (!lk.classList.contains("fb-ab")) { paint(); return true; }
    const on = Social.daThich(lk.dataset.clike);
    const p = findPost(lk.dataset.clike);
    lk.classList.toggle("on", on); lk.setAttribute("aria-pressed", String(on));
    lk.querySelector("span")?.remove();
    const n = p ? Social.soThich(p) : (on ? 1 : 0);
    if (n) lk.insertAdjacentHTML("beforeend", `<span>${n}</span>`);
    return true;
  }
  const lkc = target.closest("[data-clikec]");
  if (lkc) {
    Social.thichBinhLuan(lkc.dataset.clikec);
    if (M.lastThread) M.cb.onThread?.(M.lastThread);
    return true;
  }
  const fl = target.closest("[data-cfollow]");
  if (fl) { Social.theoDoi(fl.dataset.cfollow); paint(); return true; }
  const rp = target.closest("[data-crepost]");
  if (rp) { repostPost(rp.dataset.crepost); return true; }
  const rep = target.closest("[data-creport]");
  if (rep) return M.cb.onReport?.(rep.dataset.creport), true;
  /* Xoá bài của CHÍNH MÌNH trên máy — không cần callback ra app.js vì
     không có gì ngoài kia phải biết. Báo cáo thì ngược lại: nó đi lên máy
     chủ, nên nó phải qua app.js. */
  const del = target.closest("[data-cdel]");
  if (del) {
    Local.removePost(Number(del.dataset.cdel)).then(refresh).catch(() => {});
    return true;
  }
  // Nút Discard trong banner hàng chờ: hoàn toàn nội bộ community.js, không
  // cần callback ra app.js — chỉ vứt bài đã hỏng đủ MAX_TRIES rồi vẽ lại.
  if (target.closest("[data-cdiscard]")) return discardStuck(), true;
  if (target.closest("[data-cact='connect']")) return M.cb.onConnect?.(), true;
  return false;
}

/**
 * Bản đồ nhỏ + danh sách các quán quanh nơi chụp ảnh. Chạm một quán để chọn
 * nó làm Place của bài. Toàn bộ tính trên máy: toạ độ không rời điện thoại.
 *
 * @param {{place:object, m:number}[]} gan  kết quả quanGanToaDo()
 * @param {"photo"|"device"|null} nguon     toạ độ lấy từ ảnh hay từ vị trí máy
 * @param {(m:number)=>string} fmt          định dạng khoảng cách
 * @param {(a:number[],b:number[])=>{x:number,y:number}} chieu  project(point, origin)
 */
export function photoNearHtml(gan, nguon, fmt, chieu, origin) {
  const dau = nguon === "photo" ? "where this photo was taken" : "your current location";
  if (!nguon) return `<p class="src">${esc(T("This photo has no location, so search the place by name above."))}</p>`;
  if (!gan.length) return `<p class="src">No known places within 400 m of ${dau}. Search the place by name above.</p>`;
  const bk = Math.max(80, gan[gan.length - 1].m) * 1.2;      // bán kính hiển thị, mét
  const k = 86 / bk;                                         // pixel mỗi mét
  const dots = gan.map((g, i) => {
    const { x, y } = chieu(g.place.at, origin);
    return `<g class="cnear-pin" data-cnear="${esc(g.place.id)}" tabindex="0" role="button"
        aria-label="${esc(g.place.name)}, ${esc(fmt(g.m))}">
      <circle cx="${(100 + x * k).toFixed(1)}" cy="${(100 + y * k).toFixed(1)}" r="9"/>
      <text x="${(100 + x * k).toFixed(1)}" y="${(104 + y * k).toFixed(1)}">${i + 1}</text></g>`;
  }).join("");
  return `<p class="src">Places near ${dau} — tap one to choose it.</p>
    <svg class="cnear-map" viewBox="0 0 200 200" role="img" aria-label="Map of places near the photo">
      <circle class="cnear-ring" cx="100" cy="100" r="86"/>
      <circle class="cnear-me" cx="100" cy="100" r="5"/>${dots}</svg>
    <ol class="cnear-list">${gan.map((g, i) => `<li><button type="button" data-cnear="${esc(g.place.id)}">
      <b>${i + 1}</b> ${esc(g.place.name)} <small>${esc(fmt(g.m))}</small></button></li>`).join("")}</ol>`;
}
