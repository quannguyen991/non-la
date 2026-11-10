// Sinh lại các thẻ <link rel="modulepreload"> trong index.html từ đồ thị import
// tĩnh đi ra từ app.js. Chạy sau khi thêm/bớt import: node tools/preload-modules.mjs
// Để trình duyệt tải song song cả cây module ngay từ đầu, thay vì đi từng tầng.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const seen = new Set();
const re = /(?:import|export)\s[^;]*?from\s*["'](\.{1,2}\/[^"']+)["']|import\s*["'](\.{1,2}\/[^"']+)["']/g;
function walk(f) {
  if (seen.has(f)) return; seen.add(f);
  for (const m of readFileSync(join(root, f), "utf8").matchAll(re)) {
    const spec = m[1] || m[2];
    if (!/\.m?js$/.test(spec)) continue;
    const t = normalize(join(dirname(f), spec)).split("\\").join("/");
    if (existsSync(join(root, t))) walk(t);
  }
}
walk("app.js");
const mods = [...seen].filter((m) => m !== "app.js").sort();
const block = ["  <!-- modulepreload:begin (tools/preload-modules.mjs sinh lại khi đổi đồ thị import) -->",
  ...mods.map((m) => `  <link rel="modulepreload" href="${m}">`), "  <!-- modulepreload:end -->"].join("\n");
const file = join(root, "index.html");
let h = readFileSync(file, "utf8");
h = h.replace(/  <!-- modulepreload:begin[\s\S]*?modulepreload:end -->/, block);
writeFileSync(file, h);
console.log(`modulepreload: ${mods.length} module`);
