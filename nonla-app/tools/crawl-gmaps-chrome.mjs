#!/usr/bin/env node
/* ═══════════════════════════════════════════════════════════════
   crawl-gmaps-chrome.mjs — Import unused places from
   D:/Claude/google_maps_vietnam_data/vietnam_top_places.json and
   crawl fresh Google Maps listings + photos across 8 tourist cities
   via headless Chrome CDP (stops cleanly if CAPTCHA appears).
   ═══════════════════════════════════════════════════════════════ */
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync } from "fs";
import { spawn } from "child_process";
import { chdir } from "process";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

chdir(join(dirname(fileURLToPath(import.meta.url)), ".."));

const CHROME = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const CDP_PORT = 9237;
const PROFILE_DIR = join(process.cwd(), "data/_overpass_cache/gmaps-chrome");

const QUERIES = [
  { q: "quán ăn ngon Đà Lạt", center: [11.9404, 108.4383], province: "Lâm Đồng / Đà Lạt", kind: "eat" },
  { q: "địa điểm tham quan Đà Lạt", center: [11.9404, 108.4383], province: "Lâm Đồng / Đà Lạt", kind: "sight" },
  { q: "quán hải sản Nha Trang Trần Phú", center: [12.2435, 109.1938], province: "Khánh Hòa / Nha Trang", kind: "eat" },
  { q: "địa điểm du lịch Nha Trang", center: [12.2435, 109.1938], province: "Khánh Hòa / Nha Trang", kind: "sight" },
  { q: "quán ăn hải sản Dương Đông Phú Quốc", center: [10.2160, 103.9604], province: "Kiên Giang / Phú Quốc", kind: "eat" },
  { q: "địa điểm du lịch Phú Quốc", center: [10.2160, 103.9604], province: "Kiên Giang / Phú Quốc", kind: "sight" },
  { q: "quán ăn ngon Ninh Bình Tam Cốc", center: [20.2340, 105.9490], province: "Ninh Bình", kind: "eat" },
  { q: "địa điểm du lịch Ninh Bình", center: [20.2340, 105.9490], province: "Ninh Bình", kind: "sight" },
  { q: "quán ăn hải sản Bãi Cháy Hạ Long", center: [20.9558, 107.0500], province: "Quảng Ninh / Hạ Long", kind: "eat" },
  { q: "địa điểm du lịch Bãi Cháy Hạ Long", center: [20.9558, 107.0500], province: "Quảng Ninh / Hạ Long", kind: "sight" },
  { q: "quán ăn đặc sản Quy Nhơn", center: [13.7731, 109.2264], province: "Bình Định / Quy Nhơn", kind: "eat" },
  { q: "địa điểm du lịch Quy Nhơn", center: [13.7731, 109.2264], province: "Bình Định / Quy Nhơn", kind: "sight" },
  { q: "quán ăn ngon Ninh Kiều Cần Thơ", center: [10.0337, 105.7697], province: "Cần Thơ", kind: "eat" },
  { q: "địa điểm du lịch Cần Thơ", center: [10.0337, 105.7697], province: "Cần Thơ", kind: "sight" },
  { q: "quán ăn ngon Sa Pa", center: [22.3366, 103.8468], province: "Lào Cai / Sa Pa", kind: "eat" },
  { q: "địa điểm du lịch Sa Pa", center: [22.3366, 103.8468], province: "Lào Cai / Sa Pa", kind: "sight" },
];

const qgPath = "data/_crawl/quan-an-google-maps.json";
const vpPath = "data/_crawl/vietnam_places_expanded.json";
const tpPath = "D:/Claude/google_maps_vietnam_data/vietnam_top_places.json";

const qg = JSON.parse(readFileSync(qgPath, "utf8"));
const vp = JSON.parse(readFileSync(vpPath, "utf8"));
const qgSeen = new Set(qg.map((x) => x.place_id).filter(Boolean));
const vpSeen = new Set(vp.map((x) => x.place_id).filter(Boolean));

// Step A: import unused places from vietnam_top_places.json
let importedTp = 0;
if (existsSync(tpPath)) {
  const tp = JSON.parse(readFileSync(tpPath, "utf8"));
  for (const x of tp) {
    if (!x.place_id || !x.name || !x.latitude || !x.longitude) continue;
    if (!vpSeen.has(x.place_id)) {
      vpSeen.add(x.place_id);
      vp.push(x);
      importedTp++;
    }
  }
}
console.log(`Imported ${importedTp} new places from vietnam_top_places.json -> vp total: ${vp.length}`);

// Step B: live headless Chrome CDP crawl on Google Maps
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function connectCdp() {
  for (let i = 0; i < 30; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`);
      if (r.ok) {
        const list = await r.json();
        const page = list.find((t) => t.type === "page") || list[0];
        if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
      }
    } catch {}
    await sleep(300);
  }
  throw new Error("Chrome CDP not ready");
}

function makeClient(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let seq = 0;
  const pending = new Map();
  const ready = new Promise((res, rej) => {
    ws.addEventListener("open", res);
    ws.addEventListener("error", rej);
  });
  ws.addEventListener("message", (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { res, rej } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) rej(new Error(msg.error.message));
      else res(msg.result);
    }
  });
  const call = async (method, params = {}) => {
    await ready;
    const id = ++seq;
    ws.send(JSON.stringify({ id, method, params }));
    return new Promise((res, rej) => pending.set(id, { res, rej }));
  };
  return { call, close: () => ws.close() };
}

if (existsSync(PROFILE_DIR)) rmSync(PROFILE_DIR, { recursive: true, force: true });
mkdirSync(PROFILE_DIR, { recursive: true });

const chrome = spawn(
  CHROME,
  [
    "--headless=new",
    "--disable-gpu",
    `--remote-debugging-port=${CDP_PORT}`,
    `--user-data-dir=${PROFILE_DIR}`,
    "--window-size=1280,900",
    "--lang=vi",
    "about:blank",
  ],
  { stdio: "ignore" }
);

let addedEat = 0;
let addedSight = 0;
let hitCaptcha = false;

try {
  const wsUrl = await connectCdp();
  const cdp = makeClient(wsUrl);
  await cdp.call("Page.enable");
  await cdp.call("Runtime.enable");

  for (const item of QUERIES) {
    const url = `https://www.google.com/maps/search/${encodeURIComponent(item.q)}/@${item.center[0]},${item.center[1]},14z?hl=vi`;
    await cdp.call("Page.navigate", { url });
    await sleep(4200);

    // Check for CAPTCHA / sorry gate immediately
    const chk = await cdp.call("Runtime.evaluate", {
      expression: `({ url: location.href, hasCaptcha: /sorry\\/index|recaptcha/i.test(location.href + ' ' + document.title), count: document.querySelectorAll('.Nv2PK').length })`,
      returnByValue: true,
    });
    const info = chk?.result?.value || {};
    if (info.hasCaptcha) {
      console.log(`CAPTCHA detected on "${item.q}" — stopping Google Maps crawl cleanly.`);
      hitCaptcha = true;
      break;
    }

    // Scroll results feed to load ~20+ cards
    for (let s = 0; s < 3; s++) {
      await cdp.call("Runtime.evaluate", {
        expression: `(() => { const f = document.querySelector('[role="feed"]'); if (f) f.scrollTop = f.scrollHeight; })()`,
      });
      await sleep(1600);
    }

    const ext = await cdp.call("Runtime.evaluate", {
      expression: `(() => {
        const cards = [...document.querySelectorAll('.Nv2PK')];
        return cards.map((c) => {
          const a = c.querySelector('a.hfpxzc') || c.querySelector('a[href*="/maps/place/"]');
          const href = a?.getAttribute('href') || '';
          const pid = (href.match(/!19s(ChIJ[\\w-]+)/) || [])[1] || '';
          const ll = href.match(/!3d(-?\\d+\\.\\d+)!4d(-?\\d+\\.\\d+)/);
          const name = a?.getAttribute('aria-label')?.trim() || c.querySelector('.qBF1Pd')?.textContent?.trim() || '';
          const ratingTxt = c.querySelector('.MW4etd')?.textContent?.trim() || '';
          const revTxt = c.querySelector('.UY7F9')?.textContent?.replace(/[^0-9]/g, '') || '';
          const img = c.querySelector('img[src*="googleusercontent.com"]')?.getAttribute('src') || '';
          const lines = [...c.querySelectorAll('.W4Efsd')].map((e) => e.textContent.trim()).filter(Boolean);
          return {
            name,
            place_id: pid,
            latitude: ll ? Number(ll[1]) : null,
            longitude: ll ? Number(ll[2]) : null,
            rating: ratingTxt ? Number(ratingTxt.replace(',', '.')) : null,
            reviews: revTxt ? Number(revTxt) : 0,
            photo_url: img,
            rawLines: lines.slice(0, 4),
            maps_url: pid ? ('https://www.google.com/maps/place/?q=place_id:' + pid) : href,
          };
        }).filter((x) => x.place_id && x.name && Number.isFinite(x.latitude) && Number.isFinite(x.longitude));
      })()`,
      returnByValue: true,
    });

    const rows = ext?.result?.value || [];
    let qNew = 0;
    for (const r of rows) {
      const cleanPhoto = r.photo_url ? r.photo_url.replace(/=w\d+-h\d+[^=]*$/, "=w500-h350-k-no") : "";
      const category = (r.rawLines?.[1] || "").split("·")[0]?.trim() || (item.kind === "eat" ? "Nhà hàng" : "Điểm thu hút khách du lịch");
      const address = (r.rawLines?.[1] || "").split("·").slice(1).join("·").trim() || item.province;
      const obj = {
        name: r.name,
        group: item.kind === "eat" ? "Quán ăn / Ẩm thực" : "Địa điểm du lịch",
        category,
        all_categories: category,
        rating: r.rating || 0,
        reviews: r.reviews || 0,
        address,
        province: item.province,
        phone: "",
        status: "",
        opening_schedule: "",
        photo_url: cleanPhoto,
        website: "",
        description: "",
        latitude: r.latitude,
        longitude: r.longitude,
        maps_url: r.maps_url,
        place_id: r.place_id,
      };
      if (item.kind === "eat") {
        if (!qgSeen.has(r.place_id)) {
          qgSeen.add(r.place_id);
          qg.push(obj);
          addedEat++;
          qNew++;
        }
      } else {
        if (!vpSeen.has(r.place_id)) {
          vpSeen.add(r.place_id);
          vp.push(obj);
          addedSight++;
          qNew++;
        }
      }
    }
    console.log(`  "${item.q}": ${rows.length} cards, +${qNew} new`);
    await sleep(1000);
  }
  cdp.close();
} finally {
  try { chrome.kill(); } catch {}
}

writeFileSync(qgPath, JSON.stringify(qg, null, 2) + "\n", "utf8");
writeFileSync(vpPath, JSON.stringify(vp, null, 2) + "\n", "utf8");
console.log(`DONE Google Maps crawl: +${addedEat} new eateries (total ${qg.length}), +${importedTp + addedSight} new places (total ${vp.length}), captcha=${hitCaptcha}`);
