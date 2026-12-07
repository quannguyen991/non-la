/* ═══════════════════════════════════════════════════════════════
   passport.js — Hộ chiếu Dấu mộc 14 Vùng Việt Nam & thẻ chia sẻ 1080×1350

   Theo dõi các vùng du khách đã khám phá / quét món / báo giá / đăng bài,
   tự động đồng bộ từ lịch sử trên máy (IndexedDB) + bài viết Supabase, và kết
   xuất ảnh PNG "Vietnam Stamp Passport" chuẩn Liquid Sky-Glass để chia sẻ.
   ═══════════════════════════════════════════════════════════════ */

export const STAMP_KEY = "nl.stamps.v1";

export const PASSPORT_ZONES = [
  { id: "hoian-oldtown", code: "HA", en: "Hội An", vi: "Hội An", sub: "Old Town", color: "#2F7DE1" },
  { id: "hanoi-hoankiem", code: "HN", en: "Hanoi", vi: "Hà Nội", sub: "Hoàn Kiếm", color: "#0B4F6C" },
  { id: "hcmc-district1", code: "SG", en: "Ho Chi Minh City", vi: "TP.HCM", sub: "District 1", color: "#1D6FD8" },
  { id: "danang-hanriver", code: "DN", en: "Da Nang", vi: "Đà Nẵng", sub: "Han River", color: "#0284C7" },
  { id: "danang-mykhe", code: "MK", en: "My Khe Beach", vi: "Mỹ Khê", sub: "Da Nang", color: "#0369A1" },
  { id: "hue-citadel", code: "HU", en: "Huế", vi: "Huế", sub: "The Citadel", color: "#6D28D9" },
  { id: "dalat-center", code: "DL", en: "Đà Lạt", vi: "Đà Lạt", sub: "Centre", color: "#7C3AED" },
  { id: "nhatrang-beach", code: "NT", en: "Nha Trang", vi: "Nha Trang", sub: "Trần Phú", color: "#0E7490" },
  { id: "phuquoc-duongdong", code: "PQ", en: "Phú Quốc", vi: "Phú Quốc", sub: "Dương Đông", color: "#1D4ED8" },
  { id: "ninhbinh-tamcoc", code: "NB", en: "Ninh Bình", vi: "Ninh Bình", sub: "Tam Cốc", color: "#2563EB" },
  { id: "halong-baichay", code: "HL", en: "Hạ Long", vi: "Hạ Long", sub: "Bãi Cháy", color: "#0B2A4A" },
  { id: "quynhon-center", code: "QN", en: "Quy Nhơn", vi: "Quy Nhơn", sub: "Centre", color: "#1E40AF" },
  { id: "cantho-ninhkieu", code: "CT", en: "Cần Thơ", vi: "Cần Thơ", sub: "Ninh Kiều", color: "#D97706" },
  { id: "sapa-town", code: "SP", en: "Sa Pa", vi: "Sa Pa", sub: "Town", color: "#4338CA" },
];

const VALID_IDS = new Set(PASSPORT_ZONES.map((z) => z.id));

function canStore() {
  try {
    return typeof localStorage !== "undefined" && localStorage !== null;
  } catch {
    return false;
  }
}

export function loadStamps() {
  if (!canStore()) return {};
  try {
    const raw = JSON.parse(localStorage.getItem(STAMP_KEY) || "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
}

function saveStamps(map) {
  if (!canStore()) return;
  try {
    localStorage.setItem(STAMP_KEY, JSON.stringify(map || {}));
  } catch { /* chế độ riêng tư */ }
}

export function recordStamp(zoneId, source = "visit", ts = Date.now()) {
  if (!VALID_IDS.has(zoneId)) return loadStamps();
  const map = loadStamps();
  const cur = map[zoneId] && typeof map[zoneId] === "object"
    ? map[zoneId]
    : { at: ts, count: 0, sources: [] };
  const sources = Array.isArray(cur.sources) ? [...cur.sources] : [];
  if (source && !sources.includes(source)) sources.push(source);
  map[zoneId] = {
    at: Math.min(cur.at || ts, ts),
    count: Math.max(0, Number(cur.count) || 0) + 1,
    sources,
  };
  saveStamps(map);
  return map;
}

export function mergeStampsFromHistory(historyRows = [], posts = []) {
  const map = loadStamps();
  let changed = false;
  const apply = (zid, src, at) => {
    if (!VALID_IDS.has(zid)) return;
    const prev = map[zid];
    if (!prev) {
      map[zid] = { at: at || Date.now(), count: 1, sources: src ? [src] : [] };
      changed = true;
    } else if (src && !(prev.sources || []).includes(src)) {
      prev.sources = [...(prev.sources || []), src];
      changed = true;
    }
  };
  for (const h of historyRows || []) {
    apply(h?.zone, h?.kind || "history", h?.ts);
  }
  for (const p of posts || []) {
    const ts = p?.createdAt ? Date.parse(p.createdAt) || Date.now() : Date.now();
    apply(p?.zone, "post", ts);
  }
  if (changed) saveStamps(map);
  return map;
}

export function stampCount(stamps = loadStamps()) {
  return PASSPORT_ZONES.filter((z) => Boolean(stamps?.[z.id])).length;
}

export function passportRank(count) {
  const n = Number(count) || 0;
  if (n >= 10) return "Vietnam Legend";
  if (n >= 6) return "Vietnam Regular";
  if (n >= 3) return "Street Explorer";
  if (n >= 1) return "First Bite";
  return "New arrival";
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export async function renderPassportCard({ name = "Traveller", stamps = loadStamps(), totalZones = 14 } = {}) {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  const sky = ctx.createLinearGradient(0, 0, W, H);
  sky.addColorStop(0, "#74BEFF");
  sky.addColorStop(0.4, "#CAE6FF");
  sky.addColorStop(1, "#F5FAFF");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(880, 180, 30, 880, 180, 520);
  glow.addColorStop(0, "rgba(255,255,255,0.86)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  const cx = 64, cy = 64, cw = W - 128, ch = H - 128;
  ctx.save();
  ctx.shadowColor = "rgba(11, 42, 74, 0.22)";
  ctx.shadowBlur = 48;
  ctx.shadowOffsetY = 22;
  roundRectPath(ctx, cx, cy, cw, ch, 42);
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.fill();
  ctx.restore();

  roundRectPath(ctx, cx, cy, cw, ch, 42);
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#FFFFFF";
  ctx.stroke();

  const px = cx + 44, py = cy + 44, pw = cw - 88;
  ctx.textBaseline = "top";
  ctx.fillStyle = "#2A62B8";
  ctx.font = '800 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText("VIETNAM STAMP PASSPORT", px, py);

  ctx.fillStyle = "#0B2A4A";
  ctx.font = '800 48px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(String(name || "Traveller").slice(0, 26), px, py + 36);

  const collected = stampCount(stamps);
  const rank = passportRank(collected);

  // Badge số vùng & hạng
  roundRectPath(ctx, px, py + 110, 360, 52, 26);
  ctx.fillStyle = "#0B2A4A";
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = '800 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`${collected} / ${totalZones} · ${rank}`, px + 24, py + 123);

  // Thanh tiến độ
  const barY = py + 184;
  roundRectPath(ctx, px, barY, pw, 16, 8);
  ctx.fillStyle = "#DCEBFA";
  ctx.fill();
  if (collected > 0) {
    roundRectPath(ctx, px, barY, Math.max(24, pw * (collected / totalZones)), 16, 8);
    ctx.fillStyle = "#1D6FD8";
    ctx.fill();
  }

  // Lưới 14 con dấu (3 cột × 5 hàng)
  const cols = 3;
  const gap = 24;
  const cellW = (pw - gap * (cols - 1)) / cols;
  const cellH = 148;
  const gridY = barY + 46;

  PASSPORT_ZONES.forEach((z, idx) => {
    const row = Math.floor(idx / cols);
    const col = idx % cols;
    const x = px + col * (cellW + gap);
    const y = gridY + row * (cellH + 18);
    const hit = Boolean(stamps?.[z.id]);

    ctx.save();
    roundRectPath(ctx, x, y, cellW, cellH, 24);
    ctx.fillStyle = hit ? "rgba(232, 244, 255, 0.92)" : "rgba(241, 245, 249, 0.55)";
    ctx.fill();
    ctx.lineWidth = hit ? 2.5 : 1.5;
    if (!hit) ctx.setLineDash([6, 6]);
    ctx.strokeStyle = hit ? z.color : "#CBD5E1";
    ctx.stroke();
    ctx.restore();

    // Con dấu tròn nhỏ
    const cx0 = x + 46;
    const cy0 = y + cellH / 2;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx0, cy0, 26, 0, Math.PI * 2);
    ctx.fillStyle = hit ? z.color : "rgba(148, 163, 184, 0.2)";
    ctx.fill();
    ctx.fillStyle = hit ? "#FFFFFF" : "#64748B";
    ctx.font = '800 20px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(z.code, cx0, cy0 + 1);
    ctx.restore();

    // Tên vùng
    ctx.textBaseline = "top";
    ctx.fillStyle = hit ? "#0B2A4A" : "#64748B";
    ctx.font = '800 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(z.en, x + 84, y + 40);
    ctx.fillStyle = hit ? "#2A62B8" : "#94A3B8";
    ctx.font = '600 17px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(hit ? z.sub : "Not visited yet", x + 84, y + 72);
  });

  const footY = cy + ch - 70;
  ctx.strokeStyle = "rgba(47,125,225,0.22)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px, footY - 18);
  ctx.lineTo(px + pw, footY - 18);
  ctx.stroke();

  ctx.textBaseline = "middle";
  ctx.fillStyle = "#0B2A4A";
  ctx.font = '800 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText("NÓN LÁ · VIETNAM STAMP PASSPORT", px, footY + 12);

  ctx.fillStyle = "#2F7DE1";
  ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = "right";
  ctx.fillText("nonla-etm.pages.dev", px + pw, footY + 12);
  ctx.textAlign = "left";

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Canvas export failed"));
    }, "image/png");
  });
}

export async function shareOrDownloadPassportCard(opts = {}) {
  const blob = await renderPassportCard(opts);
  const filename = "nonla-vietnam-passport.png";
  const file = typeof File === "function" ? new File([blob], filename, { type: "image/png" }) : null;
  if (file && navigator.canShare?.({ files: [file] }) && typeof navigator.share === "function") {
    try {
      await navigator.share({
        title: "Vietnam Stamp Passport — Nón Lá",
        text: "My Vietnam Stamp Passport on Nón Lá",
        files: [file],
      });
      return "shared";
    } catch (e) {
      if (e?.name === "AbortError") return "cancelled";
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return "downloaded";
}
