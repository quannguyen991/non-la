/* Kiểm thử tiente.js, diung.js và các tài nguyên tính năng mới — chạy: node test-features.mjs */
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import {
  CURRENCY_LIST,
  FX_META,
  LANG_CURRENCY,
  convertFromVnd,
  defaultCurrencyForLang,
  formatForeign,
  getCurrency,
} from "./tiente.js";
import {
  DIET_PROFILES,
  assessDishDiet,
  buildAllergyCard,
  filterDishesByDiet,
  getDietProfile,
} from "./diung.js";
import * as showcard from "./showcard.js";
import {
  CHECKLIST_KEY,
  PREFLIGHT_ITEMS,
  checkPassportValidity,
  loadChecklist,
  saveChecklist,
  toggleChecklistItem,
} from "./truockhibay.js";
import {
  EMERGENCY_NUMBERS,
  EMERGENCY_PHRASES,
  emergencyForZone,
} from "./khancap.js";
import {
  LOOKALIKE_PAIRS,
  detectLookalikeNotes,
  inspectBillExtras,
} from "./hoadon-phu.js";

const dishesData = JSON.parse(readFileSync("./data/dishes.json", "utf8"));
const pricesData = JSON.parse(readFileSync("./data/prices.json", "utf8"));
const faresData = JSON.parse(readFileSync("./data/fares.json", "utf8"));
const emergencyData = JSON.parse(readFileSync("./data/emergency.json", "utf8"));
const dishes = dishesData.dishes;
const byId = new Map(dishes.map((d) => [d.id, d]));

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`  ok   ${name}`);
}

console.log("\n── tiente.js ───────────────────────────────");

check("FX_META honestly marks rates as non-live reference estimates with asOf date", () => {
  assert.equal(FX_META.base, "VND");
  assert.equal(FX_META.isEstimate, true);
  assert.equal(FX_META.isLive, false);
  assert.equal(FX_META.asOf, pricesData._fx.asOf);
  assert.match(FX_META.note, /not live/i);
  assert.match(FX_META.noteVi, /tham khảo/i);
  assert.throws(() => { FX_META.isLive = true; }, TypeError);
});

check("CURRENCY_LIST covers all 10 app languages plus AUD and GBP", () => {
  const codes = CURRENCY_LIST.map((c) => c.code);
  for (const req of ["USD", "VND", "KRW", "CNY", "JPY", "RUB", "EUR", "THB", "MYR", "AUD", "GBP"]) {
    assert.ok(codes.includes(req), `Missing currency ${req}`);
  }
  const usd = getCurrency("usd");
  assert.equal(usd.rate, pricesData._fx.rate);
  assert.equal(usd.symbol, "$");
});

check("defaultCurrencyForLang maps all 10 i18n languages and handles locale/unknown fallbacks", () => {
  const expected = {
    en: "USD",
    vi: "VND",
    ko: "KRW",
    zh: "CNY",
    ja: "JPY",
    ru: "RUB",
    fr: "EUR",
    th: "THB",
    ms: "MYR",
    de: "EUR",
  };
  assert.deepEqual({ ...LANG_CURRENCY }, expected);
  for (const [lang, cur] of Object.entries(expected)) {
    assert.equal(defaultCurrencyForLang(lang), cur);
  }
  assert.equal(defaultCurrencyForLang("EN"), "USD");
  assert.equal(defaultCurrencyForLang("ko-KR"), "KRW");
  assert.equal(defaultCurrencyForLang("zh_Hans"), "CNY");
  assert.equal(defaultCurrencyForLang("fr-FR"), "EUR");
  assert.equal(defaultCurrencyForLang(""), "USD");
  assert.equal(defaultCurrencyForLang(null), "USD");
  assert.equal(defaultCurrencyForLang("es"), "USD");
});

check("convertFromVnd handles standard currencies, zero, and case-insensitive codes", () => {
  assert.equal(convertFromVnd(52200, "USD"), 2);
  assert.equal(convertFromVnd(52200, "usd"), 2);
  assert.equal(convertFromVnd(50000, "VND"), 50000);
  assert.equal(convertFromVnd(0, "USD"), 0);
  assert.equal(convertFromVnd(0, "JPY"), 0);
  assert.ok(Math.abs(convertFromVnd(37000, "KRW") - 2000) < 1e-9);
  assert.ok(Math.abs(convertFromVnd(17000, "JPY") - 100) < 1e-9);
  assert.ok(Math.abs(convertFromVnd(36000, "CNY") - 10) < 1e-9);
  assert.ok(Math.abs(convertFromVnd(28200, "EUR") - 1) < 1e-9);
  assert.ok(Math.abs(convertFromVnd(76000, "THB") - 100) < 1e-9);
  assert.ok(Math.abs(convertFromVnd(59000, "MYR") - 10) < 1e-9);
  assert.ok(Math.abs(convertFromVnd(27000, "RUB") - 100) < 1e-9);
  assert.ok(Math.abs(convertFromVnd(34000, "AUD") - 2) < 1e-9);
  assert.ok(Math.abs(convertFromVnd(66400, "GBP") - 2) < 1e-9);
});

check("convertFromVnd supports customRates map and prices.json _fx object, ignoring invalid overrides", () => {
  assert.equal(convertFromVnd(50000, "USD", { USD: 25000 }), 2);
  assert.equal(convertFromVnd(60000, "EUR", { eur: { rate: 30000 } }), 2);
  assert.equal(convertFromVnd(52200, "USD", pricesData._fx), 2);
  // Invalid custom rate falls back cleanly to built-in reference rate (never NaN / Infinity)
  assert.equal(convertFromVnd(52200, "USD", { USD: 0 }), 2);
  assert.equal(convertFromVnd(52200, "USD", { USD: -100 }), 2);
  assert.equal(convertFromVnd(52200, "USD", { USD: Number.NaN }), 2);
});

check("convertFromVnd rejects invalid amounts and unknown currency codes", () => {
  for (const bad of [-1, -0.01, Number.NaN, Number.POSITIVE_INFINITY, null, undefined, "", "abc", true, false]) {
    assert.equal(convertFromVnd(bad, "USD"), null, `Expected null for vnd=${String(bad)}`);
  }
  for (const badCode of ["", null, undefined, "XYZ", "BTC"]) {
    assert.equal(convertFromVnd(50000, badCode), null, `Expected null for code=${String(badCode)}`);
  }
});

check("formatForeign formats decimals, zero-decimal currencies, grouping, and invalid inputs", () => {
  assert.equal(formatForeign(1.9157, "USD"), "$1.92");
  assert.equal(formatForeign(25.44, "USD"), "$25.4");
  assert.equal(formatForeign(1250.4, "USD"), "$1,250");
  assert.equal(formatForeign(0, "USD"), "$0.00");

  assert.equal(formatForeign(50000, "VND"), "50.000₫");
  assert.equal(formatForeign(0, "VND"), "0₫");

  assert.equal(formatForeign(2702.7, "KRW"), "₩2,703");
  assert.equal(formatForeign(294.4, "JPY"), "¥294");
  assert.equal(formatForeign(13.88, "CNY"), "CN¥13.9");
  assert.notEqual(formatForeign(100, "CNY"), formatForeign(100, "JPY"));

  assert.equal(formatForeign(1.773, "EUR"), "€1.77");
  assert.equal(formatForeign(65.78, "THB"), "฿65.8");
  assert.equal(formatForeign(8.474, "MYR"), "RM8.47");
  assert.equal(formatForeign(185.18, "RUB"), "₽185");
  assert.equal(formatForeign(2.941, "AUD"), "A$2.94");
  assert.equal(formatForeign(1.506, "GBP"), "£1.51");

  for (const bad of [-1, Number.NaN, Number.POSITIVE_INFINITY, null, undefined, "", true]) {
    assert.equal(formatForeign(bad, "USD"), "");
  }
  assert.equal(formatForeign(10, "UNKNOWN"), "");
});

console.log("\n── diung.js ────────────────────────────────");

check("DIET_PROFILES defines all 6 standard profiles with bilingual Seller Show Card fields", () => {
  const ids = DIET_PROFILES.map((p) => p.id);
  assert.deepEqual(ids, ["no-pork", "vegetarian", "no-seafood", "no-peanut", "no-msg", "no-spicy"]);
  for (const p of DIET_PROFILES) {
    assert.ok(p.label && p.headlineVi && p.sentenceVi && p.ph);
    assert.match(p.sentenceVi, /ạ\.$/);
    assert.equal(getDietProfile(p.id.toUpperCase()).id, p.id);
  }
  assert.equal(getDietProfile("unknown"), null);
});

check("no-pork excludes pork dishes, flags xoi/lau as ask, and keeps beef/chicken/veg dishes", () => {
  const strict = new Set(filterDishesByDiet(dishes, ["no-pork"]).map((d) => d.id));
  const withAsk = new Set(filterDishesByDiet(dishes, ["no-pork"], { includeAsk: true }).map((d) => d.id));

  for (const porkId of ["cao-lau", "bun-cha", "banh-mi", "com-tam", "banh-gio", "chao-long", "bun-bo-hue"]) {
    assert.ok(!strict.has(porkId), `${porkId} should be excluded for no-pork`);
    assert.ok(!withAsk.has(porkId), `${porkId} should still be excluded with includeAsk`);
  }
  for (const safeId of ["pho-bo", "pho-ga", "com-ga-hoi-an", "bo-kho", "nuoc-dua", "ca-phe-sua-da"]) {
    assert.ok(strict.has(safeId), `${safeId} should be safe for no-pork`);
  }
  assert.equal(assessDishDiet(byId.get("xoi"), ["no-pork"]).status, "ask");
  assert.equal(assessDishDiet(byId.get("lau"), ["no-pork"]).status, "ask");
  assert.ok(!strict.has("xoi") && withAsk.has("xoi"));
});

check("vegetarian handles strict vegan/veg, Veg version exists as ask, and blocks meat/seafood/fish sauce", () => {
  const strict = new Set(filterDishesByDiet(dishes, ["vegetarian"]).map((d) => d.id));
  const withAsk = new Set(filterDishesByDiet(dishes, ["vegetarian"], { includeAsk: true }).map((d) => d.id));

  for (const vegId of ["nuoc-dua", "nuoc-mia", "tra-da", "ram-bap", "che-bap", "xi-ma", "banh-it-la-gai", "che", "kem-bo", "ca-phe-sua-da", "banh-flan"]) {
    assert.ok(strict.has(vegId), `${vegId} should be strictly vegetarian-safe`);
  }
  for (const askId of ["cao-lau", "bot-chien", "xoi", "mit-tron", "banh-dap", "lau"]) {
    assert.equal(assessDishDiet(byId.get(askId), ["vegetarian"]).status, "ask");
    assert.ok(!strict.has(askId), `${askId} should require asking in strict vegetarian mode`);
    assert.ok(withAsk.has(askId), `${askId} should appear when includeAsk=true`);
  }
  for (const meatId of ["pho-bo", "pho-ga", "bun-cha", "banh-bao-banh-vac", "bun-mam", "hai-san-can"]) {
    assert.equal(assessDishDiet(byId.get(meatId), ["vegetarian"]).status, "avoid");
    assert.ok(!withAsk.has(meatId));
  }
});

check("no-seafood blocks fish, shellfish, fish sauce, shrimp paste, and leaves unverified savory dishes at ask", () => {
  const strict = new Set(filterDishesByDiet(dishes, ["no-seafood"]).map((d) => d.id));
  const withAsk = new Set(filterDishesByDiet(dishes, ["no-seafood"], { includeAsk: true }).map((d) => d.id));
  for (const seaId of ["pho-bo", "bun-cha", "mi-quang", "bun-dau", "banh-dap", "hai-san-can", "muc-nuong", "oc-hut", "goi-ca-nam-o", "bun-rieu"]) {
    assert.ok(!strict.has(seaId) && !withAsk.has(seaId), `${seaId} contains seafood or fish/shrimp sauce`);
  }
  for (const askId of ["com-ga-hoi-an", "bo-kho", "banh-gio", "banh-mi"]) {
    assert.equal(assessDishDiet(byId.get(askId), ["no-seafood"]).status, "ask");
    assert.ok(!strict.has(askId) && withAsk.has(askId), `${askId} should require asking about fish sauce`);
  }
  for (const safeId of ["ram-bap", "nuoc-dua", "ca-phe-sua-da", "che-bap"]) {
    assert.ok(strict.has(safeId), `${safeId} should be safe for no-seafood`);
  }
});

check("no-peanut excludes peanut dishes and flags unverified savory/dessert dishes as ask", () => {
  const strict = new Set(filterDishesByDiet(dishes, ["no-peanut"]).map((d) => d.id));
  const withAsk = new Set(filterDishesByDiet(dishes, ["no-peanut"], { includeAsk: true }).map((d) => d.id));

  for (const peanutId of ["mi-quang", "cha-ca", "bun-thit-nuong", "goi-cuon", "mit-tron", "com-hen", "nem-lui", "bun-bo-nam-bo", "nom-bo-kho"]) {
    assert.ok(!strict.has(peanutId) && !withAsk.has(peanutId), `${peanutId} contains peanuts`);
  }
  assert.equal(assessDishDiet(byId.get("che"), ["no-peanut"]).status, "ask");
  assert.equal(assessDishDiet(byId.get("che-bap"), ["no-peanut"]).status, "ask");
  assert.ok(!strict.has("che") && withAsk.has("che"));
  for (const drinkId of ["nuoc-dua", "ca-phe-sua-da", "tra-da", "bia-hoi"]) {
    assert.ok(strict.has(drinkId), `${drinkId} should be safe for no-peanut`);
  }
});

check("no-msg separates safe drinks/sweets, ask-able street dishes, and pre-simmered broths", () => {
  const strict = new Set(filterDishesByDiet(dishes, ["no-msg"]).map((d) => d.id));
  for (const safeId of ["ca-phe-sua-da", "nuoc-dua", "tra-da", "che", "che-bap", "banh-flan", "sinh-to", "bia-hoi"]) {
    assert.ok(strict.has(safeId), `${safeId} should be safe for no-msg`);
  }
  assert.equal(assessDishDiet(byId.get("pho-bo"), ["no-msg"]).status, "avoid");
  assert.equal(assessDishDiet(byId.get("bun-bo-hue"), ["no-msg"]).status, "avoid");
  assert.equal(assessDishDiet(byId.get("banh-mi"), ["no-msg"]).status, "ask");
  assert.equal(assessDishDiet(byId.get("goi-cuon"), ["no-msg"]).status, "ask");
});

check("no-spicy excludes hot dishes, marks medium as ask, and keeps mild/none dishes", () => {
  const strict = new Set(filterDishesByDiet(dishes, ["no-spicy"]).map((d) => d.id));
  const withAsk = new Set(filterDishesByDiet(dishes, ["no-spicy"], { includeAsk: true }).map((d) => d.id));

  for (const hotId of ["bun-bo-hue", "mi-quang-ech", "oc-hut", "banh-mi-que", "com-hen", "hen-tron", "bun-mam"]) {
    assert.equal(assessDishDiet(byId.get(hotId), ["no-spicy"]).status, "avoid");
    assert.ok(!withAsk.has(hotId));
  }
  for (const medId of ["banh-mi", "bun-dau", "bo-kho", "banh-trang-nuong", "muc-nuong"]) {
    assert.equal(assessDishDiet(byId.get(medId), ["no-spicy"]).status, "ask");
    assert.ok(!strict.has(medId) && withAsk.has(medId));
  }
  for (const mildId of ["pho-bo", "com-tam", "goi-cuon", "che", "ca-phe-sua-da"]) {
    assert.ok(strict.has(mildId));
  }
});

check("filterDishesByDiet combines multiple profiles strictly and handles malformed inputs", () => {
  const vegNoPeanut = new Set(filterDishesByDiet(dishes, ["vegetarian", "no-peanut"]).map((d) => d.id));
  assert.ok(!vegNoPeanut.has("che")); // May contain peanuts
  assert.ok(!vegNoPeanut.has("che-bap")); // Sweet stalls can share peanut spoons
  assert.ok(vegNoPeanut.has("nuoc-dua"));
  assert.ok(vegNoPeanut.has("ca-phe-sua-da"));

  assert.equal(filterDishesByDiet(dishes, []).length, dishes.length);
  assert.equal(filterDishesByDiet(dishes, ["unknown-profile"]).length, dishes.length);
  assert.equal(filterDishesByDiet(dishes, "no-pork").length, filterDishesByDiet(dishes, ["no-pork"]).length);
  assert.deepEqual(filterDishesByDiet(null, ["no-pork"]), []);
});

check("buildAllergyCard builds empty, single, multi-profile deduplicated, and dish-checked 180° payloads", () => {
  const emptyCard = buildAllergyCard([]);
  assert.equal(emptyCard.empty, true);
  assert.equal(emptyCard.flip, true);
  assert.equal(emptyCard.headlineVi, "");
  assert.match(emptyCard.disclaimerEn, /confirm/i);

  const peanutCard = buildAllergyCard(["no-peanut"]);
  assert.equal(peanutCard.empty, false);
  assert.equal(peanutCard.flip, true);
  assert.match(peanutCard.headlineVi, /ĐẬU PHỘNG/);
  assert.match(peanutCard.sentenceVi, /dị ứng.*đậu phộng.*ạ\.$/i);

  const multiCard = buildAllergyCard(["no-pork", "no-pork", "no-peanut", "invalid"], {
    flip: false,
    dish: byId.get("mi-quang"),
  });
  assert.equal(multiCard.flip, false);
  assert.deepEqual(multiCard.profiles, ["no-pork", "no-peanut"]);
  assert.equal(multiCard.items.length, 2);
  assert.equal(multiCard.dishVi, "Mì Quảng");
  assert.equal(multiCard.dishCheck.status, "avoid");
  assert.deepEqual(multiCard.dishCheck.blockedBy, ["no-pork", "no-peanut"]);
});

console.log("\n── fares.json, SEO/legal/QR & showcard ─────");

check("data/fares.json covers all 14 zones with honest estimate-only metadata and valid VND bounds", () => {
  assert.equal(faresData.source, "reference-estimate");
  assert.equal(faresData.confidence, "estimate-only");
  assert.ok(faresData._note && faresData._note.length > 20);

  const expectedZones = Object.keys(pricesData.zones);
  assert.equal(expectedZones.length, 14);
  assert.deepEqual(Object.keys(faresData.zones).sort(), expectedZones.slice().sort());

  for (const zoneId of expectedZones) {
    const z = faresData.zones[zoneId];
    assert.ok(z.name && z.en && z.updated);
    assert.equal(z.source, "reference-estimate");
    assert.equal(z.confidence, "estimate-only");
    const items = Object.entries(z.items || {});
    assert.ok(items.length >= 6, `${zoneId} should have travel essentials`);
    for (const [itemId, item] of items) {
      assert.ok(item.name && item.en && item.unit && item.unitEn, `${zoneId}.${itemId} missing labels`);
      assert.ok(Number.isFinite(item.lowVnd) && item.lowVnd > 0);
      assert.ok(Number.isFinite(item.typicalVnd) && item.lowVnd <= item.typicalVnd);
      assert.ok(Number.isFinite(item.highVnd) && item.typicalVnd <= item.highVnd);
      assert.equal(item.seed, true);
      assert.equal(item.source, "reference-estimate");
      assert.equal(item.confidence, "estimate-only");
      assert.equal("n" in item, false, `${zoneId}.${itemId} must not carry fabricated n`);
    }
    const coconut = z.items["fresh-coconut"];
    const priceCoconut = pricesData.zones[zoneId].items["nuoc-dua"];
    if (coconut && priceCoconut) {
      assert.equal(coconut.lowVnd, priceCoconut.p25);
      assert.equal(coconut.typicalVnd, priceCoconut.p50);
      assert.equal(coconut.highVnd, priceCoconut.p95);
    }
  }
});

check("robots.txt, sitemap.xml, index.html use official domain and legal pages are non-empty", () => {
  for (const rel of ["robots.txt", "sitemap.xml", "web/privacy.html", "web/terms.html"]) {
    const st = statSync(rel);
    assert.ok(st.isFile() && st.size > 0, `${rel} must exist and be non-empty`);
  }
  const indexHtml = readFileSync("index.html", "utf8");
  const robots = readFileSync("robots.txt", "utf8");
  const sitemap = readFileSync("sitemap.xml", "utf8");
  assert.match(robots, /Sitemap:\s*https:\/\/nonla-etm\.pages\.dev\/sitemap\.xml/i);
  assert.match(sitemap, /<urlset[\s\S]*<\/urlset>/);
  assert.match(sitemap, /https:\/\/nonla-etm\.pages\.dev\/web\/place\.html/);
  assert.match(indexHtml, /https:\/\/nonla-etm\.pages\.dev\//);
  assert.doesNotMatch(indexHtml + robots + sitemap, /nonla-app\.vercel\.app/);
});

check("showcard.js preserves backward-compatible PHRASES, open, and close exports", () => {
  assert.ok(Array.isArray(showcard.PHRASES) && showcard.PHRASES.length >= 10);
  assert.equal(typeof showcard.open, "function");
  assert.equal(typeof showcard.close, "function");
  for (const p of showcard.PHRASES) {
    assert.ok(p.id && p.vi && p.en);
  }

  // Minimal DOM mock to verify legacy open() call & new extraPhrases/flip options
  globalThis.localStorage = { getItem: () => null, setItem: () => {} };
  const host = { hidden: true, onclick: null, innerHTML: "" };
  showcard.open({
    host,
    dish: byId.get("cao-lau"),
    band: "60,000–80,000₫",
    say: () => {},
  });
  assert.equal(host.hidden, false);
  assert.match(host.innerHTML, /Cho tôi cao lầu/);
  assert.match(host.innerHTML, /60,000–80,000₫/);
  showcard.close();
  assert.equal(host.hidden, true);

  const card = buildAllergyCard(["no-peanut"]);
  showcard.open({
    host,
    extraPhrases: [{ id: "allergy-active", ...card }],
    pickId: "allergy-active",
    flip: true,
    say: () => {},
  });
  assert.match(host.innerHTML, /sc-face flip/);
  assert.match(host.innerHTML, /đậu phộng/);
  showcard.close();
});

check("sw.js SHELL includes tiente.js, diung.js, data/fares.json, and legal pages", () => {
  const swSrc = readFileSync("sw.js", "utf8");
  const match = swSrc.match(/const\s+SHELL\s*=\s*\[([\s\S]*?)\];/);
  assert.ok(match, "SHELL array not found in sw.js");
  const shellBody = match[1].replace(/\/\/.*$/gm, "");
  const entries = [...shellBody.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  for (const req of [
    "./tiente.js",
    "./diung.js",
    "./data/fares.json",
    "./web/privacy.html",
    "./web/terms.html",
  ]) {
    assert.ok(entries.includes(req), `sw.js SHELL missing ${req}`);
  }
  for (const entry of entries) {
    if (entry === "./") continue;
    const rel = entry.replace(/^\.\//, "");
    assert.ok(statSync(rel).isFile(), `sw.js SHELL entry missing on disk: ${rel}`);
  }
});

console.log("\n── truockhibay.js ───────────────────────────");

check("checkPassportValidity distinguishes ok, warn, expired, and invalid dates", () => {
  // Exact 6 calendar months remaining -> ok
  assert.deepEqual(checkPassportValidity("2027-01-01", "2026-07-01"), {
    ok: true,
    monthsLeft: 6,
    status: "ok",
    requiredMinMonths: 6,
  });
  // Month-end clamp (Aug 31 -> Feb 28) -> ok
  assert.equal(checkPassportValidity("2027-02-28", "2026-08-31").status, "ok");
  assert.equal(checkPassportValidity("2028-05-20", "2026-07-01").ok, true);

  // Under 6 months -> warn
  const almost = checkPassportValidity("2026-12-31", "2026-07-01");
  assert.equal(almost.ok, false);
  assert.equal(almost.status, "warn");
  assert.equal(almost.monthsLeft, 5);

  const shortWarn = checkPassportValidity("2026-08-15", "2026-07-01");
  assert.equal(shortWarn.ok, false);
  assert.equal(shortWarn.status, "warn");
  assert.equal(shortWarn.monthsLeft, 1);

  // On or before arrival -> expired
  assert.deepEqual(checkPassportValidity("2026-07-01", "2026-07-01"), {
    ok: false,
    monthsLeft: 0,
    status: "expired",
    requiredMinMonths: 6,
  });
  assert.equal(checkPassportValidity("2026-06-30", "2026-07-01").status, "expired");

  // Malformed dates -> invalid
  for (const [exp, arr] of [
    ["", "2026-07-01"],
    ["2026-07-01", ""],
    ["2026-02-30", "2026-01-01"],
    ["2026/12/01", "2026-07-01"],
    [null, "2026-07-01"],
    ["2027-01-01", undefined],
  ]) {
    const res = checkPassportValidity(exp, arr);
    assert.equal(res.ok, false);
    assert.equal(res.status, "invalid");
    assert.equal(res.monthsLeft, 0);
  }
});

check("PREFLIGHT_ITEMS includes official evisa.gov.vn link and 7 structured items", () => {
  assert.equal(CHECKLIST_KEY, "nl.preflight.v1");
  assert.equal(PREFLIGHT_ITEMS.length, 7);
  for (const item of PREFLIGHT_ITEMS) {
    assert.ok(item.id && item.title && item.detail);
  }
  const evisa = PREFLIGHT_ITEMS.find((item) => item.id === "evisa-official");
  assert.ok(evisa, "Missing evisa-official checklist item");
  assert.equal(evisa.linkUrl, "https://evisa.gov.vn/");
  assert.match(evisa.detail, /evisa\.gov\.vn/);
});

check("loadChecklist, saveChecklist, and toggleChecklistItem work safely with mock storage", () => {
  const store = new Map();
  const mockStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
  };

  assert.deepEqual(loadChecklist(mockStorage), []);
  assert.deepEqual(loadChecklist(null), []);

  // Corrupt or non-array JSON safely returns []
  store.set(CHECKLIST_KEY, "{broken-json");
  assert.deepEqual(loadChecklist(mockStorage), []);
  store.set(CHECKLIST_KEY, JSON.stringify({ wrong: true }));
  assert.deepEqual(loadChecklist(mockStorage), []);

  // saveChecklist deduplicates and persists
  assert.equal(saveChecklist(["passport-6m", "evisa-official", "passport-6m", ""], mockStorage), true);
  assert.deepEqual(loadChecklist(mockStorage), ["passport-6m", "evisa-official"]);
  assert.equal(saveChecklist(["passport-6m"], null), false);

  // toggleChecklistItem adds, removes, and ignores invalid ids
  assert.deepEqual(toggleChecklistItem("esim-preinstall", mockStorage), [
    "passport-6m",
    "evisa-official",
    "esim-preinstall",
  ]);
  assert.deepEqual(toggleChecklistItem("evisa-official", mockStorage), [
    "passport-6m",
    "esim-preinstall",
  ]);
  assert.deepEqual(toggleChecklistItem("", mockStorage), [
    "passport-6m",
    "esim-preinstall",
  ]);
});

console.log("\n── khancap.js & data/emergency.json ────────");

check("data/emergency.json covers all 14 zones in data/prices.json with valid hospital records", () => {
  const expectedZones = Object.keys(pricesData.zones);
  assert.equal(expectedZones.length, 14);
  assert.deepEqual(Object.keys(emergencyData.zones).sort(), expectedZones.slice().sort());
  assert.ok(emergencyData._note && emergencyData._updated && emergencyData.defaultPharmacyTip);

  for (const zoneId of expectedZones) {
    const z = emergencyData.zones[zoneId];
    assert.ok(Array.isArray(z.hospitals) && z.hospitals.length >= 1, `${zoneId} missing hospitals`);
    assert.ok(z.pharmacyTip && z.pharmacyTip.length > 10, `${zoneId} missing pharmacyTip`);
    for (const h of z.hospitals) {
      assert.ok(h.name && h.en && h.address && h.phone, `${zoneId} hospital missing fields`);
      assert.equal(typeof h.englishSupport, "boolean");
      assert.equal(typeof h.open24h, "boolean");
    }
  }
});

check("khancap.js exposes 113/114/115/112, 4 EMERGENCY_PHRASES, and emergencyForZone lookup", () => {
  const codes = EMERGENCY_NUMBERS.map((n) => n.code);
  for (const req of ["113", "114", "115", "112"]) {
    assert.ok(codes.includes(req), `Missing emergency code ${req}`);
  }
  assert.ok(!codes.includes("1800 599 920"));
  assert.equal(EMERGENCY_PHRASES.length, 4);
  for (const p of EMERGENCY_PHRASES) {
    assert.ok(p.id && p.vi && p.ph && p.en);
  }

  const hoian = emergencyForZone("hoian-oldtown", emergencyData);
  assert.equal(hoian.zoneId, "hoian-oldtown");
  assert.equal(hoian.numbers, EMERGENCY_NUMBERS);
  assert.ok(hoian.hospitals.length >= 1);
  assert.ok(hoian.pharmacyTip.length > 0);

  const fallback = emergencyForZone("unknown-zone", emergencyData);
  assert.deepEqual(fallback.hospitals, []);
  assert.equal(fallback.pharmacyTip, emergencyData.defaultPharmacyTip);
});

check("Wave 3 modules and data/emergency.json contain zero banned words", () => {
  const bannedRe = new RegExp(
    [
      "fair " + "price",
      "c\\u00f4ng " + "b\\u1eb1ng",
      "x\\u00e1c " + "th\\u1ef1c",
      "l\\u1eeba " + "\\u0111\\u1ea3o",
      "\\bsc" + "am\\b",
      "save" + "d \\d",
      "you " + "saved",
    ].join("|"),
    "i",
  );
  for (const rel of ["truockhibay.js", "khancap.js", "hoadon-phu.js", "data/emergency.json"]) {
    const text = readFileSync(rel, "utf8");
    assert.equal(bannedRe.test(text), false, `Banned word found in ${rel}`);
  }
});

console.log("\n── hoadon-phu.js ───────────────────────────");

check("detectLookalikeNotes matches 500k/20k, 200k/10k, 500k/50k, and defaults to all 3 pairs", () => {
  assert.equal(LOOKALIKE_PAIRS.length, 3);
  assert.deepEqual(detectLookalikeNotes(), LOOKALIKE_PAIRS);
  assert.deepEqual(detectLookalikeNotes([]), LOOKALIKE_PAIRS);

  const pair20_500 = detectLookalikeNotes([20000]);
  assert.deepEqual(pair20_500.map((p) => p.id), ["20k-500k"]);

  const pair500 = detectLookalikeNotes([500000, 20000]);
  assert.deepEqual(pair500.map((p) => p.id), ["20k-500k", "50k-500k"]);

  const pair10_200 = detectLookalikeNotes([200000, 10000]);
  assert.deepEqual(pair10_200.map((p) => p.id), ["10k-200k"]);

  const pair50_500 = detectLookalikeNotes([{ denom: 50000 }]);
  assert.deepEqual(pair50_500.map((p) => p.id), ["50k-500k"]);

  assert.deepEqual(detectLookalikeNotes([100000]), []);
});

check("inspectBillExtras detects VAT, service charge, wet wipes, iced tea, peanuts, and clean rows", () => {
  const vatOnly = inspectBillExtras([{ name: "Phở bò", raw: "Phở bò 60k" }], "Subtotal 60,000\nVAT 10% 6,000");
  assert.equal(vatOnly.hasVat, true);
  assert.equal(vatOnly.hasService, false);
  assert.deepEqual(vatOnly.tableExtras, []);
  assert.equal(vatOnly.hasAny, true);

  const vatRow = inspectBillExtras([{ name: "Thuế GTGT 8%", raw: "Thuế GTGT 8%" }], "");
  assert.equal(vatRow.hasVat, true);

  const svc = inspectBillExtras([], "Service charge 5%: 15,000");
  assert.equal(svc.hasService, true);
  assert.equal(svc.hasVat, false);
  assert.equal(svc.hasAny, true);

  const svcVi = inspectBillExtras([{ name: "Phí phục vụ", raw: "Phí phục vụ 5%" }], "");
  assert.equal(svcVi.hasService, true);

  const wipes = inspectBillExtras([{ name: "Khăn lạnh x2", raw: "Khăn lạnh 6,000" }], "");
  assert.deepEqual(wipes.tableExtras, ["Wet wipes · khăn lạnh"]);
  assert.equal(wipes.hasAny, true);

  const tea = inspectBillExtras([], "Trà đá x3 15,000");
  assert.deepEqual(tea.tableExtras, ["Iced tea · trà đá"]);
  assert.equal(tea.hasAny, true);

  const peanuts = inspectBillExtras([{ name: "Đậu phộng", raw: "Lạc rang 20,000" }], "");
  assert.deepEqual(peanuts.tableExtras, ["Peanuts · đậu phộng"]);
  assert.equal(peanuts.hasAny, true);

  const allExtras = inspectBillExtras(
    [{ name: "Wet wipes" }, { name: "Iced tea" }, { name: "Peanuts" }],
    "VAT 8%\nPhụ thu 5%",
  );
  assert.equal(allExtras.hasVat, true);
  assert.equal(allExtras.hasService, true);
  assert.equal(allExtras.tableExtras.length, 3);
  assert.equal(allExtras.hasAny, true);

  const clean = inspectBillExtras(
    [
      { name: "Phở bò", raw: "Phở bò 60,000" },
      { name: "Bánh mì", raw: "Bánh mì 30,000" },
    ],
    "Phở bò 60,000\nBánh mì 30,000\nTổng 90,000",
  );
  assert.deepEqual(clean, {
    hasVat: false,
    hasService: false,
    vatRate: null,
    serviceRate: null,
    tableExtras: [],
    hasAny: false,
  });

  for (const falseLine of ["Giảm 10%", "Discount 5%", "15% off", "Happy hour 25%", "Export 110%", "Extra 18%"]) {
    const fp = inspectBillExtras([{ name: falseLine, raw: falseLine }], falseLine);
    assert.equal(fp.hasVat, false, `False positive VAT on ${falseLine}`);
    assert.equal(fp.hasService, false, `False positive service on ${falseLine}`);
  }
});

console.log("\n── sw.js, trips photos, API & insights guards ──");

check("sw.js CACHE is >= nonla-v190, SHELL includes Wave 3 + web CSS/JS paths, and index.html preloads Wave 3 modules", () => {
  const swSrc = readFileSync("sw.js", "utf8");
  const verMatch = swSrc.match(/const\s+CACHE\s*=\s*"nonla-v(\d+)"/);
  assert.ok(verMatch && Number(verMatch[1]) >= 191, "sw.js CACHE must be >= nonla-v191");
  const match = swSrc.match(/const\s+SHELL\s*=\s*\[([\s\S]*?)\];/);
  assert.ok(match, "SHELL array not found in sw.js");
  const shellBody = match[1].replace(/\/\/.*$/gm, "");
  const entries = [...shellBody.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  for (const req of [
    "./truockhibay.js",
    "./khancap.js",
    "./hoadon-phu.js",
    "./data/emergency.json",
    "./data/_crawl/quan_an_mo_rong.json",
    "./web/web.css",
    "./web/ui-kit-web.css",
    "./web/web.js",
  ]) {
    assert.ok(entries.includes(req), `sw.js SHELL missing ${req}`);
  }
  for (const entry of entries) {
    if (entry === "./") continue;
    const rel = entry.replace(/^\.\//, "");
    assert.ok(statSync(rel).isFile(), `sw.js SHELL entry missing on disk: ${rel}`);
  }

  const indexHtml = readFileSync("index.html", "utf8");
  for (const mod of ["truockhibay.js", "khancap.js", "hoadon-phu.js"]) {
    assert.ok(indexHtml.includes(`<link rel="modulepreload" href="${mod}">`), `index.html missing modulepreload for ${mod}`);
  }
  assert.match(indexHtml, /name="viewport"/);
  assert.match(indexHtml, /name="description"/);
  assert.match(indexHtml, /property="og:title"/);
  assert.match(indexHtml, /name="twitter:card"/);
});

check("trips.json new zones use only verified existing destination photos and no mismatched old photos", () => {
  const tripsDoc = JSON.parse(readFileSync("./data/trips.json", "utf8")).trips;
  const bannedOld = new Set([
    "dt-ba-na-hills", "dt-my-khe", "dt-bach-ma", "dt-an-bang",
    "dt-cu-lao-cham", "dt-chua-huong", "dt-son-tra", "dt-mai-chau",
  ]);
  const newZones = [
    "dalat-center", "nhatrang-beach", "phuquoc-duongdong", "ninhbinh-tamcoc",
    "halong-baichay", "quynhon-center", "cantho-ninhkieu", "sapa-town",
  ];
  for (const zid of newZones) {
    for (const t of tripsDoc[zid] || []) {
      if (t.img) {
        assert.ok(!bannedOld.has(t.img), `${zid}/${t.id} still uses mismatched photo ${t.img}`);
        assert.ok(statSync(`assets/sights/${t.img}.jpg`).isFile(), `${zid}/${t.id} photo missing on disk`);
      }
    }
  }
});

check("social_travel_insights.json has no placeholder 0912 345 678 or non-existent r/Vietnam_Tourism", () => {
  const raw = readFileSync("./data/_crawl/social_travel_insights.json", "utf8");
  assert.doesNotMatch(raw, /0912\s*345\s*678/);
  assert.doesNotMatch(raw, /r\/Vietnam_Tourism/);
});

check("api/_chan.js supports ALLOWED_ORIGINS and prioritizes cf-connecting-ip over x-forwarded-for", async () => {
  const chan = await import("./api/_chan.js");
  const prev = process.env.ALLOWED_ORIGINS;
  process.env.ALLOWED_ORIGINS = "https://custom.nonla.example";
  try {
    assert.equal(chan.nguonHopLe("https://nonla-etm.pages.dev"), true);
    assert.equal(chan.nguonHopLe("https://custom.nonla.example"), true);
    assert.equal(chan.nguonHopLe("https://evil.example"), false);
  } finally {
    if (prev === undefined) delete process.env.ALLOWED_ORIGINS;
    else process.env.ALLOWED_ORIGINS = prev;
  }

  // Same cf-connecting-ip with varying spoofed x-forwarded-for should hit limit after 2 calls
  const makeReq = (xff) => ({ headers: { "cf-connecting-ip": "198.51.100.42", "x-forwarded-for": xff } });
  assert.equal(chan.quaTai(makeReq("10.0.0.1"), "test-cf-ip", 2), false);
  assert.equal(chan.quaTai(makeReq("10.0.0.2"), "test-cf-ip", 2), false);
  assert.equal(chan.quaTai(makeReq("10.0.0.3"), "test-cf-ip", 2), true);

  await assert.rejects(
    () => chan.goiModel({ key: "", base: "", model: "" }, [{ role: "user", content: "hi" }]),
    (err) => err && err.status === 503 && err.noRetry === true,
  );
});

check("cloud.js & schema.sql sync activity cleanly without missing dish column and preserve payload.id", () => {
  const cloudSrc = readFileSync("./cloud.js", "utf8");
  const pushSection = cloudSrc.slice(cloudSrc.indexOf("export const pushActivity"), cloudSrc.indexOf("export const pullActivity"));
  assert.doesNotMatch(pushSection, /\bdish:\s*id\b/);
  assert.match(cloudSrc, /r\.payload\?\.id/);

  const schemaSrc = readFileSync("../supabase/schema.sql", "utf8");
  assert.match(schemaSrc, /check\s*\(\s*kind\s+in\s*\('scan','place','sight','post','route','zone','tax'\)\s*\)/);
});

check("history.js trim uses rid, exports importRemote, and web journal/helpers read IndexedDB + unified saved keys", () => {
  const histSrc = readFileSync("./history.js", "utf8");
  assert.match(histSrc, /out\.push\(v\.rid\)/);
  assert.match(histSrc, /export\s+async\s+function\s+importRemote/);

  for (const rel of ["./web/journal.html", "./web/helpers.html"]) {
    const html = readFileSync(rel, "utf8");
    assert.match(html, /from\s+"\.\.\/history\.js"/, `${rel} missing history.js import`);
    assert.match(html, /nl\.saved\.spots/, `${rel} missing nl.saved.spots`);
    assert.match(html, /nl\.food\.saved/, `${rel} missing nl.food.saved`);
  }

  const appSrc = readFileSync("./app.js", "utf8");
  assert.match(appSrc, /DIETS_KEY\s*=\s*"nl\.diets"/);
  assert.match(appSrc, /PF_DATES_KEY\s*=\s*"nl\.preflight\.dates"/);
  assert.match(appSrc, /History\.importRemote/);
  assert.match(appSrc, /Cloud\.pushPrices/);
  assert.match(appSrc, /Cloud\.pullRanges/);
});

check("Nón Lá Moment Map modules, Share Card PNG exporter, SW v197 and public web community feed are wired", () => {
  const scSrc = readFileSync("./sharecard.js", "utf8");
  assert.match(scSrc, /export\s+async\s+function\s+renderShareCard/);
  assert.match(scSrc, /export\s+async\s+function\s+shareOrDownloadCard/);

  const swSrc = readFileSync("./sw.js", "utf8");
  assert.match(swSrc, /"nonla-v2\d\d"/);
  assert.match(swSrc, /"\.\/sharecard\.js"/);
  assert.match(swSrc, /"\.\/passport\.js"/);
  assert.match(swSrc, /"\.\/bargain\.js"/);
  assert.match(swSrc, /"nl-area-pack-v1"/);

  const appSrc = readFileSync("./app.js", "utf8");
  assert.doesNotMatch(appSrc, /\bfxOf\s*\(/);
  assert.match(appSrc, /data-qpdish=/);

  const anhUiSrc = readFileSync("./anhmapui.js", "utf8");
  assert.match(anhUiSrc, /id="pmAllVn"/);
  assert.match(anhUiSrc, /id="pmPost"/);

  const comHtml = readFileSync("./web/community.html", "utf8");
  assert.match(comHtml, /\.\.\/cloud\.js/);
  assert.match(comHtml, /\.\.\/sharecard\.js/);
  assert.doesNotMatch(comHtml, /gate\("The feed needs an account"/);
});

check("Vietnam Stamp Passport, Bargain Helper, Offline Area Pack, SEO Price Guide and Web Profile Sync work", async () => {
  const Passport = await import("./passport.js");
  assert.equal(Passport.PASSPORT_ZONES.length, 14);
  assert.equal(Passport.passportRank(0), "New arrival");
  assert.equal(Passport.passportRank(3), "Street Explorer");
  assert.equal(Passport.passportRank(10), "Vietnam Legend");

  const Bargain = await import("./bargain.js");
  assert.equal(Bargain.BARGAIN_CATS.length, 4);
  const b = Bargain.calcBargain(300000, "souvenir", 2);
  assert.equal(b.valid, true);
  assert.equal(b.totalQuoted, 600000);
  assert.ok(b.opening < b.fairLow && b.fairLow <= b.fairHigh && b.fairHigh < b.totalQuoted);
  const ps = Bargain.bargainPhrases(b.bundleOffer, 2);
  assert.ok(ps.length >= 3 && ps[0].vi.includes("2") && ps[0].vi.includes("₫"));
  const urls = Bargain.collectAreaUrls("hoian-oldtown", { prices: pricesData.zones, dishes });
  assert.ok(urls.includes("data/prices.json") && urls.includes("data/emergency.json"));

  const pricesHtml = readFileSync("./web/prices.html", "utf8");
  assert.match(pricesHtml, /application\/ld\+json/);
  assert.match(pricesHtml, /Cloud\.pullRanges/);
  const sitemap = readFileSync("./sitemap.xml", "utf8");
  assert.match(sitemap, /web\/prices\.html\?zone=sapa-town/);
  const journalHtml = readFileSync("./web/journal.html", "utf8");
  assert.match(journalHtml, /uploadAvatar/);
  assert.match(journalHtml, /\.\.\/passport\.js/);
  assert.match(journalHtml, /\bgate\b/);
});

check("mountPreviewMap top-level, web map search + ext merge, and 14/14 enrichment in premium/lich/menuref", () => {
  const appSrc = readFileSync("./app.js", "utf8");
  assert.match(appSrc, /^function mountPreviewMap\(/m);
  const mapHtml = readFileSync("./web/map.html", "utf8");
  assert.match(mapHtml, /id="mapSearch"/);
  assert.match(mapHtml, /quan_an_mo_rong\.json/);

  const zoneIds = Object.keys(pricesData.zones);
  const prem = JSON.parse(readFileSync("./data/premium.json", "utf8"));
  const premZones = new Set(prem.venues.map((v) => v.zone));
  for (const z of zoneIds) assert.ok(premZones.has(z), `premium.json missing zone ${z}`);

  const lich = JSON.parse(readFileSync("./data/lich.json", "utf8"));
  const lichZones = new Set([
    ...(lich.leVung || []).flatMap((m) => m.zones || []),
    ...(lich.thangAm || []).flatMap((m) => m.zones || []),
  ]);
  for (const z of zoneIds) assert.ok(lichZones.has(z), `lich.json missing zone ${z}`);

  const mr = JSON.parse(readFileSync("./data/menuref.json", "utf8"));
  const mrZones = new Set(mr.items.map((i) => i.zone));
  for (const z of zoneIds) assert.ok(mrZones.has(z), `menuref.json missing zone ${z}`);
});

console.log(`\n════════════════════════════════════════════\n${passed} pass · 0 fail`);
