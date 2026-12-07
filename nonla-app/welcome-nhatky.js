/* ═══════════════════════════════════════════════════════════════
   welcome-nhatky.js — SÁU màn giới thiệu kiểu "nhật ký chuyến đi"

   Bố cục theo bộ mockup tham chiếu: tiêu đề serif có MỘT từ nhấn nghiêng
   màu, đoạn dẫn ngắn, rồi một tấm thẻ giấy chứa nhãn dán, ảnh polaroid,
   ghim bản đồ, danh sách ngày. Chất liệu là Nón Lá: giấy ngà, xanh sơn
   mài, vàng đồng, ảnh phố cổ Hội An và các điểm đến có sẵn trong app.

   NHÃN DÁN LÀ SVG, CHỮ LÀ HTML
   Nhãn dán vẽ bằng SVG ngay trong mã (ART bên dưới); viền trắng die-cut
   do CSS dựng từ chính hình dạng. Mọi dòng chữ — tên điểm, ngày, số
   liệu — là thẻ HTML, để sắc nét, dịch được và không sai khi dữ liệu đổi.

   SỐ LIỆU TRÊN MÀN CUỐI là ví dụ minh hoạ cho một chuyến đi mẫu, không
   phải số đo của người dùng — nên nhãn "Sample trip" nằm ngay trên thẻ.
   ═══════════════════════════════════════════════════════════════ */

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/** Nhãn dán: SVG vẽ tay (stickers.js), viền trắng die-cut dựng bằng CSS. */
import { ART } from "./stickers.js";
const stk = (name, cls = "") =>
  `<svg class="nk-st ${cls}" viewBox="0 0 100 100" aria-hidden="true" focusable="false">${ART[name] || ""}</svg>`;

/** Ba chân dung minh hoạ cho "bạn đi cùng": tròn, nền pastel, không phải người thật. */
const AVATARS = [
  `<circle cx="20" cy="20" r="20" fill="#F9D3B8"/><path d="M6 40c1-9 7-12 14-12s13 3 14 12Z" fill="#164A86"/>
   <circle cx="20" cy="19" r="8.5" fill="#F2C7A0"/><path d="M11 18c0-9 18-9 18 0-3-4-15-4-18 0Z" fill="#2A211B"/>
   <path d="M3 17 20 3l17 14Q20 22 3 17Z" fill="#F0D590" stroke="#A9803A" stroke-width="1.2"/>
   <circle cx="17" cy="20" r=".9" fill="#2A211B"/><circle cx="23" cy="20" r=".9" fill="#2A211B"/><path d="M17.5 23.2q2.5 2 5 0" stroke="#B5532B" stroke-width="1" fill="none"/>`,
  `<circle cx="20" cy="20" r="20" fill="#CFE6FF"/><path d="M6 40c1-9 7-12 14-12s13 3 14 12Z" fill="#D49A1E"/>
   <circle cx="20" cy="19" r="8.5" fill="#E9B98C"/><path d="M11.5 17c0-8 17-8 17 0-4-3-13-3-17 0Z" fill="#3A2A1E"/>
   <circle cx="17" cy="20" r=".9" fill="#2A211B"/><circle cx="23" cy="20" r=".9" fill="#2A211B"/><path d="M17 23.4q3 2.4 6 0" stroke="#8A4A2A" stroke-width="1" fill="none"/>`,
  `<circle cx="20" cy="20" r="20" fill="#F7BDC8"/><path d="M5 18c0-12 30-12 30 0v22H5Z" fill="#4A2F2A"/>
   <path d="M7 40c1-8 6-11 13-11s12 3 13 11Z" fill="#C0421C"/>
   <circle cx="20" cy="19" r="8" fill="#F2C7A0"/><path d="M12 17c1-6 15-6 16 0-4-2-12-2-16 0Z" fill="#4A2F2A"/>
   <circle cx="17" cy="20" r=".9" fill="#2A211B"/><circle cx="23" cy="20" r=".9" fill="#2A211B"/><path d="M17.5 23.2q2.5 2 5 0" stroke="#B5532B" stroke-width="1" fill="none"/>`,
];

/** Ảnh thật có sẵn trong app (không sinh mới): polaroid, ảnh ngày, ảnh cuối. */
const ph = (path, cls = "", alt = "") =>
  `<img class="nk-ph ${cls}" src="assets/${path}" alt="${esc(alt)}" decoding="async"
    onerror="this.style.visibility='hidden'">`;

/** Nhãn chữ HTML (không in chết vào ảnh): sắc nét và dịch được. */
const lab = (t, cls = "") => `<span class="nk-lab ${cls}">${esc(t)}</span>`;

const SVG = {
  pin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"
    stroke-linejoin="round"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/>
    <circle cx="12" cy="10" r="2.3"/></svg>`,
  arrow: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"
    stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h13"/><path d="m12.5 6 6 6-6 6"/></svg>`,
  share: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
    stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4"/><path d="m8 7.5 4-4 4 4"/>
    <path d="M5 12v6.5a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5V12"/></svg>`,
  users: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
    stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/>
    <path d="M3 19.5c.6-3.3 3-5 6-5s5.4 1.7 6 5"/><path d="M16 5.2a3 3 0 0 1 0 5.6"/>
    <path d="M18.5 14.8c1.4.7 2.2 2.1 2.5 4.2"/></svg>`,
  cal: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
    stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/>
    <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/></svg>`,
  img: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
    stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/>
    <circle cx="9" cy="10" r="1.6"/><path d="m4 17 5-4.5 4 3.5 3-2.5 4 3.5"/></svg>`,
  heart: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z"/></svg>`,
};

/* ── 1. Biến chuyến đi thành câu chuyện ────────────────────── */
function decoStories() {
  return `
    <div class="nk-folder" aria-hidden="true"></div>
    <figure class="nk-pol a">${ph("sights/chua-cau.jpg", "", "The Japanese Covered Bridge in Hội An")}
      ${lab("Hội An ♡", "tag yellow")}</figure>
    <figure class="nk-pol b">${ph("sights/ho-hoan-kiem.jpg", "", "Hoàn Kiếm lake in Hanoi")}</figure>
    <div class="nk-pocket" aria-hidden="true"></div>
    ${stk("plane", "s-plane")}${stk("spark", "s-spark")}${stk("tem", "s-tem")}${stk("lantern", "s-lantern")}${stk("non-la", "s-hat")}`;
}

/* ── 2. Hành trình trên bản đồ ─────────────────────────────── */
function decoMap() {
  const chips = [["Chùa Cầu", "c1"], ["Cao lầu", "c2"], ["Chợ Hội An", "c3"]];
  return `
    <div class="nk-map">${ph("maps/hoian-oldtown-osm.jpg", "", "Illustrated map of Hội An old town")}
      <b class="nk-city">Hội An</b>
      ${chips.map(([n, c]) => `<span class="nk-chip ${c}"><i aria-hidden="true">${SVG.pin}</i>${esc(n)}</span>`).join("")}
    </div>
    ${stk("bridge", "m-bridge")}${stk("pho", "m-pho")}${stk("lantern", "m-lan")}
    ${stk("non-la", "m-hat")}${stk("plane", "m-plane")}${stk("camera", "m-cam")}${stk("hoa-sen", "m-sen")}`;
}

/* ── 3. Của riêng bạn: sổ tay, ghi chú, ảnh ─────────────────── */
function decoYours() {
  return `
    <div class="nk-book" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>
    <span class="nk-smile" aria-hidden="true">☺</span>
    <div class="nk-note">
      <span class="nk-pin"><i aria-hidden="true">${SVG.pin}</i>Chùa Cầu</span>
      <p>The moment the lanterns came on all at once. It really glows in orange! ♡</p>
    </div>
    <figure class="nk-pol c">${ph("sights/chua-cau.jpg", "", "Chùa Cầu at dusk")}</figure>
    <figure class="nk-pol d">${ph("dishes/ca-phe-trung.jpg", "", "Vietnamese egg coffee")}</figure>
    ${stk("washi", "y-washi")}${stk("tem", "y-tem")}${stk("ca-phe", "y-cup")}${stk("hoa-sen", "y-sen")}${stk("spark", "y-spark")}`;
}

/* ── 4. Mỗi khoảnh khắc nằm trong một hành trình ───────────── */
function decoJourney() {
  const days = [
    ["Day 01", "Arrival & old town", "sights/dt-hoi-an.jpg"],
    ["Day 02", "Beach & seafood", "sights/dt-my-khe.jpg", true],
    ["Day 03", "Bà Nà Hills", "sights/dt-ba-na-hills.jpg"],
    ["Day 04", "Marble Mountains", "sights/dt-ngu-hanh-son.jpg"],
  ];
  return `
    <div class="nk-fold">
      <header><i>${stk("non-la", "")}</i><b>Central coast</b><span>4 days</span></header>
      <ol>${days.map(([d, t, im, on]) => `
        <li class="${on ? "on" : ""}"><i></i>
          <div><b>${esc(d)}</b><span>${esc(t)}</span></div>
          ${ph(im, "thumb")}
          ${on ? `<em class="nk-go">${SVG.arrow}</em>` : ""}
        </li>`).join("")}</ol>
    </div>
    ${stk("plane", "j-plane")}${stk("hoa-sen", "j-sen")}${stk("spark", "j-spark")}`;
}

/* ── 5. Cùng lên kế hoạch, cùng nhớ ────────────────────────── */
function decoTogether() {
  return `
    <div class="nk-share">
      <header>
        <b>Hà Nội with friends</b>
        <span>3 travellers · Shared journal</span>
        <div class="nk-av" aria-hidden="true">${AVATARS.map((a) => `<svg viewBox="0 0 40 40">${a}</svg>`).join("")}</div>
        <em class="nk-shared">${SVG.users}Shared</em>
      </header>
      <div class="nk-two">
        ${ph("sights/ho-hoan-kiem.jpg", "big", "Hoàn Kiếm lake")}
        ${ph("dishes/ca-phe-trung.jpg", "sm", "Egg coffee")}
        <span class="nk-like">${SVG.heart}</span>
      </div>
      <span class="nk-invite" aria-hidden="true">${SVG.users}Invite your travel buddies</span>
    </div>
    ${stk("camera", "t-cam")}${stk("lantern", "t-lan")}${stk("spark", "t-spark")}`;
}

/* ── 6. Tổng kết đẹp như một tấm bưu thiếp ─────────────────── */
function decoRecap() {
  const stats = [[SVG.cal, "5", "Days"], [SVG.pin, "12", "Places"], [SVG.img, "48", "Photos"]];
  return `
    <div class="nk-card">
      <div class="nk-hero">${ph("sights/dt-ha-long.jpg", "", "Hạ Long bay")}
        <span class="nk-stamp" aria-hidden="true"><b>Sample</b><i>✈</i><b>trip</b></span></div>
      <h4>Hạ Long escape</h4>
      <p>A short story from our island getaway.</p>
      <div class="nk-stats">${stats.map(([ic, n, l]) =>
        `<div>${ic}<b>${n}</b><span>${esc(l)}</span></div>`).join("")}</div>
      <span class="nk-invite" aria-hidden="true">${SVG.share}Share your travel recap</span>
    </div>
    ${stk("ha-long", "r-boat")}${stk("spark", "r-spark")}${stk("lantern", "r-lan")}`;
}

/** Tiêu đề viết `*từ nhấn*` để tách riêng một từ nghiêng có màu. */
export const SLIDES = [
  { journal: true, title: "Turn your trips into *stories*", accent: "red",
    text: "Capture places, photos and little moments from your travels in one beautiful journal.", deco: decoStories },
  { journal: true, title: "See your journey *on a map*", accent: "green",
    text: "Pin the places you visit, relive your route and explore your travel memories.", deco: decoMap },
  { journal: true, title: "Make it *yours*", accent: "purple",
    text: "Add notes, stickers and photos to create a travel journal that feels like you.", deco: decoYours },
  { journal: true, title: "Keep every moment *in a journey*", accent: "red",
    text: "Organize your trip by day, so your memories flow like a real travel diary.", deco: decoJourney },
  { journal: true, title: "Plan, capture, and remember *together*", accent: "purple",
    text: "Create a shared travel journal, invite your travel buddies, and build the story together.", deco: decoTogether },
  { journal: true, title: "Turn your trip into a beautiful *recap*", accent: "green",
    text: "Get a highlight of your journey — places, photos, and special moments — all in one shareable story.", deco: decoRecap },
];

/** Tách `*từ*` khỏi tiêu đề đã dịch; không có dấu sao thì trả nguyên văn. */
export function titleHtml(s, T) {
  const raw = String(T(s.title));
  const m = /^(.*?)\*(.+?)\*(.*)$/.exec(raw);
  if (!m) return esc(raw.replace(/\*/g, ""));
  const acc = esc(s.accent || "red");
  return `${esc(m[1])}<em class="nk-em ${acc}">${esc(m[2])}</em>${esc(m[3])}
    <svg class="nk-dash ${acc}" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 15 8 9M10 19l5-8M16 20l5-5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg>`;
}
