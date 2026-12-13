/* ═══════════════════════════════════════════════════════════════
   chat.js — hộp trò chuyện nhỏ ở góc phải dưới của trang web

   KHOÁ Ở MÁY CHỦ, KHÔNG Ở ĐÂY
   Bản trước bắt khách tự dán địa chỉ cổng model và khoá API — tức là gần
   như không ai dùng được: khách du lịch không có sẵn khoá, và thấy ô "sk-…"
   là đóng hộp chat. Giờ hộp chat gọi hàm máy chủ api/tro-ly trên Vercel,
   nơi khoá nằm trong biến môi trường.

   Trang này CHỈ gửi mã vùng và vài lượt hội thoại. Bảng giá, danh sách quán
   và lời hướng dẫn ghép phía máy chủ (tro-ly.js) — người gọi không gửi được
   lời hệ thống nào, nên cổng này không thành chatbot miễn phí cho việc khác.

   Lịch sử chỉ sống trong phiên này: ghi vào localStorage nghĩa là câu hỏi
   của người này còn nằm lại trên máy chung ở sảnh khách sạn.
   ═══════════════════════════════════════════════════════════════ */
import { I, esc, load, zoneId, dichTrang } from "./web.js";
import { t as T } from "../i18n.js";
import { diemTroLy, runDeepResearch } from "../tro-ly.js";

/* Markdown tối thiểu: đậm, gạch đầu dòng, xuống dòng. Mọi thứ đi qua esc()
   trước khi được phép thành thẻ. */
const render = (t) => esc(t)
  .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
  .replace(/^[-•]\s+(.*)$/gm, "• $1")
  .replace(/\n/g, "<br>");

const CHAT_HIST_KEY = "nl.webchat.history.v1";

function loadWebChat(zid) {
  try { return (JSON.parse(localStorage.getItem(CHAT_HIST_KEY) || "{}") || {})[zid] || null; } catch { return null; }
}
function saveWebChat(zid, payload) {
  try {
    const all = JSON.parse(localStorage.getItem(CHAT_HIST_KEY) || "{}") || {};
    if (!payload) delete all[zid];
    else all[zid] = payload;
    localStorage.setItem(CHAT_HIST_KEY, JSON.stringify(all));
  } catch {}
}

export function mountChat() {
  if (document.getElementById("nlChat")) return;
  document.body.insertAdjacentHTML("beforeend", `
    <button class="chatfab" id="chatFab" aria-expanded="false" aria-controls="nlChat">
      ${I.chat}<span>Ask Nón Lá</span>
    </button>
    <section class="chatbox" id="nlChat" hidden aria-label="Nón Lá helper">
      <header>
        <span class="ava">${I.lantern}</span>
        <span>
          <b>Nón Lá helper</b>
          <i id="chatZone">…</i>
        </span>
        <button class="x" id="chatResBtn" type="button" title="Web Research" aria-pressed="false" style="width:auto;padding:0 10px;border-radius:999px;font-size:11.5px;font-weight:800">Research</button>
        <button class="x clear" id="chatClear" type="button" title="Clear chat" aria-label="Clear chat"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13"/></svg></button>
        <button class="x" id="chatClose" aria-label="Close">${I.minus}</button>
      </header>
      <div class="log" id="chatLog"></div>
      <form class="ask" id="chatForm">
        <input id="chatInput" autocomplete="off" maxlength="800" placeholder="Is 100k for cao lầu normal?">
        <button class="send" type="submit" aria-label="Send">${I.arrow}</button>
      </form>
      <p class="foot">AI helper · answers from this area's reference prices · chat saved on this device</p>
    </section>`);
  dichTrang();

  const box = document.getElementById("nlChat");
  const fab = document.getElementById("chatFab");
  const log = document.getElementById("chatLog");
  const form = document.getElementById("chatForm");
  const input = document.getElementById("chatInput");
  const zid = zoneId();

  const open = (on) => {
    box.hidden = !on;
    fab.setAttribute("aria-expanded", String(on));
    if (on) input.focus();
  };
  fab.onclick = () => open(box.hidden);
  document.getElementById("chatClose").onclick = () => open(false);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !box.hidden) open(false); });

  load("prices").then(({ zones }) => {
    const z = zones[zid];
    document.getElementById("chatZone").textContent = z ? (z.en || z.name) : "";
  });

  let history = [];
  let logItems = [];
  let busy = false;
  let researchMode = false;

  const resBtn = document.getElementById("chatResBtn");
  if (resBtn) {
    resBtn.onclick = () => {
      researchMode = !researchMode;
      resBtn.setAttribute("aria-pressed", String(researchMode));
      resBtn.style.background = researchMode ? "#0B2A4A" : "";
      resBtn.style.color = researchMode ? "#FBF7EC" : "";
    };
  }

  const renderResearchExtras = (r) => {
    if (!r) return "";
    const links = [
      ...(r.articles || []).slice(0, 3).map((a) => ({ lbl: `${a.source || "News"}: ${a.title}`, url: a.url })),
      ...(r.venues || []).slice(0, 2).map((v) => ({ lbl: `📍 ${v.name} (Google Maps)`, url: v.maps_url })),
      ...(r.wiki || []).slice(0, 1).map((w) => ({ lbl: `Wikipedia: ${w.title}`, url: w.url })),
    ];
    if (!links.length) return "";
    return `<div style="display:grid;gap:5px;margin-top:8px;padding-top:7px;border-top:1px solid rgba(11,42,74,.12)">${links.map((x) => `<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer" style="font-size:12px;font-weight:700;color:#164A86;text-decoration:none">${esc(x.lbl)} ↗</a>`).join("")}</div>`;
  };

  const bubble = (who, text, extraHtml = "") => {
    const el = document.createElement("div");
    el.className = `msg ${who}`;
    el.innerHTML = `${render(text)}${extraHtml}`;
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
    return el;
  };

  const renderGreeting = () => {
    log.innerHTML = "";
    bubble("bot", "Mình đọc được bảng giá, địa điểm, sự kiện và review của khu vực đang mở. Hỏi thử: "
      + "“45k cho cao lầu có bình thường không?”, “quán chay nào gần đây?”, “Bitexco hay concert nào đang hot?”");
  };

  const saved = loadWebChat(zid);
  if (saved && Array.isArray(saved.logItems) && saved.logItems.length) {
    history = Array.isArray(saved.history) ? saved.history.slice(-10) : [];
    logItems = saved.logItems.slice(-24);
    for (const item of logItems) bubble(item.who, item.text, item.extraHtml || "");
  } else {
    renderGreeting();
  }

  document.getElementById("chatClear").onclick = () => {
    history = [];
    logItems = [];
    saveWebChat(zid, null);
    renderGreeting();
  };

  const runAsk = async (rawQ, forceResearch = false, forceZone = "") => {
    const q = String(rawQ || "").trim();
    if (!q || busy) return;
    bubble("me", q);
    busy = true;
    const out = bubble("bot", "");
    out.innerHTML = `<span class="think">${T("Thinking…")}</span>`;
    try {
      const isRes = forceResearch || researchMode || /\b(research|tra cứu|tìm hiểu|bài báo|tin tức|press|news|sự kiện|event|concert|festival|lễ hội|countdown|apec|bitexco|diff|hozo|wikipedia)\b/i.test(q);
      if (isRes) {
        const res = await runDeepResearch({
          query: q,
          zone: forceZone || zid,
          lang: document.documentElement.lang || "en",
          state: window.__nonlaResearchState || {},
        });
        const reply = (document.documentElement.lang === "vi" ? res.summaryVi : res.summaryEn) || res.summaryVi;
        const extraHtml = renderResearchExtras(res);
        out.innerHTML = `${render(reply)}${extraHtml}`;
        history.push({ role: "user", content: q }, { role: "assistant", content: reply });
        logItems = [...logItems, { who: "me", text: q }, { who: "bot", text: reply, extraHtml }].slice(-24);
        saveWebChat(zid, { history: history.slice(-10), logItems });
      } else {
        const messages = [...history, { role: "user", content: q }].slice(-10);
        const res = await fetch(diemTroLy(), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ zone: zid, messages }),
        });
        const j = await res.json().catch(() => ({}));
        if (res.status === 503) throw new Error(T("The helper is not switched on for this site yet."));
        if (res.status === 429) throw new Error(T("Too many questions in a few minutes — wait a little and ask again."));
        if (!res.ok) throw new Error(T("The helper did not answer — try again in a moment."));
        const reply = j.text || "";
        out.innerHTML = render(reply);
        history.push({ role: "user", content: q }, { role: "assistant", content: reply });
        logItems = [...logItems, { who: "me", text: q }, { who: "bot", text: reply }].slice(-24);
        saveWebChat(zid, { history: history.slice(-10), logItems });
      }
    } catch (err) {
      out.innerHTML = render(err.message);
    }
    log.scrollTop = log.scrollHeight;
    busy = false;
  };

  window.__nonlaResearch = (q, z = "") => {
    open(true);
    runAsk(q, true, z);
  };

  form.onsubmit = async (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (!q || busy) return;
    input.value = "";
    await runAsk(q, false);
  };
}
