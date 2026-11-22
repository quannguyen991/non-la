// Ghi danh sách ảnh món thật (assets/food/*.webp) vào assets/index.json → trường "food".
// App chỉ đòi ảnh nào có trong danh sách này; món chưa có thì rơi về ảnh cũ.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
const idx = JSON.parse(readFileSync("assets/index.json", "utf8"));
idx.food = readdirSync("assets/food").filter((f) => f.endsWith(".webp"))
  .map((f) => f.replace(/\.webp$/, "")).sort();
writeFileSync("assets/index.json", JSON.stringify(idx, null, 2) + "\n", "utf8");
console.log(`assets/index.json: ${idx.food.length} ảnh món thật`);
