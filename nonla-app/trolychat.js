/* ═══════════════════════════════════════════════════════════════
   trolychat.js — trợ lý hỏi giá trong app điện thoại

   Cùng hàm máy chủ với hộp chat trên web (api/tro-ly), cùng lý lẽ: khoá ở
   biến môi trường Vercel, app chỉ gửi mã vùng và vài lượt hội thoại, bảng
   giá và danh sách quán ghép phía máy chủ.

   GIAO DIỆN
   Một nút tròn nổi phía trên thanh tab, bên phải — chỗ ngón cái chạm tới mà
   không che nút quét ở giữa. Ẩn ở tab Scan (camera cần cả màn hình) và khi
   bản đồ toàn màn hình đang mở. Bấm vào là một khung chat phủ cả app, đóng
   lại thì hội thoại vẫn còn cho tới khi tải lại trang.

   KHÔNG MẠNG thì nói thẳng: trợ lý cần kết nối, còn soi giá thực đơn và bảng
   giá vùng vẫn chạy offline. Không để người dùng gõ xong rồi mới biết.

   Lịch sử KHÔNG ghi xuống máy: câu hỏi "quán nào rẻ gần khách sạn X" nói ra
   người này đang ở đâu.
   ═══════════════════════════════════════════════════════════════ */

import { diemTroLy } from "./tro-ly.js";
import { t as T } from "./i18n.js";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const render = (t) => esc(t)
  .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
  .replace(/^[-•]\s+(.*)$/gm, "• $1")
  .replace(/\n/g, "<br>");

const ICON_CHAT = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5h16v10.5h-8.5L6.5 20v-4H4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8.5 10.5h7M8.5 13h4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
const ICON_X = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
const ICON_GUI = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const M = { host: null, zone: () => "", zoneName: () => "", history: [], busy: false, zoneCu: "" };

export function mount({ host, zone, zoneName }) {
  if (M.host) return;
  M.host = host; M.zone = zone; M.zoneName = zoneName;
  host.insertAdjacentHTML("beforeend", `
    <button class="tlfab" id="tlFab" aria-label="${esc(T("Ask the Nón Lá helper"))}" aria-expanded="false">${ICON_CHAT}</button>
    <section class="tlpanel" id="tlPanel" hidden aria-label="${esc(T("Nón Lá helper"))}">
      <header class="tlhead">
        <span class="tlava"><img src="assets/motifs/trong-dong-v2.webp" alt="" aria-hidden="true"></span>
        <span class="tlname"><b>${esc(T("Nón Lá helper"))}</b><i id="tlZone"></i></span>
        <button class="tlx" id="tlClose" aria-label="${esc(T("Close the helper"))}">${ICON_X}</button>
      </header>
      <div class="tllog" id="tlLog" aria-live="polite"></div>
      <div class="tlgoi" id="tlGoi"></div>
      <form class="tlask" id="tlForm">
        <input id="tlInput" autocomplete="off" maxlength="800" enterkeyhint="send"
          placeholder="${esc(T("Is 45k for cao lầu normal?"))}">
        <button class="tlsend" type="submit" aria-label="${esc(T("Send"))}">${ICON_GUI}</button>
      </form>
      <p class="tlfoot">AI helper · answers from this area's reference prices, not a field survey ·
        questions are not stored</p>
    </section>`);

  const fab = host.querySelector("#tlFab");
  fab.onclick = () => mo(true);
  /* Khi hiệu ứng đóng chạy xong thì mới thực sự ẩn panel. */
  host.querySelector("#tlPanel").addEventListener("animationend", (e) => {
    if (e.animationName === "tlSheetOut") { e.currentTarget.hidden = true; e.currentTarget.classList.remove("tl-closing"); }
  });
  // Cuộn ở BẤT KỲ khung nào (các tab cuộn trong section riêng) → né lại sau khi dừng.
  document.addEventListener("scroll", henTranhDe, true);
  window.addEventListener("resize", henTranhDe);
  /* Nội dung đổi mà KHÔNG cuộn — đổi vùng, bản đồ xem trước vẽ xong sau khi
     mở tab — thì cuộn không báo gì. Kiểm lại sau mỗi cú chạm, và một lần nhẹ
     mỗi 1,5 giây (chỉ đọc toạ độ vài chục nút, không vẽ lại gì). */
  document.addEventListener("click", () => { henTranhDe(); setTimeout(tranhDe, 1200); }, true);
  setInterval(() => { if (!document.hidden) (window.requestIdleCallback || setTimeout)(tranhDe); }, 4000);
  host.querySelector("#tlClose").onclick = () => mo(false);
  host.querySelector("#tlLog").addEventListener("click", (e) => {
    const r = e.target.closest("[data-retry]");
    if (r && M.lastQ) gui(M.lastQ);
  });
  host.querySelector("#tlForm").onsubmit = (e) => { e.preventDefault(); gui(host.querySelector("#tlInput").value); };
  host.querySelector("#tlGoi").onclick = (e) => {
    const b = e.target.closest("[data-goi]");
    if (b) gui(b.dataset.goi);
  };
}

/** Ẩn nút nổi ở những màn cần cả màn hình. */
export function syncTab(tab, { fullscreen = false } = {}) {
  const fab = M.host?.querySelector("#tlFab");
  if (fab) fab.hidden = tab === "scan" || fullscreen;
  setTimeout(tranhDe, 120);
}

/* NÉ NÚT KHÁC. Một nút nổi cố định thì khi cuộn sẽ chồng lên thứ bấm được
   bên dưới: ở Nearby nó đè đúng nút chỉ đường của bản đồ xem trước, và chạm
   vào đó là mở trợ lý thay vì chỉ đường. Sau mỗi lần cuộn (hoặc đổi tab), nếu
   nút chồng lên một nút/liên kết đang hiện thì nhích lên từng nấc 60px tới chỗ
   trống; hết chỗ thì về vị trí gốc — thà chồng còn hơn bay lên giữa màn hình. */
function tranhDe() {
  const fab = M.host?.querySelector("#tlFab");
  if (!fab || fab.hidden || fab.offsetParent === null) return;
  /* Vị trí GỐC = vị trí hiện tại cộng lại độ nhích đang áp. Không gỡ transform
     rồi đo: nút có transition, đo giữa lúc trượt ra một toạ độ lưng chừng. */
  const r0 = fab.getBoundingClientRect();
  const dyCu = M.dy || 0, dxCu = M.dx || 0;
  const goc = { left: r0.left - dxCu, right: r0.right - dxCu, top: r0.top + dyCu, bottom: r0.bottom + dyCu };
  const nut = [...M.host.querySelectorAll("section:not([hidden]) :is(button, a, [role='button'], input, select)")]
    .filter((el) => !el.closest("#tlPanel") && el !== fab && el.offsetParent !== null)
    .map((el) => el.getBoundingClientRect())
    /* Chỉ né NÚT NHỎ. Khung bản đồ xem trước là một nút 338×291 (chạm vào bản
       đồ để mở bản đồ lớn); tính nó vào thì mọi vị trí đều "chồng" và nút trợ
       lý không bao giờ nhích. Chồng lên một vùng chạm lớn thì vùng ấy vẫn còn
       gần hết chỗ để chạm. */
    .filter((r) => r.width > 0 && r.height > 0 && r.width <= 200 && r.height <= 120);
  const cham = (dx, dy) => nut.some((r) => !(r.right < goc.left + dx - 6 || r.left > goc.right + dx + 6
    || r.bottom < goc.top - dy - 6 || r.top > goc.bottom - dy + 6));
  // Thử sang TRÁI trước rồi mới lên: nút bản đồ xếp dọc, nhích lên phải đi rất xa.
  for (const [dx, dy] of [[0, 0], [-76, 0], [0, 60], [-76, 60], [0, 120], [0, 180]]) {
    if (!cham(dx, dy)) {
      M.dx = dx; M.dy = dy;
      fab.style.transform = dx || dy ? `translate(${dx}px, ${-dy}px)` : "";
      return;
    }
  }
  M.dx = 0; M.dy = 0; fab.style.transform = "";
}
let henDe = 0;
const henTranhDe = () => { clearTimeout(henDe); henDe = setTimeout(tranhDe, 140); };

export const isOpen = () => !!M.host && !M.host.querySelector("#tlPanel").hidden;

function mo(on) {
  const panel = M.host.querySelector("#tlPanel");
  M.host.querySelector("#tlFab").setAttribute("aria-expanded", String(on));
  if (!on) {
    // Đóng: chạy hiệu ứng trượt xuống, rồi animationend mới ẩn.
    if (panel.hidden) return;
    panel.classList.remove("tl-open");
    panel.classList.add("tl-closing");
    return;
  }
  panel.hidden = false;
  panel.classList.remove("tl-closing");
  panel.classList.remove("tl-open"); void panel.offsetWidth; panel.classList.add("tl-open");
  /* Đổi vùng thì hội thoại cũ nói về bảng giá khác — bắt đầu lại, và nói ra. */
  const z = M.zone();
  if (z !== M.zoneCu) {
    M.zoneCu = z;
    M.history = [];
    M.host.querySelector("#tlLog").innerHTML = `
      <div class="tlhero" aria-hidden="true"><img src="assets/motifs/trong-dong-v2.webp" alt=""></div>`;
    bong("bot", `Hỏi mình về giá ở **${M.zoneName()}** — tiếng Việt hay tiếng Anh đều được.`);
    goiY();
  }
  M.host.querySelector("#tlZone").textContent = M.zoneName();
  setTimeout(() => M.host.querySelector("#tlInput").focus(), 60);
}

function goiY() {
  const ds = [
    "Is 45k for a bowl of noodles normal here?",
    "What should I pay for a coffee?",
    "Any vegetarian places nearby?",
    T("Top-rated stays & homestays here?"),
    T("Local travel tips & itinerary ideas?"),
  ];
  M.host.querySelector("#tlGoi").innerHTML = ds.map((q) => `<button class="tlchip" data-goi="${esc(q)}">${esc(q)}</button>`).join("");
}

function bong(who, text) {
  const log = M.host.querySelector("#tlLog");
  const el = document.createElement("div");
  el.className = `tlmsg ${who}`;
  el.innerHTML = render(text);
  log.appendChild(el);
  log.scrollTop = log.scrollHeight;
  return el;
}

async function gui(raw) {
  const q = String(raw || "").trim().slice(0, 800);
  if (!q || M.busy) return;
  M.lastQ = q;
  M.host.querySelector(".tlhero")?.remove();
  const input = M.host.querySelector("#tlInput");
  input.value = "";
  M.host.querySelector("#tlGoi").innerHTML = "";
  bong("me", q);
  if (!navigator.onLine) {
    bong("bot", "The helper needs a connection. Menu scanning and the local price table still work offline.");
    return;
  }
  M.busy = true;
  const out = bong("bot", "");
  out.innerHTML = `<span class="tlthink" aria-label="thinking"><i></i><i></i><i></i></span>`;
  try {
    const messages = [...M.history, { role: "user", content: q }].slice(-10);
    const res = await fetch(diemTroLy(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ zone: M.zone(), messages }),
    });
    const j = await res.json().catch(() => ({}));
    if (res.status === 503) throw new Error("The helper is not switched on for this app yet.");
    if (res.status === 429) throw new Error("Too many questions in a few minutes — wait a little and ask again.");
    if (!res.ok) throw new Error("The helper did not answer — try again in a moment.");
    out.innerHTML = render(j.text || "");
    M.history.push({ role: "user", content: q }, { role: "assistant", content: j.text || "" });
  } catch (e) {
    // Không tới được máy chủ: nói rõ vì sao, và cho bấm thử lại đúng câu vừa hỏi.
    const local = /^(localhost|127\.0\.0\.1)$/.test(globalThis.location?.hostname || "");
    const msg = e.message === "Failed to fetch"
      ? (local ? "The helper answers on the deployed app, not on this local server." : "Could not reach the helper — check the connection.")
      : e.message;
    out.classList.add("err");
    out.innerHTML = `${render(msg)}<button class="tlretry" data-retry="1" type="button">${esc(T("Try again"))}</button>`;
  } finally {
    M.busy = false;
    M.host.querySelector("#tlLog").scrollTop = 1e9;
  }
}
