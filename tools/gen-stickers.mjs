/* ═══════════════════════════════════════════════════════════════
   gen-stickers.mjs — sinh NHÃN DÁN die-cut cho bộ màn giới thiệu kiểu
   "nhật ký chuyến đi" (assets/stickers/*.webp, nền trong suốt).

   Khác gen-intro.mjs: ở đó tranh cảnh tan mép vào giấy; ở đây mỗi tấm là
   MỘT vật đứng một mình có viền trắng bo — nhãn dán thật. Chữ không bao
   giờ nằm trong ảnh (model viết ra rác); nhãn chữ do welcome.js dựng bằng HTML.

   Chạy:
     node tools/gen-stickers.mjs --dry          # xem sẽ sinh gì
     node tools/gen-stickers.mjs all            # cả bộ, bỏ qua tấm đã có
     node tools/gen-stickers.mjs pho,non-la     # vài tấm
   --force vẽ đè · --model gpt-image-1.5 · --quality medium|high
   Khoá đọc từ OPENAI_API_KEY hoặc D:/Claude/.secrets/openai.{key,base}.
   ═══════════════════════════════════════════════════════════════ */
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "nonla-app/assets/stickers");
const TRIM = join(ROOT, "tools/sticker-trim.py");
const rs = (p) => readFileSync(p, "utf8").replace(/^\uFEFF/, "").trim();
const KEY_FILE = "D:/Claude/.secrets/openai.key";
const BASE_FILE = "D:/Claude/.secrets/openai.base";
const key = () => process.env.OPENAI_API_KEY?.trim() || (existsSync(KEY_FILE) ? rs(KEY_FILE) : null);
const base = () => (process.env.OPENAI_BASE_URL
  || (existsSync(BASE_FILE) ? rs(BASE_FILE) : "https://api.openai.com/v1")).replace(/\/+$/, "");

const STYLE = "Cute die-cut sticker illustration, hand-painted gouache and watercolour with soft ink "
  + "outlines, warm storybook look, palette of ivory, ochre yellow, terracotta, sage and deep forest "
  + "green with small touches of lacquer red and antique gold. A thick clean white sticker border "
  + "follows the silhouette, with a very soft drop shadow. ONE single object, centred, filling the "
  + "frame with a small margin, isolated on a fully transparent background. "
  + "No text, no letters, no numbers, no watermark, no signature, no frame, no extra objects. Subject: ";

const S = {
  "chua-cau": "the Japanese Covered Bridge of Hội An, ochre tiled roof with upturned eaves over a small arched wooden bridge, two tiny red lanterns, jade water below",
  lantern: "a glowing Hội An silk lantern, round and red with gold tassels, soft warm light",
  "non-la": "a Vietnamese conical palm-leaf hat nón lá seen slightly from the side, pale straw colour, fine weave, a dark green silk chin strap",
  plane: "a small folded paper aeroplane in cream paper with a dotted flight trail curling behind it",
  camera: "a vintage film camera in cream and forest green leather with a gold lens ring",
  pho: "a steaming bowl of Vietnamese phở bò in a blue-and-white ceramic bowl, herbs and lime on top, chopsticks resting across",
  "ca-phe": "a Vietnamese egg coffee in a small glass cup on a saucer, creamy golden foam on top, a tiny spoon",
  "banh-mi": "a crusty Vietnamese bánh mì baguette sandwich cut open showing pickled carrot, herbs and pâté, wrapped in a strip of paper",
  "thap-rua": "Tháp Rùa, the small three-storey Turtle Tower on a tiny island in Hoàn Kiếm lake in Hanoi, weathered ochre-grey stone, a bit of willow branch",
  "cau-rong": "the Dragon Bridge of Đà Nẵng, a long golden steel dragon arching over a river, seen from the side, sunset sky behind it",
  "ha-long": "a traditional wooden junk boat with brown sails on a calm green bay, two limestone karst islands behind",
  "hoa-sen": "a pink lotus flower with two green leaves, floating on a tiny patch of water",
  tem: "a postage-stamp shaped label with a perforated edge showing a small painted view of a lantern-lit Hội An street, no text anywhere",
  washi: "a short strip of washi masking tape in pale sage green with a tiny gold lotus pattern, torn zig-zag ends, slightly translucent",
  "xe-dap": "an old-fashioned Vietnamese bicycle with a woven basket full of yellow flowers on the front",
};

const argv = process.argv.slice(2);
const flag = (n, d) => { const i = argv.indexOf(n); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
const which = argv[0] && !argv[0].startsWith("--") ? argv[0] : "all";
const picked = which === "all" ? Object.keys(S) : which.split(",");
const bad = picked.filter((n) => !S[n]);
if (bad.length) { console.error(`Không có: ${bad.join(", ")}\nCó: ${Object.keys(S).join(", ")}`); process.exit(1); }
const out = (n) => join(OUT, `${n}.webp`);
const todo = argv.includes("--force") ? picked : picked.filter((n) => !existsSync(out(n)));
console.log(`${todo.length}/${picked.length} nhãn dán cần sinh`);
if (argv.includes("--dry")) { todo.forEach((n) => console.log("  ·", n)); process.exit(0); }

const k = key();
if (!k) { console.error("Chưa có khoá (OPENAI_API_KEY hoặc D:/Claude/.secrets/openai.key)"); process.exit(2); }
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function gen(prompt) {
  const errs = [];
  for (let t = 0; t < 3; t++) {
    if (t) await sleep(1500 * t * t);
    const r = await fetch(`${base()}/images/generations`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${k}` },
      body: JSON.stringify({ model: flag("--model", "gpt-image-1.5"), prompt, size: "1024x1024", n: 1,
        quality: flag("--quality", "medium"), output_format: "png", background: "transparent" }),
    });
    if (!r.ok) {
      const msg = (await r.text()).replace(/\s+/g, " ").slice(0, 200);
      errs.push(`${r.status}: ${msg}`);
      if (r.status === 429 || r.status >= 500) continue;
      break; // 400/401/403: thử lại cũng vậy
    }
    const b64 = (await r.json()).data?.[0]?.b64_json;
    if (b64) return Buffer.from(b64, "base64");
    errs.push("phản hồi không có ảnh");
  }
  throw new Error(errs.join(" | "));
}

let ok = 0, fail = 0;
for (const n of todo) {
  const raw = join(OUT, `_raw-${n}.png`);
  try {
    writeFileSync(raw, await gen(STYLE + S[n]));
    const r = spawnSync("python", [TRIM, raw, out(n)], { encoding: "utf8" });
    if (r.status !== 0) throw new Error((r.stderr || "").trim().slice(0, 200));
    rmSync(raw, { force: true }); ok++;
    console.log(`  ok   ${n}  ${r.stdout.trim()}`);
  } catch (e) {
    fail++; console.log(`  FAIL ${n}  ${e.message}`);
    if (/ 40[13]:/.test(e.message)) break; // lỗi khoá/quyền: các tấm sau cũng hỏng
  }
}
console.log(`\n${ok} tấm · ${fail} lỗi`);
process.exit(fail && !ok ? 1 : 0);
