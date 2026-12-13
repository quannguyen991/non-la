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
