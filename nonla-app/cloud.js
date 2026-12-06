/* ═══════════════════════════════════════════════════════════════
   cloud.js — chỗ DUY NHẤT trong app biết tới HTTP của lớp cộng đồng

   Mọi màn hình gọi qua đây. Gom lại một chỗ vì khi Supabase đổi cách
   trả lỗi — nó đã đổi vài lần — ta sửa một file chứ không đi lùng
   trong ba màn hình.

   Ánh xạ snake_case của Postgres sang camelCase ngay tại biên: để tên
   cột rò rỉ vào giao diện thì mỗi lần đổi lược đồ lại phải sửa cả chỗ
   vẽ HTML.
   ═══════════════════════════════════════════════════════════════ */

import * as Auth from "./auth.js";

const cfg = () => Auth.config();
export const ready = () => !!(cfg().url && cfg().anon);

// tok: token ĐÃ làm mới (xem Auth.tokenHopLe); thiếu thì dùng token hiện có.
const headers = (extra = {}, tok) => {
  const { anon } = cfg();
  const t = tok ?? Auth.accessToken?.() ?? "";
  return { apikey: anon, Authorization: `Bearer ${t || anon}`, ...extra };
};

async function rest(path, { method = "GET", body, prefer } = {}) {
  if (!ready()) throw Object.assign(new Error("Community is not configured"), { code: "no-config" });
  const tok = await Auth.tokenHopLe();
  const res = await fetch(`${cfg().url}/rest/v1/${path}`, {
    method,
    headers: headers({
      "Content-Type": "application/json",
      ...(prefer ? { Prefer: prefer } : {}),
    }, tok),
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let j = null;
  try { j = text ? JSON.parse(text) : null; } catch { /* máy chủ trả không phải JSON */ }
  if (!res.ok) {
    throw Object.assign(new Error(j?.message || j?.error || `HTTP ${res.status}`), {
      status: res.status,
      code: j?.code || "",
    });
  }
  return j;
}

const toPost = (r) => ({
  id: r.id, author: r.author, zone: r.zone,
  placeId: r.place_id, dishId: r.dish_id,
  paidVnd: r.paid_vnd, stars: r.stars, worthReturn: r.worth_return,
  body: r.body, photoPath: r.photo_path, far: r.far,
  // Nhiều ảnh: photo_paths (theo thứ tự). Bài cũ chỉ có photo_path thì thành danh sách một ảnh.
  photoPaths: Array.isArray(r.photo_paths) && r.photo_paths.length ? r.photo_paths : (r.photo_path ? [r.photo_path] : []),
  layout: r.layout || "grid",
  lat: r.lat ?? null, lng: r.lng ?? null, category: r.category || "",
  recommend: r.recommend === true,
  createdAt: r.created_at,
  authorName: r.profiles?.name || "Traveller",
  authorCountry: r.profiles?.country || "",
  authorAvatar: r.profiles?.avatar_path || "",
  authorFrame: r.profiles?.frame || "none",
  // PostgREST trả phép đếm nhúng dạng [{count: n}]; không nhúng thì null —
  // null nghĩa là "máy chủ chưa có bình luận", KHÁC với 0.
  commentCount: Array.isArray(r.comments) ? (r.comments[0]?.count ?? 0) : null,
});

/* ── BÌNH LUẬN CÓ BẬT TRÊN MÁY CHỦ KHÔNG ─────────────────────────
   Bảng `comments` chỉ tồn tại sau khi chạy phần SQL mới trong
   supabase/schema.sql. Nhúng `comments(count)` vào truy vấn feed khi bảng
   chưa có thì PostgREST trả lỗi quan hệ — và CẢ FEED hỏng theo, không riêng
   phần bình luận. Nên thử một lần, lỗi thì nhớ lại và quay về truy vấn cũ. */
let coBinhLuan = null;                   // null = chưa biết, true/false = đã thử
export const commentsOn = () => coBinhLuan === true;
const loiThieuBang = (e) => /comments|relationship|schema cache|PGRST20/i.test(`${e?.message} ${e?.code}`);

/* Ảnh đại diện và khung nằm ở hai cột mới của `profiles` (supabase/profile.sql).
   Chưa chạy SQL đó thì PostgREST trả lỗi 42703 — lúc ấy quay về bộ cột cũ, để
   feed vẫn hiện bài như trước. Giống cách xử lý bảng bình luận bên dưới. */
let coAnh = null;                        // null = chưa biết, false = cột chưa có
const cotHoSo = () => (coAnh === false ? "name,country" : "name,country,avatar_path,frame");

export async function listPosts({ zone, placeId, limit = 20, before } = {}) {
  const q = new URLSearchParams();
  q.set("order", "created_at.desc");
  q.set("limit", String(limit));
  if (zone)    q.set("zone", `eq.${zone}`);
  if (placeId) q.set("place_id", `eq.${placeId}`);
  if (before)  q.set("created_at", `lt.${before}`);
  for (;;) {
    const kemBinhLuan = coBinhLuan !== false;
    q.set("select", `*,profiles(${cotHoSo()})${kemBinhLuan ? ",comments(count)" : ""}`);
    try {
      const rows = (await rest(`posts?${q}`) || []).map(toPost);
      if (kemBinhLuan) coBinhLuan = true;
      return rows;
    } catch (e) {
      if (coAnh !== false && e?.code === "42703") { coAnh = false; continue; }
      if (kemBinhLuan && loiThieuBang(e)) { coBinhLuan = false; continue; }
      throw e;
    }
  }
}

/* ── hồ sơ, ảnh đại diện, bài của tôi ─────────────────────────── */

/** Đường dẫn công khai của ảnh đại diện trong kho `avatars` (kho công khai để đọc). */
export const avatarUrl = (path) =>
  path ? `${cfg().url}/storage/v1/object/public/avatars/${path}` : "";

/* Lỗi tải tệp lên Storage: kèm lý do máy chủ nói (dung lượng, định dạng, quyền…)
   thay vì chỉ mã số — để biết đúng chỗ cần chỉnh trong bảng điều khiển. */
async function loiTaiLen(res, nhan) {
  const text = await res.text().catch(() => "");
  let why = "";
  try { const j = JSON.parse(text); why = j.message || j.error || ""; } catch { why = text.slice(0, 160); }
  return Object.assign(new Error(`${nhan} (${res.status})${why ? ": " + why : ""}`), { status: res.status });
}

/** Tải ảnh đại diện lên thư mục của chính người dùng; trả về đường dẫn trong kho.
    Tên tệp có thời gian nên không cần ghi đè (không dùng upsert: xem uploadPhoto). */
export async function uploadAvatar(blob, userId) {
  if (!ready()) throw new Error("Community is not configured");
  const path = `${userId}/${Date.now()}.jpg`;
  const tok = await Auth.tokenHopLe();
  const res = await fetch(`${cfg().url}/storage/v1/object/avatars/${path}`, {
    method: "POST",
    headers: headers({ "Content-Type": "image/jpeg" }, tok),
    body: blob,
  });
  if (!res.ok) throw await loiTaiLen(res, "Avatar upload failed");
  return path;
}

/** Hồ sơ của một người (tên, quốc gia, ảnh, khung). Trả null nếu không có. */
export async function getProfile(userId) {
  const rows = await rest(`profiles?id=eq.${encodeURIComponent(userId)}&select=${cotHoSo()}`);
  const r = (rows || [])[0];
  if (!r) return null;
  return { name: r.name || "", country: r.country || "", avatarPath: r.avatar_path || "", frame: r.frame || "none" };
}

/** Cập nhật hồ sơ của chính mình. Chỉ các cột đã được cấp quyền trong profile.sql. */
export const updateMyProfile = (fields) => {
  const body = {};
  if (fields.name != null) body.name = fields.name;
  if (fields.country !== undefined) body.country = fields.country;
  if (fields.avatarPath !== undefined) body.avatar_path = fields.avatarPath;
  if (fields.frame !== undefined) body.frame = fields.frame;
  return rest(`profiles?id=eq.${encodeURIComponent(Auth.user()?.id)}`, {
    method: "PATCH", body, prefer: "return=minimal",
  }).then(() => undefined);
};

/** Bài do chính người dùng đăng, mới nhất trước. */
export async function listMyPosts(userId, { limit = 50 } = {}) {
  const q = new URLSearchParams({ author: `eq.${userId}`, order: "created_at.desc", limit: String(limit) });
  q.set("select", `*,profiles(${cotHoSo()})`);
  return (await rest(`posts?${q}`) || []).map(toPost);
}

const toComment = (r) => ({
  id: r.id, postId: r.post_id, author: r.author, body: r.body,
  createdAt: r.created_at,
  authorName: r.profiles?.name || "Traveller",
  authorCountry: r.profiles?.country || "",
  mine: !!Auth.user()?.id && r.author === Auth.user()?.id,
});

/** Bình luận của một bài, cũ nhất trước — đọc như một cuộc trò chuyện. */
export async function listComments(postId, { limit = 100 } = {}) {
  try {
    const rows = await rest(`comments?select=*,profiles(name,country)&post_id=eq.${encodeURIComponent(postId)}`
      + `&order=created_at.asc&limit=${limit}`);
    coBinhLuan = true;
    return (rows || []).map(toComment);
  } catch (e) {
    if (loiThieuBang(e)) { coBinhLuan = false; throw Object.assign(new Error("Comments are not switched on on the server yet"), { code: "no-comments" }); }
    throw e;
  }
}

export async function createComment(postId, body) {
  const rows = await rest("comments", {
    method: "POST",
    prefer: "return=representation",
    body: [{ post_id: postId, author: Auth.user()?.id, body: String(body).trim().slice(0, 500) }],
  });
  return toComment(rows[0]);
}

export const deleteComment = (id) =>
  rest(`comments?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" }).then(() => undefined);

export const reportComment = (commentId, reason) =>
  rest("comment_reports", { method: "POST", body: [{ comment_id: commentId, reporter: Auth.user()?.id, reason }] })
    .then(() => undefined);

export async function createPost(draft, { photoPath = null, photoPaths = null, layout = null, photoHash = null, far = false, review = null } = {}) {
  const rows = await rest("posts", {
    method: "POST",
    prefer: "return=representation",
    body: [{
      author: Auth.user()?.id,
      zone: draft.zone, place_id: draft.placeId || null, dish_id: draft.dishId,
      paid_vnd: draft.paidVnd, stars: draft.stars, worth_return: draft.worthReturn,
      body: draft.body || null,
      // Cờ gợi ý chỉ gửi khi bật, để máy chủ chưa có cột này vẫn nhận bài thường.
      ...(draft.recommend === true ? { recommend: true } : {}),
      // Lý do kiểm duyệt (chỉ gửi khi có): người duyệt lọc theo cột này sau khi bài đã lên.
      ...(review ? { review } : {}),
      // Chỉ gửi khi có nhiều ảnh, để máy chủ chưa chạy posts-many.sql vẫn nhận bài một ảnh.
      ...(photoPaths && photoPaths.length > 1 ? { photo_paths: photoPaths, layout: layout || "grid" } : {}),
      photo_path: photoPath, photo_hash: photoHash, far,
      /* Ba cột bản đồ chỉ gửi khi CÓ giá trị: một máy chủ chưa chạy phần SQL
         "bản đồ ảnh" vẫn nhận được bài thường, thay vì từ chối cả bài vì một
         cột nó chưa biết. */
      ...(draft.category ? { category: draft.category } : {}),
      ...(draft.lat != null && draft.lng != null ? { lat: draft.lat, lng: draft.lng } : {}),
    }],
  });
  return toPost(rows[0]);
}

/**
 * Các bài có ảnh để vẽ lên bản đồ ảnh. Chỉ lấy cột cần cho ghim — không kéo cả
 * bài về chỉ để vẽ một hình tròn nhỏ. `category` lọc phía máy chủ.
 * Máy chủ chưa có cột bản đồ thì thử lại không có chúng: ghim rơi về toạ độ quán.
 */
export async function listPhotoPins({ zone, category, limit = 300 } = {}) {
  const q = new URLSearchParams();
  q.set("photo_path", "not.is.null");
  q.set("order", "created_at.desc");
  q.set("limit", String(limit));
  if (zone) q.set("zone", `eq.${zone}`);
  const cot = "id,zone,place_id,dish_id,paid_vnd,stars,body,photo_path,created_at,profiles(name,country)";
  try {
    if (category) q.set("category", `eq.${category}`);
    q.set("select", `${cot},lat,lng,category`);
    return (await rest(`posts?${q}`) || []).map(toPost);
  } catch (e) {
    if (!/lat|lng|category|PGRST/i.test(`${e?.message} ${e?.code}`)) throw e;
    q.delete("category");
    q.set("select", cot);
    return (await rest(`posts?${q}`) || []).map(toPost);
  }
}

/** Trả về path trong bucket, không phải URL — URL sinh lúc vẽ. */
export async function uploadPhoto(blob, userId, name) {
  if (!ready()) throw new Error("Community is not configured");
  const path = `${userId}/${name}.jpg`;
  const tok = await Auth.tokenHopLe();
  const res = await fetch(`${cfg().url}/storage/v1/object/posts/${path}`, {
    method: "POST",
    // KHÔNG dùng x-upsert: upsert cần quyền UPDATE trên storage.objects, mà
    // schema chỉ cấp INSERT. Lần đăng trước đã tải ảnh lên rồi thất bại ở bước
    // tạo bài, nên lần thử lại báo lỗi 4xx ở đây và bài không bao giờ đăng được.
    // Tên tệp là băm nội dung, nên 409 (đã có) nghĩa là đúng ảnh này: coi như xong.
    headers: headers({ "Content-Type": "image/jpeg" }, tok),
    body: blob,
  });
  if (res.status === 409) return path;
  if (!res.ok) {
    // Storage có khi trả 400 "The resource already exists" thay vì 409 khi tệp đã có
    // (lần đăng trước tải ảnh lên rồi mới thất bại ở bước tạo bài). Tên tệp là băm
    // nội dung nên đó đúng ảnh này: coi như xong.
    const err = await loiTaiLen(res, "Upload failed");
    if (/already exists|duplicate/i.test(err.message)) return path;
    throw err;
  }
  return path;
}

/* ── Quán do người dùng thêm (supabase/places.sql) ─────────────
   Bảng chưa chạy thì mọi hàm ở đây ném lỗi — app.js bắt và giữ quán trên máy. */
const toPlace = (r) => ({
  id: `user-${r.id}`, name: r.name, kind: r.kind, at: [r.lat, r.lng],
  zone: r.zone, nguon: "user", fair: null, status: r.status,
  luc: Date.parse(r.created_at) || 0,
});

export async function listPlaces({ zone, limit = 100 } = {}) {
  const q = new URLSearchParams({ order: "created_at.desc", limit: String(limit), status: "eq.visible" });
  if (zone) q.set("zone", `eq.${zone}`);
  return (await rest(`user_places?${q}`) || []).map(toPlace);
}

export async function createPlace(q) {
  const rows = await rest("user_places", {
    method: "POST",
    prefer: "return=representation",
    body: [{ author: Auth.user()?.id, zone: q.zone, name: q.name, kind: q.kind, lat: q.at[0], lng: q.at[1] }],
  });
  return toPlace(rows[0]);
}

export const reportPlace = (placeId, reason) =>
  rest("place_reports", {
    method: "POST",
    body: [{ place_id: String(placeId).replace(/^user-/, ""), reporter: Auth.user()?.id, reason }],
  }).then(() => undefined);

export const photoUrl = (path) =>
  path ? `${cfg().url}/storage/v1/object/public/posts/${path}` : "";

export const report = (postId, reason) =>
  rest("reports", { method: "POST", body: [{ post_id: postId, reporter: Auth.user()?.id, reason }] })
    .then(() => undefined);

export const deletePost = (id) =>
  rest(`posts?id=eq.${id}`, { method: "DELETE" }).then(() => undefined);

/**
 * Bảo đảm có một dòng trong `profiles` trước khi đăng bài đầu tiên.
 * `posts.author` tham chiếu `profiles`, nên thiếu dòng này thì insert bài
 * hỏng với một thông báo khoá ngoại mà người dùng không hiểu nổi.
 */
export const ensureProfile = (name, country = null) =>
  rest("profiles", {
    method: "POST",
    prefer: "resolution=merge-duplicates",
    body: [{ id: Auth.user()?.id, name, country }],
  }).then(() => undefined);

/* ── lịch sử hoạt động ────────────────────────────────────────
   Bảng RIÊNG TƯ: policy activity_own_* chỉ cho chủ nhân đọc và ghi. Nên
   ở đây không có tham số "của ai" — máy chủ tự lấy từ token, và một máy
   khách bị sửa cũng không đọc được lịch sử của người khác.

   VÌ SAO GỬI THEO LÔ VÀ CÓ client_id
   Người quét mười món trong một bữa sinh mười bản ghi trong vài giây.
   Gửi từng bản là mười request qua mạng 3G ở vỉa hè. Gửi theo lô thì chỉ
   còn một — nhưng lô có thể rớt giữa chừng và bị thử lại, nên mỗi bản
   mang theo `client_id` là id tự tăng bên máy khách; unique(owner,
   client_id) trong lược đồ biến mọi lần gửi lại thành vô hại.

   Prefer: resolution=ignore-duplicates chính là chỗ khoá đó phát huy —
   bản đã có thì bỏ qua lặng lẽ, không báo lỗi, không tạo bản sao. */
export const pushActivity = (rows) => rest("activity", {
  method: "POST",
  prefer: "resolution=ignore-duplicates,return=minimal",
  body: rows.map((r) => {
    // Tách ba trường có cột riêng; phần còn lại vào payload. Giữ nguyên
    // `sync` bên máy khách thì máy chủ nhận về một cờ nói về máy khác —
    // vô nghĩa với nó và gây nhầm khi đọc lại.
    const { rid, ts, kind, zone, sync, ...rest_ } = r;
    const cid = Number.isFinite(Number(rid)) ? Math.trunc(Number(rid)) : Math.trunc(Number(ts) || Date.now());
    return {
      /* Khoá BẢN GHI, không phải mã món. Trước bản 2 của history.js hai
         thứ đó là một, nên mọi lượt quét cùng một món gửi lên cùng một
         client_id — và `resolution=ignore-duplicates` lặng lẽ vứt bản
         thứ hai đi. Bản ghi thứ hai của cùng một món chưa bao giờ tới
         được máy chủ. */
      client_id: cid,
      kind,
      ts: new Date(ts).toISOString(),
      zone: zone || null,
      payload: rest_,
    };
  }),
});

/** Lịch sử trên máy chủ, mới nhất trước. Dùng khi đăng nhập trên máy mới. */
export const pullActivity = ({ limit = 500, since = null } = {}) =>
  rest(`activity?select=client_id,kind,ts,zone,payload&order=ts.desc&limit=${limit}`
    + (since ? `&ts=gt.${encodeURIComponent(new Date(since).toISOString())}` : ""))
    .then((rows) => (rows || []).map((r) => ({
      ...(r.payload || {}),
      clientId: String(r.client_id),
      id: r.payload?.id ?? r.payload?.dish ?? String(r.client_id),
      kind: r.kind,
      ts: new Date(r.ts).getTime(),
      zone: r.zone || "",
      sync: 1,
    })));

/** Xoá toàn bộ lịch sử của chính mình trên máy chủ. Dùng ở màn Dữ liệu:
 *  "xoá dữ liệu" mà chỉ xoá bản trên máy là nói dối người dùng. */
export const wipeActivity = () => rest("activity?client_id=gte.0", { method: "DELETE" });

/* ── giá quan sát được ────────────────────────────────────────
   Cùng khuôn với activity ở trên: gửi theo lô, mỗi dòng mang client_id,
   unique(owner, client_id) biến mọi lần gửi lại thành vô hại.

   KHÁC MỘT ĐIỂM QUAN TRỌNG: activity đẩy phần dư vào `payload`, ở đây thì
   KHÔNG. Bảng chỉ có đúng sáu cột dữ liệu và mọi thứ ngoài chúng ở lại
   trên máy — `placeName` người khảo sát tự gõ và `note` không đi đâu cả.
   Đó là lời hứa ở màn xin phép, và chỗ này là nơi nó được giữ. Thêm một
   trường vào đây là phá lời hứa đó, không phải một thay đổi kỹ thuật. */
export const pushPrices = (rows) => rest("price_observations", {
  method: "POST",
  prefer: "resolution=ignore-duplicates,return=minimal",
  body: rows.map((r) => ({
    client_id: r.id,
    zone: r.zone,
    dish_id: r.dishId,
    price: r.price,
    place_id: r.placeId || "",
    src: r.src === "scan" ? "scan" : "hand",
    observed_at: new Date(r.ts).toISOString(),
  })),
});

/**
 * Dải giá đã gộp của một vùng. Đọc được KHÔNG CẦN đăng nhập: view
 * price_ranges cấp quyền cho anon và chỉ trả về ô có từ 5 quan sát trở
 * lên, nên nó không lộ ai đã ghi gì.
 */
export const pullRanges = (zone) =>
  rest(`price_ranges?select=zone,dish_id,p25,p50,p75,p95,n,updated_at`
    + (zone ? `&zone=eq.${encodeURIComponent(zone)}` : ""))
    .then((rows) => (rows || []).map((r) => ({
      zone: r.zone, dishId: r.dish_id,
      p25: r.p25, p50: r.p50, p75: r.p75, p95: r.p95,
      n: r.n, updatedAt: r.updated_at,
    })));

/** Chỉ số giá theo tháng, cho trang công bố. Cũng mở cho anon. */
export const pullIndex = ({ zone = null, dishId = null } = {}) =>
  rest(`price_index_monthly?select=month,zone,dish_id,p50,n&order=month.asc`
    + (zone ? `&zone=eq.${encodeURIComponent(zone)}` : "")
    + (dishId ? `&dish_id=eq.${encodeURIComponent(dishId)}` : ""))
    .then((rows) => (rows || []).map((r) => ({
      month: r.month, zone: r.zone, dishId: r.dish_id, p50: r.p50, n: r.n,
    })));

/** Xoá mọi quan sát giá của chính mình trên máy chủ. Đối trọng của
 *  pushPrices: rút lại quyền mà không xoá được thứ đã gửi là nói dối. */
export const wipePrices = () => rest("price_observations?client_id=gte.0", { method: "DELETE" });

/* ── bảng khai điều kiện giá (hochieu.js) ─────────────────────
   Ba đường, và ranh giới quyền của chúng khác hẳn nhau:

     pullMenu        — ĐỌC CÔNG KHAI, không cần đăng nhập. Đó chính là mục
                       đích: khách ở quầy phải xem được mà không phải tạo
                       tài khoản.
     coSoCuaToi      — quán nào tôi được sửa. Bảng menu_owners KHÔNG có
                       policy insert: quyền sở hữu chỉ cấp qua một đường có
                       xác minh ngoài ứng dụng, không phải bằng một lượt gọi
                       API. Nên đây chỉ là một phép ĐỌC.
     luuMonKhai      — ghi, và RLS phía máy chủ tự chặn nếu không phải chủ.
                       Không kiểm quyền ở máy khách rồi coi thế là xong:
                       kiểm ở máy khách chỉ để giao diện bớt hiện nút vô ích.

   Trả về camelCase ngay tại biên, đúng khuôn toPost() phía trên. */

const toMon = (r) => ({
  placeId: r.place_id, dishId: r.dish_id,
  price: r.price, unit: r.unit,
  portionG: r.portion_g,
  surchargePct: Number(r.surcharge_pct) || 0,
  serviceIncluded: !!r.service_included,
  note: r.note || "",
  updatedAt: r.updated_at,
});

/** Thực đơn quán tự khai. Đọc được khi CHƯA đăng nhập. */
export const pullMenu = (placeId) =>
  rest("menu_items?select=place_id,dish_id,price,unit,portion_g,surcharge_pct,"
    + `service_included,note,updated_at&place_id=eq.${encodeURIComponent(placeId)}`)
    .then((rows) => (rows || []).map(toMon));

/** Những quán tôi được phép sửa thực đơn. Chỉ ĐỌC — xem chú thích trên. */
export const coSoCuaToi = () =>
  rest("menu_owners?select=place_id,granted_at")
    .then((rows) => (rows || []).map((r) => ({ placeId: r.place_id, from: r.granted_at })));

/** Ghi một dòng khai. Một quán một món một dòng, nên đây là upsert. */
export const luuMonKhai = (placeId, m) =>
  rest("menu_items?on_conflict=place_id,dish_id", {
    method: "POST",
    prefer: "resolution=merge-duplicates,return=minimal",
    body: [{
      place_id: placeId,
      dish_id: m.dishId,
      price: m.unit === "market_price" ? null : Math.round(m.price) || null,
      unit: m.unit,
      portion_g: m.portionG > 0 ? Math.round(m.portionG) : null,
      surcharge_pct: Number(m.surchargePct) || 0,
      service_included: !!m.serviceIncluded,
      note: String(m.note || "").slice(0, 200),
      updated_at: new Date().toISOString(),
    }],
  });

export const xoaMonKhai = (placeId, dishId) =>
  rest(`menu_items?place_id=eq.${encodeURIComponent(placeId)}`
    + `&dish_id=eq.${encodeURIComponent(dishId)}`, { method: "DELETE" });

/**
 * Giá ĐO ĐƯỢC tại chính quán đó, từ view place_price_measured.
 * View chỉ trả ô có từ 3 quan sát trở lên, nên nó không lộ ai ghi gì.
 * Đây là vế thứ hai của phép đối chiếu — KHÔNG phải dải giá của khu.
 */
export const pullDoTaiQuan = (placeId) =>
  rest("place_price_measured?select=zone,place_id,dish_id,p50,n,updated_at"
    + `&place_id=eq.${encodeURIComponent(placeId)}`)
    .then((rows) => (rows || []).map((r) => ({
      zone: r.zone, placeId: r.place_id, dishId: r.dish_id,
      p50: r.p50, n: r.n, updatedAt: r.updated_at,
    })));
