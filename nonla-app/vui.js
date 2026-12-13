/* ═══════════════════════════════════════════════════════════════
   vui.js — lớp "vui mắt": linh vật Lá, ô lối tắt 3D (bento), nhãn dán.

   Ảnh sinh bằng AI (Codex / ChatGPT image), nền trong suốt, lưu ở
   assets/vui/ dạng .webp. Chúng chỉ để TRANG TRÍ và làm lối tắt tới tính
   năng đã có — không mang con số, không mang nhận định giá nào.

   Linh vật có nhiều tư thế. Mỗi tab có một "bộ" tư thế hợp ngữ cảnh: mở tab
   ra là một tư thế ngẫu nhiên trong bộ, chạm vào linh vật thì nó nhảy lên
   và đổi sang tư thế kế tiếp. Ảnh tư thế nào hỏng thì lùi về tư thế đầu
   của bộ; tư thế đầu cũng hỏng thì ẩn — giao diện bên dưới vẫn đủ.
   ═══════════════════════════════════════════════════════════════ */

export const VUI_DIR = "assets/vui/";

const escA = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const src = (name) => `${VUI_DIR}${name}.webp`;

/** Thẻ <img> cho một ảnh trong assets/vui. alt rỗng = ảnh trang trí. */
export function vuiImg(name, { cls = "", alt = "", size = 96, eager = false } = {}) {
  return `<img class="vui-img ${cls}" src="${src(name)}" alt="${escA(alt)}"${alt ? "" : ' aria-hidden="true"'}
    width="${size}" height="${size}" ${eager ? "" : 'loading="lazy" '}decoding="async" draggable="false"
    onerror="this.style.display='none'">`;
}

/* Bộ tư thế theo ngữ cảnh. Tư thế ĐẦU là tư thế chắc chắn có ảnh (lô đầu). */
export const POSES = {
  map:       ["mascot-explore", "mascot-backpack", "mascot-photo", "mascot-hello", "mascot-jump", "mascot-fair"],
  eat:       ["mascot-hungry", "mascot-coffee", "mascot-love", "mascot-fair"],
  community: ["mascot-hello", "mascot-peace", "mascot-photo", "mascot-bye", "mascot-love"],
  me:        ["mascot-hello", "mascot-peace", "mascot-jump", "mascot-love", "mascot-scan", "mascot-coffee"],
  plan:      ["mascot-thinking", "mascot-lantern", "mascot-explore", "mascot-photo", "mascot-jump", "mascot-backpack"],
};

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

/** Linh vật có thể chạm để đổi động tác. */
export function heroMascot(set = "map", { cls = "vui-hero-m", size = 108 } = {}) {
  const pool = POSES[set] || [set];
  const first = pick(pool);
  return `<button type="button" class="vui-mbtn ${cls}" data-vui-set="${escA(set)}" data-vui-i="${pool.indexOf(first)}"
      aria-label="Lá">
      <img class="vui-img" src="${src(first)}" alt="" aria-hidden="true" width="${size}" height="${size}" decoding="async" draggable="false"
        onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src='${src(pool[0])}'}else{this.closest('.vui-mbtn').style.display='none'}">
    </button>`;
}

/* Chạm linh vật → nhảy + đổi tư thế. Một bộ lắng nghe cho cả app. */
if (typeof document !== "undefined" && !globalThis.__vuiBound) {
  globalThis.__vuiBound = true;
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest?.(".vui-mbtn");
    if (!b) return;
    ev.stopPropagation();
    const pool = POSES[b.dataset.vuiSet] || [];
    if (!pool.length) return;
    const i = (Number(b.dataset.vuiI) + 1) % pool.length;
    b.dataset.vuiI = String(i);
    const img = b.querySelector("img");
    delete img.dataset.fb;
    b.classList.remove("hop");
    void b.offsetWidth;               // khởi động lại animation
    b.classList.add("hop");
    setTimeout(() => { img.src = src(pool[i]); }, 160);
  }, true);
}

/** Thẻ lên kế hoạch — ít chữ, mở đúng màn Plan with AI cũ. */
export function planCardHTML(T, chevron = "") {
  return `
    <div class="vui-plan glass">
      <button class="vp-hit" data-act="planOpen" aria-label="${escA(T("Plan with AI"))}"></button>
      <span class="vp-txt">
        <span class="vp-kick">✦ AI</span>
        <b>${escA(T("Plan with AI"))}</b>
        <small>${escA(T("Tell us your vibe"))}</small>
      </span>
      <span class="vp-go" aria-hidden="true">${chevron}</span>
      ${heroMascot("plan", { cls: "vp-mascot", size: 112 })}
      ${vuiImg("sticker-star", { cls: "vp-st1", size: 34 })}
    </div>`;
}

/* Lối tắt tới tính năng ĐÃ CÓ, xếp kiểu bento. Mỗi ô chỉ là một nút:
   data-act / data-gotab trùng với bộ xử lý sẵn có trong app.js. */
const PICKS = [
  { img: "icon-pho",        label: "Food map",  attr: 'data-act="foodMap"',     cls: "big",  tint: "#FFE3D8" },
  { img: "icon-scan",       label: "Scan",      attr: 'data-gotab="scan"',      cls: "wide", tint: "#D8ECFF" },
  { img: "icon-money",      label: "Bargain",   attr: 'data-act="bargainOpen"', cls: "",     tint: "#FFF1C4" },
  { img: "sticker-xinchao", label: "Say it",    attr: 'data-act="show"',        cls: "",     tint: "#E7E3FF" },
  { img: "icon-cyclo",      label: "Trips",     attr: 'data-act="cdOpen"',      cls: "bar",  tint: "#DDEEFF" },
];

export function sectionBadge(name, size = 30) {
  return vuiImg(name, { cls: "vui-sect-st", size });
}

export function quickPicksHTML(T) {
  return `
    <section class="vui-picks" aria-label="${escA(T("Quick picks"))}">
      <div class="vui-sect"><h2>${escA(T("Quick picks"))}</h2>${vuiImg("sticker-nonla", { cls: "vui-sect-st", size: 34 })}</div>
      <div class="vui-bento">
        ${PICKS.map((p) => `
          <button class="vui-tile glass ${p.cls}" ${p.attr} style="--tint:${p.tint}">
            <span class="vt-art">${vuiImg(p.img, { size: p.cls === "big" ? 128 : 80 })}</span>
            <span class="vt-lbl">${escA(T(p.label))}</span>
            ${p.cls === "bar" ? vuiImg("mascot-backpack", { cls: "vt-mascot", size: 88 }) : ""}
          </button>`).join("")}
      </div>
    </section>`;
}

/** Linh vật nhỏ cạnh lời "chưa có gì" — để khoảng trống bớt lạnh, không thay lời. */
export function emptyMascot(name = "mascot-sleepy") {
  return vuiImg(name, { cls: "vui-empty-m", size: 56 });
}

/** Biểu tượng 3D cho ô thống kê ở tab Tôi. */
export function statArt(name) {
  return vuiImg(name, { cls: "vui-stat-art", size: 44 });
}
