/* ═══════════════════════════════════════════════════════════════
   canhbao.js — Tourist Safety & Risk Insights (cảnh báo an toàn du khách)

   Nguồn dữ liệu: data/_crawl/social_travel_insights.json
   Gồm 20 tình huống thực tế được chọn lọc từ phản ánh cộng đồng du lịch
   (Reddit, Threads, TikTok, hiệp hội du lịch): bẫy taxi đồng hồ nhảy,
   đánh giày chèo kéo bờ hồ, bẫy gánh hoa quả, đổi giá thuyền thả hoa đăng,
   cân hải sản ven biển, bẫy vé du thuyền giả, quy định tiền polymer rách, v.v.

   BA LUẬT THIẾT KẾ:
   1. KHÁCH QUAN, KHÔNG QUY CHỤP: Cảnh báo hành vi cụ thể và thủ đoạn,
      không gán nhãn xấu cho toàn bộ người dân hay cả khu vực.
   2. GIỮ GIỌNG ĐIỆU ĐIỀM TĨNH, KHÔNG DÙNG TỪ PHÁN XÉT: Không dùng các từ ngữ
      phán xét cực đoan hoặc giật gân; chỉ nêu sự việc, thủ đoạn và giải pháp.
   3. GIẢI PHÁP HÀNH ĐỘNG RÕ RÀNG: Mỗi cảnh báo luôn kèm dấu hiệu nhận biết
      (red flags), cách xử lý an toàn song ngữ (VI/EN) và đường dây nóng hỗ trợ.
   ═══════════════════════════════════════════════════════════════ */

export const SEVERITY_ORDER = { CRITICAL: 3, HIGH: 2, MEDIUM: 1, LOW: 0 };

export const CAT_KEYS = {
  PAYMENT: "Payment & currency",
  TRANSPORT: "Transport & taxis",
  OVERCHARGING: "Street prices & advisories",
  ACCOMMODATION: "Hotels & bookings",
  VISA_LEGAL: "Visa & entry rules",
  HEALTH_HYGIENE: "Food hygiene & health",
  WEATHER_DISASTERS: "Weather & nature",
};

export function categoryLabel(cat, T = (s) => s) {
  const k = CAT_KEYS[cat] || "Travel advisory";
  return T(k);
}

const SVG_SHIELD = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="width:20px;height:20px"><path d="M12 2.5 4.5 5.5v6c0 4.6 3.2 8.6 7.5 10 4.3-1.4 7.5-5.4 7.5-10v-6Z"/><path d="m9 11.5 2 2 4-4"/></svg>`;
const SVG_PHONE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="width:15px;height:15px"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`;

export function matchZone(issue, zoneId) {
  if (!issue) return false;
  const loc = (issue.location || "").toLowerCase();
  const top = (issue.topic || "").toLowerCase();
  const topVi = (issue.topic_vi || "").toLowerCase();
  const topEn = (issue.topic_en || "").toLowerCase();
  const text = loc + " " + top + " " + topVi + " " + topEn;

  // Cảnh báo quy mô toàn quốc / liên tỉnh
  if (/toàn quốc|nationwide|vietnam|toan quoc/.test(loc)) return true;

  if (zoneId === "hanoi-hoankiem") {
    return /hà nội|ha noi|hoàn kiếm|hoan kiem|nội bài|noi bai|phố đường tàu|train street|tạ hiện|ta hien|lò sũ|hàng dầu/.test(text);
  }
  if (zoneId === "hcmc-district1") {
    return /hồ chí minh|ho chi minh|tân sơn nhất|tan son nhat|bến thành|ben thanh|bùi viện|bui vien|nguyễn huệ|nguyen hue|tp\.hcm|sài gòn|sai gon|quận 1/.test(text);
  }
  if (zoneId === "hoian-oldtown") {
    return /hội an|hoi an|sông hoài|quảng nam/.test(text);
  }
  if (zoneId === "hue-citadel") {
    return /huế|hue|kinh thành|tòa khâm|sông hương/.test(text);
  }
  if (zoneId && zoneId.startsWith("danang")) {
    return /đà nẵng|da nang|hải vân|sơn trà|mỹ khê|bán đảo/.test(text);
  }
  if (zoneId === "dalat-center") return /đà lạt|da lat|lâm đồng|lam dong/.test(text);
  if (zoneId === "nhatrang-beach") return /nha trang|khánh hòa|khanh hoa|cam ranh/.test(text);
  if (zoneId === "phuquoc-duongdong") return /phú quốc|phu quoc|kiên giang|kien giang|dương đông/.test(text);
  if (zoneId === "ninhbinh-tamcoc") return /ninh bình|ninh binh|tràng an|trang an|tam cốc|tam coc/.test(text);
  if (zoneId === "halong-baichay") return /hạ long|ha long|quảng ninh|quang ninh|bãi cháy|bai chay|tuần châu/.test(text);
  if (zoneId === "quynhon-center") return /quy nhơn|quy nhon|bình định|binh dinh|eo gió|kỳ co/.test(text);
  if (zoneId === "cantho-ninhkieu") return /cần thơ|can tho|ninh kiều|ninh kieu|cái răng|cai rang/.test(text);
  if (zoneId === "sapa-town") return /sa pa|sapa|lào cai|lao cai|fansipan|cát cát/.test(text);
  return false;
}

export function canhBaoChoVung(zoneId, data) {
  if (!data || !Array.isArray(data.curated_issues)) return [];
  const list = data.curated_issues.filter((i) => matchZone(i, zoneId));

  // Sắp xếp: Cảnh báo nghiêm trọng & đặc thù địa phương lên trước
  return list.sort((a, b) => {
    const aNation = /toàn quốc|nationwide/.test((a.location || "").toLowerCase()) ? 0 : 1;
    const bNation = /toàn quốc|nationwide/.test((b.location || "").toLowerCase()) ? 0 : 1;
    if (aNation !== bNation) return bNation - aNation;
    const sA = SEVERITY_ORDER[a.severity] || 0;
    const sB = SEVERITY_ORDER[b.severity] || 0;
    return sB - sA;
  });
}

export function demCanhBaoVung(zoneId, data) {
  return canhBaoChoVung(zoneId, data).length;
}

export function canhBaoCardHTML(cb, lang = "en", T = (s) => s, esc = (s) => String(s || "")) {
  const isVi = lang === "vi";
  const sev = (cb.severity || "MEDIUM").toLowerCase();
  const sevKey = cb.severity === "CRITICAL"
    ? "Critical"
    : cb.severity === "HIGH"
      ? "High alert"
      : "Notice";
  const sevLabel = T(sevKey);

  const topic = isVi ? (cb.topic_vi || cb.topic) : (cb.topic_en || cb.topic);
  const summary = isVi ? cb.incident_summary : (cb.incident_summary_en || cb.incident_summary);
  const solution = isVi ? (cb.actionable_solution_vi || cb.actionable_solution_en) : (cb.actionable_solution_en || cb.actionable_solution_vi);
  const redFlags = isVi ? (cb.red_flags || []) : (cb.red_flags_en || cb.red_flags || []);
  const catLabel = categoryLabel(cb.category, T);

  return `
    <article class="cb-card cb-${esc(sev)}" data-cb-id="${esc(cb.id)}">
      <div class="cb-top">
        <span class="cb-badge cb-badge-${esc(sev)}">${esc(sevLabel)}</span>
        <span class="cb-cat">${esc(catLabel)}</span>
        ${cb.platform ? `<span class="cb-src">${esc(cb.platform)}</span>` : ""}
      </div>

      <h3 class="cb-title">${esc(topic)}</h3>
      <p class="cb-loc">${esc(cb.location)}</p>

      <p class="cb-summary">${esc(summary)}</p>

      ${redFlags.length ? `
        <div class="cb-flags">
          <b>${esc(T("Red flags"))}:</b>
          <ul>
            ${redFlags.map((rf) => `<li>${esc(rf)}</li>`).join("")}
          </ul>
        </div>
      ` : ""}

      <div class="cb-solution">
        <b>${esc(T("What to do"))}:</b>
        <p>${esc(solution)}</p>
      </div>

      ${cb.emergency_contact ? `
        <div class="cb-hotline">
          <span class="cb-hotline-icon">${SVG_PHONE}</span>
          <span><b>${esc(T("Emergency contacts"))}:</b> ${esc(cb.emergency_contact)}</span>
        </div>
      ` : ""}
    </article>
  `;
}

export function canhBaoTeaserHTML(alerts, lang = "en", T = (s) => s, esc = (s) => String(s || "")) {
  if (typeof lang === "function") {
    // Tương thích ngược nếu gọi dạng (alerts, T, esc)
    esc = T;
    T = lang;
    lang = "en";
  }
  if (!alerts || !alerts.length) return "";
  const top = alerts[0];
  const count = alerts.length;
  const isVi = lang === "vi";
  const topic = isVi ? (top.topic_vi || top.topic) : (top.topic_en || top.topic);

  return `
    <section class="cb-teaser">
      <div class="sect-row">
        <h2>${esc(T("Local safety insights"))}</h2>
        <span class="rule" aria-hidden="true"></span>
        <button class="act" data-act="openAlerts">${esc(T("All advisories"))} (${count})</button>
      </div>
      <div class="cb-banner" data-act="openAlerts">
        <div class="cb-banner-ico">${SVG_SHIELD}</div>
        <div class="cb-banner-txt">
          <b>${esc(topic)}</b>
          <small>${esc(top.location)} · ${esc(T("See safety tips"))}</small>
        </div>
        <span class="cb-banner-arrow" aria-hidden="true">›</span>
      </div>
    </section>
  `;
}

export function canhBaoSheetHTML(alerts, zoneName = "", lang = "en", T = (s) => s, esc = (s) => String(s || "")) {
  if (!alerts || !alerts.length) {
    return `
      <div class="cb-sheet-head">
        <h2>${esc(T("Safety advisories"))}</h2>
        <p class="muted">${esc(T("No alerts right now"))}</p>
      </div>
    `;
  }

  return `
    <div class="cb-sheet">
      <div class="cb-sheet-head">
        <h2>${esc(T("Safety advisories"))}</h2>
        <p class="muted">${esc(zoneName)} · ${esc(T("Curated safety tips and red flags from travellers and local advisories."))}</p>
      </div>
      <div class="cb-list">
        ${alerts.map((a) => canhBaoCardHTML(a, lang, T, esc)).join("")}
      </div>
    </div>
  `;
}
