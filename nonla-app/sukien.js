/* ═══════════════════════════════════════════════════════════════
   sukien.js — Events & Experiences (Sự kiện văn hoá & Vui chơi giải trí)

   Nguồn dữ liệu:
   - data/_crawl/su_kien_vietnam.json (lễ hội, di tích, sự kiện văn hoá)
   - data/_crawl/vui_choi_vietnam.json (điểm vui chơi, ngắm hoàng hôn, trải nghiệm)

   Dữ liệu cào thực tế từ Google Maps: có điểm đánh giá thật, số lượt nhận xét thật,
   giờ mở cửa thật, địa chỉ và ảnh thực tế.
   ═══════════════════════════════════════════════════════════════ */

const SVG_STAR = `<svg viewBox="0 0 24 24" fill="#F4B400" stroke="#F4B400" stroke-width="1" aria-hidden="true" style="width:14px;height:14px;vertical-align:-1px;display:inline-block"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;
const SVG_PIN = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="width:16px;height:16px"><path d="M12 21s7-5.7 7-11a7 7 0 1 0-14 0c0 5.3 7 11 7 11Z"/><circle cx="12" cy="10" r="2.5"/></svg>`;
const SVG_CLOCK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="width:16px;height:16px"><circle cx="12" cy="12" r="9"/><polyline points="12 6 12 12 16 14"/></svg>`;
const SVG_PHONE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="width:16px;height:16px"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`;

export function formatOpeningHours(schedule, status, T = (s) => s) {
  if (!schedule) return status || "";
  const parts = schedule.split("|").map((p) => p.trim()).filter(Boolean);
  if (!parts.length) return status || "";

  // Trích xuất các dải giờ
  const times = parts.map((p) => {
    const idx = p.indexOf(":");
    return idx > -1 ? p.slice(idx + 1).trim() : p;
  });

  const uniqueTimes = [...new Set(times)];
  if (uniqueTimes.length === 1) {
    const t0 = uniqueTimes[0];
    if (/cả ngày|24\s*h|all day|24 hours/i.test(t0)) return T("Open 24 hours");
    if (/đóng cửa|closed/i.test(t0)) return t0;
    return `${T("Daily")}: ${t0}`;
  }

  // Nếu hầu hết các ngày cùng giờ nhưng có ngày đóng cửa
  const closedDays = [];
  let openTime = "";
  parts.forEach((p, i) => {
    const day = p.split(":")[0]?.trim() || "";
    const t = times[i];
    if (/đóng cửa|closed/i.test(t)) closedDays.push(day);
    else if (!openTime) openTime = t;
  });

  if (closedDays.length > 0 && closedDays.length <= 2 && openTime) {
    const closedLbl = T("Closed") !== "Closed" ? T("Closed") : "Đóng cửa";
    const otherLbl = T("Other days") !== "Other days" ? T("Other days") : "Ngày khác";
    return `${closedDays.join(", ")}: ${closedLbl} · ${otherLbl}: ${openTime}`;
  }

  if (parts.length > 2) return `${parts[0]} · ${parts[1]}`;
  return schedule;
}

export function matchZone(item, zoneId) {
  if (!item) return false;
  if (item.zone && item.zone === zoneId) return true;
  const norm = (s) => (s || "").toLowerCase();
  const text = norm(item.province) + " " + norm(item.district) + " " + norm(item.address) + " " + norm(item.name);

  if (zoneId === "hanoi-hoankiem") {
    if (/hồ chí minh|sài gòn|quận 1|đà nẵng|hội an|quảng nam|huế|thừa thiên/i.test(norm(item.province) + " " + norm(item.district))) return false;
    return /hà nội|ha noi|hoàn kiếm|ba đình|tây hồ|long biên|gia lâm|ninh bình|tràng an|bái đính|hạ long|mai châu|bát tràng/.test(text);
  }
  if (zoneId === "hcmc-district1") {
    if (/hà nội|ba đình|hoàn kiếm|quảng bình|phong nha|quảng nam|hội an|thừa thiên|huế|đà nẵng|quảng trị/i.test(text)) return false;
    if (/đường hồ chí minh|hồ chí minh tây|nhánh tây/i.test(text) && !/tp\.?\s*hồ chí minh|sài gòn/i.test(norm(item.province) + " " + norm(item.district))) return false;
    return /hồ chí minh|ho chi minh|sài gòn|sai gon|quận 1|quận 3|quận 5|bến thành|bạch đằng|củ chi|cần giờ|vũng tàu|cần thơ|bến tre|tiền giang|mỹ tho/.test(text);
  }
  if (zoneId === "hoian-oldtown") {
    if (/quận 1|hà nội|hải châu|sơn trà|thừa thiên|liên chiểu/i.test(text)) return false;
    return /hội an|hoi an|quảng nam|cẩm thanh|thanh hà|an bàng|trà quế|cẩm nam|mỹ sơn/.test(text);
  }
  if (zoneId === "hue-citadel") {
    if (/hội an|quận 1|hà nội|đà nẵng|hải châu|sơn trà/i.test(text)) return false;
    return /huế|hue|thừa thiên|lăng cô|bạch mã|thủy xuân|hương thủy|phú vang/.test(text);
  }
  if (zoneId && zoneId.startsWith("danang")) {
    if (/hội an|cẩm thanh|thừa thiên/i.test(text)) return false;
    return /đà nẵng|da nang|sơn trà|mỹ khê|ngũ hành sơn|hải vân|bà nà|sông hàn|hòa vang|hải châu|liên chiểu/.test(text);
  }
  if (zoneId === "dalat-center") return /đà lạt|da lat|lâm đồng|lam dong|hồ xuân hương|langbiang|tuyền lâm/.test(text);
  if (zoneId === "nhatrang-beach") return /nha trang|khánh hòa|khanh hoa|tháp bà|vinpearl|hòn chồng/.test(text);
  if (zoneId === "phuquoc-duongdong") return /phú quốc|phu quoc|dương đông|bãi sao|hàm ninh|hòn thơm/.test(text);
  if (zoneId === "ninhbinh-tamcoc") return /ninh bình|ninh binh|tràng an|tam cốc|hang múa|bái đính|hoa lư/.test(text);
  if (zoneId === "halong-baichay") return /hạ long|ha long|bãi cháy|tuần châu|quảng ninh|hòn gai/.test(text);
  if (zoneId === "quynhon-center") return /quy nhơn|quy nhon|bình định|eo gió|kỳ co|ghềnh ráng/.test(text);
  if (zoneId === "cantho-ninhkieu") return /cần thơ|can tho|ninh kiều|cái răng|cồn sơn|bình thủy/.test(text);
  if (zoneId === "sapa-town") return /sa pa|sapa|lào cai|fansipan|cát cát|tả van|hàm rồng/.test(text);
  return false;
}

export function suKienChoVung(zoneId, events = [], entertainments = [], { limit = 8 } = {}) {
  const evList = (events || []).filter((i) => matchZone(i, zoneId));
  const entList = (entertainments || []).filter((i) => matchZone(i, zoneId));

  const map = new Map();
  for (const item of [...evList, ...entList]) {
    const key = (item.name || "").trim().toLowerCase();
    if (!key || map.has(key)) continue;
    map.set(key, item);
  }

  const combined = Array.from(map.values());

  // Xếp theo độ phổ biến thực tế (score hoặc rating * log10(reviews))
  const sc = (it) => (it.score || (it.rating ? it.rating * Math.log10((it.reviews || 10) + 1) : (it.photo_url ? 4.2 : 2.5)));
  combined.sort((a, b) => sc(b) - sc(a));

  return combined.slice(0, limit);
}

const EV_CAT_RULES = [
  [/lễ hội|tâm linh|di sản quốc gia|lễ kỷ niệm/i, "Festival & Culture"],
  [/sự kiện|show diễn|múa rối|sân khấu|âm nhạc/i, "Events & Shows"],
  [/trải nghiệm|workshop|làng nghề|gốm/i, "Workshops & Crafts"],
  [/thuyền thúng/i, "Eco & Basket Boat"],
  [/chợ đêm|chợ phiên|không gian đêm|vui chơi về đêm/i, "Night Market"],
  [/du thuyền|ngắm cảnh.*sông|cầu rồng/i, "River Cruise"],
  [/bãi biển|hoàng hôn|bãi tắm/i, "Beach & Sunset"],
  [/lặn|san hô|đảo/i, "Snorkelling & Island"],
  [/hang động|mạo hiểm/i, "Caves & Adventure"],
  [/di tích|lịch sử|kiến trúc/i, "Heritage & History"],
  [/công viên|cáp treo|vòng quay|giải trí|onsen/i, "Theme Park & Fun"],
  [/phố đi bộ|check-in|đi dạo|ngắm cảnh|cà phê|cafe|viewpoint|điểm ngắm cảnh/i, "Walking & Sightseeing"],
  [/sinh thái|thiên nhiên|thác nước|rừng/i, "Nature & Eco"],
  [/văn hóa/i, "Local Culture"],
  [/ngoài trời|thể thao/i, "Outdoor Activities"],
];

export function eventCategoryLabel(raw, T = (s) => s) {
  const s = String(raw || "").trim();
  if (!s) return T("Experience");
  if (T("Festival & Culture") === "Lễ hội & Văn hóa") return s;
  for (const [re, key] of EV_CAT_RULES) {
    if (re.test(s)) return T(key);
  }
  return T("Experience");
}

export function suKienCardHTML(item, idx, T = (s) => s, esc = (s) => String(s || "")) {
  const photo = item.photo_url || "";
  const hasRating = Number(item.rating) > 0;
  const rating = hasRating ? Number(item.rating).toFixed(1) : "";
  const revCount = Number(item.reviews || 0);
  const reviews = revCount.toLocaleString();
  const sub = eventCategoryLabel(item.sub_type || item.group || item.category, T);
  const loc = item.district || item.province || "";

  return `
    <button class="ev-card" data-ev-idx="${idx}" data-place-id="${esc(item.place_id || "")}" aria-label="${esc(item.name)}">
      <span class="ev-art" aria-hidden="true">
        ${photo ? `<img src="${esc(photo)}" alt="${esc(item.name)}" loading="lazy" decoding="async" onerror="this.style.display='none'">` : ""}
        <span class="ev-badge">${esc(sub)}</span>
      </span>
      <div class="ev-info">
        <b class="ev-name">${esc(item.name)}</b>
        <div class="ev-meta">
          ${hasRating ? `<span class="ev-rating">${SVG_STAR} ${esc(rating)}${revCount > 0 ? ` <small>(${esc(reviews)})</small>` : ""}</span>` : ""}
          ${loc ? `<span class="ev-loc">${esc(loc)}</span>` : ""}
        </div>
      </div>
    </button>
  `;
}

export function suKienRailHTML(items, T = (s) => s, esc = (s) => String(s || "")) {
  if (!items || !items.length) return "";

  return `
    <section class="ev-section">
      <div class="sect-row">
        <h2>${esc(T("Events & activities"))}</h2>
        <span class="rule" aria-hidden="true"></span>
        <span class="note">${esc(T("Curated experiences"))}</span>
      </div>
      <p class="muted" style="margin:-2px 0 10px;font-size:13px">${esc(T("Explore events & activities outside the old quarter."))}</p>
      <div class="ev-rail">
        ${items.map((it, idx) => suKienCardHTML(it, idx, T, esc)).join("")}
      </div>
    </section>
  `;
}

export function suKienDetailHTML(item, T = (s) => s, esc = (s) => String(s || "")) {
  if (!item) return "";
  const photo = item.photo_url || "";
  const hasRating = Number(item.rating) > 0;
  const rating = hasRating ? Number(item.rating).toFixed(1) : "";
  const revCount = Number(item.reviews || 0);
  const reviews = revCount.toLocaleString();
  const mapsUrl = item.maps_url || (item.latitude && item.longitude ? `https://www.google.com/maps/search/?api=1&query=${item.latitude},${item.longitude}` : "");
  const formattedHours = formatOpeningHours(item.opening_schedule, item.status, T);
  const catLabel = eventCategoryLabel(item.group || item.category || item.sub_type, T);
  const loc = item.district || item.province || "";

  return `
    <div class="ev-detail">
      ${photo ? `
        <figure class="ph" style="aspect-ratio:16/10;overflow:hidden;border-radius:24px;position:relative">
          <img src="${esc(photo)}" alt="${esc(item.name)}" loading="lazy" decoding="async" style="width:100%;height:100%;object-fit:cover" onerror="this.style.display='none'">
          <figcaption>${item.photo_ai ? "" : (item.source && !/google/i.test(item.source) ? esc(item.name) : `${esc(item.name)} · Google Maps`)}</figcaption>
        </figure>
      ` : ""}

      <h3 style="font-size:24px;font-weight:800;letter-spacing:-.025em;color:var(--sea-deep,#0B2A4A);margin-top:12px">${esc(item.name)}</h3>
      <p class="src">${hasRating
        ? `${esc(catLabel)} · ${SVG_STAR} ${esc(rating)}${revCount > 0 ? ` (${esc(reviews)} ${esc(T("Reviews")) || "reviews"})` : ""}`
        : `${esc(catLabel)}${loc ? ` · ${esc(loc)}` : ""}`}</p>

      ${item.description ? `<p style="font-size:14.5px;line-height:1.45;color:var(--muc,#0B2236);margin:10px 0">${esc(item.description)}</p>` : ""}

      <div class="todo" style="margin-top:14px">
        ${item.address ? `
          <div>
            <span class="ic">${SVG_PIN}</span>
            <b>${esc(T("Address")) || "Address"}</b>
            <small>${esc(item.address)}</small>
          </div>
        ` : ""}

        ${formattedHours ? `
          <div>
            <span class="ic">${SVG_CLOCK}</span>
            <b>${esc(T("Opening hours"))}</b>
            <small>${esc(formattedHours)}</small>
          </div>
        ` : ""}

        ${item.phone ? `
          <div>
            <span class="ic">${SVG_PHONE}</span>
            <b>${esc(T("Phone")) || "Phone"}</b>
            <small>${esc(item.phone)}</small>
          </div>
        ` : ""}
      </div>

      <div style="display:flex;gap:10px;margin-top:18px">
        ${mapsUrl ? `
          <a class="btn pri" href="${esc(mapsUrl)}" target="_blank" rel="noopener" style="flex:1;text-decoration:none;display:inline-flex;align-items:center;justify-content:center">
            ${esc(T("View on Google Maps"))}
          </a>
        ` : ""}
        <button class="btn sec" data-act="close">${esc(T("Close"))}</button>
      </div>
    </div>
  `;
}
