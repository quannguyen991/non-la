#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const APP = path.join(GOC, "nonla-app");
const OUT = process.env.NONLA_PAGES_OUT ? path.resolve(process.env.NONLA_PAGES_OUT) : path.join(APP, ".pages-build");
const args = new Set(process.argv.slice(2));
const skipTests = args.has("--skip-tests");
const dryRun = args.has("--dry-run");

function run(cmd, cmdArgs, cwd) {
  const isWin = process.platform === "win32";
  const res = isWin
    ? spawnSync("cmd.exe", ["/d", "/s", "/c", [cmd, ...cmdArgs].join(" ")], { cwd, stdio: "inherit" })
    : spawnSync(cmd, cmdArgs, { cwd, stdio: "inherit" });
  if (res.status !== 0) {
    throw new Error(`Command failed (${res.status}): ${cmd} ${cmdArgs.join(" ")}`);
  }
}

if (!skipTests) {
  console.log("── Running 4 verification gates ──");
  run("node", ["test.mjs"], APP);
  run("node", ["test-features.mjs"], APP);
  run("node", ["tools/soat-ho-so.mjs"], GOC);
  run("node", ["tools/ke-khai.mjs"], GOC);
}

console.log("── Building clean .pages-build bundle ──");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const rootExts = new Set([".html", ".js", ".css", ".png", ".svg", ".ico"]);
const rootExact = new Set(["manifest.json", "package.json", "robots.txt", "sitemap.xml", "_headers"]);
const excludeRootJs = new Set(["test.mjs", "test-features.mjs", "audit.js"]);

for (const ent of fs.readdirSync(APP, { withFileTypes: true })) {
  if (!ent.isFile()) continue;
  const ext = path.extname(ent.name);
  if ((rootExts.has(ext) || rootExact.has(ent.name)) && !excludeRootJs.has(ent.name)) {
    fs.copyFileSync(path.join(APP, ent.name), path.join(OUT, ent.name));
  }
}

for (const dir of ["api", "functions", "assets", "tien-model", "web"]) {
  const src = path.join(APP, dir);
  if (fs.existsSync(src)) fs.cpSync(src, path.join(OUT, dir), { recursive: true });
}

const dataOut = path.join(OUT, "data");
fs.mkdirSync(dataOut, { recursive: true });
const excludeData = new Set(["_menu_survey_raw.json", "_osm_raw_zones.json"]);
for (const ent of fs.readdirSync(path.join(APP, "data"), { withFileTypes: true })) {
  if (!ent.isFile()) continue;
  const ext = path.extname(ent.name);
  if (ext !== ".csv" && ext !== ".bak" && !excludeData.has(ent.name)) {
    fs.copyFileSync(path.join(APP, "data", ent.name), path.join(dataOut, ent.name));
  }
}

const crawlOut = path.join(dataOut, "_crawl");
fs.mkdirSync(crawlOut, { recursive: true });
for (const f of [
  "quan-an-google-maps.json",
  "quan_an_mo_rong.json",
  "gia-mien-trung.json",
  "social_travel_insights.json",
  "su_kien_vietnam.json",
  "vui_choi_vietnam.json",
  "khach_san_vietnam.json",
  "tiktok_reviews.json",
  "fb_travel_tips.json",
  "gmaps_top_reviews.json",
  "vietnam_places_expanded.json",
]) {
  const src = path.join(APP, "data", "_crawl", f);
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(crawlOut, f));
}

const keyFile = path.resolve(GOC, "..", ".secrets", "maptiler.key");
const cfgOut = path.join(OUT, "config.js");
if (fs.existsSync(keyFile) && fs.existsSync(cfgOut)) {
  const key = fs.readFileSync(keyFile, "utf8").trim();
  const raw = fs.readFileSync(cfgOut, "utf8");
  fs.writeFileSync(cfgOut, raw.replace(/MAPTILER_KEY\s*=\s*""/, `MAPTILER_KEY = "${key}"`), "utf8");
  console.log("Injected MAPTILER_KEY into .pages-build/config.js");
}

let files = 0;
let bytes = 0;
let big = 0;
function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p);
    else {
      files++;
      const sz = fs.statSync(p).size;
      bytes += sz;
      if (sz >= 26214400) big++;
    }
  }
}
walk(OUT);
console.log(`BUNDLE_FILES=${files} TOTAL_MB=${(bytes / 1048576).toFixed(2)} BIG_FILES=${big}`);
if (files >= 20000 || big > 0) {
  throw new Error(`Cloudflare Pages limit exceeded: files=${files}, big=${big}`);
}

if (!dryRun) {
  console.log("── Deploying to Cloudflare Pages (nonla / main) ──");
  run("npx", ["-y", "wrangler@latest", "pages", "deploy", ".", "--project-name=nonla", "--branch=main", "--commit-dirty=true"], OUT);
}
