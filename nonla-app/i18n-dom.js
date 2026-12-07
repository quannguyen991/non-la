/* ═══════════════════════════════════════════════════════════════
   i18n-dom.js — lưới an toàn dịch giao diện

   Khoá dịch là câu tiếng Anh, nhưng nhiều chỗ trong app.js viết chữ thẳng vào
   mẫu HTML mà không đi qua T(). Test chỉ quét T("…") nên không thấy các chỗ đó;
   chọn tiếng Hàn thì vẫn gặp "Fair Price", "See all"… bằng tiếng Anh.

   Tệp này nhìn các nút chữ mới xuất hiện trong trang và, nếu CHÍNH XÁC câu đó
   (hoặc một mẫu số liệu quen như "34 sights", "24 km away · in this app") có bản
   dịch cho ngôn ngữ đang chọn, thì thay tại chỗ. Câu không có trong bảng dịch
   giữ nguyên, nên nội dung người dùng và dữ liệu (tên món, tên quán) không bị
   đụng tới trừ khi trùng khít một khoá dịch.

   Chỉ chạy khi ngôn ngữ khác tiếng Anh. Xử lý theo lô trong requestAnimationFrame,
   chỉ phần nút mới thêm — không quét lại cả trang mỗi lần.
   ═══════════════════════════════════════════════════════════════ */

import { t, current, coBanDich, onChange } from "./i18n.js";

const BO_QUA = "SCRIPT,STYLE,NOSCRIPT,TEXTAREA,INPUT,SELECT,CODE,PRE,[contenteditable],[data-no-i18n],.kh-me,.cpost-body,.fb-text";
const THUOC_TINH = ["aria-label", "placeholder", "title"];
const TEN_VUNG = ["Ho Chi Minh City", "My Khe Beach", "The Citadel", "Hoan Kiem", "District 1", "Han River", "Old Town", "Da Nang", "Hoi An", "Hanoi", "Hue"];
const DON_VI = new Set(["sights", "stops", "min", "km away", "km", "m away"]);

const co = (s) => coBanDich(current(), s);
const dichKhoa = (s) => (co(s) ? t(s) : null);

/** Thay các tên vùng nằm TRONG một câu ("Hoi An Old Town" → "호이안 구시가지"). */
function dichTenVung(s) {
  let r = s, doi = false;
  for (const k of TEN_VUNG) if (r.includes(k) && co(k)) { r = r.split(k).join(t(k)); doi = true; }
  return doi ? r : null;
}

/** Một đoạn giữa hai dấu " · ": khoá, hoặc "<số> <đơn vị>". */
function dichDoan(p) {
  const k = dichKhoa(p);
  if (k) return k;
  const m = /^(\d[\d.,]*)\s+(.+)$/.exec(p);
  if (m && DON_VI.has(m[2]) && co(m[2])) return `${m[1]} ${t(m[2])}`;
  return null;
}

/** Dịch một chuỗi, trả null nếu không có gì để đổi. */
export function dichChuoi(raw) {
  if (current() === "en") return null;
  const s = String(raw ?? "").trim();
  if (s.length < 2 || !/[A-Za-z]{2}/.test(s)) return null;
  const k = dichKhoa(s);
  if (k) return k;
  let m;
  if ((m = /^Straight-line distances from (.+)\.$/.exec(s)) && co("Straight-line distances from")) return `${t("Straight-line distances from")} ${dichTenVung(m[1]) ?? m[1]}.`;
  if ((m = /^Prices reported by external sources \((\d+)\)$/.exec(s)) && co("Prices reported by external sources")) return `${t("Prices reported by external sources")} (${m[1]})`;
  if ((m = /^Date in dataset: (.*)$/.exec(s)) && co("Date in dataset")) return `${t("Date in dataset")}: ${m[1]}`;
  if ((m = /^From each venue or a published guide(?:, read (.+?))? — not a Nón Lá verdict or ranking\.$/.exec(s)) && co("From each venue or a published guide"))
    return `${t("From each venue or a published guide")}${m[1] ? `, ${t("read")} ${m[1]}` : ""} — ${t("not a Nón Lá verdict or ranking")}.`;
  const mm = /^(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/.exec(s);
  if (mm) {
    try { return new Date(2026, ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"].indexOf(mm[2]), Number(mm[1])).toLocaleDateString(current(), { day: "numeric", month: "short" }); } catch { /* ngôn ngữ lạ */ }
  }
  if ((m = /^(\d+)\/(\d+) (scans?|dish(?:es)?)$/.exec(s)) && co(m[3])) return `${m[1]}/${m[2]} ${t(m[3])}`;
  if (!s.includes(" · ")) { const d = dichDoan(s); if (d) return d; }
  if (s.includes(" · ")) {
    const ps = s.split(" · ");
    const out = ps.map((p) => dichDoan(p) ?? p);
    if (out.some((o, i) => o !== ps[i])) return out.join(" · ");
  }
  if ((m = /^(.+)!$/.exec(s)) && co(m[1])) return `${t(m[1])}!`;
  return null;      // câu khác (tên quán, mốc, bài đăng…) giữ nguyên — không dịch từng mảnh bên trong
}

const GOC_NUT = new WeakMap();
const GOC_TT = new WeakMap();

function xuLyNut(goc) {
  if (!goc) return;
  const isEn = current() === "en";
  const dich = (n) => {
    if (isEn) {
      if (GOC_NUT.has(n)) {
        n.nodeValue = GOC_NUT.get(n);
        GOC_NUT.delete(n);
      }
      return;
    }
    if (!GOC_NUT.has(n)) GOC_NUT.set(n, n.nodeValue);
    const v = GOC_NUT.get(n);
    const r = dichChuoi(v);
    if (r != null && r !== n.nodeValue.trim()) n.nodeValue = v.replace(v.trim(), r);
  };
  if (goc.nodeType === 3) { if (!goc.parentElement?.closest(BO_QUA)) dich(goc); return; }
  if (goc.nodeType !== 1 || goc.closest?.(BO_QUA)) return;
  const w = document.createTreeWalker(goc, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement?.closest(BO_QUA) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  let n;
  while ((n = w.nextNode())) dich(n);
  const els = [goc, ...goc.querySelectorAll("[aria-label],[placeholder],[title]")];
  for (const el of els) {
    if (el.closest?.(BO_QUA) && !/^(INPUT|TEXTAREA)$/.test(el.tagName)) continue;
    const saved = GOC_TT.get(el);
    if (isEn) {
      if (saved) {
        for (const [a, orig] of Object.entries(saved)) el.setAttribute(a, orig);
        GOC_TT.delete(el);
      }
      continue;
    }
    for (const a of THUOC_TINH) {
      const cur = el.getAttribute?.(a);
      if (!cur) continue;
      const map = saved || {};
      if (!(a in map)) { map[a] = cur; GOC_TT.set(el, map); }
      const r = dichChuoi(map[a]);
      if (r != null && r !== cur) el.setAttribute(a, r);
    }
  }
}

let hang = new Set();
let hen = 0;
function lenLich(n) {
  hang.add(n);
  if (hen) return;
  hen = requestAnimationFrame(() => {
    hen = 0;
    const lo = hang; hang = new Set();
    for (const n of lo) if (n.isConnected) xuLyNut(n);
  });
}

let obs = null;
export function batDichDom(goc = document.body) {
  if (obs || typeof MutationObserver === "undefined") return;
  obs = new MutationObserver((ds) => {
    if (current() === "en") return;
    for (const d of ds) {
      if (d.type === "characterData") lenLich(d.target);
      else for (const n of d.addedNodes) if (n.nodeType === 1 || n.nodeType === 3) lenLich(n);
    }
  });
  obs.observe(goc, { childList: true, subtree: true, characterData: true });
  onChange(() => { lenLich(document.body); });
  if (current() !== "en") lenLich(document.body);
}
