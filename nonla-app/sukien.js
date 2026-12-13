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
  const z = zoneId === "danang-hanriver" ? "danang-han" : zoneId;
  const iz = item.zone === "danang-hanriver" ? "danang-han" : item.zone;
  if (iz === "vietnam-wide") return z === "vietnam-wide";
  if (iz) return iz === z;
  const norm = (s) => (s || "").toLowerCase();
  const text = norm(item.province) + " " + norm(item.district) + " " + norm(item.address) + " " + norm(item.name);

  if (z === "hanoi-hoankiem") {
    if (/hồ chí minh|sài gòn|quận 1|đà nẵng|hội an|quảng nam|huế|thừa thiên/i.test(norm(item.province) + " " + norm(item.district))) return false;
    return /hà nội|ha noi|hoàn kiếm|ba đình|tây hồ|long biên|gia lâm|ninh bình|tràng an|bái đính|hạ long|mai châu|bát tràng/.test(text);
  }
  if (z === "hcmc-district1") {
    if (/hà nội|ba đình|hoàn kiếm|quảng bình|phong nha|quảng nam|hội an|thừa thiên|huế|đà nẵng|quảng trị/i.test(text)) return false;
    if (/đường hồ chí minh|hồ chí minh tây|nhánh tây/i.test(text) && !/tp\.?\s*hồ chí minh|sài gòn/i.test(norm(item.province) + " " + norm(item.district))) return false;
    return /hồ chí minh|ho chi minh|sài gòn|sai gon|quận 1|quận 3|quận 5|bến thành|bạch đằng|củ chi|cần giờ|vũng tàu|cần thơ|bến tre|tiền giang|mỹ tho/.test(text);
  }
  if (z === "hoian-oldtown") {
    if (/quận 1|hà nội|hải châu|sơn trà|thừa thiên|liên chiểu/i.test(text)) return false;
    return /hội an|hoi an|quảng nam|cẩm thanh|thanh hà|an bàng|trà quế|cẩm nam|mỹ sơn/.test(text);
  }
  if (z === "hue-citadel") {
    if (/hội an|quận 1|hà nội|đà nẵng|hải châu|sơn trà/i.test(text)) return false;
    return /huế|hue|thừa thiên|lăng cô|bạch mã|thủy xuân|hương thủy|phú vang/.test(text);
  }
  if (z && z.startsWith("danang")) {
    if (/hội an|cẩm thanh|thừa thiên/i.test(text)) return false;
    return /đà nẵng|da nang|sơn trà|mỹ khê|ngũ hành sơn|hải vân|bà nà|sông hàn|hòa vang|hải châu|liên chiểu/.test(text);
  }
  if (z === "dalat-center") return /đà lạt|da lat|lâm đồng|lam dong|hồ xuân hương|langbiang|tuyền lâm/.test(text);
  if (z === "nhatrang-beach") return /nha trang|khánh hòa|khanh hoa|tháp bà|vinpearl|hòn chồng/.test(text);
  if (z === "phuquoc-duongdong") return /phú quốc|phu quoc|dương đông|bãi sao|hàm ninh|hòn thơm/.test(text);
  if (z === "ninhbinh-tamcoc") return /ninh bình|ninh binh|tràng an|tam cốc|hang múa|bái đính|hoa lư/.test(text);
  if (z === "halong-baichay") return /hạ long|ha long|bãi cháy|tuần châu|quảng ninh|hòn gai/.test(text);
  if (z === "quynhon-center") return /quy nhơn|quy nhon|bình định|eo gió|kỳ co|ghềnh ráng/.test(text);
  if (z === "cantho-ninhkieu") return /cần thơ|can tho|ninh kiều|cái răng|cồn sơn|bình thủy/.test(text);
  if (z === "sapa-town") return /sa pa|sapa|lào cai|fansipan|cát cát|tả van|hàm rồng/.test(text);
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
  [/homestay|nhà dân|trang trại/i, "Homestay"],
  [/resort/i, "Resort"],
  [/biệt thự|villa/i, "Villa"],
  [/hostel/i, "Hostel"],
  [/khách sạn|lưu trú|nghỉ dưỡng|căn hộ|giường/i, "Hotel"],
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

function evLikeCardHTML(item, idx, T = (s) => s, esc = (s) => String(s || ""), attr = "data-ev-idx") {
  const photo = item.photo_url || "";
  const hasRating = Number(item.rating) > 0;
  const rating = hasRating ? Number(item.rating).toFixed(1) : "";
  const revCount = Number(item.reviews || 0);
  const reviews = revCount.toLocaleString();
  const sub = eventCategoryLabel(item.sub_type || item.group || item.category, T);
  const loc = item.district || item.province || "";

  const fallbackSrc = "(location.pathname.indexOf('/web/')>-1?'../':'')+'assets/illus/quan-restaurant.jpg'";
  return `
    <button class="ev-card" ${attr}="${idx}" data-place-id="${esc(item.place_id || "")}" aria-label="${esc(item.name)}">
      <span class="ev-art" aria-hidden="true">
        <img src="${esc(photo || "assets/illus/quan-restaurant.jpg")}" alt="${esc(item.name)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="if(this.dataset.fb){this.style.display='none'}else{this.dataset.fb=1;this.src=${fallbackSrc}}">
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

export function suKienCardHTML(item, idx, T = (s) => s, esc = (s) => String(s || "")) {
  return evLikeCardHTML(item, idx, T, esc, "data-ev-idx");
}

export function suKienRailHTML(items, T = (s) => s, esc = (s) => String(s || "")) {
  if (!items || !items.length) return "";
  const icon = `<img class="vui-sect-st" src="assets/vui/icon-lantern.webp" alt="" aria-hidden="true" width="28" height="28" loading="lazy" decoding="async" onerror="this.remove()">`;

  return `
    <section class="ev-section">
      <div class="sect-row">
        ${icon}
        <h2>${esc(T("Events & activities"))}</h2>
        <span class="rule" aria-hidden="true"></span>
        <span class="note">${esc(T("Curated experiences"))}</span>
      </div>
      <div class="ev-rail">
        ${items.map((it, idx) => suKienCardHTML(it, idx, T, esc)).join("")}
      </div>
    </section>
  `;
}

export function suKienDetailHTML(item, T = (s) => s, esc = (s) => String(s || ""), { basePath = "" } = {}) {
  if (!item) return "";
  const rawPhoto = item.photo_url || "";
  const photo = rawPhoto && !/^https?:\/\//.test(rawPhoto) ? `${basePath}${rawPhoto}` : rawPhoto;
  const hasRating = Number(item.rating) > 0;
  const rating = hasRating ? Number(item.rating).toFixed(1) : "";
  const revCount = Number(item.reviews || 0);
  const reviews = revCount.toLocaleString();
  const mapsUrl = item.maps_url || (item.latitude && item.longitude ? `https://www.google.com/maps/search/?api=1&query=${item.latitude},${item.longitude}` : "");
  const formattedHours = formatOpeningHours(item.opening_schedule, item.status, T);
  const catLabel = eventCategoryLabel(item.group || item.category || item.sub_type, T);
  const loc = item.venue || item.district || item.province || "";
  const showEn = T("Address") !== "Địa chỉ";
  const titleText = (showEn && item.en_name) ? item.en_name : item.name;
  const descText = (showEn && item.en_description) ? item.en_description : (item.description || item.en_description || "");
  const statusBadge = item.ongoing
    ? `<span class="ev-status live"><i></i>${esc(T("Ongoing"))}</span>`
    : item.upcoming
      ? `<span class="ev-status up">${esc(T("Upcoming"))}</span>`
      : item.iconic
        ? `<span class="ev-status ico">${esc(T("Iconic Vietnam"))}</span>`
        : "";
  const articles = Array.isArray(item.articles) ? item.articles.filter((a) => a?.title && a?.url) : [];
  const linkedTt = Array.isArray(item.linked_tiktoks) ? item.linked_tiktoks.filter((t) => t?.url) : [];
  const linkedFb = Array.isArray(item.linked_fb_tips) ? item.linked_fb_tips.filter((f) => f?.url) : [];
  const nearby = Array.isArray(item.nearby_spots) ? item.nearby_spots.filter((s) => s?.name) : [];

  return `
    <div class="ev-detail">
      ${photo ? `
        <figure class="ph" style="aspect-ratio:16/10;overflow:hidden;border-radius:24px;position:relative">
          <img src="${esc(photo)}" alt="${esc(titleText)}" loading="eager" decoding="async" referrerpolicy="no-referrer" style="width:100%;height:100%;object-fit:cover" onerror="if(this.dataset.fb){this.style.display='none'}else{this.dataset.fb=1;this.src=(location.pathname.indexOf('/web/')>-1?'../':'')+'assets/illus/quan-restaurant.jpg'}">
          ${statusBadge}
          <figcaption>${item.photo_ai ? "" : (item.source && !/google/i.test(item.source) ? esc(titleText) : `${esc(titleText)} · Google Maps`)}</figcaption>
        </figure>
      ` : statusBadge}

      <h3 style="font-size:22px;font-weight:800;letter-spacing:-.025em;color:var(--sea-deep,#0B2A4A);margin-top:12px">${esc(titleText)}</h3>
      ${item.en_name && item.en_name !== titleText ? `<p class="small muted" style="margin:2px 0 4px">${esc(item.en_name)}</p>` : (item.en_name && titleText === item.en_name && item.name !== item.en_name ? `<p class="small muted" style="margin:2px 0 4px">${esc(item.name)}</p>` : "")}
      <p class="src">${hasRating
        ? `${esc(catLabel)} · ${SVG_STAR} ${esc(rating)}${revCount > 0 ? ` (${esc(reviews)} ${esc(T("Reviews")) || "reviews"})` : ""}`
        : `${esc(catLabel)}${loc ? ` · ${esc(loc)}` : ""}`}</p>

      ${item.when ? `<p class="icv-when">${SVG_CLOCK}<span>${esc(item.when)}</span></p>` : ""}
      ${Array.isArray(item.highlights) && item.highlights.length ? `<div class="icv-chips">${item.highlights.map((h) => `<span>${esc(h)}</span>`).join("")}</div>` : ""}
      ${descText ? `<p style="font-size:14.5px;line-height:1.5;color:var(--muc,#0B2236);margin:10px 0">${esc(descText)}</p>` : ""}

      <div class="todo" style="margin-top:14px">
        ${(item.venue || item.address) ? `
          <div>
            <span class="ic">${SVG_PIN}</span>
            <b>${esc(T("Venue & address"))}</b>
            <small>${item.venue ? `<strong>${esc(item.venue)}</strong>${item.address && item.address !== item.venue ? `<br>${esc(item.address)}` : ""}` : esc(item.address)}</small>
          </div>
        ` : ""}

        ${item.ticket_info ? `
          <div>
            <span class="ic">${SVG_CLOCK}</span>
            <b>${esc(T("Tickets & entry"))}</b>
            <small>${esc(item.ticket_info)}</small>
          </div>
        ` : ""}

        ${item.how_to_get_there ? `
          <div>
            <span class="ic">${SVG_PIN}</span>
            <b>${esc(T("How to get there"))}</b>
            <small>${esc(item.how_to_get_there)}</small>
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

      ${articles.length ? `
        <div class="ev-block">
          <h4 class="ev-subh">${esc(T("Related press & news"))}</h4>
          <div class="ev-news-list">
            ${articles.map((a) => `
              <a class="ev-news-card" href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">
                <span class="ev-news-src">${esc(a.source || "News")}${a.published ? ` · ${esc(a.published)}` : ""}</span>
                <b>${esc(a.title)}</b>
              </a>`).join("")}
          </div>
        </div>` : ""}

      ${(linkedTt.length || linkedFb.length) ? `
        <div class="ev-block">
          <h4 class="ev-subh">${esc(T("TikTok & Facebook highlights"))}</h4>
          <div class="ev-linked-strip">
            ${linkedTt.map((t) => {
              const th = t.thumb && !/^https?:\/\//.test(t.thumb) ? `${basePath}${t.thumb}` : (t.thumb || `${basePath}assets/illus/quan-restaurant.jpg`);
              return `<a class="ev-link-card" href="${esc(t.url)}" target="_blank" rel="noopener noreferrer">
                <img src="${esc(th)}" alt="" loading="lazy" onerror="this.src='${esc(basePath)}assets/illus/quan-restaurant.jpg'">
                <div><small>TikTok · @${esc(t.author || "tiktok")}</small><b>${esc(t.title)}</b></div>
              </a>`;
            }).join("")}
            ${linkedFb.map((f) => `
              <a class="ev-link-card fb" href="${esc(f.url)}" target="_blank" rel="noopener noreferrer">
                <div><small>Facebook · ${esc(f.group || "Community")}</small><b>${esc(f.title)}</b></div>
              </a>`).join("")}
          </div>
        </div>` : ""}

      ${nearby.length ? `
        <div class="ev-block">
          <h4 class="ev-subh">${esc(T("Eat & explore nearby"))}</h4>
          <div class="ev-nearby-pills">
            ${nearby.map((s) => `
              <a class="ev-nearby-chip" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.name} ${s.street || item.province || ""}`)}" target="_blank" rel="noopener noreferrer">
                <b>${esc(s.name)}</b>${s.street ? ` <small>· ${esc(s.street.split(",")[0])}</small>` : ""}
              </a>`).join("")}
          </div>
        </div>` : ""}

      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:18px">
        <button type="button" class="btn pri" data-ai-research="${esc(titleText)}" data-ai-zone="${esc(item.zone || "")}" style="flex:1 1 170px">
          ${esc(T("Deep Research with AI"))}
        </button>
        ${mapsUrl ? `
          <a class="btn sec" href="${esc(mapsUrl)}" target="_blank" rel="noopener" style="flex:1 1 140px;text-decoration:none;display:inline-flex;align-items:center;justify-content:center">
            ${esc(T("View on Google Maps"))}
          </a>
        ` : ""}
        ${item.tiktok_url ? `
          <a class="btn sec" href="${esc(item.tiktok_url)}" target="_blank" rel="noopener" style="text-decoration:none;display:inline-flex;align-items:center;justify-content:center">TikTok ↗</a>
        ` : ""}
        ${item.fb_url ? `
          <a class="btn sec" href="${esc(item.fb_url)}" target="_blank" rel="noopener" style="text-decoration:none;display:inline-flex;align-items:center;justify-content:center">Facebook ↗</a>
        ` : ""}
        <button class="btn sec" data-act="close">${esc(T("Close"))}</button>
      </div>
    </div>
  `;
}

export function iconicVietnamHTML(events = [], { cat = "all", T = (s) => s, esc = (s) => String(s || ""), basePath = "", grid = false } = {}) {
  const list = (Array.isArray(events) ? events : []).filter((x) => x && x.iconic);
  if (!list.length) return "";
  const filtered = cat === "all"
    ? list
    : cat === "ongoing"
      ? list.filter((x) => x.ongoing)
      : cat === "upcoming"
        ? list.filter((x) => x.upcoming)
        : list.filter((x) => (cat === "festival" ? (x.event_type === "festival" || x.event_type === "national-milestone") : x.event_type === cat));
  const showEn = T("Address") !== "Địa chỉ";
  const cats = [
    ["all", T("All")],
    ["ongoing", T("Ongoing")],
    ["upcoming", T("Upcoming 2027")],
    ["light-show", T("Light Shows")],
    ["concert", T("Concerts")],
    ["exhibition", T("Exhibitions")],
    ["festival", T("Festivals")],
  ];
  const cards = (filtered.length ? filtered : list).map((it) => {
    const ph = it.photo_url ? `${basePath}${it.photo_url}` : `${basePath}assets/illus/quan-restaurant.jpg`;
    const shortTitle = (showEn ? (it.short_en || it.en_name) : (it.short_name || it.name)) || it.name;
    const whenShort = (it.when || "").split("·")[0].trim();
    const placeShort = (it.venue || it.province || "Vietnam").split("·")[0].split(",")[0].trim();
    const artCount = Array.isArray(it.articles) ? it.articles.length : 0;
    return `
      <button type="button" class="icv-card" data-iconic-id="${esc(it.id)}" aria-label="${esc(shortTitle)}">
        <span class="icv-art">
          <img src="${esc(ph)}" alt="${esc(shortTitle)}" loading="eager" decoding="async" referrerpolicy="no-referrer" onerror="this.src='${esc(basePath)}assets/illus/quan-restaurant.jpg'">
          <span class="icv-tag">${esc(it.sub_type || it.category || "Vietnam")}</span>
          ${it.ongoing ? `<span class="icv-live"><i></i>${esc(T("Ongoing"))}</span>` : (it.upcoming ? `<span class="icv-up">${esc(T("Upcoming"))}</span>` : "")}
          <span class="icv-glass">
            <b>${esc(shortTitle)}</b>
            <small>${esc(placeShort)}${whenShort ? ` · ${esc(whenShort)}` : ""}${artCount ? ` · ${artCount} ${esc(T("News"))}` : ""}</small>
          </span>
        </span>
      </button>`;
  }).join("");
  return `
    <section class="icv-section" id="iconicVietnamSection">
      <div class="sect-row">
        <img class="vui-sect-st" src="${esc(basePath)}assets/vui/sticker-star.webp" alt="" aria-hidden="true" width="26" height="26" loading="lazy" onerror="this.remove()">
        <h2>${esc(T("Iconic Vietnam events"))}</h2>
        <span class="rule" aria-hidden="true"></span>
        <span class="note">${esc(String((filtered.length ? filtered : list).length))}</span>
      </div>
      <div class="icv-pills">${cats.map(([k, lb]) => `<button type="button" class="icv-pill${cat === k ? " on" : ""}" data-iconic-cat="${k}">${esc(lb)}</button>`).join("")}</div>
      <div class="${grid ? "icv-grid" : "icv-rail"}">${cards}</div>
    </section>
  `;
}

/* ── TikTok reviews & check-ins (data/_crawl/tiktok_reviews.json) ── */
const SVG_PLAY = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style="width:16px;height:16px;display:block"><polygon points="6 4 20 12 6 20 6 4"/></svg>`;
const SVG_EXT = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="width:13px;height:13px;flex:0 0 auto"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>`;

function normTt(s) {
  return String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const TT_GENERIC = new Set([
  "quan", "nha", "hang", "cafe", "ca", "phe", "coffee", "tea", "tra", "hotel", "homestay", "resort", "villa",
  "pho", "bun", "com", "banh", "mi", "lau", "nuong", "hai", "san", "an", "ngon", "co", "ba", "ong", "chu", "em",
  "hoi", "an", "ha", "noi", "hoan", "kiem", "sai", "gon", "1", "da", "nang", "my", "khe", "hue", "lat",
  "nha", "trang", "phu", "quoc", "ninh", "binh", "long", "quy", "nhon", "can", "tho", "sapa", "sa", "pa",
  "viet", "nam", "vietnam", "street", "old", "town", "city", "center", "beach", "market", "cho", "dem",
]);

export function formatCompactCount(n) {
  const v = Number(n || 0);
  if (!Number.isFinite(v) || v <= 0) return "";
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(Math.round(v));
}

export function tiktokCategoryLabel(cat, T = (s) => s) {
  if (cat === "food") return T("Food & drinks");
  if (cat === "checkin") return T("Check-in");
  if (cat === "stay") return T("Stays");
  return T("Travel");
}

export function formatDuration(sec) {
  const s = Math.round(Number(sec || 0));
  if (!Number.isFinite(s) || s <= 0) return "";
  const m = Math.floor(s / 60);
  const rem = String(s % 60).padStart(2, "0");
  return `${m}:${rem}`;
}

export function tiktokChoVung(zoneId, list = [], { category = "all", sort = "views", q = "", limit = 16 } = {}) {
  if (!Array.isArray(list) || !list.length) return [];
  let filtered = zoneId && zoneId !== "all"
    ? list.filter((x) => x && x.zone === zoneId)
    : list.filter(Boolean);
  if (category && category !== "all") {
    filtered = filtered.filter((x) => (x.category || "travel") === category);
  }
  const needle = normTt(q);
  if (needle) {
    filtered = filtered.filter((x) => {
      const hay = normTt([x.title, x.caption, x.poi_name, x.poi_address, x.address_hint, x.matched_place, x.author, ...(x.hashtags || [])].join(" "));
      return hay.includes(needle);
    });
  }
  const sorted = [...filtered].sort((a, b) => {
    const tDiff = (b.thumb ? 1 : 0) - (a.thumb ? 1 : 0);
    if (tDiff) return tDiff;
    if (sort === "saves") return (Number(b.saves || 0) * 5 + Number(b.likes || 0)) - (Number(a.saves || 0) * 5 + Number(a.likes || 0));
    if (sort === "newest") return String(b.published_at || "").localeCompare(String(a.published_at || "")) || (Number(b.plays || 0) - Number(a.plays || 0));
    return (Number(b.plays || 0) + Number(b.likes || 0) * 10) - (Number(a.plays || 0) + Number(a.likes || 0) * 10);
  });
  return sorted.slice(0, limit);
}

/** Mix categories evenly when showing "all" so rails don't show 10 food cards in a row. */
export function tiktokBalancedMix(list = [], limit = 16) {
  if (!Array.isArray(list) || !list.length) return [];
  const buckets = new Map();
  for (const c of ["food", "checkin", "travel", "stay"]) buckets.set(c, []);
  for (const it of list) {
    const k = buckets.has(it.category) ? it.category : "travel";
    buckets.get(k).push(it);
  }
  const out = [];
  let round = 0;
  while (out.length < limit) {
    let added = false;
    for (const arr of buckets.values()) {
      if (round < arr.length && out.length < limit) {
        out.push(arr[round]);
        added = true;
      }
    }
    if (!added) break;
    round++;
  }
  return out;
}

export function tiktokChoDiaDiem(placeName, zoneId, list = [], limit = 3) {
  if (!placeName || !Array.isArray(list) || !list.length) return [];
  const normName = normTt(placeName);
  if (normName.length < 5) return [];
  const tokens = normName.split(" ").filter((w) => w.length >= 2 && !TT_GENERIC.has(w));
  const pool = zoneId ? list.filter((x) => !x.zone || x.zone === zoneId) : list;
  const out = [];
  for (const it of pool) {
    const mp = normTt(it.matched_place || "");
    if (mp && mp === normName) {
      out.push(it);
      continue;
    }
    const hay = ` ${normTt(it.poi_name || "")} ${normTt(it.caption || "")} ${normTt(it.title || "")} `;
    if (hay.includes(` ${normName} `)) {
      out.push(it);
      continue;
    }
    if (tokens.length >= 2 && tokens.every((tk) => hay.includes(` ${tk} `))) {
      out.push(it);
    }
  }
  return out.slice(0, limit);
}

export function tiktokCardHTML(item, { T = (s) => s, esc = (s) => String(s || ""), basePath = "" } = {}) {
  if (!item || !item.url) return "";
  const thumb = item.thumb ? `${basePath}${item.thumb}` : "";
  const views = formatCompactCount(item.plays || item.likes);
  const dur = formatDuration(item.duration_sec);
  const catLbl = tiktokCategoryLabel(item.category, T);
  const title = item.title || item.caption || `@${item.author || "tiktok"}`;
  const author = item.author ? `@${item.author}` : (item.author_name || "TikTok");
  const loc = item.matched_place || item.address_hint || item.poi_address || item.poi_name || "";

  return `
    <article class="tt-card" data-tt-id="${esc(item.id)}">
      <button type="button" class="tt-open" data-tt-open="${esc(item.id)}" aria-label="${esc(title)}">
        <span class="tt-thumb">
          ${thumb ? `<img src="${esc(thumb)}" alt="${esc(title)}" loading="lazy" decoding="async" onerror="this.remove()">` : ""}
          <span class="tt-cat">${esc(catLbl)}</span>
          ${dur ? `<span class="tt-dur">${esc(dur)}</span>` : ""}
          ${views ? `<span class="tt-views">${SVG_PLAY}<span>${esc(views)}</span></span>` : ""}
          <span class="tt-play" aria-hidden="true">${SVG_PLAY}</span>
        </span>
        <span class="tt-body">
          <b class="tt-title">${esc(title)}</b>
          ${item.price_hint ? `<span class="tt-price-badge">${esc(item.price_hint)}</span>` : ""}
          ${loc ? `<span class="tt-poi">${SVG_PIN}<span>${esc(loc)}</span></span>` : ""}
        </span>
      </button>
      <div class="tt-foot">
        <span class="tt-author">${esc(author)}</span>
        <a class="tt-cta" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">${esc(T("Watch on TikTok"))}${SVG_EXT}</a>
      </div>
    </article>
  `;
}

export function tiktokDetailHTML(item, { T = (s) => s, esc = (s) => String(s || ""), basePath = "", closeAttr = `data-act="close"` } = {}) {
  if (!item) return "";
  const thumb = item.thumb ? `${basePath}${item.thumb}` : "";
  const catLbl = tiktokCategoryLabel(item.category, T);
  const author = item.author ? `@${item.author}` : "";
  const authorDisplay = item.author_name && item.author_name !== item.author
    ? `${item.author_name} (${author})`
    : (author || "TikTok");
  const dur = formatDuration(item.duration_sec);
  const locText = item.matched_place || item.address_hint || item.poi_address || item.poi_name || "";
  const mapsUrl = item.maps_url || (locText ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(locText)}` : "");
  const stats = [
    [T("Views"), formatCompactCount(item.plays)],
    [T("Likes"), formatCompactCount(item.likes)],
    [T("Saves"), formatCompactCount(item.saves)],
    [T("Comments"), formatCompactCount(item.comments)],
  ].filter(([, v]) => v);
  const tags = Array.isArray(item.hashtags) ? item.hashtags.filter(Boolean).slice(0, 6) : [];

  return `
    <div class="tt-detail">
      ${thumb ? `
        <a class="tt-detail-hero" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">
          <img src="${esc(thumb)}" alt="${esc(item.title || "")}" loading="lazy" decoding="async" onerror="this.style.display='none'">
          <span class="tt-cat">${esc(catLbl)}</span>
          ${dur ? `<span class="tt-dur">${esc(dur)}</span>` : ""}
          <span class="tt-detail-play">${SVG_PLAY}<span>${esc(T("Watch on TikTok"))}</span></span>
        </a>
      ` : ""}
      <h3 class="tt-detail-h">${esc(item.title || item.caption || authorDisplay)}</h3>
      <p class="src">${esc(authorDisplay)}${item.published_at ? ` · ${esc(item.published_at)}` : ""}${dur ? ` · ${esc(T("Duration"))} ${esc(dur)}` : ""}</p>
      ${item.caption ? `<p class="tt-detail-cap">${esc(item.caption)}</p>` : ""}
      ${stats.length ? `
        <div class="tt-stats-row">
          ${stats.map(([lbl, val]) => `<div class="tt-stat"><b>${esc(val)}</b><span>${esc(lbl)}</span></div>`).join("")}
        </div>
      ` : ""}
      ${(locText || item.price_hint) ? `
        <div class="todo" style="margin-top:12px">
          ${locText ? `<div><span class="ic">${SVG_PIN}</span><b>${esc(T("Address"))}</b><small>${esc(locText)}${item.poi_address && item.poi_address !== locText ? ` — ${esc(item.poi_address)}` : ""}</small></div>` : ""}
          ${item.price_hint ? `<div><span class="ic">${SVG_CLOCK}</span><b>${esc(T("Price mention"))}</b><small>${esc(item.price_hint)}</small></div>` : ""}
        </div>
      ` : ""}
      ${tags.length ? `<div class="tt-tags">${tags.map((tg) => `<span>#${esc(tg)}</span>`).join("")}</div>` : ""}
      <div class="tt-detail-acts">
        <a class="btn pri" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">${SVG_PLAY}<span>${esc(T("Watch on TikTok"))}</span></a>
        ${mapsUrl ? `<a class="btn sec" href="${esc(mapsUrl)}" target="_blank" rel="noopener noreferrer">${esc(T("View on Google Maps"))}</a>` : ""}
        <button type="button" class="btn sec" ${closeAttr}>${esc(T("Close"))}</button>
      </div>
    </div>
  `;
}

export function tiktokRailHTML(allZoneItems, { cat = "all", T = (s) => s, esc = (s) => String(s || ""), basePath = "" } = {}) {
  if (!Array.isArray(allZoneItems) || !allZoneItems.length) return "";
  const catsPresent = new Set(allZoneItems.map((x) => x.category || "travel"));
  const filterDefs = [["all", T("All")]];
  for (const c of ["food", "checkin", "travel", "stay"]) {
    if (catsPresent.has(c)) filterDefs.push([c, tiktokCategoryLabel(c, T)]);
  }
  const activeCat = cat !== "all" && catsPresent.has(cat) ? cat : "all";
  const shown = activeCat === "all"
    ? tiktokBalancedMix(allZoneItems, 16)
    : allZoneItems.filter((x) => (x.category || "travel") === activeCat).slice(0, 16);

  return `
    <section class="tt-section" id="tiktokReviews">
      <div class="sect-row">
        <h2>${esc(T("TikTok reviews & check-ins"))}</h2>
        <span class="rule" aria-hidden="true"></span>
        ${allZoneItems.length > 6
          ? `<button type="button" class="act" data-act="ttBrowseAll">${esc(T("See all"))} (${allZoneItems.length})</button>`
          : `<span class="note">${esc(T("Curated videos"))}</span>`}
      </div>
      <p class="muted" style="margin:-2px 0 10px;font-size:13px">${esc(T("Real food, travel & check-in videos from this area"))}</p>
      ${filterDefs.length > 2 ? `
        <div class="tt-chips" role="group" aria-label="${esc(T("TikTok reviews & check-ins"))}">
          ${filterDefs.map(([k, lbl]) => `<button type="button" class="tt-chip" data-tt-cat="${esc(k)}" aria-pressed="${String(k === activeCat)}">${esc(lbl)}</button>`).join("")}
        </div>
      ` : ""}
      <div class="tt-rail">
        ${shown.map((it) => tiktokCardHTML(it, { T, esc, basePath })).join("")}
      </div>
    </section>
  `;
}

export function tiktokExplorerHTML(allZoneItems, { cat = "all", q = "", sort = "views", T = (s) => s, esc = (s) => String(s || ""), basePath = "" } = {}) {
  const catsPresent = new Set(allZoneItems.map((x) => x.category || "travel"));
  const filterDefs = [["all", T("All")]];
  for (const c of ["food", "checkin", "travel", "stay"]) {
    if (catsPresent.has(c)) filterDefs.push([c, tiktokCategoryLabel(c, T)]);
  }
  const shown = tiktokChoVung("all", allZoneItems, { category: cat, q, sort, limit: 60 });
  return `
    <div class="tt-explorer" id="ttExplorer">
      <h3>${esc(T("TikTok reviews & check-ins"))}</h3>
      <p class="src">${esc(T("Real food, travel & check-in videos from this area"))} · ${shown.length}/${allZoneItems.length}</p>
      <div class="tt-exp-tools">
        <input id="ttSearchIn" class="tt-search-in" type="search" value="${esc(q)}" placeholder="${esc(T("Search spots, dishes, check-ins…"))}" aria-label="${esc(T("Search spots, dishes, check-ins…"))}">
        <select id="ttSortSel" class="tt-sort-sel" aria-label="${esc(T("Details"))}">
          <option value="views"${sort === "views" ? " selected" : ""}>${esc(T("Most viewed"))}</option>
          <option value="saves"${sort === "saves" ? " selected" : ""}>${esc(T("Most saved"))}</option>
          <option value="newest"${sort === "newest" ? " selected" : ""}>${esc(T("Newest"))}</option>
        </select>
      </div>
      ${filterDefs.length > 2 ? `
        <div class="tt-chips" role="group" style="margin-top:8px">
          ${filterDefs.map(([k, lbl]) => `<button type="button" class="tt-chip" data-tt-exp-cat="${esc(k)}" aria-pressed="${String(k === cat)}">${esc(lbl)}</button>`).join("")}
        </div>
      ` : ""}
      <div class="tt-grid-2" id="ttExpGrid">
        ${shown.length
          ? shown.map((it) => tiktokCardHTML(it, { T, esc, basePath })).join("")
          : `<p class="ex-empty">${esc(T("No videos match this filter."))}</p>`}
      </div>
      <button type="button" class="btn sec" style="margin-top:14px" data-act="close">${esc(T("Close"))}</button>
    </div>
  `;
}

export function tiktokPlaceMatchesHTML(items, { T = (s) => s, esc = (s) => String(s || ""), basePath = "" } = {}) {
  if (!Array.isArray(items) || !items.length) return "";
  return `
    <h2 class="sect">${esc(T("Real TikTok reviews"))}</h2>
    <div class="tt-place-rail">
      ${items.map((it) => tiktokCardHTML(it, { T, esc, basePath })).join("")}
    </div>
  `;
}

/* ── Facebook travel groups & tips (data/_crawl/fb_travel_tips.json) ── */
const FB_CAT_ORDER = ["itinerary", "food-rcm", "stay-rcm", "tips", "budget", "checkin-rcm", "transport"];
const normZoneId = (z) => (z === "danang-hanriver" ? "danang-han" : String(z || "").trim());
const normPlaceId = (id) => String(id || "").trim().replace(/^gmaps-/, "");

export function fbTipCategoryLabel(cat, T = (s) => s) {
  if (cat === "itinerary") return T("Itinerary");
  if (cat === "food-rcm") return T("Food picks");
  if (cat === "stay-rcm") return T("Stay picks");
  if (cat === "tips") return T("Local tips");
  if (cat === "budget") return T("Budget");
  if (cat === "checkin-rcm") return T("Check-in");
  if (cat === "transport") return T("Getting around");
  return T("Travel tips");
}

export function fbTipsChoVung(zoneId, list = [], { category = "all", q = "", limit = 16 } = {}) {
  if (!Array.isArray(list) || !list.length) return [];
  const nz = normZoneId(zoneId);
  let filtered = nz && nz !== "all"
    ? list.filter((x) => x && normZoneId(x.zone) === nz)
    : list.filter(Boolean);
  if (category && category !== "all") {
    filtered = filtered.filter((x) => (x.category || "tips") === category);
  }
  const needle = normTt(q);
  if (needle) {
    filtered = filtered.filter((x) => {
      const hay = normTt([
        x.title, x.content, x.group_name, x.author, x.province, x.budget_hint,
        ...(x.tips || []), ...(x.recommended_spots || []),
      ].join(" "));
      return hay.includes(needle);
    });
  }
  const scoreFb = (x) => {
    const tipsS = Array.isArray(x.tips) && x.tips.length ? 30 : 0;
    const spotsS = Array.isArray(x.recommended_spots) && x.recommended_spots.length ? 20 : 0;
    const budS = x.budget_hint ? 15 : 0;
    const engS = Math.log10((Number(x.reactions || 0) + Number(x.comments_count || 0) * 2) + 1) * 10;
    return tipsS + spotsS + budS + engS;
  };
  const sorted = [...filtered].sort((a, b) => scoreFb(b) - scoreFb(a));
  return sorted.slice(0, limit);
}

export function fbTipsBalancedMix(list = [], limit = 16) {
  if (!Array.isArray(list) || !list.length) return [];
  const buckets = new Map();
  for (const c of FB_CAT_ORDER) buckets.set(c, []);
  for (const it of list) {
    const k = buckets.has(it.category) ? it.category : "tips";
    buckets.get(k).push(it);
  }
  const out = [];
  let round = 0;
  while (out.length < limit) {
    let added = false;
    for (const arr of buckets.values()) {
      if (round < arr.length && out.length < limit) {
        out.push(arr[round]);
        added = true;
      }
    }
    if (!added) break;
    round++;
  }
  return out;
}

export function fbTipCardHTML(item, { T = (s) => s, esc = (s) => String(s || "") } = {}) {
  if (!item) return "";
  const catLbl = fbTipCategoryLabel(item.category, T);
  const groupLbl = item.group_name || item.source || "Facebook Travel Groups";
  const title = item.title || (item.content || "").split(/\r?\n/)[0] || groupLbl;
  const tips = Array.isArray(item.tips) ? item.tips.filter(Boolean).slice(0, 2) : [];
  const spots = Array.isArray(item.recommended_spots) ? item.recommended_spots.filter(Boolean).slice(0, 3) : [];
  const fallbackBody = !tips.length && item.content ? String(item.content).replace(/\s+/g, " ").trim().slice(0, 140) : "";
  const reacts = Number(item.reactions || 0);
  const cmts = Number(item.comments_count || 0);
  const metaParts = [item.province, item.author && item.author !== "Anonymous participant" ? item.author : ""].filter(Boolean);

  return `
    <article class="fb-card" data-fb-id="${esc(item.id)}">
      <button type="button" class="fb-open" data-fb-open="${esc(item.id)}" aria-label="${esc(title)}">
        <span class="fb-top">
          <span class="fb-cat">${esc(catLbl)}</span>
          <span class="fb-group">${esc(groupLbl)}</span>
        </span>
        <b class="fb-title">${esc(title)}</b>
        ${tips.length
          ? `<ul class="fb-bullets">${tips.map((tp) => `<li>${esc(tp.length > 96 ? `${tp.slice(0, 95)}…` : tp)}</li>`).join("")}</ul>`
          : (fallbackBody ? `<p class="fb-snippet">${esc(fallbackBody)}${item.content?.length > 140 ? "…" : ""}</p>` : "")}
        ${spots.length
          ? `<div class="fb-spots">${spots.map((sp) => `<span class="fb-spot-tag">${esc(sp)}</span>`).join("")}</div>`
          : ""}
        ${item.budget_hint ? `<span class="fb-budget">${esc(item.budget_hint)}</span>` : ""}
      </button>
      <div class="fb-foot">
        <span class="fb-meta">${esc(metaParts.join(" · ") || groupLbl)}${(reacts || cmts) ? ` · ${reacts ? `${reacts} ${esc(T("reactions"))}` : ""}${reacts && cmts ? " · " : ""}${cmts ? `${cmts} ${esc(T("comments"))}` : ""}` : ""}</span>
        ${item.post_url
          ? `<a class="fb-cta" href="${esc(item.post_url)}" target="_blank" rel="noopener noreferrer">${esc(T("Read tip"))}${SVG_EXT}</a>`
          : `<button type="button" class="fb-cta-btn" data-fb-open="${esc(item.id)}">${esc(T("Read tip"))}</button>`}
      </div>
    </article>
  `;
}

export function fbTipDetailHTML(item, { T = (s) => s, esc = (s) => String(s || ""), closeAttr = `data-act="close"` } = {}) {
  if (!item) return "";
  const catLbl = fbTipCategoryLabel(item.category, T);
  const groupLbl = item.group_name || item.source || "Facebook Travel Groups";
  const tips = Array.isArray(item.tips) ? item.tips.filter(Boolean) : [];
  const spots = Array.isArray(item.recommended_spots) ? item.recommended_spots.filter(Boolean) : [];
  const reacts = Number(item.reactions || 0);
  const cmts = Number(item.comments_count || 0);
  const metaParts = [
    groupLbl,
    item.province,
    item.author && item.author !== "Anonymous participant" ? item.author : "",
  ].filter(Boolean);

  return `
    <div class="fb-detail">
      <div class="fb-detail-badges">
        <span class="fb-cat">${esc(catLbl)}</span>
        ${item.budget_hint ? `<span class="fb-budget">${esc(item.budget_hint)}</span>` : ""}
      </div>
      <h3 class="fb-detail-h">${esc(item.title || groupLbl)}</h3>
      <p class="src">${esc(metaParts.join(" · "))}${(reacts || cmts) ? ` · ${reacts ? `${reacts} ${esc(T("reactions"))}` : ""}${reacts && cmts ? " · " : ""}${cmts ? `${cmts} ${esc(T("comments"))}` : ""}` : ""}</p>
      ${item.budget_hint ? `
        <div class="fb-detail-box">
          <b>${esc(T("Budget hint"))}</b>
          <span>${esc(item.budget_hint)}</span>
        </div>
      ` : ""}
      ${tips.length ? `
        <div class="fb-detail-block">
          <b>${esc(T("Key takeaways"))}</b>
          <ul class="fb-detail-bullets">${tips.map((tp) => `<li>${esc(tp)}</li>`).join("")}</ul>
        </div>
      ` : ""}
      ${spots.length ? `
        <div class="fb-detail-block">
          <b>${esc(T("Recommended spots"))}</b>
          <div class="fb-spots" style="margin-top:6px">${spots.map((sp) => `<span class="fb-spot-tag">${esc(sp)}</span>`).join("")}</div>
        </div>
      ` : ""}
      ${item.content ? `
        <div class="fb-detail-block">
          <b>${esc(T("Full post"))}</b>
          <p class="fb-detail-body">${esc(item.content)}</p>
        </div>
      ` : ""}
      <div class="fb-detail-acts">
        ${item.post_url ? `<a class="btn pri" href="${esc(item.post_url)}" target="_blank" rel="noopener noreferrer">${esc(T("View on Facebook"))}${SVG_EXT}</a>` : ""}
        <button type="button" class="btn sec" ${closeAttr}>${esc(T("Close"))}</button>
      </div>
    </div>
  `;
}

export function fbTipsRailHTML(zoneItems, { cat = "all", T = (s) => s, esc = (s) => String(s || "") } = {}) {
  if (!Array.isArray(zoneItems) || !zoneItems.length) return "";
  const catsPresent = new Set(zoneItems.map((x) => x.category || "tips"));
  const filterDefs = [["all", T("All")]];
  for (const c of FB_CAT_ORDER) {
    if (catsPresent.has(c)) filterDefs.push([c, fbTipCategoryLabel(c, T)]);
  }
  const activeCat = cat !== "all" && catsPresent.has(cat) ? cat : "all";
  const shown = activeCat === "all"
    ? fbTipsBalancedMix(zoneItems, 12)
    : zoneItems.filter((x) => (x.category || "tips") === activeCat).slice(0, 12);

  return `
    <section class="fb-section" id="fbTravelTips">
      <div class="sect-row">
        <h2>${esc(T("Facebook travel groups & tips"))}</h2>
        <span class="rule" aria-hidden="true"></span>
        ${zoneItems.length > 4
          ? `<button type="button" class="act" data-act="fbBrowseAll">${esc(T("See all"))} (${zoneItems.length})</button>`
          : `<span class="note">${esc(T("Travel tips"))}</span>`}
      </div>
      <p class="muted" style="margin:-2px 0 10px;font-size:13px">${esc(T("Real itineraries, food picks & local tips from travel groups"))}</p>
      ${filterDefs.length > 2 ? `
        <div class="fb-chips" role="group" aria-label="${esc(T("Facebook travel groups & tips"))}">
          ${filterDefs.map(([k, lbl]) => `<button type="button" class="fb-chip" data-fb-cat="${esc(k)}" aria-pressed="${String(k === activeCat)}">${esc(lbl)}</button>`).join("")}
        </div>
      ` : ""}
      <div class="fb-rail">
        ${shown.map((it) => fbTipCardHTML(it, { T, esc })).join("")}
      </div>
    </section>
  `;
}

export function fbTipsExplorerHTML(zoneItems, { cat = "all", q = "", T = (s) => s, esc = (s) => String(s || "") } = {}) {
  const catsPresent = new Set(zoneItems.map((x) => x.category || "tips"));
  const filterDefs = [["all", T("All")]];
  for (const c of FB_CAT_ORDER) {
    if (catsPresent.has(c)) filterDefs.push([c, fbTipCategoryLabel(c, T)]);
  }
  const shown = fbTipsChoVung("all", zoneItems, { category: cat, q, limit: 80 });
  return `
    <div class="fb-explorer" id="fbExplorer">
      <h3>${esc(T("Facebook travel groups & tips"))}</h3>
      <p class="src">${esc(T("Real itineraries, food picks & local tips from travel groups"))} · ${shown.length}/${zoneItems.length}</p>
      <div class="fb-exp-tools">
        <input id="fbSearchIn" class="tt-search-in" type="search" value="${esc(q)}" placeholder="${esc(T("Search tips, spots, or keywords…"))}" aria-label="${esc(T("Search tips, spots, or keywords…"))}">
      </div>
      ${filterDefs.length > 2 ? `
        <div class="fb-chips" role="group" style="margin-top:8px">
          ${filterDefs.map(([k, lbl]) => `<button type="button" class="fb-chip" data-fb-exp-cat="${esc(k)}" aria-pressed="${String(k === cat)}">${esc(lbl)}</button>`).join("")}
        </div>
      ` : ""}
      <div class="fb-grid-2" id="fbExpGrid">
        ${shown.length
          ? shown.map((it) => fbTipCardHTML(it, { T, esc })).join("")
          : `<p class="ex-empty">${esc(T("No tips match this filter."))}</p>`}
      </div>
      <button type="button" class="btn sec" style="margin-top:14px" data-act="close">${esc(T("Close"))}</button>
    </div>
  `;
}

/* ── Google Maps top reviews (data/_crawl/gmaps_top_reviews.json) ── */
export function gmapsReviewsForPlace(place, reviewsList = []) {
  if (!place || !Array.isArray(reviewsList) || !reviewsList.length) return null;
  const candPids = new Set([
    normPlaceId(place.googlePlaceId),
    normPlaceId(place.place_id),
    normPlaceId(place.id),
  ].filter(Boolean));
  for (const r of reviewsList) {
    const rPid = normPlaceId(r.place_id);
    if (rPid && candPids.has(rPid)) return r;
  }
  const pName = normTt(place.name);
  if (pName.length < 3) return null;
  const pZone = normZoneId(place.zone);
  for (const r of reviewsList) {
    if (normTt(r.name) !== pName) continue;
    const rZone = normZoneId(r.zone);
    if (!pZone || !rZone || rZone === "vietnam-wide" || pZone === rZone) return r;
  }
  return null;
}

export function gmapsTopSpotsForZone(zoneId, reviewsList = [], limit = 6) {
  if (!Array.isArray(reviewsList) || !reviewsList.length) return [];
  const nz = normZoneId(zoneId);
  const pool = nz && nz !== "all"
    ? reviewsList.filter((x) => x && normZoneId(x.zone) === nz && Array.isArray(x.top_reviews) && x.top_reviews.length > 0)
    : reviewsList.filter((x) => x && Array.isArray(x.top_reviews) && x.top_reviews.length > 0);
  const sc = (x) => (x.photo_url ? 10 : 0) + Number(x.rating || 4.5) * Math.log10((Number(x.reviews || 10)) + 1);
  return [...pool].sort((a, b) => sc(b) - sc(a)).slice(0, limit);
}

export function gmapsReviewsHTML(matchOrList, { T = (s) => s, esc = (s) => String(s || "") } = {}) {
  if (!matchOrList) return "";
  if (Array.isArray(matchOrList)) {
    if (!matchOrList.length) return "";
    return `
      <div class="gm-spot-grid">
        ${matchOrList.map((v) => {
          const snip = (v.top_reviews || [])[0];
          const rating = Number(v.rating) > 0 ? Number(v.rating).toFixed(1) : "";
          const revCount = Number(v.reviews || 0);
          return `
            <article class="gm-spot-card">
              <div class="gm-spot-ph"><img src="${esc(v.photo_url || `${basePath}assets/illus/quan-restaurant.jpg`)}" alt="${esc(v.name)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="if(this.dataset.fb){this.parentElement.style.display='none'}else{this.dataset.fb=1;this.src=(location.pathname.indexOf('/web/')>-1?'../':'')+'assets/illus/quan-restaurant.jpg'}"></div>
              <div class="gm-spot-body">
                <div class="gm-spot-top">
                  ${v.sub_type ? `<span class="gm-spot-sub">${esc(v.sub_type)}</span>` : ""}
                  ${rating ? `<span class="gm-spot-rate">${SVG_STAR} <b>${esc(rating)}</b>${revCount ? ` <small>(${esc(revCount.toLocaleString())})</small>` : ""}</span>` : ""}
                </div>
                <h4 class="gm-spot-name">${esc(v.name)}</h4>
                ${v.address ? `<p class="gm-spot-addr">${esc(v.address)}</p>` : ""}
                ${snip?.text ? `<blockquote class="gm-spot-quote">“${esc(snip.text.length > 150 ? `${snip.text.slice(0, 149)}…` : snip.text)}”<cite>— ${esc(snip.reviewer || "Google Maps")}</cite></blockquote>` : ""}
                ${v.maps_url ? `<a class="gm-spot-link" href="${esc(v.maps_url)}" target="_blank" rel="noopener noreferrer">${esc(T("View on Google Maps"))}${SVG_EXT}</a>` : ""}
              </div>
            </article>
          `;
        }).join("")}
      </div>
    `;
  }

  const revs = Array.isArray(matchOrList.top_reviews) ? matchOrList.top_reviews.filter((r) => r && r.text) : [];
  if (!revs.length) return "";
  const rating = Number(matchOrList.rating) > 0 ? Number(matchOrList.rating).toFixed(1) : "";
  const revCount = Number(matchOrList.reviews || 0);
  return `
    <section class="gm-rev-section">
      <div class="gm-rev-head">
        <h2 class="sect" style="margin:0">${esc(T("Google Maps reviews"))}</h2>
        ${rating ? `<span class="gm-rev-score">${SVG_STAR} <b>${esc(rating)}</b>${revCount ? ` <small>(${esc(revCount.toLocaleString())} ${esc(T("Reviews"))})</small>` : ""}</span>` : ""}
      </div>
      <div class="gm-rev-list">
        ${revs.slice(0, 5).map((r) => `
          <article class="gm-rev-card">
            <div class="gm-rev-meta">
              <b>${esc(r.reviewer || "Google Maps")}</b>
              <span>${SVG_STAR} ${esc(String(r.rating || rating || 5))}${r.date ? ` · ${esc(r.date)}` : ""}</span>
            </div>
            <p class="gm-rev-txt">${esc(r.text)}</p>
          </article>
        `).join("")}
      </div>
      ${matchOrList.maps_url ? `<a class="gm-rev-all" href="${esc(matchOrList.maps_url)}" target="_blank" rel="noopener noreferrer">${esc(T("View on Google Maps"))}${SVG_EXT}</a>` : ""}
    </section>
  `;
}

/* ── Khách sạn & Lưu trú (data/_crawl/khach_san_vietnam.json) ── */
export function khachSanChoVung(zoneId, hotels = [], { limit = 10 } = {}) {
  if (!Array.isArray(hotels) || !hotels.length) return [];
  const nz = normZoneId(zoneId);
  const filtered = nz && nz !== "all"
    ? hotels.filter((x) => matchZone(x, nz))
    : hotels.filter(Boolean);
  const dedup = new Map();
  for (const h of filtered) {
    const key = normTt(h?.name);
    if (!key || dedup.has(key)) continue;
    dedup.set(key, h);
  }
  const sc = (x) => (x.photo_url ? 10 : 0) + Number(x.rating || 4.3) * Math.log10((Number(x.reviews || 5)) + 1);
  const sorted = Array.from(dedup.values()).sort((a, b) => sc(b) - sc(a));
  return limit > 0 ? sorted.slice(0, limit) : sorted;
}

export function khachSanCardHTML(item, idx, T = (s) => s, esc = (s) => String(s || "")) {
  return evLikeCardHTML(item, idx, T, esc, "data-stay-idx");
}

export function khachSanRailHTML(items, T = (s) => s, esc = (s) => String(s || "")) {
  if (!Array.isArray(items) || !items.length) return "";
  const icon = `<img class="vui-sect-st" src="assets/vui/icon-map.webp" alt="" aria-hidden="true" width="28" height="28" loading="lazy" decoding="async" onerror="this.remove()">`;
  return `
    <section class="ev-section" id="staysRail">
      <div class="sect-row">
        ${icon}
        <h2>${esc(T("Stays & homestays"))}</h2>
        <span class="rule" aria-hidden="true"></span>
        <span class="note">${esc(T("Curated stays"))}</span>
      </div>
      <div class="ev-rail">
        ${items.map((it, idx) => khachSanCardHTML(it, idx, T, esc)).join("")}
      </div>
    </section>
  `;
}
