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

import { diemTroLy, VoiceLily, buildTravelDiscovery, runDeepResearch } from "./tro-ly.js";
import { t as T, current as curLang } from "./i18n.js";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const render = (t) => esc(t)
  .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
  .replace(/^[-•]\s+(.*)$/gm, "• $1")
  .replace(/\n/g, "<br>");

const ICON_CHAT = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5h16v10.5h-8.5L6.5 20v-4H4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8.5 10.5h7M8.5 13h4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
const ICON_X = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
const ICON_GUI = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ICON_MIC = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8.5 21h7" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>`;
const ICON_PIN = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11Z" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="12" cy="10" r="2.3" fill="none" stroke="currentColor" stroke-width="1.9"/></svg>`;
const ICON_VOL = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4V5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
const ICON_STOP = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>`;
const ICON_TRASH = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const TL_HIST_KEY = "nl.troly.history.v1";

function readTlStore() {
  try { return JSON.parse(localStorage.getItem(TL_HIST_KEY) || "{}") || {}; } catch { return {}; }
}

function saveTlZone(zid, payload) {
  if (!zid) return;
  try {
    const all = readTlStore();
    if (!payload) delete all[zid];
    else all[zid] = payload;
    localStorage.setItem(TL_HIST_KEY, JSON.stringify(all));
  } catch {}
}

const M = {
  host: null,
  zone: () => "",
  zoneName: () => "",
  getState: () => ({}),
  history: [],
  entries: [],
  busy: false,
  zoneCu: "",
  voiceOn: false,
  researchOn: false,
  listening: false,
  micCtrl: null,
  unsub: null,
  speakMap: new Map(),
  seq: 0,
};

export function mount({ host, zone, zoneName, getState }) {
  if (M.host) return;
  M.host = host; M.zone = zone; M.zoneName = zoneName;
  if (typeof getState === "function") M.getState = getState;
  host.insertAdjacentHTML("beforeend", `
    <button class="tlfab" id="tlFab" aria-label="${esc(T("Ask the Nón Lá helper"))}" aria-expanded="false">${ICON_CHAT}</button>
    <section class="tlpanel" id="tlPanel" hidden aria-label="${esc(T("Nón Lá helper"))}">
      <header class="tlhead">
        <span class="tlava"><img src="assets/motifs/trong-dong-v2.webp" alt="" aria-hidden="true"></span>
        <span class="tlname"><b>${esc(T("Nón Lá helper"))}</b><i id="tlZone"></i></span>
        <button class="tl-vbtn" id="tlResBtn" type="button" aria-pressed="false" aria-label="${esc(T("Web Research"))}"><span>Research</span></button>
        <button class="tl-vbtn" id="tlVoiceBtn" type="button" aria-pressed="false" aria-label="${esc(T("Voice · Lily"))}">${ICON_MIC}<span>Lily</span></button>
        <button class="tlx" id="tlClear" type="button" title="${esc(T("Clear chat"))}" aria-label="${esc(T("Clear chat"))}">${ICON_TRASH}</button>
        <button class="tlx" id="tlClose" aria-label="${esc(T("Close the helper"))}">${ICON_X}</button>
      </header>
      <div class="tl-vbar" id="tlVoiceBar" hidden>
        <span class="tl-orb" id="tlOrb" aria-hidden="true">${ICON_VOL}</span>
        <div class="tl-vinfo">
          <b id="tlVstatus">Kokoro Lily · bf_lily</b>
          <small id="tlVsub">${esc(T("Tap mic to talk with Lily"))}</small>
        </div>
        <button class="tl-vmode" id="tlVoiceMode" type="button">Auto VN/EN</button>
        <button class="tl-vtalk" id="tlVoiceTalk" type="button" aria-label="${esc(T("Speak to AI"))}">${ICON_MIC}</button>
        <button class="tl-vstop" id="tlVoiceStop" type="button" aria-label="${esc(T("Stop voice"))}">${ICON_STOP}</button>
      </div>
      <div class="tllog" id="tlLog" aria-live="polite"></div>
      <div class="tlgoi" id="tlGoi"></div>
      <form class="tlask" id="tlForm">
        <button class="tl-iconbtn" id="tlNearBtn" type="button" title="${esc(T("I'm here — where can I travel?"))}" aria-label="${esc(T("I'm here — where can I travel?"))}">${ICON_PIN}</button>
        <input id="tlInput" autocomplete="off" maxlength="800" enterkeyhint="send"
          placeholder="${esc(T("Is 45k for cao lầu normal?"))}">
        <button class="tl-iconbtn mic" id="tlMicBtn" type="button" aria-label="${esc(T("Speak to AI"))}">${ICON_MIC}</button>
        <button class="tlsend" type="submit" aria-label="${esc(T("Send"))}">${ICON_GUI}</button>
      </form>
      <p class="tlfoot">AI helper · Kokoro Lily voice · chat saved on this device</p>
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
  host.querySelector("#tlClear").onclick = () => {
    const z = M.zone();
    saveTlZone(z, null);
    M.history = [];
    M.entries = [];
    M.speakMap.clear();
    VoiceLily.stop();
    M.host.querySelector("#tlLog").innerHTML = `
      <div class="tlhero" aria-hidden="true"><img src="assets/motifs/trong-dong-v2.webp" alt=""></div>`;
    bong("bot", `Hỏi mình về giá, địa điểm đi chơi hay review ở **${M.zoneName()}** — gõ hoặc bấm mic nói chuyện với Lily.`);
    goiY();
  };
  host.querySelector("#tlVoiceBtn").onclick = () => {
    M.voiceOn = !M.voiceOn;
    if (M.voiceOn) {
      VoiceLily.preload();
      const greet = (curLang?.() || "en") === "en"
        ? `Hi, I'm Lily from Nón Lá. Ask me about ${M.zoneName()}, nearby destinations, reviews, or TikTok spots.`
        : `Chào bạn, mình là Lily. Bạn muốn hỏi giá, địa điểm đi chơi hay quán ngon ở ${M.zoneName()} cứ nói với mình nhé.`;
      VoiceLily.speak(greet, {
        enFallback: `Hi, I'm Lily from Nón Lá. Ask me about ${M.zoneName()}, nearby destinations, reviews, or TikTok spots.`,
      });
    } else {
      stopMicTl();
      VoiceLily.stop();
    }
    syncVoiceTl();
  };
  host.querySelector("#tlResBtn").onclick = () => {
    M.researchOn = !M.researchOn;
    host.querySelector("#tlResBtn")?.setAttribute("aria-pressed", String(M.researchOn));
  };
  host.querySelector("#tlVoiceMode").onclick = () => {
    VoiceLily.setMode(VoiceLily.getState().mode === "kokoro" ? "auto" : "kokoro");
  };
  host.querySelector("#tlVoiceStop").onclick = () => { stopMicTl(); VoiceLily.stop(); };
  host.querySelector("#tlVoiceTalk").onclick = () => toggleMicTl();
  host.querySelector("#tlMicBtn").onclick = () => toggleMicTl();
  host.querySelector("#tlNearBtn").onclick = () => askNearMe();
  host.querySelector("#tlLog").addEventListener("click", (e) => {
    const r = e.target.closest("[data-retry]");
    if (r && M.lastQ) { gui(M.lastQ); return; }
    const sp = e.target.closest("[data-speak]");
    if (sp) {
      const item = M.speakMap.get(sp.dataset.speak);
      if (item) { VoiceLily.preload(); VoiceLily.speak(item.text, { enFallback: item.en }); }
    }
  });
  host.querySelector("#tlForm").onsubmit = (e) => { e.preventDefault(); gui(host.querySelector("#tlInput").value); };
  host.querySelector("#tlGoi").onclick = (e) => {
    const b = e.target.closest("[data-goi]");
    if (b) {
      if (b.dataset.near === "1") askNearMe();
      else if (b.dataset.res === "1") gui(b.dataset.goi, { forceResearch: true });
      else gui(b.dataset.goi);
    }
  };
  M.unsub = VoiceLily.subscribe(syncVoiceTl);
  syncVoiceTl();
}

/** Ẩn nút nổi ở những màn cần cả màn hình. */
export function research(query, { zone = "" } = {}) {
  if (!M.host) return;
  mo(true);
  gui(query, { forceResearch: true, forceZone: zone });
}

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

function syncVoiceTl() {
  if (!M.host) return;
  const vs = VoiceLily.getState();
  const btn = M.host.querySelector("#tlVoiceBtn");
  const bar = M.host.querySelector("#tlVoiceBar");
  const orb = M.host.querySelector("#tlOrb");
  const st = M.host.querySelector("#tlVstatus");
  const sub = M.host.querySelector("#tlVsub");
  const mode = M.host.querySelector("#tlVoiceMode");
  const micBtn = M.host.querySelector("#tlMicBtn");
  const talkBtn = M.host.querySelector("#tlVoiceTalk");
  if (btn) btn.setAttribute("aria-pressed", String(M.voiceOn));
  if (bar) bar.hidden = !M.voiceOn && !vs.speaking && !M.listening;
  if (orb) {
    orb.classList.toggle("speaking", !!vs.speaking);
    orb.classList.toggle("listening", !!M.listening);
  }
  if (micBtn) micBtn.classList.toggle("on", !!M.listening);
  if (talkBtn) talkBtn.classList.toggle("on", !!M.listening);
  if (mode) mode.textContent = vs.mode === "kokoro" ? "Kokoro Lily (EN)" : "Auto VN/EN";
  if (st) {
    st.textContent = vs.status === "loading"
      ? `Kokoro Lily · ${vs.progress}%`
      : vs.status === "ready"
        ? "Kokoro Lily (bf_lily) · Ready"
        : "Kokoro Lily · Voice Chat";
  }
  if (sub) {
    sub.textContent = M.listening
      ? T("Listening to you…")
      : vs.speaking
        ? T("Lily is speaking…")
        : T("Tap mic to talk with Lily");
  }
}

function stopMicTl() {
  if (M.micCtrl) { M.micCtrl.stop(); M.micCtrl = null; }
  M.listening = false;
  syncVoiceTl();
}

function toggleMicTl() {
  if (M.listening) { stopMicTl(); return; }
  if (!M.voiceOn) { M.voiceOn = true; VoiceLily.preload(); }
  const langCode = (curLang?.() || "en") === "en" ? "en-GB" : "vi-VN";
  M.listening = true;
  syncVoiceTl();
  M.micCtrl = VoiceLily.listen({
    lang: langCode,
    onInterim: (txt) => {
      const inp = M.host?.querySelector("#tlInput");
      if (inp) inp.value = txt;
    },
    onFinal: (finalTxt) => {
      M.listening = false; M.micCtrl = null; syncVoiceTl();
      const inp = M.host?.querySelector("#tlInput");
      if (inp) inp.value = "";
      gui(finalTxt, { fromVoice: true });
    },
    onEnd: () => { M.listening = false; M.micCtrl = null; syncVoiceTl(); },
    onError: () => { M.listening = false; M.micCtrl = null; syncVoiceTl(); },
  });
}

function askNearMe() {
  if (M.busy) return;
  const q = (curLang?.() || "en") === "en"
    ? "I'm here — where can I travel? Suggest places with Google Maps links, reviews, and TikTok videos."
    : "Tôi đang ở đây, có thể đi du lịch những đâu? Gợi ý địa điểm kèm link Google Maps, bài review và TikTok.";
  const finish = (coords) => gui(q, { useGps: true, coords });
  const S = M.getState?.() || {};
  if (Array.isArray(S.me) && S.me.length >= 2) return finish({ lat: S.me[0], lng: S.me[1] });
  if (!navigator.geolocation) return finish(null);
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      if (S) S.me = [coords.lat, coords.lng];
      finish(coords);
    },
    () => finish(null),
    { enableHighAccuracy: false, timeout: 3500, maximumAge: 120000 }
  );
}

function mo(on) {
  const panel = M.host.querySelector("#tlPanel");
  M.host.querySelector("#tlFab").setAttribute("aria-expanded", String(on));
  if (!on) {
    stopMicTl();
    VoiceLily.stop();
    M.voiceOn = false;
    syncVoiceTl();
    // Đóng: chạy hiệu ứng trượt xuống, rồi animationend mới ẩn.
    if (panel.hidden) return;
    panel.classList.remove("tl-open");
    panel.classList.add("tl-closing");
    return;
  }
  panel.hidden = false;
  panel.classList.remove("tl-closing");
  panel.classList.remove("tl-open"); void panel.offsetWidth; panel.classList.add("tl-open");
  /* Đổi vùng thì nạp lại lịch sử của vùng đó (hoặc khởi tạo lời chào). */
  const z = M.zone();
  if (z !== M.zoneCu) {
    M.zoneCu = z;
    M.speakMap.clear();
    const saved = readTlStore()[z];
    if (saved && Array.isArray(saved.entries) && saved.entries.length) {
      M.history = Array.isArray(saved.history) ? saved.history.slice(-10) : [];
      M.entries = saved.entries.slice(-24);
      const log = M.host.querySelector("#tlLog");
      log.innerHTML = "";
      for (const ent of M.entries) {
        const el = bong(ent.who, ent.text || "");
        if (ent.who === "bot" && (ent.disc || ent.res || ent.sid)) {
          const sid = ent.sid || `tl_${++M.seq}`;
          M.speakMap.set(sid, { text: ent.text || "", en: ent.en || ent.text || "" });
          const cards = ent.res ? renderResearchCards(ent.res) : renderBotCards(ent.disc);
          el.insertAdjacentHTML("beforeend", `${cards}<button class="tl-speak" type="button" data-speak="${esc(sid)}">${ICON_VOL}<span>Kokoro Lily</span></button>`);
        }
      }
      M.host.querySelector("#tlGoi").innerHTML = "";
    } else {
      M.history = [];
      M.entries = [];
      M.host.querySelector("#tlLog").innerHTML = `
        <div class="tlhero" aria-hidden="true"><img src="assets/motifs/trong-dong-v2.webp" alt=""></div>`;
      bong("bot", `Hỏi mình về giá, địa điểm đi chơi hay review ở **${M.zoneName()}** — gõ hoặc bấm mic nói chuyện với Lily.`);
      goiY();
    }
  }
  M.host.querySelector("#tlZone").textContent = `${M.zoneName()} · Kokoro Lily`;
  syncVoiceTl();
  setTimeout(() => M.host.querySelector("#tlInput").focus(), 60);
}

function goiY() {
  const ds = [
    { q: T("Research events & live news"), res: true },
    { q: T("I'm here — where can I travel?"), near: true },
    { q: T("Top spots with Google Maps & TikTok reviews"), near: true },
    { q: "Is 45k for a bowl of noodles normal here?" },
    { q: "What should I pay for a coffee?" },
    { q: T("Top-rated stays & homestays here?") },
  ];
  M.host.querySelector("#tlGoi").innerHTML = ds.map((x) => `<button class="tlchip" data-goi="${esc(x.q)}"${x.near ? ' data-near="1"' : ""}${x.res ? ' data-res="1"' : ""}>${esc(x.q)}</button>`).join("");
}

function renderResearchCards(r) {
  if (!r) return "";
  const arts = (r.articles || []).slice(0, 3);
  const vens = [...(r.venues || []).slice(0, 2).map((v) => ({ name: v.name, mapsUrl: v.maps_url })), ...(r.places || []).slice(0, 2).map((p) => ({ name: p.name, mapsUrl: p.mapsUrl }))];
  const evs = (r.events || []).slice(0, 3);
  const tts = (r.tiktoks || []).slice(0, 2);
  if (!arts.length && !vens.length && !evs.length && !tts.length) return "";
  return `<div class="tl-cards">
    ${arts.length ? `<div class="tl-revmini"><b>${esc(T("Related press & news"))}</b>${arts.map((a) => `<a href="${esc(a.url)}" target="_blank" rel="noopener noreferrer" style="display:block;margin-top:4px;font-weight:700">${esc(a.source || "News")}: ${esc(a.title)} ↗</a>`).join("")}</div>` : ""}
    ${vens.length ? `<div class="tl-crow">${vens.map((v) => `<a class="tl-cardlink place" href="${esc(v.mapsUrl)}" target="_blank" rel="noopener noreferrer"><b>${esc(v.name)}</b><span>Google Maps ↗</span></a>`).join("")}</div>` : ""}
    ${evs.length ? `<div class="tl-crow">${evs.map((e) => `<a class="tl-cardlink" href="${esc(e.mapsUrl)}" target="_blank" rel="noopener noreferrer"><b>${esc(e.name)}</b><span>${esc(e.when || e.venue || "Vietnam")}</span></a>`).join("")}</div>` : ""}
    ${tts.length ? `<div class="tl-ttrow">${tts.map((t) => `<a class="tl-ttmini" href="${esc(t.url)}" target="_blank" rel="noopener noreferrer"><img src="${esc(t.thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.src='assets/illus/quan-restaurant.jpg'"><div><b>@${esc(t.author)}</b><span>${esc(t.title)}</span></div></a>`).join("")}</div>` : ""}
  </div>`;
}

function renderBotCards(disc) {
  if (!disc) return "";
  const dests = (disc.destinations || []).slice(0, 3);
  const places = (disc.places || []).slice(0, 3);
  const rev = (disc.gmapsReviews || [])[0] || (disc.fbReviews || [])[0] || null;
  const tts = (disc.tiktoks || []).slice(0, 3);
  if (!dests.length && !places.length && !rev && !tts.length) return "";
  return `<div class="tl-cards">
    ${dests.length ? `<div class="tl-crow">${dests.map((d) => `<a class="tl-cardlink" href="${esc(d.mapsUrl)}" target="_blank" rel="noopener noreferrer"><b>${esc(d.name)}</b><span>${d.distKm != null ? `${d.distKm} km · ` : ""}Google Maps ↗</span></a>`).join("")}</div>` : ""}
    ${places.length ? `<div class="tl-crow">${places.map((p) => `<a class="tl-cardlink place" href="${esc(p.mapsUrl)}" target="_blank" rel="noopener noreferrer"><b>${esc(p.name)}</b><span>★ ${p.rating.toFixed(1)} · Maps ↗</span></a>`).join("")}</div>` : ""}
    ${rev ? `<div class="tl-revmini"><b>${esc(rev.name || rev.title)}</b><p>${esc(rev.quote || rev.excerpt)}</p>${(rev.mapsUrl || rev.url) ? `<a href="${esc(rev.mapsUrl || rev.url)}" target="_blank" rel="noopener noreferrer">${esc(T("Read review"))} ↗</a>` : ""}</div>` : ""}
    ${tts.length ? `<div class="tl-ttrow">${tts.map((t) => `<a class="tl-ttmini" href="${esc(t.url)}" target="_blank" rel="noopener noreferrer"><img src="${esc(t.thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.src='assets/illus/quan-restaurant.jpg'"><div><b>@${esc(t.author)}</b><span>${esc(t.title)}</span></div></a>`).join("")}</div>` : ""}
  </div>`;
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

const wantsCards = (q) => /(ở đây|quanh đây|gần đây|đi đâu|du lịch|gợi ý|review|tiktok|google maps|maps|địa điểm|quán|khách sạn|homestay|where can i|near me|around here|recommend|spot|hotel|stay|tip)/i.test(String(q || ""));
const wantsResearch = (q) => M.researchOn || /\b(research|tra cứu|tìm hiểu|bài báo|tin tức|press|news|sự kiện|event|concert|festival|lễ hội|countdown|apec|bitexco|diff|hozo|show|wikipedia)\b/i.test(String(q || ""));

async function gui(raw, opts = {}) {
  const q = String(raw || "").trim().slice(0, 800);
  if (!q || M.busy) return;
  M.lastQ = q;
  M.host.querySelector(".tlhero")?.remove();
  const input = M.host.querySelector("#tlInput");
  input.value = "";
  M.host.querySelector("#tlGoi").innerHTML = "";
  bong("me", q);

  const S = M.getState?.() || {};
  if (opts.forceResearch || wantsResearch(q)) {
    M.busy = true;
    const out = bong("bot", "");
    out.innerHTML = `<span class="tlthink" aria-label="thinking"><i></i><i></i><i></i></span>`;
    try {
      const lang = curLang?.() || "en";
      const res = await runDeepResearch({ query: q, zone: opts.forceZone || M.zone(), lang, state: S });
      const replyText = lang === "vi" ? res.summaryVi : res.summaryEn;
      const sid = `tl_${++M.seq}`;
      M.speakMap.set(sid, { text: replyText, en: res.summaryEn });
      out.innerHTML = `${render(replyText)}${renderResearchCards(res)}<button class="tl-speak" type="button" data-speak="${esc(sid)}">${ICON_VOL}<span>Kokoro Lily</span></button>`;
      M.history.push({ role: "user", content: q }, { role: "assistant", content: replyText });
      M.entries = [...M.entries, { who: "me", text: q }, { who: "bot", text: replyText, res, sid, en: res.summaryEn }].slice(-24);
      saveTlZone(M.zone(), { history: M.history, entries: M.entries });
      if (M.voiceOn || opts.fromVoice) VoiceLily.speak(replyText, { enFallback: res.summaryEn });
    } catch {
      out.classList.add("err");
      out.innerHTML = `${render(T("Could not complete research — try again."))}<button class="tlretry" data-retry="1" type="button">${esc(T("Try again"))}</button>`;
    } finally {
      M.busy = false;
      M.host.querySelector("#tlLog").scrollTop = 1e9;
    }
    return;
  }
  const showCards = opts.useGps || wantsCards(q);
  const disc = (showCards && S.maps)
    ? buildTravelDiscovery(S, {
      lat: opts.coords?.lat,
      lng: opts.coords?.lng,
      zone: opts.useGps ? "" : M.zone(),
      query: q,
    })
    : null;

  if (!navigator.onLine) {
    if (disc) {
      const msg = (curLang?.() || "en") === "en" ? disc.summaryEn : disc.summaryVi;
      const sid = `tl_${++M.seq}`;
      M.speakMap.set(sid, { text: msg, en: disc.summaryEn });
      const out = bong("bot", msg);
      out.insertAdjacentHTML("beforeend", `${renderBotCards(disc)}<button class="tl-speak" type="button" data-speak="${esc(sid)}">${ICON_VOL}<span>Kokoro Lily</span></button>`);
      M.entries = [...M.entries, { who: "me", text: q }, { who: "bot", text: msg, disc, sid, en: disc.summaryEn }].slice(-24);
      saveTlZone(M.zone(), { history: M.history, entries: M.entries });
      if (M.voiceOn || opts.fromVoice) VoiceLily.speak(msg, { enFallback: disc.summaryEn });
      return;
    }
    bong("bot", "The helper needs a connection. Menu scanning and the local price table still work offline.");
    return;
  }
  M.busy = true;
  const out = bong("bot", "");
  out.innerHTML = `<span class="tlthink" aria-label="thinking"><i></i><i></i><i></i></span>`;
  let replyText = "";
  try {
    const messages = [...M.history, { role: "user", content: q }].slice(-10);
    const res = await fetch(diemTroLy(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ zone: disc?.zone || M.zone(), messages }),
    });
    const j = await res.json().catch(() => ({}));
    if (res.status === 503) throw new Error("The helper is not switched on for this app yet.");
    if (res.status === 429) throw new Error("Too many questions in a few minutes — wait a little and ask again.");
    if (!res.ok) throw new Error("The helper did not answer — try again in a moment.");
    replyText = j.text || "";
    const sid = `tl_${++M.seq}`;
    const enFall = disc?.summaryEn || replyText;
    M.speakMap.set(sid, { text: replyText, en: enFall });
    out.innerHTML = `${render(replyText)}${renderBotCards(disc)}<button class="tl-speak" type="button" data-speak="${esc(sid)}">${ICON_VOL}<span>Kokoro Lily</span></button>`;
    M.history.push({ role: "user", content: q }, { role: "assistant", content: replyText });
    M.entries = [...M.entries, { who: "me", text: q }, { who: "bot", text: replyText, disc, sid, en: enFall }].slice(-24);
    saveTlZone(M.zone(), { history: M.history, entries: M.entries });
    if (M.voiceOn || opts.fromVoice) VoiceLily.speak(replyText, { enFallback: enFall });
  } catch (e) {
    if (disc) {
      replyText = (curLang?.() || "en") === "en" ? disc.summaryEn : disc.summaryVi;
      const sid = `tl_${++M.seq}`;
      M.speakMap.set(sid, { text: replyText, en: disc.summaryEn });
      out.innerHTML = `${render(replyText)}${renderBotCards(disc)}<button class="tl-speak" type="button" data-speak="${esc(sid)}">${ICON_VOL}<span>Kokoro Lily</span></button>`;
      M.entries = [...M.entries, { who: "me", text: q }, { who: "bot", text: replyText, disc, sid, en: disc.summaryEn }].slice(-24);
      saveTlZone(M.zone(), { history: M.history, entries: M.entries });
      if (M.voiceOn || opts.fromVoice) VoiceLily.speak(replyText, { enFallback: disc.summaryEn });
    } else {
      const local = /^(localhost|127\.0\.0\.1)$/.test(globalThis.location?.hostname || "");
      const msg = e.message === "Failed to fetch"
        ? (local ? "The helper answers on the deployed app, not on this local server." : "Could not reach the helper — check the connection.")
        : e.message;
      out.classList.add("err");
      out.innerHTML = `${render(msg)}<button class="tlretry" data-retry="1" type="button">${esc(T("Try again"))}</button>`;
    }
  } finally {
    M.busy = false;
    M.host.querySelector("#tlLog").scrollTop = 1e9;
  }
}
