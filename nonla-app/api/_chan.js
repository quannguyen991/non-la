/* ═══════════════════════════════════════════════════════════════
   api/_chan.js — CHỐT CHẶN dùng chung cho các hàm gọi model trả tiền

   Tên bắt đầu bằng "_" nên Vercel KHÔNG biến tệp này thành một đường dẫn.
   Mỗi lượt gọi model là tiền thật của chủ khoá, nên hai hàm (nhận diện món,
   trợ lý) phải chặn giống hệt nhau — chép tay hai bản là hai bản trôi khỏi
   nhau, và bản lỏng hơn thành cửa sau.
   ═══════════════════════════════════════════════════════════════ */

/** Chỉ các tên miền của app: Vercel (cố định và bản xem trước), GitHub Pages, máy dựng.
 *  Dấu chấm được thoát (\.) để không khớp nhầm ký tự bất kỳ. */
export const NGUON = /^(https:\/\/(nonla-etm\.pages\.dev|[a-z0-9-]+\.nonla-etm\.pages\.dev|nonla-app\.vercel\.app|nonla-[a-z0-9-]+-siu6\.vercel\.app|quannguyen991\.github\.io)|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/;

/** Kiểm tra Origin hợp lệ: khớp `NGUON` hoặc danh sách tên miền công khai tuỳ chọn
 *  trong `ALLOWED_ORIGINS` (phân tách bằng dấu phẩy, ví dụ `https://nonla.vn`). */
export function nguonHopLe(origin) {
  if (!origin || typeof origin !== "string") return false;
  if (NGUON.test(origin)) return true;
  const extra = String(process.env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter(Boolean);
  return extra.includes(origin);
}

const jsonEnv = (ten) => { try { return JSON.parse(process.env[ten] || "{}") || {}; } catch { return {}; } };

/* `extra` là phần thân yêu cầu riêng của từng cổng, đặt qua biến môi trường để
   không phải sửa mã khi đổi cổng. Ví dụ cổng Qwen cần {"enable_thinking":false},
   nếu không model "nghĩ" thầm và tốn token ra gấp vài lần (đo trên ai-box).
   Cổng DỰ PHÒNG (DU_PHONG_KEY/BASE/MODEL/EXTRA) là một NHÀ CUNG CẤP khác: cổng
   chính chết hẳn (đã xảy ra: khoá codex bị 403 cả nhóm) thì lượt thử lại vẫn có
   chỗ để đi, thay vì gửi lại y hệt vào chỗ đã chết. */
export const cauHinh = (model = "NHAN_MON_MODEL") => ({
  key: String(process.env.NHAN_MON_KEY || "").trim(),
  base: String(process.env.NHAN_MON_BASE || "").trim().replace(/\/+$/, ""),
  model: String(process.env[model] || process.env.NHAN_MON_MODEL || "").trim(),
  extra: jsonEnv("NHAN_MON_EXTRA"),
  duPhong: process.env.DU_PHONG_KEY && process.env.DU_PHONG_BASE && process.env.DU_PHONG_MODEL ? {
    key: String(process.env.DU_PHONG_KEY).trim(),
    base: String(process.env.DU_PHONG_BASE).trim().replace(/\/+$/, ""),
    model: String(process.env.DU_PHONG_MODEL).trim(),
    extra: jsonEnv("DU_PHONG_EXTRA"),
  } : null,
});

/** Gắn CORS cho nguồn hợp lệ; trả true nếu là yêu cầu OPTIONS đã xử lý xong. */
export function cors(req, res) {
  const origin = req.headers?.origin || "";
  res.setHeader("Vary", "Origin");
  if (origin && nguonHopLe(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Turnstile-Token");
  }
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "OPTIONS") { res.status(204).end(); return true; }
  return false;
}

/** Kiểm tra an toàn phần thân JSON trước khi xử lý tiếp (cỡ gói & kiểu dữ liệu).
 *  Không chạm vào chữ ký cũ để mọi `api/*.js` hiện tại chạy nguyên vẹn; handler
 *  mới hoặc handler muốn siết chặt hơn chỉ việc gọi:
 *    const than = kiemTraThan(req, 1_800_000);
 *    if (!than.ok) return res.status(than.status).json({ error: than.error });
 */
export function kiemTraThan(req, maxBytes = 2_000_000) {
  const ct = String(req?.headers?.["content-type"] || "");
  if (ct && !/\bapplication\/json\b/i.test(ct)) {
    return { ok: false, status: 415, error: "type" };
  }
  const cl = Number(req?.headers?.["content-length"]);
  if (Number.isFinite(cl) && cl > maxBytes) {
    return { ok: false, status: 413, error: "size" };
  }
  const body = req?.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, status: 400, error: "body" };
  }
  let bytes = 0;
  try {
    bytes = new TextEncoder().encode(JSON.stringify(body)).length;
  } catch {
    return { ok: false, status: 400, error: "body" };
  }
  if (maxBytes > 0 && bytes > maxBytes) {
    return { ok: false, status: 413, error: "size" };
  }
  return { ok: true, bytes };
}

/* Giới hạn tần suất theo IP, nhớ trong bộ nhớ của từng phiên chạy hàm. Không
   tuyệt đối (mỗi phiên chạy một bộ nhớ riêng), nhưng chặn được một vòng lặp
   hay một trang lạ gọi dồn — đủ cho mục đích là không để hoá đơn chạy mất.
   Giữ hàm đồng bộ để không phá vỡ các caller `api/*.js` đang gọi `if (quaTai(...))`. */
const BANG = new Map();
export function quaTai(req, loai, toiDa, cuaSoMs = 10 * 60 * 1000) {
  const rawIp = req?.headers?.["cf-connecting-ip"]
    || req?.headers?.["x-real-ip"]
    || req?.headers?.["x-forwarded-for"]
    || req?.socket?.remoteAddress
    || "";
  const ip = String(rawIp).split(",")[0].trim() || "?";
  const k = `${loai}:${ip}`, now = Date.now();
  const ds = (BANG.get(k) || []).filter((t) => now - t < cuaSoMs);
  if (BANG.size > 5000) {
    for (const [key, ts] of BANG) {
      if (!ts.some((t) => now - t < cuaSoMs)) BANG.delete(key);
    }
    if (BANG.size > 5000) BANG.clear();
  }
  if (ds.length >= toiDa) {
    BANG.set(k, ds);
    return true;
  }
  ds.push(now);
  BANG.set(k, ds);
  return false;
}

/* ── HƯỚNG DẪN MỞ RỘNG (tên miền riêng, Turnstile, KV rate limit) ──────────
   1. Tên miền công khai riêng (custom domain):
      · Đặt biến môi trường `ALLOWED_ORIGINS=https://nonla.vn,https://www.nonla.vn`
        để `cors()` và `nguonHopLe(origin)` cho phép mà không cần sửa regex `NGUON`.
        (Nếu handler vẫn kiểm tra `NGUON.test(origin)`, thay dần sang `nguonHopLe(origin)`
        và cập nhật hàm chọn endpoint ở client: `nhan-mon.js`, `docanh.js`, `tro-ly.js`,
        `kiemduyet.js`, `danhgia.js`).
   2. Cloudflare Turnstile tuỳ chọn (khi lưu lượng công khai tăng mạnh):
      · Thêm hàm bất đồng bộ `kiemTraTurnstile(req)` đọc token từ header
        `X-Turnstile-Token` (đã mở sẵn trong `Access-Control-Allow-Headers`) hoặc
        `req.body?.turnstileToken`, gửi tới `https://challenges.cloudflare.com/turnstile/v0/siteverify`
        với `process.env.TURNSTILE_SECRET`. Khi chưa đặt biến môi trường thì bỏ qua (no-op).
   3. Giới hạn tần suất bền vững (Cloudflare KV / Upstash Redis):
      · `quaTai()` dùng `Map` trong RAM theo từng isolate nên giữ nguyên kiểu đồng bộ.
        Để đếm xuyên isolate, thêm một helper bất đồng bộ riêng (ví dụ `quaTaiKV(env, req, ...)`)
        gọi sau `NGUON` / `nguonHopLe` và trước `goiModel()`, giữ `quaTai()` làm lớp dự phòng.
   ───────────────────────────────────────────────────────────────────────── */

async function mot(cfg, model, messages, henMs, maxTokens) {
  const keys = String(cfg?.key || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!cfg?.base || !keys.length || !model) {
    throw Object.assign(new Error("config"), { status: 503, noRetry: true });
  }
  const start = Math.floor(Math.random() * keys.length);
  let lastErr;
  for (let i = 0; i < keys.length; i++) {
    const k = keys[(start + i) % keys.length];
    const ctl = new AbortController();
    const hen = setTimeout(() => ctl.abort(), henMs);
    try {
      const r = await fetch(`${cfg.base}/chat/completions`, {
        method: "POST",
        signal: ctl.signal,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${k}` },
        body: JSON.stringify({ model, max_tokens: maxTokens, ...(cfg.extra || {}), messages }),
      });
      if (!r.ok) {
        let detail = "";
        try {
          const t = await r.text();
          const j = JSON.parse(t);
          detail = String(j?.error?.message || j?.[0]?.error?.message || t).slice(0, 160);
        } catch {}
        lastErr = Object.assign(new Error("model"), { status: r.status, detail });
        if ((r.status === 429 || r.status === 403 || r.status >= 500) && i + 1 < keys.length) continue;
        throw lastErr;
      }
      const j = await r.json();
      return j?.choices?.[0]?.message?.content || "";
    } catch (e) {
      lastErr = e;
      if ((e.name === "AbortError" || e.status == null || e.status === 429 || e.status === 403 || e.status >= 500) && i + 1 < keys.length) continue;
      throw e;
    } finally {
      clearTimeout(hen);
    }
  }
  throw lastErr || Object.assign(new Error("model"), { status: 502 });
}

/** Gọi model kiểu OpenAI, có hạn giờ và THỬ LẠI MỘT LẦN.
 *
 *  Cổng model có lúc treo: đo trên bản live, 5/5 lượt trả trong 5–11 giây,
 *  nhưng có lượt treo quá 50 giây rồi người dùng nhận "không trả lời". Nên lượt
 *  đầu chỉ chờ 22 giây; treo hoặc lỗi phía máy chủ (5xx / 429) thì thử lại một lần
 *  với model dự phòng (MODEL_DU_PHONG, mặc định chính model đó) trong phần thời
 *  gian còn lại dưới trần 60 giây của hàm. */
export async function goiModel(cfg, messages, { maxTokens = 700, henMs = 22_000 } = {}) {
  try {
    return await mot(cfg, cfg.model, messages, henMs, maxTokens);
  } catch (e) {
    const thuLai = !e.noRetry && (e.name === "AbortError" || e.status === 429 || (e.status >= 500) || e.status == null);
    if (!thuLai) throw e;
    const hen2 = Math.max(30_000, Math.min(henMs, 40_000));
    if (cfg.duPhong) return mot(cfg.duPhong, cfg.duPhong.model, messages, hen2, maxTokens);
    return mot(cfg, process.env.MODEL_DU_PHONG || cfg.model, messages, hen2, maxTokens);
  }
}
