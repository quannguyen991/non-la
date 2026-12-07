/* ═══════════════════════════════════════════════════════════════
   sharecard.js — Thẻ ảnh Polaroid "Trời Sông · Kính Trong Suốt" 1080×1350

   Dựng PNG trực tiếp bằng <canvas> trên trình duyệt (không phụ thuộc ngoài).
   Dùng trên cả PWA lẫn bản web máy tính để chia sẻ khoảnh khắc từ Bản đồ ảnh
   và Bảng tin cộng đồng qua Web Share Files API hoặc tải xuống PNG.
   ═══════════════════════════════════════════════════════════════ */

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

function wrapLines(ctx, text, maxWidth, maxLines) {
  const words = String(text || "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  if (!words.length) return [];
  const lines = [];
  let line = "";
  for (let i = 0; i < words.length; i++) {
    const cand = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(cand).width <= maxWidth) {
      line = cand;
    } else {
      if (line) lines.push(line);
      line = words[i];
      if (lines.length === maxLines - 1) {
        const rest = [line, ...words.slice(i + 1)].join(" ");
        let trimmed = rest;
        while (trimmed.length > 3 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
          trimmed = trimmed.slice(0, -1).trimEnd();
        }
        lines.push(trimmed === rest ? trimmed : `${trimmed}…`);
        line = "";
        break;
      }
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}

function loadCanvasImage(url) {
  return new Promise((resolve) => {
    if (!url) return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    const timer = setTimeout(() => resolve(null), 5000);
    img.onload = () => { clearTimeout(timer); resolve(img); };
    img.onerror = () => { clearTimeout(timer); resolve(null); };
    img.src = url;
  });
}

function drawCoverImage(ctx, img, x, y, w, h) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return false;
  const scale = Math.max(w / iw, h / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  return true;
}

function pill(ctx, x, y, label, { bg, fg, border, font = '700 26px "Plus Jakarta Sans", system-ui, sans-serif', padX = 24, height = 52 }) {
  ctx.save();
  ctx.font = font;
  const tw = ctx.measureText(label).width;
  const w = tw + padX * 2;
  roundRectPath(ctx, x, y, w, height, height / 2);
  ctx.fillStyle = bg;
  ctx.fill();
  if (border) {
    ctx.lineWidth = 2;
    ctx.strokeStyle = border;
    ctx.stroke();
  }
  ctx.fillStyle = fg;
  ctx.textBaseline = "middle";
  ctx.fillText(label, x + padX, y + height / 2 + 1);
  ctx.restore();
  return w;
}

/**
 * Kết xuất thẻ PNG Liquid Sky-Glass Polaroid 1080×1350.
 * @param {{title?:string, sub?:string, price?:string, zone?:string, imgUrl?:string, tag?:string, body?:string}} opts
 * @returns {Promise<Blob>}
 */
export async function renderShareCard({
  title = "Nón Lá Moment",
  sub = "",
  price = "",
  zone = "Vietnam",
  imgUrl = "",
  tag = "",
  body = "",
} = {}) {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  // 1. Nền cực quang Trời Sông
  const sky = ctx.createLinearGradient(0, 0, W, H);
  sky.addColorStop(0, "#74BEFF");
  sky.addColorStop(0.36, "#CAE6FF");
  sky.addColorStop(0.74, "#E9F4FF");
  sky.addColorStop(1, "#F5FAFF");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  const glow1 = ctx.createRadialGradient(160, 120, 40, 160, 120, 560);
  glow1.addColorStop(0, "rgba(255,255,255,0.88)");
  glow1.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, W, H);

  const glow2 = ctx.createRadialGradient(940, 320, 30, 940, 320, 520);
  glow2.addColorStop(0, "rgba(56,189,248,0.42)");
  glow2.addColorStop(1, "rgba(56,189,248,0)");
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, W, H);

  // 2. Thẻ Polaroid kính mờ Liquid Sky-Glass
  const cx = 68;
  const cy = 68;
  const cw = W - 136;
  const ch = H - 136;
  ctx.save();
  ctx.shadowColor = "rgba(11, 42, 74, 0.24)";
  ctx.shadowBlur = 52;
  ctx.shadowOffsetY = 24;
  roundRectPath(ctx, cx, cy, cw, ch, 44);
  const cardBg = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch);
  cardBg.addColorStop(0, "rgba(255,255,255,0.92)");
  cardBg.addColorStop(1, "rgba(241,248,255,0.84)");
  ctx.fillStyle = cardBg;
  ctx.fill();
  ctx.restore();

  roundRectPath(ctx, cx, cy, cw, ch, 44);
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(255,255,255,0.96)";
  ctx.stroke();

  // 3. Khung ảnh chính bo góc
  const px = cx + 38;
  const py = cy + 38;
  const pw = cw - 76;
  const ph = 676;

  ctx.save();
  roundRectPath(ctx, px, py, pw, ph, 30);
  ctx.clip();

  const photoGrad = ctx.createLinearGradient(px, py, px + pw, py + ph);
  photoGrad.addColorStop(0, "#1E5AA8");
  photoGrad.addColorStop(0.55, "#2F7DE1");
  photoGrad.addColorStop(1, "#0B2A4A");
  ctx.fillStyle = photoGrad;
  ctx.fillRect(px, py, pw, ph);

  const img = await loadCanvasImage(imgUrl);
  let drew = false;
  if (img) {
    try {
      drew = drawCoverImage(ctx, img, px, py, pw, ph);
    } catch {
      drew = false;
    }
  }
  if (!drew) {
    // Khung dự phòng Trời Sông khi không có ảnh / CORS chặn
    ctx.fillStyle = "rgba(255,255,255,0.09)";
    ctx.beginPath();
    ctx.arc(px + pw * 0.78, py + ph * 0.24, 180, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '800 56px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("NÓN LÁ · VIETNAM", px + pw / 2, py + ph / 2);
    ctx.textAlign = "left";
  }

  // Lớp phủ nhẹ chân ảnh để huy hiệu dễ đọc
  const scrim = ctx.createLinearGradient(0, py + ph - 180, 0, py + ph);
  scrim.addColorStop(0, "rgba(11,42,74,0)");
  scrim.addColorStop(1, "rgba(11,42,74,0.48)");
  ctx.fillStyle = scrim;
  ctx.fillRect(px, py + ph - 180, pw, 180);
  ctx.restore();

  roundRectPath(ctx, px, py, pw, ph, 30);
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(255,255,255,0.72)";
  ctx.stroke();

  // Huy hiệu loại / tag & giá
  const tagText = String(tag || "").trim();
  if (tagText) {
    pill(ctx, px + 24, py + 24, tagText, {
      bg: "rgba(255,255,255,0.92)",
      fg: "#0B2A4A",
      border: "rgba(255,255,255,0.98)",
    });
  }
  const priceText = String(price || "").trim();
  if (priceText) {
    ctx.save();
    ctx.font = '800 30px "Plus Jakarta Sans", system-ui, sans-serif';
    const pwBadge = ctx.measureText(priceText).width + 52;
    ctx.restore();
    pill(ctx, px + pw - pwBadge - 24, py + ph - 78, priceText, {
      bg: "#0F7A5C",
      fg: "#FFFFFF",
      border: "rgba(255,255,255,0.85)",
      font: '800 30px "Plus Jakarta Sans", system-ui, sans-serif',
      padX: 26,
      height: 56,
    });
  }

  // 4. Phần chữ Polaroid bên dưới ảnh
  let ty = py + ph + 46;
  const tx = px + 4;
  const maxTextW = pw - 8;

  ctx.textBaseline = "top";
  ctx.fillStyle = "#0B2A4A";
  ctx.font = '800 46px "Plus Jakarta Sans", system-ui, sans-serif';
  const titleLines = wrapLines(ctx, title || "Nón Lá Moment", maxTextW, 2);
  for (const l of titleLines) {
    ctx.fillText(l, tx, ty);
    ty += 56;
  }

  const subParts = [sub, zone].map((s) => String(s || "").trim()).filter(Boolean);
  const subText = [...new Set(subParts)].join(" · ");
  if (subText) {
    ty += 6;
    ctx.fillStyle = "#2A62B8";
    ctx.font = '600 28px "Plus Jakarta Sans", system-ui, sans-serif';
    const subLines = wrapLines(ctx, subText, maxTextW, 1);
    for (const l of subLines) {
      ctx.fillText(l, tx, ty);
      ty += 38;
    }
  }

  const bodyText = String(body || "").trim();
  if (bodyText) {
    ty += 14;
    ctx.fillStyle = "#33495E";
    ctx.font = '400 28px "Plus Jakarta Sans", system-ui, sans-serif';
    const bodyLines = wrapLines(ctx, bodyText, maxTextW, 3);
    for (const l of bodyLines) {
      if (ty + 38 > cy + ch - 110) break;
      ctx.fillText(l, tx, ty);
      ty += 40;
    }
  }

  // 5. Đường kẻ chân thẻ + dấu thương hiệu
  const footY = cy + ch - 82;
  ctx.strokeStyle = "rgba(47, 125, 225, 0.22)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px, footY - 22);
  ctx.lineTo(px + pw, footY - 22);
  ctx.stroke();

  ctx.textBaseline = "middle";
  ctx.fillStyle = "#0B2A4A";
  ctx.font = '800 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText("NÓN LÁ · VIETNAM", px, footY + 12);

  ctx.fillStyle = "#2F7DE1";
  ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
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

function slugify(s) {
  return String(s || "moment")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "moment";
}

/**
 * Tạo thẻ Polaroid PNG và chia sẻ qua Web Share Files API (hoặc tải xuống PNG).
 * @param {object} opts
 * @returns {Promise<"shared"|"downloaded"|"cancelled">}
 */
export async function shareOrDownloadCard(opts = {}) {
  const blob = await renderShareCard(opts);
  const filename = `nonla-${slugify(opts.title || opts.zone || "moment")}.png`;
  const file = typeof File === "function" ? new File([blob], filename, { type: "image/png" }) : null;
  const shareText = `${opts.title || "Nón Lá"}${opts.zone ? ` · ${opts.zone}` : ""} — Nón Lá Vietnam`;

  if (file && navigator.canShare?.({ files: [file] }) && typeof navigator.share === "function") {
    try {
      await navigator.share({
        title: opts.title || "Nón Lá",
        text: shareText,
        files: [file],
      });
      return "shared";
    } catch (e) {
      if (e?.name === "AbortError") return "cancelled";
      // Nếu Web Share với files lỗi ở trình duyệt desktop, rơi xuống tải PNG sạch sẽ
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
