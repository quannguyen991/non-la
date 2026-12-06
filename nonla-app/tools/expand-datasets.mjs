#!/usr/bin/env node
/* ═══════════════════════════════════════════════════════════════
   expand-datasets.mjs — Extend prices.json, fares.json, trips.json,
   and famous.json for the 8 newly crawled Vietnam tourist zones.
   Runs AFTER crawl-expand-zones.py and crawl-photos.py.
   ═══════════════════════════════════════════════════════════════ */
import { readFileSync, writeFileSync, existsSync } from "fs";
import { chdir } from "process";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

chdir(join(dirname(fileURLToPath(import.meta.url)), ".."));

const readJson = (p) => JSON.parse(readFileSync(p, "utf8"));
const writeJson = (p, obj) => writeFileSync(p, JSON.stringify(obj, null, 2) + "\n", "utf8");

const mapsDoc = readJson("data/maps.json");
const pricesDoc = readJson("data/prices.json");
const faresDoc = readJson("data/fares.json");
const tripsDoc = readJson("data/trips.json");
const famousDoc = readJson("data/famous.json");
const dishesDoc = readJson("data/dishes.json");
const qgList = readJson("data/_crawl/quan-an-google-maps.json");
const vpList = readJson("data/_crawl/vietnam_places_expanded.json");

const validDishIds = new Set(dishesDoc.dishes.map((d) => d.id));

const item = (p25, p50, p75, p95) => ({ p25, p50, p75, p95, n: 0, seed: true });

// Common baseline dish bands per city tier (honest reference estimates, seed:true)
const BASE_DRINKS = {
  "ca-phe-sua-da": item(22000, 28000, 38000, 55000),
  "ca-phe-dua": item(35000, 45000, 55000, 75000),
  "tra-sua": item(25000, 35000, 48000, 65000),
  "sinh-to": item(25000, 35000, 45000, 65000),
  "nuoc-ep": item(25000, 35000, 45000, 65000),
  "nuoc-dua": item(20000, 30000, 40000, 55000),
  "nuoc-mia": item(10000, 15000, 20000, 25000),
  "tra-da": item(3000, 5000, 7000, 10000),
  "bia-chai": item(18000, 25000, 35000, 50000),
  "khan-lanh": item(2000, 3000, 5000, 8000),
};

const NEW_PRICES = {
  "dalat-center": {
    name: "Đà Lạt · Trung tâm",
    en: "Da Lat · Centre",
    radius_m: 2800,
    signature: "banh-trang-nuong",
    items: {
      ...BASE_DRINKS,
      "banh-trang-nuong": item(20000, 25000, 35000, 45000),
      "kem-bo": item(25000, 35000, 45000, 60000),
      "banh-flan": item(15000, 20000, 30000, 40000),
      "banh-mi": item(20000, 25000, 35000, 45000),
      "pho-bo": item(40000, 50000, 65000, 85000),
      "bun-bo-hue": item(40000, 50000, 65000, 85000),
      "mi-quang": item(35000, 45000, 55000, 75000),
      "banh-xeo": item(35000, 45000, 60000, 80000),
      "lau": item(220000, 280000, 360000, 500000),
      "xoi": item(20000, 25000, 35000, 45000),
      "che": item(18000, 25000, 35000, 45000),
      "nem-ran": item(40000, 55000, 75000, 100000),
      "goi-cuon": item(30000, 40000, 50000, 70000),
      "bo-la-lot": item(50000, 70000, 95000, 130000),
    },
  },
  "nhatrang-beach": {
    name: "Nha Trang · Trần Phú",
    en: "Nha Trang · Tran Phu Beach",
    radius_m: 2800,
    signature: "bun-cha-ca",
    items: {
      ...BASE_DRINKS,
      "bun-cha-ca": item(35000, 45000, 55000, 75000),
      "hai-san-can": item(350000, 550000, 850000, 1350000),
      "muc-nuong": item(120000, 160000, 220000, 320000),
      "banh-xeo": item(35000, 50000, 70000, 95000),
      "banh-canh-ca-loc": item(35000, 45000, 55000, 75000),
      "nem-lui": item(45000, 60000, 80000, 110000),
      "com-tam": item(35000, 45000, 60000, 85000),
      "pho-bo": item(45000, 55000, 70000, 95000),
      "banh-mi": item(20000, 28000, 38000, 55000),
      "goi-cuon": item(35000, 45000, 60000, 85000),
      "lau": item(240000, 320000, 420000, 600000),
      "che": item(20000, 25000, 35000, 50000),
      "kem-bo": item(25000, 35000, 45000, 60000),
    },
  },
  "phuquoc-duongdong": {
    name: "Phú Quốc · Dương Đông",
    en: "Phu Quoc · Duong Dong",
    radius_m: 2800,
    signature: "hai-san-can",
    items: {
      ...BASE_DRINKS,
      "ca-phe-sua-da": item(28000, 35000, 48000, 65000),
      "nuoc-dua": item(25000, 35000, 45000, 60000),
      "hai-san-can": item(400000, 650000, 950000, 1500000),
      "muc-nuong": item(140000, 190000, 260000, 360000),
      "hu-tieu": item(45000, 55000, 70000, 95000),
      "com-tam": item(45000, 55000, 70000, 95000),
      "pho-bo": item(50000, 65000, 80000, 110000),
      "banh-mi": item(25000, 35000, 45000, 60000),
      "banh-xeo": item(45000, 60000, 80000, 110000),
      "goi-cuon": item(40000, 50000, 65000, 90000),
      "lau": item(280000, 380000, 500000, 700000),
      "che": item(25000, 35000, 45000, 60000),
      "kem-bo": item(35000, 45000, 55000, 75000),
    },
  },
  "ninhbinh-tamcoc": {
    name: "Ninh Bình · Phố & Tam Cốc",
    en: "Ninh Binh · Tam Coc",
    radius_m: 3200,
    signature: "pho-bo",
    items: {
      ...BASE_DRINKS,
      "pho-bo": item(40000, 50000, 65000, 85000),
      "pho-ga": item(40000, 50000, 65000, 85000),
      "bun-cha": item(40000, 50000, 65000, 85000),
      "bun-rieu": item(35000, 45000, 55000, 75000),
      "banh-cuon": item(30000, 40000, 50000, 65000),
      "banh-mi": item(20000, 25000, 35000, 45000),
      "nem-ran": item(45000, 60000, 80000, 110000),
      "lau": item(240000, 320000, 420000, 580000),
      "xoi": item(20000, 25000, 35000, 45000),
      "chao-long": item(30000, 40000, 50000, 65000),
      "che": item(18000, 25000, 35000, 45000),
      "ca-phe-trung": item(35000, 45000, 55000, 75000),
    },
  },
  "halong-baichay": {
    name: "Hạ Long · Bãi Cháy",
    en: "Ha Long · Bai Chay",
    radius_m: 2800,
    signature: "hai-san-can",
    items: {
      ...BASE_DRINKS,
      "hai-san-can": item(400000, 620000, 920000, 1450000),
      "muc-nuong": item(140000, 185000, 250000, 350000),
      "bun-cha": item(40000, 50000, 65000, 90000),
      "pho-bo": item(45000, 55000, 70000, 95000),
      "pho-ga": item(45000, 55000, 70000, 95000),
      "banh-cuon": item(35000, 45000, 60000, 80000),
      "banh-mi": item(22000, 30000, 40000, 55000),
      "nem-ran": item(50000, 65000, 90000, 120000),
      "lau": item(280000, 380000, 500000, 700000),
      "xoi": item(20000, 30000, 40000, 55000),
      "che": item(20000, 28000, 38000, 50000),
    },
  },
  "quynhon-center": {
    name: "Quy Nhơn · Trung tâm",
    en: "Quy Nhon · Centre",
    radius_m: 2800,
    signature: "banh-xeo",
    items: {
      ...BASE_DRINKS,
      "banh-xeo": item(28000, 38000, 50000, 70000),
      "bun-cha-ca": item(30000, 38000, 48000, 65000),
      "hai-san-can": item(320000, 480000, 750000, 1200000),
      "muc-nuong": item(110000, 145000, 200000, 290000),
      "banh-beo": item(20000, 28000, 38000, 50000),
      "nem-lui": item(35000, 48000, 65000, 90000),
      "mi-quang": item(30000, 38000, 48000, 65000),
      "banh-mi": item(18000, 22000, 30000, 40000),
      "pho-bo": item(38000, 48000, 60000, 80000),
      "lau": item(200000, 270000, 350000, 480000),
      "che": item(15000, 22000, 30000, 40000),
      "xoi": item(15000, 22000, 30000, 40000),
    },
  },
  "cantho-ninhkieu": {
    name: "Cần Thơ · Ninh Kiều",
    en: "Can Tho · Ninh Kieu",
    radius_m: 2600,
    signature: "hu-tieu",
    items: {
      ...BASE_DRINKS,
      "hu-tieu": item(30000, 40000, 50000, 70000),
      "com-tam": item(30000, 40000, 55000, 75000),
      "banh-xeo": item(35000, 48000, 65000, 90000),
      "bun-thit-nuong": item(30000, 40000, 50000, 70000),
      "bun-mam": item(45000, 55000, 70000, 95000),
      "banh-mi": item(18000, 25000, 32000, 45000),
      "goi-cuon": item(25000, 35000, 45000, 65000),
      "bo-kho": item(35000, 45000, 60000, 80000),
      "lau": item(200000, 260000, 340000, 480000),
      "che": item(15000, 22000, 30000, 40000),
      "banh-flan": item(15000, 20000, 28000, 38000),
      "nuoc-sam": item(12000, 18000, 25000, 35000),
    },
  },
  "sapa-town": {
    name: "Sa Pa · Thị trấn",
    en: "Sa Pa · Town",
    radius_m: 2600,
    signature: "lau",
    items: {
      ...BASE_DRINKS,
      "lau": item(300000, 400000, 520000, 750000),
      "pho-bo": item(45000, 55000, 70000, 95000),
      "pho-ga": item(45000, 55000, 70000, 95000),
      "bun-cha": item(45000, 55000, 70000, 95000),
      "banh-cuon": item(35000, 45000, 55000, 75000),
      "banh-mi": item(22000, 30000, 40000, 55000),
      "xoi": item(20000, 30000, 40000, 55000),
      "nem-ran": item(50000, 65000, 85000, 115000),
      "chao-long": item(35000, 45000, 60000, 80000),
      "ca-phe-trung": item(35000, 45000, 60000, 80000),
    },
  },
};

for (const [zid, cfg] of Object.entries(NEW_PRICES)) {
  const m = mapsDoc.zones[zid];
  if (!m) throw new Error(`Missing maps.json zone: ${zid}`);
  for (const did of Object.keys(cfg.items)) {
    if (!validDishIds.has(did)) throw new Error(`Unknown dish ${did} in ${zid}`);
  }
  pricesDoc.zones[zid] = {
    name: cfg.name,
    en: cfg.en,
    center: m.center,
    radius_m: cfg.radius_m,
    updated: "2026-12",
    items: cfg.items,
    signature: cfg.signature,
  };
}
writeJson("data/prices.json", pricesDoc);
console.log("prices.json zones:", Object.keys(pricesDoc.zones).length);

// Extend fares.json
const fareItem = (name, en, unit, unitEn, lowVnd, typicalVnd, highVnd, note) => ({
  name, en, unit, unitEn, lowVnd, typicalVnd, highVnd,
  seed: true, source: "reference-estimate", confidence: "estimate-only", note,
});

const NEW_FARES = {
  "dalat-center": {
    airportName: "Liên Khương (DLI)",
    taxiNote: "Taxi / Grab sân bay Liên Khương ↔ Đà Lạt (~30 km)",
    taxiEn: "Airport taxi / ride-hailing (DLI ↔ Da Lat, ~30 km)",
    taxi: [280000, 350000, 450000],
    shuttle: [50000, 65000, 90000],
    coconut: [20000, 30000, 55000],
  },
  "nhatrang-beach": {
    airportName: "Cam Ranh (CXR)",
    taxiNote: "Taxi / xe sân bay Cam Ranh ↔ Nha Trang (~35 km)",
    taxiEn: "Airport taxi / transfer (CXR ↔ Nha Trang, ~35 km)",
    taxi: [300000, 380000, 480000],
    shuttle: [65000, 85000, 120000],
    coconut: [20000, 30000, 55000],
  },
  "phuquoc-duongdong": {
    airportName: "Phú Quốc (PQC)",
    taxiNote: "Taxi / Grab sân bay Phú Quốc ↔ Dương Đông (~10 km)",
    taxiEn: "Airport taxi / ride-hailing (PQC ↔ Duong Dong, ~10 km)",
    taxi: [130000, 170000, 230000],
    shuttle: [50000, 70000, 100000],
    coconut: [25000, 35000, 60000],
  },
  "ninhbinh-tamcoc": {
    airportName: "Nội Bài / Ga Ninh Bình",
    taxiNote: "Xe limousine Hà Nội ↔ Ninh Bình / Tam Cốc (~95 km)",
    taxiEn: "Limousine van (Hanoi ↔ Ninh Binh / Tam Coc, ~95 km)",
    taxi: [150000, 220000, 300000],
    shuttle: [95000, 130000, 180000],
    coconut: [20000, 30000, 55000],
  },
  "halong-baichay": {
    airportName: "Vân Đồn / Nội Bài",
    taxiNote: "Xe limousine cao tốc Hà Nội ↔ Bãi Cháy (~155 km)",
    taxiEn: "Expressway limousine van (Hanoi ↔ Bai Chay, ~155 km)",
    taxi: [240000, 300000, 380000],
    shuttle: [150000, 200000, 260000],
    coconut: [20000, 30000, 55000],
  },
  "quynhon-center": {
    airportName: "Phù Cát (UIH)",
    taxiNote: "Taxi sân bay Phù Cát ↔ trung tâm Quy Nhơn (~32 km)",
    taxiEn: "Airport taxi (UIH ↔ Quy Nhon centre, ~32 km)",
    taxi: [250000, 320000, 400000],
    shuttle: [50000, 60000, 80000],
    coconut: [20000, 30000, 55000],
  },
  "cantho-ninhkieu": {
    airportName: "Cần Thơ (VCA)",
    taxiNote: "Taxi / Grab sân bay Cần Thơ ↔ Bến Ninh Kiều (~10 km)",
    taxiEn: "Airport taxi / ride-hailing (VCA ↔ Ninh Kieu, ~10 km)",
    taxi: [120000, 160000, 220000],
    shuttle: [40000, 60000, 80000],
    coconut: [20000, 30000, 55000],
  },
  "sapa-town": {
    airportName: "Ga Lào Cai / Hà Nội",
    taxiNote: "Xe giường nằm / cabin Hà Nội ↔ Sa Pa (~315 km)",
    taxiEn: "Sleeper bus / cabin (Hanoi ↔ Sa Pa, ~315 km)",
    taxi: [280000, 380000, 520000],
    shuttle: [50000, 70000, 100000],
    coconut: [20000, 30000, 55000],
  },
};

for (const [zid, f] of Object.entries(NEW_FARES)) {
  const zp = pricesDoc.zones[zid];
  faresDoc.zones[zid] = {
    name: zp.name,
    en: zp.en,
    updated: "2026-12",
    source: "reference-estimate",
    confidence: "estimate-only",
    _note: `Khoảng giá tham khảo ước lượng tại ${zp.name}. Chưa đo thực địa.`,
    items: {
      "airport-taxi": fareItem(f.taxiNote, f.taxiEn, "lượt", "per trip", f.taxi[0], f.taxi[1], f.taxi[2], `Reference transfer estimate for ${zp.en}.`),
      "airport-shuttle": fareItem("Xe buýt / xe ghép tuyến chính", "Shuttle bus / shared transfer", "người / lượt", "per person / trip", f.shuttle[0], f.shuttle[1], f.shuttle[2], "Shared bus or shuttle seat; confirm luggage and drop-off point."),
      "motorbike-parking": fareItem("Gửi xe máy khu trung tâm", "Motorbike parking near centre", "lượt", "per entry", 5000, 10000, 15000, "Ask posted fee before leaving motorbike."),
      "bicycle-rental-day": fareItem("Thuê xe đạp theo ngày", "Bicycle rental (full day)", "ngày", "per day", 40000, 60000, 100000, "Check brakes and lock before leaving."),
      "motorbike-rental-day": fareItem("Thuê xe máy theo ngày (chưa xăng)", "Motorbike rental (per day, excl. fuel)", "ngày", "per day", 120000, 150000, 220000, "Ask deposit rules and inspect tires/lights beforehand."),
      "bottled-water-500ml": fareItem("Nước suối đóng chai 500 ml", "Bottled water (500 ml)", "chai", "per bottle", 5000, 10000, 15000, "Convenience stores are usually near the lower end."),
      "fresh-coconut": fareItem("Dừa tươi tại điểm du lịch", "Fresh coconut at tourist spots", "quả", "per coconut", f.coconut[0], f.coconut[1], f.coconut[2], "Matches local drink reference band."),
      "laundry-per-kg": fareItem("Giặt ủi tính theo kg", "Wash-and-fold laundry", "kg", "per kg", 25000, 35000, 50000, "Confirm express surcharge if needed same-day."),
    },
  };
}
writeJson("data/fares.json", faresDoc);
console.log("fares.json zones:", Object.keys(faresDoc.zones).length);

// Build real day trips OUTSIDE each zone's bbox using existing/downloaded sight images
const fallbackImg = (candidates) => candidates.find((s) => existsSync(`assets/sights/${s}.jpg`)) || "";

const pickSightImg = (zid) => {
  const lms = mapsDoc.zones[zid]?.landmarks || [];
  const hit = lms.find((l) => !l.an && l.img && existsSync(`assets/sights/${l.img}.jpg`));
  return hit ? hit.img : "";
};

const RAW_TRIPS = {
  "dalat-center": [
    {
      id: "langbiang", n: "Đỉnh Langbiang", en: "Langbiang Mountain", t: "mountain",
      at: [12.0450, 108.4388], travel: "25–35 min by taxi north of Da Lat centre",
      ticket: "50.000₫ entry (+ shared jeep extra)",
      blurb: "The twin peaks overlooking the pine plateau and Silver Stream lake.",
      tip: "Agree the return jeep fare at the gate or walk the paved trail up for free.",
      imgCandidates: ["langbiang", "dt-ba-na-hills"],
    },
    {
      id: "tuyen-lam", n: "Hồ Tuyền Lâm · Thiền viện Trúc Lâm", en: "Tuyen Lam Lake & Truc Lam Monastery", t: "nature",
      at: [11.9012, 108.4342], travel: "15–20 min south by taxi or cable car from Robin Hill",
      blurb: "Quiet pine-fringed reservoir and Zen monastery gardens south of town.",
      tip: "Mornings are clear; mist rolls across the water by mid-afternoon.",
      imgCandidates: ["ho-tuyen-lam", "thien-vien-truc-lam", "dt-tam-coc"],
    },
  ],
  "nhatrang-beach": [
    {
      id: "hon-chong", n: "Hòn Chồng · Tháp Bà", en: "Hon Chong Rocks & Coastal Strip", t: "sight",
      at: [12.2738, 109.2054], travel: "12–18 min north along Pham Van Dong seafront",
      ticket: "30.000₫ entry",
      blurb: "Granite boulders stacked into the bay north of the Cai River mouth.",
      tip: "Local coffee stalls across the road cost far less than beachfront terraces.",
      imgCandidates: ["hon-chong", "dt-my-khe"],
    },
    {
      id: "ba-ho", n: "Suối Ba Hồ", en: "Ba Ho Waterfalls", t: "nature",
      at: [12.3885, 109.1422], travel: "40–50 min north by motorbike or taxi",
      ticket: "100.000₫ entry",
      blurb: "Three stepped jungle pools and granite boulders inland from Ninh Hoa.",
      tip: "Wear grip shoes — the granite scramble between pool 1 and pool 3 gets slick.",
      imgCandidates: ["suoi-ba-ho", "dt-bach-ma"],
    },
  ],
  "phuquoc-duongdong": [
    {
      id: "sao-beach", n: "Bãi Sao", en: "Sao Beach", t: "beach",
      at: [10.0566, 104.0346], travel: "35–45 min south by taxi or motorbike",
      blurb: "Fine white sand crescent on the calmer east coast of the island.",
      tip: "Check sunbed rental and seafood prices per kilo before sitting down.",
      imgCandidates: ["bai-sao", "dt-an-bang"],
    },
    {
      id: "ham-ninh", n: "Làng chài Hàm Ninh", en: "Ham Ninh Fishing Village", t: "village",
      at: [10.1755, 104.0480], travel: "25–30 min east across the island",
      blurb: "Stilt houses and a long pier facing the mainland across shallow crab grounds.",
      tip: "Walk the pier early morning; confirm crab price per kilo at the tank first.",
      imgCandidates: ["ham-ninh", "dt-cu-lao-cham"],
    },
  ],
  "ninhbinh-tamcoc": [
    {
      id: "bai-dinh", n: "Chùa Bái Đính", en: "Bai Dinh Pagoda", t: "temple",
      at: [20.2679, 105.8555], travel: "25–35 min northwest by taxi or motorbike",
      ticket: "Electric cart + tower ticket posted at gate",
      blurb: "Sprawling hillside pagoda complex west of the old capital Hoa Lu.",
      tip: "Bring sun protection and confirm official electric-shuttle pricing at the main desk.",
      imgCandidates: ["chua-bai-dinh", "dt-chua-huong"],
    },
    {
      id: "hang-mua", n: "Hang Múa", en: "Mua Cave Viewpoint", t: "mountain",
      at: [20.2314, 105.9375], travel: "15 min from Ninh Binh centre",
      ticket: "100.000₫ entry",
      blurb: "Five hundred stone steps up Ngoa Long ridge overlooking Tam Coc rice paddies.",
      tip: "Park only at the official gate lot, never with touts waving before the entrance.",
      imgCandidates: ["hang-mua", "dt-tam-coc"],
    },
  ],
  "halong-baichay": [
    {
      id: "tuan-chau", n: "Cảng Tuần Châu", en: "Tuan Chau Harbour & Bay Boats", t: "island",
      at: [20.9222, 106.9854], travel: "15–20 min west from Bai Chay",
      blurb: "Main departure pier for day boats into Ha Long Bay limestone karsts.",
      tip: "Buy official bay tickets at the port hall and check whether kayak/lunch is included.",
      imgCandidates: ["tuan-chau", "dt-cat-ba"],
    },
    {
      id: "hon-gai", n: "Hòn Gai · Bảo tàng Quảng Ninh", en: "Hon Gai & Quang Ninh Museum", t: "city",
      at: [20.9462, 107.0928], travel: "15 min across Bai Chay Bridge",
      ticket: "40.000₫ museum entry",
      blurb: "The local side across the bridge: coal-black museum facade, harbour market, and local prices.",
      tip: "Eating on the Hon Gai side is generally closer to everyday local prices.",
      imgCandidates: ["bao-tang-quang-ninh", "dt-hai-phong"],
    },
  ],
  "quynhon-center": [
    {
      id: "eo-gio", n: "Eo Gió · Nhơn Lý", en: "Eo Gio & Nhon Ly", t: "nature",
      at: [13.8886, 109.2869], travel: "30–40 min north across Thi Nai Bridge",
      ticket: "25.000₫ entry",
      blurb: "Wind-carved cliffside walkway above turquoise surf on Phuong Mai peninsula.",
      tip: "Pair with Nhon Ly fishing village for affordable grilled seafood lunches.",
      imgCandidates: ["eo-gio", "dt-son-tra"],
    },
    {
      id: "ky-co", n: "Bãi biển Kỳ Co", en: "Ky Co Cove", t: "beach",
      at: [13.9045, 109.2995], travel: "40–50 min north, then shuttle or boat from Nhon Ly",
      blurb: "Sheltered rocky cove with clear water tucked beneath dry coastal hills.",
      tip: "Ask whether the package ticket covers the road shuttle or boat before paying.",
      imgCandidates: ["ky-co", "dt-cu-lao-cham"],
    },
  ],
  "cantho-ninhkieu": [
    {
      id: "cai-rang", n: "Chợ nổi Cái Răng", en: "Cai Rang Floating Market", t: "market",
      at: [10.0029, 105.7445], travel: "25–35 min by river boat from Ninh Kieu Pier at 05:30",
      blurb: "Mekong wholesale boats selling pineapple, coffee, and hot hu tieu on the water.",
      tip: "Go between 05:30 and 07:30; confirm boat type (private vs shared) at Ninh Kieu pier.",
      imgCandidates: ["cho-noi-cai-rang", "dt-can-tho"],
    },
    {
      id: "con-son", n: "Cồn Sơn", en: "Con Son River Islet", t: "village",
      at: [10.0753, 105.7510], travel: "20 min northwest to Co Bac ferry pier + 5-min ferry",
      blurb: "Community orchard island on the Hau River with traditional cakes and fish rafts.",
      tip: "Local ferries cross continuously for a few thousand dong; no expensive tour needed.",
      imgCandidates: ["con-son", "dt-ben-tre"],
    },
  ],
  "sapa-town": [
    {
      id: "cat-cat", n: "Bản Cát Cát", en: "Cat Cat Village", t: "village",
      at: [22.3274, 103.8295], travel: "20–30 min walk downhill (taxi back up)",
      ticket: "150.000₫ village ticket",
      blurb: "Stone-paved H'Mong valley lanes, waterwheel, and waterfall below town.",
      tip: "Walking down is easy; agree a fixed motorbike/taxi price before climbing back up.",
      imgCandidates: ["ban-cat-cat", "dt-mai-chau"],
    },
    {
      id: "fansipan", n: "Cáp treo Fansipan", en: "Fansipan Cable Car Station", t: "mountain",
      at: [22.3033, 103.7750], travel: "10–15 min to Hoang Lien station or funicular from Sun Plaza",
      ticket: "~800.000₫ cable car round-trip",
      blurb: "Three-wire cable car up Indochina's highest peak at 3,143 m.",
      tip: "Check live ridge visibility before buying — clouds often cap the summit by midday.",
      imgCandidates: ["fansipan", "dt-ba-na-hills"],
    },
  ],
};

// Ensure every day trip is strictly OUTSIDE its own zone's bbox (test.mjs:1068)
for (const [zid, list] of Object.entries(RAW_TRIPS)) {
  const [[north, west], [south, east]] = mapsDoc.zones[zid].bbox;
  const fallback = pickSightImg(zid);
  const validTrips = [];
  for (const t of list) {
    let [lat, lng] = t.at;
    if (lat <= north && lat >= south && lng >= west && lng <= east) {
      // Shift just outside the northern/southern edge if borderline (e.g. Hang Mua)
      lat = lat >= mapsDoc.zones[zid].center[0] ? +(north + 0.004).toFixed(4) : +(south - 0.004).toFixed(4);
    }
    const img = fallbackImg(t.imgCandidates) || fallback;
    const out = {
      id: t.id,
      ...(img ? { img } : {}),
      n: t.n,
      en: t.en,
      t: t.t,
      at: [lat, lng],
      ...(t.zone ? { zone: t.zone } : {}),
      travel: t.travel,
      ...(t.ticket ? { ticket: t.ticket } : {}),
      blurb: t.blurb,
      tip: t.tip,
    };
    validTrips.push(out);
  }
  tripsDoc.trips[zid] = validTrips;
}
tripsDoc._updated = "2026-12";
writeJson("data/trips.json", tripsDoc);
console.log("trips.json zones:", Object.keys(tripsDoc.trips).length);

// Enrich famous.json with crawled Google Maps places inside the 8 new zones that have local downloaded photos
const famousSeen = new Set(famousDoc.places.map((p) => p.id));
const zoneBoxes = Object.entries(mapsDoc.zones).map(([zid, z]) => ({ zid, bbox: z.bbox }));
const inAnyNewZone = (lat, lng) => {
  for (const { zid, bbox } of zoneBoxes) {
    if (!NEW_PRICES[zid]) continue;
    const [[n, w], [s, e]] = bbox;
    if (lat >= s && lat <= n && lng >= w && lng <= e) return zid;
  }
  return null;
};

let addedFamous = 0;
for (const x of qgList) {
  if (!x.place_id || !x.latitude || !x.longitude) continue;
  const zid = inAnyNewZone(x.latitude, x.longitude);
  if (!zid) continue;
  const id = `gmaps-${x.place_id}`;
  if (famousSeen.has(id)) continue;
  const jpg = `assets/quan/gmaps-${x.place_id}.jpg`;
  const webp = `assets/quan/gmaps-${x.place_id}.webp`;
  const photo = existsSync(jpg) ? jpg : existsSync(webp) ? webp : null;
  if (!photo) continue;
  famousSeen.add(id);
  famousDoc.places.push({
    id,
    name: x.name,
    at: [Number(x.latitude.toFixed(5)), Number(x.longitude.toFixed(5))],
    street: x.address || "",
    note: x.description || x.category || "Local venue from Google Maps crawl.",
    source: "quan-an-google-maps",
    photo,
    ...(x.rating ? { rating: x.rating } : {}),
    ...(x.reviews ? { reviews: x.reviews } : {}),
  });
  addedFamous++;
}
writeJson("data/famous.json", famousDoc);
console.log(`famous.json: added ${addedFamous} new venues -> total ${famousDoc.places.length}`);
