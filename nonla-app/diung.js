/* ═══════════════════════════════════════════════════════════════
   diung.js — lọc món ăn theo chế độ ăn / dị ứng & thẻ chìa cho người bán (180°)

   LÕI THUẦN. Không đụng DOM, không gọi mạng — chạy được cả trong node lẫn trình duyệt.

   NGUYÊN TẮC AN TOÀN & TRUNG THỰC
   - Mọi đánh giá dựa trực tiếp trên `tags`, `spice`, `desc` của `data/dishes.json`.
   - Phân biệt rạch ròi 3 mức:
       · "safe"  : không thấy thành phần xung đột trong dữ liệu món
       · "ask"   : có tuỳ chọn / có thể bỏ được hoặc có nguy cơ lẫn ("May contain peanuts",
                   "Veg version exists", "Varies", "Ask about broth base", cay vừa, bột ngọt ở món làm tại chỗ)
       · "avoid" : món mặc định chứa thành phần cần tránh
   - Mặc định `filterDishesByDiet()` chỉ giữ mức "safe" để an toàn khi dị ứng;
     truyền `{ includeAsk: true }` nếu muốn hiện thêm các món có thể hỏi đổi.
   - Phần thẻ chìa 180° luôn có lời nhắc xác nhận lại với người bán khi dị ứng nặng.
   ═══════════════════════════════════════════════════════════════ */

const normTags = (dish) =>
  (Array.isArray(dish?.tags) ? dish.tags : []).map((t) => String(t).trim().toLowerCase());

const hasTag = (tags, ...needles) =>
  tags.some((t) => needles.some((n) => t === n || t.includes(n)));

const descText = (dish) => String(dish?.desc || "").toLowerCase();

const isNonFoodItem = (dish, tags) =>
  dish?.id === "khan-lanh" || hasTag(tags, "charged if opened");

const isSimpleBeverage = (dish, tags) => {
  const id = String(dish?.id || "");
  const d = descText(dish);
  if (isNonFoodItem(dish, tags)) return true;
  if (/^(ca-phe|tra-|nuoc-|sinh-to|bia-)/.test(id)) return true;
  if (hasTag(tags, "caffeine", "alcohol")) return true;
  return /\b(milk tea|smoothie|pressed juice|herbal infusion|iced tea|sugarcane juice|young coconut|coconut coffee|salt coffee|egg coffee)\b/i.test(d);
};

const isDrinkOrSweet = (dish, tags) => {
  const id = String(dish?.id || "");
  const d = descText(dish);
  if (isSimpleBeverage(dish, tags)) return true;
  if (/^(che\b|che-|kem-bo|xi-ma|banh-flan|banh-it-la-gai)/.test(id)) {
    return true;
  }
  if (/\b(sweet soup|crème caramel|ice cream)\b/i.test(d)) {
    return true;
  }
  return false;
};

/**
 * 6 hồ sơ kiêng / dị ứng chuẩn cho khách ăn đường phố Việt Nam.
 * Mỗi hồ sơ gắn nhãn tiếng Anh, tiêu đề chữ lớn tiếng Việt cho người bán,
 * câu nói lịch sự tiếng Việt + phiên âm, và hàm khớp trực tiếp lên món.
 */
export const DIET_PROFILES = Object.freeze([
  Object.freeze({
    id: "no-pork",
    label: "No pork",
    short: "No pork",
    headlineVi: "KHÔNG THỊT HEO",
    sentenceVi: "Tôi không ăn thịt heo và mỡ heo ạ.",
    ph: "toy khong an teet heh-oh vah muh heh-oh ah",
    note: "Excludes pork, pork offal, lard, and pork pâté; ask about shared broth.",
    assess(dish) {
      const tags = normTags(dish);
      const d = descText(dish);
      if (hasTag(tags, "pork")) {
        return { status: "avoid", reason: "Contains pork (tagged Pork)" };
      }
      // Xôi có cả topping gà/đậu xanh lẫn chà bông heo -> hỏi để bỏ chà bông.
      if (hasTag(tags, "varies", "ask about broth base", "vegetarian option")) {
        if (/\b(pork|lard|meat)\b/i.test(d) || hasTag(tags, "varies", "ask about broth base")) {
          return { status: "ask", reason: "May include pork toppings or broth — ask vendor" };
        }
      }
      if (/\b(pork|pig|bacon|ham|char siu|pâté|pate|blood sausage|lard)\b/i.test(d)) {
        return { status: "avoid", reason: "Description mentions pork or pork pâté" };
      }
      return { status: "safe", reason: "" };
    },
  }),

  Object.freeze({
    id: "vegetarian",
    label: "Vegetarian",
    short: "Vegetarian",
    headlineVi: "TÔI ĂN CHAY",
    sentenceVi: "Tôi ăn chay, không thịt, không cá, không nước mắm ạ.",
    ph: "toy an chai ah, khong teet, khong kah, khong nuhk mam ah",
    note: "No meat, poultry, fish, shellfish, fish sauce, or shrimp paste.",
    assess(dish) {
      const tags = normTags(dish);
      const d = descText(dish);

      const animalTags = [
        "pork", "beef", "chicken", "frog", "offal", "contains liver",
        "fish", "raw fish", "shrimp", "crab", "shellfish",
        "fish sauce", "shrimp paste", "anchovy sauce",
      ];
      const animalDescRe = /\b(pork|beef|chicken|frog|fish|prawn|shrimp|crab|squid|clam|clams|snail|snails|herring|anchovy|liver|pâté|pate|offal|blood sausage|meat|seafood|fish sauce|shrimp paste)\b/i;
      const hasAnimal = hasTag(tags, ...animalTags) || animalDescRe.test(d);

      if (hasTag(tags, "veg version exists", "vegetarian option")) {
        return {
          status: "ask",
          reason: hasAnimal
            ? "Standard dish contains meat, seafood, or fish sauce — ask for the vegetarian version"
            : "Vegetarian option or broth may be available — ask vendor",
        };
      }

      if (hasTag(tags, ...animalTags)) {
        return { status: "avoid", reason: "Contains meat, seafood, or fish/shrimp sauce" };
      }

      if (hasTag(tags, "varies", "ask about broth base")) {
        return { status: "ask", reason: "Broth or toppings vary — ask for a vegetarian base" };
      }

      if (hasTag(tags, "vegan", "vegetarian")) {
        return { status: "safe", reason: "" };
      }

      if (animalDescRe.test(d)) {
        return { status: "avoid", reason: "Description mentions meat, seafood, or fish sauce" };
      }

      if (isDrinkOrSweet(dish, tags)) {
        return { status: "safe", reason: "" };
      }

      return { status: "ask", reason: "Confirm no meat stock, lard, or fish sauce with the vendor" };
    },
  }),

  Object.freeze({
    id: "no-seafood",
    label: "No seafood / fish sauce",
    short: "No seafood",
    headlineVi: "KHÔNG HẢI SẢN · KHÔNG NƯỚC MẮM",
    sentenceVi: "Tôi bị dị ứng hải sản, tôm cua cá và nước mắm, mắm tôm ạ.",
    ph: "toy bee zee ung hai sahn, tom kwa kah vah nuhk mam, mam tom ah",
    note: "Excludes fish, shellfish, shrimp paste (mắm tôm), and fish sauce (nước mắm).",
    assess(dish) {
      const tags = normTags(dish);
      const d = descText(dish);
      const seafoodTags = [
        "fish", "raw fish", "shrimp", "crab", "shellfish",
        "fish sauce", "shrimp paste", "anchovy sauce",
      ];
      if (hasTag(tags, ...seafoodTags)) {
        return { status: "avoid", reason: "Contains fish, shellfish, or fish/shrimp sauce" };
      }
      if (/\b(fish|fish sauce|shrimp|prawn|prawns|crab|squid|clam|clams|snail|snails|herring|anchovy|seafood|shellfish|shrimp paste)\b/i.test(d)) {
        return { status: "avoid", reason: "Description mentions seafood or fish sauce" };
      }
      if (hasTag(tags, "varies", "ask about broth base")) {
        return { status: "ask", reason: "Broth or plates vary — ask for non-seafood base" };
      }
      if (hasTag(tags, "vegan", "vegetarian") || isDrinkOrSweet(dish, tags)) {
        return { status: "safe", reason: "" };
      }
      return { status: "ask", reason: "Ingredient list is not exhaustive — confirm no fish sauce or seafood with the vendor" };
    },
  }),

  Object.freeze({
    id: "no-peanut",
    label: "No peanuts",
    short: "Peanut allergy",
    headlineVi: "DỊ ỨNG ĐẬU PHỘNG (LẠC)",
    sentenceVi: "Tôi bị dị ứng nặng với đậu phộng (lạc) và dầu lạc ạ.",
    ph: "toy bee zee ung nang voy dow fong (lahk) vah zow lahk ah",
    note: "Severe allergy check: Vietnamese dishes frequently add crushed peanuts or peanut dip.",
    assess(dish) {
      const tags = normTags(dish);
      const d = descText(dish);
      if (tags.includes("peanuts")) {
        return { status: "avoid", reason: "Contains peanuts (tagged Peanuts)" };
      }
      if (/\bpeanuts?\b/i.test(d)) {
        return { status: "avoid", reason: "Description mentions peanuts" };
      }
      if (hasTag(tags, "may contain peanuts", "varies")) {
        return { status: "ask", reason: "May contain peanuts or peanut topping — confirm first" };
      }
      if (isSimpleBeverage(dish, tags)) {
        return { status: "safe", reason: "" };
      }
      return { status: "ask", reason: "May include peanut garnish or dipping sauce — confirm no peanuts with the vendor" };
    },
  }),

  Object.freeze({
    id: "no-msg",
    label: "No MSG",
    short: "No MSG",
    headlineVi: "KHÔNG BỘT NGỌT (MÌ CHÍNH)",
    sentenceVi: "Xin đừng cho bột ngọt (mì chính) vào món này ạ.",
    ph: "sin dung chaw bot ngot (mee chinh) vow mon nay ah",
    note: "Pre-simmered broths and stews usually already contain MSG; made-to-order dishes can often omit it.",
    assess(dish) {
      const tags = normTags(dish);
      const d = descText(dish);
      if (hasTag(tags, "msg", "contains msg")) {
        return { status: "avoid", reason: "Contains MSG" };
      }
      if (/\b(msg|monosodium glutamate|bột ngọt|mì chính)\b/i.test(d)) {
        return { status: "avoid", reason: "Description mentions MSG" };
      }
      if (isDrinkOrSweet(dish, tags)) {
        return { status: "safe", reason: "" };
      }
      // Nước dùng ninh sẵn thường đã nêm bột ngọt/hạt nêm từ đầu, khó tách riêng từng tô.
      const cleanDesc = d.replace(/\bsweet soups?\b/gi, "");
      if (/\b(broth|stock|simmered|stew|stewed|porridge|soup)\b/i.test(cleanDesc)) {
        return { status: "avoid", reason: "Pre-simmered broth or stew typically contains MSG" };
      }
      return { status: "ask", reason: "Savory street dish — ask vendor not to add MSG (bột ngọt / mì chính)" };
    },
  }),

  Object.freeze({
    id: "no-spicy",
    label: "No spicy",
    short: "Not spicy",
    headlineVi: "KHÔNG CAY",
    sentenceVi: "Tôi không ăn cay được, xin đừng bỏ ớt hay sa tế ạ.",
    ph: "toy khong an kai duhk, sin dung baw uht hai sah teh ah",
    note: "Avoids dishes cooked hot with chilli; medium dishes often serve chilli on the side.",
    assess(dish) {
      const tags = normTags(dish);
      const d = descText(dish);
      const spice = String(dish?.spice || "").trim().toLowerCase();

      if (spice === "hot" || hasTag(tags, "spicy", "hot")) {
        return { status: "avoid", reason: "Cooked hot/spicy by default" };
      }
      if (spice === "medium") {
        return { status: "ask", reason: "Medium spice — ask for no chilli or sauce on the side" };
      }
      if (spice !== "none" && /\b(fiercely hot|very spicy|a lot more chilli)\b/i.test(d)) {
        return { status: "avoid", reason: "Description indicates high chilli heat" };
      }
      return { status: "safe", reason: "" };
    },
  }),
]);

const PROFILE_BY_ID = new Map(DIET_PROFILES.map((p) => [p.id, p]));

function normalizeProfileIds(profileIds) {
  const raw = Array.isArray(profileIds)
    ? profileIds
    : (profileIds ? [profileIds] : []);
  const seen = new Set();
  const out = [];
  for (const item of raw) {
    const id = String(item ?? "").trim().toLowerCase();
    if (!id || !PROFILE_BY_ID.has(id) || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

/** Lấy định nghĩa hồ sơ kiêng / dị ứng theo mã (`"no-pork"`, `"vegetarian"`, ...). */
export function getDietProfile(id) {
  return PROFILE_BY_ID.get(String(id ?? "").trim().toLowerCase()) || null;
}

/**
 * Đánh giá một món ăn trước tập hồ sơ đang bật.
 * Thứ tự ưu tiên gộp nhiều hồ sơ: `avoid` > `ask` > `safe`.
 *
 * @param {object} dish
 * @param {string[]|string} activeProfileIds
 * @returns {{ status: "safe"|"ask"|"avoid", reasons: string[], blockedBy: string[], askBy: string[] }}
 */
export function assessDishDiet(dish, activeProfileIds = []) {
  const ids = normalizeProfileIds(activeProfileIds);
  if (!dish || typeof dish !== "object" || ids.length === 0) {
    return { status: "safe", reasons: [], blockedBy: [], askBy: [] };
  }

  let status = "safe";
  const reasons = [];
  const blockedBy = [];
  const askBy = [];

  for (const id of ids) {
    const profile = PROFILE_BY_ID.get(id);
    if (!profile) continue;
    const res = profile.assess(dish);
    if (res.status === "avoid") {
      status = "avoid";
      blockedBy.push(id);
      if (res.reason) reasons.push(`${profile.label}: ${res.reason}`);
    } else if (res.status === "ask") {
      if (status !== "avoid") status = "ask";
      askBy.push(id);
      if (res.reason) reasons.push(`${profile.label}: ${res.reason}`);
    }
  }

  return { status, reasons, blockedBy, askBy };
}

/**
 * Lọc danh sách món theo các hồ sơ ăn kiêng / dị ứng đang bật.
 *
 * @param {Array<object>} dishes
 * @param {string[]|string} activeProfileIds
 * @param {object} [options]
 * @param {boolean} [options.includeAsk=false]  true để giữ cả món mức "ask" (có thể hỏi đổi)
 * @returns {Array<object>}
 */
export function filterDishesByDiet(dishes, activeProfileIds = [], options = {}) {
  if (!Array.isArray(dishes)) return [];
  const ids = normalizeProfileIds(activeProfileIds);
  if (ids.length === 0) return [...dishes];

  const includeAsk = Boolean(options?.includeAsk);
  return dishes.filter((dish) => {
    if (!dish || typeof dish !== "object") return false;
    const { status } = assessDishDiet(dish, ids);
    if (status === "safe") return true;
    return includeAsk && status === "ask";
  });
}

/**
 * Tạo payload cho màn hình Thẻ Chìa Người Bán xoay 180° (bilingual Seller Show Card).
 *
 * @param {string[]|string} profileIds
 * @param {object} [options]
 * @param {boolean} [options.flip=true]  xoay 180° để đặt điện thoại giữa bàn cho người bán đọc
 * @param {object}  [options.dish=null]  món đang xem (tuỳ chọn, để kèm kết quả kiểm tra món)
 * @returns {object}
 */
export function buildAllergyCard(profileIds, options = {}) {
  const ids = normalizeProfileIds(profileIds);
  const flip = options?.flip !== false;
  const dish = options?.dish && typeof options.dish === "object" ? options.dish : null;
  const dishCheck = dish ? assessDishDiet(dish, ids) : null;

  if (ids.length === 0) {
    return {
      empty: true,
      flip,
      profiles: [],
      headlineEn: "No dietary filters selected",
      headlineVi: "",
      sentenceVi: "",
      ph: "",
      items: [],
      dishVi: dish?.vi || "",
      dishCheck,
      disclaimerEn: "Street stalls may share cooking surfaces or broths — always confirm before eating for severe allergies.",
      disclaimerVi: "Quán đường phố có thể dùng chung nồi nước dùng hoặc dụng cụ — vui lòng xác nhận lại nếu dị ứng nặng.",
    };
  }

  const profiles = ids.map((id) => {
    const p = PROFILE_BY_ID.get(id);
    return {
      id: p.id,
      label: p.label,
      short: p.short,
      headlineVi: p.headlineVi,
      sentenceVi: p.sentenceVi,
      ph: p.ph,
      note: p.note,
    };
  });

  return {
    empty: false,
    flip,
    profiles: ids,
    headlineEn: profiles.map((p) => p.label).join(" · "),
    headlineVi: profiles.map((p) => p.headlineVi).join(" · "),
    sentenceVi: profiles.map((p) => p.sentenceVi).join(" "),
    ph: profiles.map((p) => p.ph).join(" / "),
    items: profiles,
    dishVi: dish?.vi || "",
    dishCheck,
    disclaimerEn: "Street stalls may share cooking surfaces or broths — always confirm before eating for severe allergies.",
    disclaimerVi: "Quán đường phố có thể dùng chung nồi nước dùng hoặc dụng cụ — vui lòng xác nhận lại nếu dị ứng nặng.",
  };
}
