/* ═══════════════════════════════════════════════════════════════
   chuyendi-trang.js — chuyến đi đã lên kế hoạch, kể lại thành MỘT trang HTML

   Cùng ba luật với hanhtrinh.js:
   1. MỌI THỨ LÀ DỮ LIỆU CỦA CHÍNH NGƯỜI ĐỌC: khoản người dùng tự ghi, ngân
      sách người dùng tự đặt, mét/phút đi bộ TÍNH từ toạ độ. Khoảng chi cho món
      là ƯỚC TÍNH từ khoảng giá tham khảo và luôn mang nhãn đó. Không có dòng
      "bạn đã tiết kiệm", không sao, không điểm.
   2. TRANG TỰ CHỨA: một tệp, không mạng, không phông tải về, không <link>,
      không <script>.
   3. LÕI THUẦN: nhận dữ liệu vào, trả chuỗi ra.

   PHÔNG: system-ui. Georgia và Times New Roman không có glyph tiếng Việt (đo
   06/09/2026, xem hanhtrinh.js); system-ui thì mọi hệ điều hành đều phủ.
   ═══════════════════════════════════════════════════════════════ */
import { tong, theoLoai, conLai, LOAI } from "./chitieu.js";
import { giaiNgay } from "./lotrinh.js";
import { khungMon, conSeed } from "./khungchi.js";
import { ngayThu } from "./chuyendi.js";

const esc = (s) => String(s ?? "").normalize("NFC")
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const vnd = (n) => new Intl.NumberFormat("vi-VN").format(Math.round(n)) + "₫";

/** Dựng mô hình hiển thị từ dữ liệu thô. Thuần: không đọc đồng hồ, không DOM.
 *  ctx = { geo, places, items (giá của vùng), dishes (danh mục), khoan, fx } */
export function dungView(trip, { geo = null, places = [], items = {}, dishes = [], khoan = [], fx = null } = {}) {
  const tenMon = (id) => dishes.find((d) => d.id === id)?.vi || id;
  const ngay = trip.ngay.map((g, i) => {
    const route = geo ? giaiNgay(g.stops, geo, places) : null;
    const moc = route
      ? route.stops.map((s) => ({ n: s.name, en: s.en, legMin: s.legMin }))
      : g.stops.map((ref) => {
        const s = ref.startsWith("sight:") ? geo?.landmarks?.[Number(ref.slice(6))] : places.find((p) => p.id === ref.slice(6));
        return s ? { n: s.n || s.name || "", en: s.en || "", legMin: 0 } : null;
      }).filter(Boolean);
    const ids = trip.plan?.days?.[i]?.meals || [];
    const k = khungMon(items, ids);
    const cua = khoan.filter((x) => x.day === i + 1);
    return {
      date: ngayThu(trip, i + 1),
      moc, route: route ? { m: Math.round(route.totalM), min: route.totalMin } : null,
      mon: k.co.map((id) => ({ vi: tenMon(id), lo: items[id].p25, hi: items[id].p95 })),
      khung: k.co.length ? { lo: k.lo, hi: k.hi, seed: conSeed(items, k.co) } : null,
      why: trip.plan?.days?.[i]?.why || "",
      khoan: cua.map((x) => ({ label: x.label, cat: x.cat, vnd: x.vnd })),
      tong: tong(cua),
    };
  });
  return {
    ten: trip.name, start: trip.start, days: trip.days, ngay,
    tong: tong(khoan), loai: theoLoai(khoan),
    ngansach: trip.budgetVnd, conLai: conLai(trip.budgetVnd, khoan),
    fx: fx && fx.rate ? { rate: fx.rate, symbol: fx.symbol || "$", asOf: fx.asOf || "" } : null,
    nguonPlan: trip.plan?.nguon || null,
  };
}

const CSS = `
:root{--bg:#EEF6FF;--ink:#0B2236;--mut:#4A6178;--sea:#2F7DE1;--line:#DCE8F5}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-text-size-adjust:100%}
.trang{max-width:640px;margin:0 auto;padding:44px 20px 70px}
.k{font-size:14px;font-weight:700;color:var(--sea);margin:0 0 8px}
h1{font-size:34px;line-height:1.12;letter-spacing:-.025em;margin:0 0 6px;font-weight:800}
.deck{color:var(--mut);font-size:16px;margin:0 0 26px}
.tong{background:#fff;border-radius:24px;padding:18px 20px;box-shadow:0 10px 26px -14px rgba(25,90,160,.35);margin-bottom:26px}
.tong b{font-size:30px;letter-spacing:-.03em}
.tong small{display:block;color:var(--mut);font-size:14px}
.cat{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.cat span{background:#EAF2FB;border-radius:999px;padding:6px 12px;font-size:14px;font-weight:700}
.ngay{background:#fff;border-radius:24px;padding:18px 20px;margin:0 0 16px;box-shadow:0 10px 26px -14px rgba(25,90,160,.3)}
h2{font-size:20px;margin:0 0 2px;font-weight:800}
.s{color:var(--mut);font-size:14px;margin:0 0 10px}
ol,ul{margin:0;padding:0;list-style:none}
li{display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid var(--line)}
li:last-child{border:0}
li .v{color:var(--mut);white-space:nowrap;font-variant-numeric:tabular-nums;font-size:15px}
.est{display:inline-block;font-size:13px;font-weight:700;color:#8A5A00;background:#FFF1CC;border-radius:999px;padding:2px 10px;margin-left:6px}
.h3{font-size:14px;font-weight:700;color:var(--mut);margin:12px 0 2px}
.cuoi{font-size:14px;color:var(--mut);border-left:3px solid var(--sea);padding-left:12px;margin-top:30px}
@media print{body{background:#fff}.trang{padding:0}.tong,.ngay{box-shadow:none;border:1px solid var(--line)}}
`;

const TEN_LOAI = {
  vi: { food: "Ăn uống", move: "Đi lại", ticket: "Vé", stay: "Lưu trú", shop: "Mua sắm" },
  en: { food: "Food", move: "Getting around", ticket: "Tickets", stay: "Stay", shop: "Shopping" },
};

/** Trang HTML tự chứa. `lang` chỉ nhận "vi" hoặc "en". */
export function trangHTML(view, { lang = "en", docNgay = (d) => d.toLocaleDateString(lang === "vi" ? "vi-VN" : "en-GB", { day: "numeric", month: "long" }) } = {}) {
  const vi = lang === "vi";
  const L = (a, b) => (vi ? a : b);
  const ten = TEN_LOAI[vi ? "vi" : "en"];
  const usd = (n) => (view.fx ? ` ≈ ${view.fx.symbol}${n / view.fx.rate < 10 ? (n / view.fx.rate).toFixed(2) : Math.round(n / view.fx.rate)}` : "");
  const conSeedAny = view.ngay.some((g) => g.khung?.seed);
  const coKhung = view.ngay.some((g) => g.khung);

  return `<!doctype html>
<html lang="${vi ? "vi" : "en"}"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(view.ten)}</title>
<style>${CSS}</style>
<div class="trang">
  <p class="k">Nón Lá</p>
  <h1>${esc(view.ten)}</h1>
  <p class="deck">${view.days} ${L("ngày", view.days === 1 ? "day" : "days")} · ${esc(docNgay(view.ngay[0].date))}${view.days > 1 ? ` – ${esc(docNgay(view.ngay[view.days - 1].date))}` : ""}</p>

  <div class="tong">
    <small>${L("Bạn đã ghi", "You logged")}</small>
    <b>${vnd(view.tong)}</b><small>${esc(usd(view.tong).trim())}${view.fx ? ` · ${L("tỉ giá tham khảo", "reference rate")} ${esc(view.fx.asOf)}` : ""}</small>
    ${view.ngansach ? `<small>${L("Ngân sách bạn đặt", "Budget you set")}: ${vnd(view.ngansach)} · ${L("còn", "left")} ${vnd(view.conLai)}</small>` : ""}
    <div class="cat">${LOAI.filter((l) => view.loai[l] > 0).map((l) => `<span>${esc(ten[l])} ${vnd(view.loai[l])}</span>`).join("")}</div>
  </div>

  ${view.ngay.map((g, i) => `
  <div class="ngay">
    <h2>${L("Ngày", "Day")} ${i + 1} · ${esc(docNgay(g.date))}</h2>
    ${g.route ? `<p class="s">${g.route.m} m · ${g.route.min} ${L("phút đi bộ", "min on foot")}</p>` : `<p class="s"></p>`}
    ${g.moc.length ? `<ol>${g.moc.map((m) => `<li><span>${esc(m.n)}</span><span class="v">${m.legMin ? `${m.legMin} ${L("phút", "min")}` : ""}</span></li>`).join("")}</ol>` : ""}
    ${g.mon.length ? `<p class="h3">${L("Ăn uống", "Food")}<span class="est">${L("ước tính", "estimate")}</span></p>
      <ul>${g.mon.map((m) => `<li><span>${esc(m.vi)}</span><span class="v">${vnd(m.lo)}–${vnd(m.hi)}</span></li>`).join("")}</ul>
      <p class="s">${g.khung ? `${vnd(g.khung.lo)}–${vnd(g.khung.hi)}` : ""}</p>` : ""}
    ${g.khoan.length ? `<p class="h3">${L("Bạn đã ghi", "You logged")}</p>
      <ul>${g.khoan.map((k) => `<li><span>${esc(k.label || ten[k.cat])}</span><span class="v">${vnd(k.vnd)}</span></li>`).join("")}</ul>` : ""}
  </div>`).join("")}

  <p class="cuoi">${L(
    "Số tiền ở mục “Bạn đã ghi” là những khoản chính bạn nhập, trên máy của bạn. Số phút đi bộ được tính từ toạ độ.",
    "Amounts under “You logged” are the ones you entered yourself, on your own phone. Walking minutes are computed from coordinates."
  )}${coKhung ? L(
    ` Khoảng chi cho món là ước tính từ khoảng giá tham khảo của Nón Lá${conSeedAny ? " — chưa khảo sát thực địa" : ""}; không phải báo giá.`,
    ` Food ranges are estimates from Nón Lá reference price ranges${conSeedAny ? " — not yet surveyed in the field" : ""}; they are not quotes.`
  ) : ""}</p>
</div>
</html>`;
}

/** Tên tệp có ngày bắt đầu để hai chuyến không đè nhau trong thư mục tải về. */
export const tenTep = (view, lang = "en") =>
  `non-la-${lang === "vi" ? "chuyen-di" : "trip-plan"}-${String(view.start || "").slice(0, 10)}.html`;
