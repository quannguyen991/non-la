/* ═══════════════════════════════════════════════════════════════
   social.js — thích, theo dõi và đăng lại, lưu trên máy

   Mọi trạng thái nằm trong localStorage của chính người dùng: đây là bản
   chạy được khi chưa có máy chủ công khai. Khi máy chủ bật, cùng khoá này
   sẽ được thay bằng bảng post_likes / comment_likes / follows trong
   supabase/social.sql (bản nháp, CHƯA chạy trên dự án nào).

   Số lượt thích = lượt có sẵn trong bài (p.likes, dành cho bài mẫu) +
   1 nếu chính người dùng đã thích. Không có gì ở đây là điểm của Nón Lá.
   ═══════════════════════════════════════════════════════════════ */

const KEY = {
  likes: "nl.social.likes",
  clike: "nl.social.commentLikes",
  follow: "nl.social.follows",
  friends: "nl.social.friends",
  shared: "nl.social.sharedPlaces",
  code: "nl.social.myCode",
  react: "nl.social.reactions",
};

function read(k) {
  try { return JSON.parse(localStorage.getItem(k) || "{}") || {}; } catch { return {}; }
}
function readArr(k) {
  try { const v = JSON.parse(localStorage.getItem(k) || "null"); return Array.isArray(v) ? v : null; } catch { return null; }
}
function write(k, v) {
  try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; /* riêng tư / đầy */ }
}
const toggle = (k, id) => {
  const m = read(k), key = String(id);
  if (m[key]) delete m[key]; else m[key] = 1;
  write(k, m);
  return !!m[key];
};

export const daThich = (postId) => !!read(KEY.likes)[String(postId)];
export const soThich = (p) => (Number(p.likes) || 0) + (daThich(p.id) ? 1 : 0);
export const thichBai = (postId) => {
  const on = toggle(KEY.likes, postId);
  const r = read(KEY.react);
  if (!on && r[String(postId)]) { delete r[String(postId)]; write(KEY.react, r); }
  return on;
};

export const REACTIONS = [
  ["❤️", "Like"],
  ["🔥", "Fire"],
  ["😋", "Yum"],
  ["😍", "Love"],
  ["👍", "Helpful"],
];
export const getReaction = (postId) => read(KEY.react)[String(postId)] || (daThich(postId) ? "❤️" : "");
export function setReaction(postId, emoji) {
  const k = String(postId);
  const r = read(KEY.react);
  const l = read(KEY.likes);
  if (!emoji || r[k] === emoji) {
    delete r[k];
    delete l[k];
  } else {
    r[k] = emoji;
    l[k] = 1;
  }
  write(KEY.react, r);
  write(KEY.likes, l);
  return r[k] || "";
}

export const daThichBinhLuan = (commentId) => !!read(KEY.clike)[String(commentId)];
export const soThichBinhLuan = (c) => (Number(c.likes) || 0) + (daThichBinhLuan(c.id) ? 1 : 0);
export const thichBinhLuan = (commentId) => toggle(KEY.clike, commentId);

export const dangTheoDoi = (name) => !!read(KEY.follow)[String(name).trim()];
export const theoDoi = (name) => toggle(KEY.follow, String(name).trim());

/** Bình luận được nhiều lượt thích đẩy lên trên; hoà thì cái cũ hơn đứng trước. */
export function dayBinhLuanLen(list) {
  return [...list].sort((a, b) =>
    (soThichBinhLuan(b) - soThichBinhLuan(a)) ||
    (Date.parse(a.createdAt) || 0) - (Date.parse(b.createdAt) || 0));
}

/** Bài của người đã theo dõi đứng trước; giữ nguyên thứ tự thời gian trong mỗi nhóm. */
export function uuTienTheoDoi(posts) {
  const theo = read(KEY.follow);
  return [...posts].sort((a, b) => {
    const x = theo[String(a.authorName || "").trim()] ? 0 : 1;
    const y = theo[String(b.authorName || "").trim()] ? 0 : 1;
    return x - y;
  });
}

/* ── Bạn bè & Địa điểm chia sẻ (lưu trên máy) ─────────────────── */
const STARTER_FRIENDS = [
  { id: "fr-minhanh", name: "Minh Anh", city: "Đà Nẵng", code: "NL-DN26", sample: true },
  { id: "fr-tuankiet", name: "Tuấn Kiệt", city: "Hà Nội", code: "NL-HN88", sample: true },
  { id: "fr-hana", name: "Hana", city: "Hội An", code: "NL-HA42", sample: true },
];

const STARTER_SHARED = [
  {
    id: "sh-sample-1", friendId: "fr-minhanh", by: "Minh Anh", zone: "danang-han",
    placeId: "gmaps-ChIJ2y5L4dQNQjERxeSLc68fbrw", name: "Ngũ Hành Sơn",
    street: "81 Huyền Trân Công Chúa, Ngũ Hành Sơn, Đà Nẵng", rating: 4.4,
    photo: "assets/sights/dt-ngu-hanh-son.jpg",
    note: "Đi sớm 7h sáng mát, leo bậc đá ngắm biển và chùa động rất chill.",
    createdAt: new Date(Date.now() - 3 * 3600e3).toISOString(), sample: true,
  },
  {
    id: "sh-sample-2", friendId: "fr-hana", by: "Hana", zone: "hoian-oldtown",
    placeId: "", name: "Chùa Cầu · Hội An",
    street: "Phố cổ Hội An, Quảng Nam", rating: 4.7,
    photo: "assets/sights/chua-cau.jpg",
    note: "Hoàng hôn 17h30 đèn lồng bật sáng dọc sông Hoài cực đẹp.",
    createdAt: new Date(Date.now() - 8 * 3600e3).toISOString(), sample: true,
  },
  {
    id: "sh-sample-3", friendId: "fr-tuankiet", by: "Tuấn Kiệt", zone: "hanoi-hoankiem",
    placeId: "", name: "Cà phê Phố Cổ · Hồ Hoàn Kiếm",
    street: "11 Hàng Gai, Hoàn Kiếm, Hà Nội", rating: 4.6,
    photo: "assets/dishes/ca-phe-trung.jpg",
    note: "Lên tầng thượng uống cà phê trứng nhìn thẳng ra hồ Hoàn Kiếm.",
    createdAt: new Date(Date.now() - 22 * 3600e3).toISOString(), sample: true,
  },
];

export function myInviteCode() {
  try {
    let c = localStorage.getItem(KEY.code);
    if (!c) {
      c = `NL-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      localStorage.setItem(KEY.code, c);
    }
    return c;
  } catch { return "NL-2026"; }
}

export function listFriends() {
  const saved = readArr(KEY.friends);
  return saved !== null ? saved : STARTER_FRIENDS;
}

export function addFriend({ name = "", code = "", city = "" } = {}) {
  const nm = String(name || "").trim().slice(0, 40) || String(code || "").trim().slice(0, 20);
  if (!nm) return null;
  const list = [...listFriends()];
  const cd = String(code || "").trim().toUpperCase().slice(0, 16) || `NL-${nm.slice(0, 3).toUpperCase()}`;
  const existing = list.find((f) => f.code === cd || f.name.toLowerCase() === nm.toLowerCase());
  if (existing) return existing;
  const item = { id: `fr-${Date.now().toString(36)}`, name: nm, city: String(city || "").trim().slice(0, 40), code: cd, sample: false };
  list.unshift(item);
  write(KEY.friends, list);
  return item;
}

export function removeFriend(id) {
  const list = listFriends().filter((f) => f.id !== id);
  write(KEY.friends, list);
  return list;
}

export function listSharedPlaces(friendId = "all") {
  const saved = readArr(KEY.shared);
  const all = saved !== null ? saved : STARTER_SHARED;
  if (!friendId || friendId === "all") return all;
  if (friendId === "me") return all.filter((x) => x.byMe);
  return all.filter((x) => x.friendId === friendId || x.by === friendId);
}

export function sharePlace({ placeId = "", name = "", zone = "", street = "", photo = "", rating = null, note = "", by = "You", friendId = "me", byMe = true } = {}) {
  const nm = String(name || "").trim();
  if (!nm) return null;
  const list = [...listSharedPlaces("all")];
  const item = {
    id: `sh-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    placeId: String(placeId || ""),
    name: nm,
    zone: String(zone || ""),
    street: String(street || ""),
    photo: String(photo || ""),
    rating: Number(rating) > 0 ? Number(rating) : null,
    note: String(note || "").trim().slice(0, 220),
    by: String(by || "You").trim().slice(0, 40),
    friendId: String(friendId || "me"),
    byMe: !!byMe,
    createdAt: new Date().toISOString(),
    sample: false,
  };
  list.unshift(item);
  write(KEY.shared, list.slice(0, 120));
  return item;
}

export function removeSharedPlace(id) {
  const list = listSharedPlaces("all").filter((x) => x.id !== id);
  write(KEY.shared, list);
  return list;
}
