/* Kiểm thử lõi khớp món và phán quyết giá — chạy: node test.mjs */
import { normalize, dice, parsePrice, parseLine, parseMenu, matchDish,
         verdict, readNotes, zeroSlip, fmtVND, cungMon } from "./match.js";
import { project, unproject, distance, fmtDistance, Viewport, boundsOf } from "./geo.js";
import { summarise, priceBand, validate, farFrom } from "./posts.js";
import { camera, drawTown } from "./iso.js";
import { artTransform, fitArt } from "./artmap.js";
import { buildFabric, drawFabric } from "./citymap.js";
import { resolveRoute, progressAt, legLabel } from "./route.js";
import { fitSize } from "./photo.js";
import { nextAttempt } from "./outbox.js";
import { mapsLinks, socialLinks, shareTargets, shareText, hashtag } from "./links.js";
import { provenance, badge as trustBadge, summary as trustSummary, isMeasured,
         MIN_SAMPLES as TRUST_MIN } from "./trust.js";
import { changeDue, breakdown, explain, check as checkChange, NOTES } from "./change.js";
import { luatBaiDang, docKetQuaKiemDuyet, quyetDinh, loiNhacKiemDuyet, LY_DO } from "./kiemduyet.js";
import { quanGanToaDo, CATEGORIES, CATEGORY_IDS, categoryLabel, lamTronToaDo, diemAnh, cellDeg, gomCum, loaiDiaDiem, diemDiaDiem, CATEGORY_COLOR, QUAN_DAO, muaAnh } from "./posts.js";
import { compare as compareMenus, MIN_PAIRS } from "./menutax.js";
import { rankRecommended } from "./posts.js";
import { dayBinhLuanLen, uuTienTheoDoi } from "./social.js";
import { chonQuan, docQuan, nhan as nhanDG, layDanhGia, diemDanhGia, NGUONG } from "./danhgia.js";
import { tripSummary, dateLine, fileName } from "./postcard.js";
import { PHRASES } from "./showcard.js";
import { merge as mergePrices, count as countPrices,
         extract as extractPrices } from "./localprices.js";
import { aggregate as aggregateTax } from "./menutax.js";
import { t as tr, setLang } from "./i18n.js";
import { detectUnit, detectSurcharges, scanTraps, estimate, describe } from "./units.js";
import { median as pMedian, dishBase, zoneFactor, predict, crossValidate } from "./predict.js";
import { inferDishes, linkAll } from "./eaterydish.js";
import { NGUON, NGUON_QUAN_SAT, MIN_MAU, MIN_DOI_CHIEU, vaoDai, laDoDuoc,
         loc, bachPhanVi, dungDai, phatHienTron, soSanhKhaiVaDo } from "./pricesrc.js";
import { index as refIndex, lookup as refLookup, bandOf as refBand } from "./menuref.js";
import { classify, usableFor, rawBand, tidyBand, mergeBand, tidy } from "../tools/menuband.mjs";
import { amLich as amLichCua, duongLich as duongLichTu, tet as tetAm,
         canChiNam, conGiapEn, soNgayTrongThang as soNgayThangAm } from "./amlich.js";
import { napLich, ghiChu as ghiChuLich, ngayChay as ngayChayLich,
         chuaSoat as lichChuaSoat } from "./lich.js";
import { dungHanhTrinh, trangHTML, tenTep as tenTepTrip } from "./hanhtrinh.js";
import { heSo as ghHeSo, quyVeQuay, daiTuGiaoHang, moTa as ghMoTa,
         MIN_CAP as GH_MIN_CAP } from "./giaohang.js";
import { docSo as docSoLlm, tienViet as tienVietLlm, tuChoi as tuChoiLlm,
         raoDon as raoDonLlm, daoDong as daoDongLlm, soVoiDai as soVoiDaiLlm,
         trungDapAn as trungDapAnLlm } from "../tools/llmparse.mjs";
import { bandFloor, forZone } from "./premium.js";
import { giamBatDinh, rongDai, diemO, xepO, xepPho, liDo } from "./uutien.js";
import { khoaPho, tenHienThi, gomTheoPho } from "../tools/ten-pho.mjs";
import { moTaTrangThai } from "./tien.js";
import { DON_VI, LOI, soatDong, congBoDuoc, tinhTrang, chenh, laQuanSat,
         CAU as CAU_HC, GAM_MIN, GAM_MAX } from "./hochieu.js";
import { doiChieuTong, cauXacNhan, BOI,
         dungPhieu, dien, tinh, dieuKienThieu, danhDauDaDoc, doiChieu, tenGon,
         cauDoiChieu, CAU as CAU_TT, BO_QUA_LECH } from "./thoathuan.js";
import { danhGia as dgCoSo, danhGiaTatCa, nhan as nhanCoSo, dong as dongCoSo,
         MIN_QUAN_SAT, TI_LE_DUNG } from "./coso.js";
import { phanKhuc, nhomMon, nhomCuaDanhMuc, daiNhom, mucQuan,
         MIN_MON_NHOM, MIN_DONG_QUAN } from "./monla.js";
import { readFileSync, readdirSync, existsSync } from "fs";
import { join } from "path";

const dishes = JSON.parse(readFileSync("./data/dishes.json", "utf8")).dishes;
const prices = JSON.parse(readFileSync("./data/prices.json", "utf8")).zones;
const eateries = JSON.parse(readFileSync("./data/eateries.json", "utf8")).eateries;
const menuref = JSON.parse(readFileSync("./data/menuref.json", "utf8"));
const premium = JSON.parse(readFileSync("./data/premium.json", "utf8"));

let pass = 0, fail = 0;
const eq = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  ok ? pass++ : fail++;
  console.log(`${ok ? "  ok  " : " FAIL "} ${name}${ok ? "" : `\n         got  ${JSON.stringify(got)}\n         want ${JSON.stringify(want)}`}`);
};
const ok = (name, cond, info = "") => {
  cond ? pass++ : fail++;
  console.log(`${cond ? "  ok  " : " FAIL "} ${name}${cond ? "" : "  " + info}`);
};

console.log("\n── normalize ───────────────────────────────");
eq("bỏ dấu tiếng Việt", normalize("Phở Bò Tái"), "pho bo tai");
eq("đ → d", normalize("Bún đậu mắm tôm"), "bun dau mam tom");
eq("bỏ ký tự lạ", normalize("CAO LẦU!! (đặc biệt)"), "cao lau dac biet");

console.log("\n── parsePrice ──────────────────────────────");
eq("55.000", parsePrice("55.000"), 55000);
eq("55,000₫", parsePrice("55,000₫"), 55000);
eq("55 000 d", parsePrice("55 000 d"), 55000);
eq("55k", parsePrice("55k"), 55000);
eq("120000", parsePrice("120000"), 120000);
eq("lấy số lớn nhất trên dòng", parsePrice("2 x 55.000 = 110.000"), 110000);
eq("không có giá", parsePrice("Phở bò"), null);
eq("số quá nhỏ bị loại", parsePrice("bàn 12"), null);

console.log("\n── parseLine ───────────────────────────────");
eq("tên + giá", parseLine("Cao lầu .......... 55.000"), { name: "Cao lầu", price: 55000 });
eq("bỏ số thứ tự", parseLine("1  Mì Quảng   50,000₫"), { name: "Mì Quảng", price: 50000 });
eq("dòng không giá", parseLine("MÓN CHÍNH"), null);

console.log("\n── parseMenu (giả lập OCR) ─────────────────");
const ocrText = `THUC DON
Cao lau .......... 55.000
Mi Quang ......... 50.000
Banh mi thit nuong  45.000
Nuoc dua tuoi ... 120.000
Tra da           free`;
const rows = parseMenu(ocrText);
eq("đọc được 4 dòng có giá", rows.length, 4);
eq("dòng đầu", rows[0], { name: "Cao lau", price: 55000 });

console.log("\n── matchDish (chịu lỗi OCR) ────────────────");
ok("khớp 'Cao lau' → cao-lau", matchDish("Cao lau", dishes)?.dish.id === "cao-lau");
ok("khớp 'Mi Quang' → mi-quang", matchDish("Mi Quang", dishes)?.dish.id === "mi-quang");
/* ĐỔI HÀNH VI CÓ CHỦ Ý, kèm số đo.
   Bản trước khớp 'Banh mie' → banh-mi bằng hệ số Dice trên bigram ký tự.
   Cùng phép ấy khớp 'Banh can' → banh-canh-ca-loc ở 0,933, 'Pha lau' →
   lau, 'Bun oc' → bun-bo-hue. Đo trên 187 tên món thật lấy từ menu công
   bố: 126 tên khớp vào danh mục, và trong 89 ca vùng đó có dải để phán
   quyết thì 38 ca app KÊU OAN người bán, 7 ca bỏ lọt.

   Nới cho 'mie'→'mi' mà chặn 'can'→'canh' là không làm được: cả hai đều
   thêm đúng một chữ cái vào cuối một tiếng ngắn. Đã đo cả biến thể nới
   (cho sai một chữ khi hai tên cùng số tiếng): số ca kêu oan y nguyên 18,
   nhưng 'Banh can' vẫn khớp thành bánh canh cá lóc qua alias — và một nhãn
   món sai không chỉ hiện sai trên màn hình, nó còn đi thẳng vào
   Survey.add(), tức là vào kho giá sẽ THAY dải hạt giống.

   Nên chọn luật chặt, và cái mất là đây: OCR làm rụng một chữ trong một
   tiếng ngắn thì mất cả dòng. Đỡ lại bằng monla.js — vẫn đọc ra loại món. */
ok("'Banh mie' KHÔNG còn khớp bừa vào banh-mi", matchDish("Banh mie", dishes) === null);
ok("nhưng vẫn đọc ra loại món", nhomMon("Banh mie")?.id === "banh");
ok("khớp 'Nuoc dua tuoi' → nuoc-dua", matchDish("Nuoc dua tuoi", dishes)?.dish.id === "nuoc-dua");
ok("khớp tiếng Anh 'Fresh coconut'", matchDish("Fresh coconut", dishes)?.dish.id === "nuoc-dua");
ok("khớp 'PHO BO' hoa toàn phần", matchDish("PHO BO", dishes)?.dish.id === "pho-bo");
ok("từ vô nghĩa không khớp bừa", matchDish("zzzqqq xkcd", dishes) === null,
   JSON.stringify(matchDish("zzzqqq xkcd", dishes)));

console.log("\n── cungMon: cửa chặn khớp nhầm ──────────────");
ok("món một tiếng phải đứng ĐẦU: lẩu cá kèo là lẩu", cungMon("lau ca keo", "lau"));
ok("phá lấu KHÔNG phải lẩu", !cungMon("pha lau", "lau"));
ok("chè khúc bạch vẫn là chè", cungMon("che khuc bach", "che"));
ok("kem xôi KHÔNG phải xôi", !cungMon("kem xoi", "xoi"));
ok("bánh căn KHÔNG phải bánh canh cá lóc", !cungMon("banh can", "banh canh ca loc"));
ok("bún ốc KHÔNG phải bún bò huế", !cungMon("bun oc", "bun bo hue"));
ok("chả rươi KHÔNG phải chả cá", !cungMon("cha ruoi", "cha ca"));
ok("bún chay KHÔNG phải bún chả", !cungMon("bun chay", "bun cha"));
ok("tiếng dài vẫn chịu được lỗi OCR", cungMon("mi quangg", "mi quang"));
ok("thêm phụ từ vẫn khớp", cungMon("pho bo dac biet", "pho bo"));

/* Phép đo, không phải giai thoại: chạy CẢ danh mục qua matchDish và đòi mọi
   món tự khớp được chính nó. Siết cửa chặn mà làm rụng một món trong danh
   mục thì đó là hồi quy, không phải đánh đổi. */
{
  const tu = dishes.filter((d) => matchDish(d.vi, dishes)?.dish.id === d.id).length;
  eq("mọi món danh mục vẫn tự khớp đúng", tu, dishes.length);
}

console.log("\n── monla: không biết món thì nói gì ─────────");
ok("dòng tự khai fine dining", phanKhuc("Pho bo phien ban fine dining")?.en === "fine dining");
ok("dòng tự khai nguyên con", !!phanKhuc("Muc ong nuong nguyen con"));
ok("dòng tự khai phần nhà hàng", !!phanKhuc("Cao lau phan nha hang"));
ok("'đặc biệt' KHÔNG tính là khác phân khúc", phanKhuc("Pho bo dac biet") === null);
ok("dòng thường thì không có dấu nào", phanKhuc("Cao lau") === null);

eq("bún ốc là món nước", nhomMon("bun oc")?.id, "mon-nuoc");
eq("lẩu là món tính cho nhiều người", nhomMon("lau ca keo")?.chung, true);
eq("hải sản có thể tính theo cân", nhomMon("tom su rang me")?.theoCan, true);
eq("cơm chiên hải sản là suất CƠM, không phải hải sản cân",
   nhomMon("com chien hai san")?.id, "com");
eq("cà phê là đồ uống, không phải cá", nhomMon("ca phe sua da")?.id, "do-uong");
ok("tên vô nghĩa không đọc ra loại nào", nhomMon("zzzqqq") === null);

{
  const nt = nhomCuaDanhMuc(dishes);
  ok("đọc ra loại cho phần lớn danh mục", Object.keys(nt).length >= dishes.length * 0.85,
     `${Object.keys(nt).length}/${dishes.length}`);
  const ha = prices["hoian-oldtown"].items;
  const d = daiNhom("mon-nuoc", ha, nt);
  ok("dải món nước Hội An dựng được", !!d && d.soMon >= MIN_MON_NHOM);
  ok("dải theo loại nằm đúng thứ tự", d.thap <= d.giua && d.giua <= d.cao);
  ok("KHÔNG có trường level trong dải theo loại", !("level" in d));
  eq("loại chỉ có một hai món thì im", daiNhom("lau", ha, nt), null);
  eq("loại không tồn tại thì im", daiNhom("khong-co", ha, nt), null);
}

{
  const r = [{ price: 70000, st: { p50: 60000 } }, { price: 80000, st: { p50: 60000 } },
             { price: 120000, st: { p50: 100000 } }];
  eq("mặt bằng quán đo được từ 3 dòng", mucQuan(r).soDong, 3);
  ok("hệ số quán quanh 1,2", Math.abs(mucQuan(r).heSo - 1.2) < 0.01, String(mucQuan(r).heSo));
  eq("dưới ngưỡng dòng thì không nói", mucQuan(r.slice(0, MIN_DONG_QUAN - 1)), null);
  eq("dòng không có dải thì không tính", mucQuan([{ price: 1, st: null }]), null);
}

console.log("\n── coso: nhãn Đúng Giá phải sinh ra ─────────");
{
  const dai = { "cao-lau": { p25: 50000, p50: 60000, p75: 70000, p95: 100000 } };
  const trong = (n) => Array.from({ length: n }, () => ({ dishId: "cao-lau", price: 60000 }));
  const ngoai = (n) => Array.from({ length: n }, () => ({ dishId: "cao-lau", price: 150000 }));

  eq("chưa quét lần nào thì CHƯA BIẾT, không phải xấu", dgCoSo([], dai).muc, null);
  eq("dưới ngưỡng mẫu vẫn chưa biết",
     dgCoSo(trong(MIN_QUAN_SAT - 1), dai).muc, null);
  eq("đủ mẫu và đều trong dải thì Đúng Giá",
     dgCoSo(trong(MIN_QUAN_SAT), dai).muc, "fair");
  eq("đủ mẫu và đều vượt dải thì Trên khoảng",
     dgCoSo(ngoai(MIN_QUAN_SAT), dai).muc, "high");

  /* Một lần vượt trong nhiều lần đúng KHÔNG được lật nhãn: quán tăng giá
     một món mùa cao điểm vẫn là quán giữ giá, và một ngưỡng tuyệt đối sẽ
     bật đỏ vì đúng một lần OCR đọc nhầm. */
  eq("một lần vượt không lật được nhãn",
     dgCoSo([...trong(9), ...ngoai(1)], dai).muc, "fair");
  eq("vượt quá tỉ lệ thì lật",
     dgCoSo([...trong(5), ...ngoai(5)], dai).muc, "high");

  /* Món vùng chưa có dải vẫn được đếm là hoạt động, nhưng không tham gia
     phán quyết — không có gì để so. */
  {
    const d = dgCoSo(Array.from({ length: 8 }, () => ({ dishId: "mon-la", price: 999000 })), dai);
    eq("món không có dải thì không phán quyết được", d.muc, null);
    eq("nhưng vẫn đếm là có quét", d.n, 8);
    eq("và không có ca nào so được", d.soSoSanh, 0);
  }

  eq("mức null không sinh pill nào", nhanCoSo({ muc: null, n: 0 }).pill, null);
  ok("câu cho quán chưa quét không ngụ ý điều xấu",
     /yet/.test(dongCoSo({ muc: null, n: 0 })), dongCoSo({ muc: null, n: 0 }));
}

/* CỬA CHẶN DỮ LIỆU: places.json KHÔNG được chứa phán quyết gán tay.
   Bản trước có 61 nhãn fair kèm 1.863 lượt scan chưa từng xảy ra, và giao
   diện in chúng ra nguyên văn "across 31 independent scans". Phép thử này
   là thứ giữ cho nó không quay lại. */
{
  const raw = readFileSync("./data/places.json", "utf8");
  const pj = JSON.parse(raw);
  const cam = ["fair", "scans", "since", "prices", "flag"];
  const dinh = pj.places.filter((x) => cam.some((k) => k in x));
  eq("places.json không còn trường phán quyết hay giá gán tay", dinh.length, 0);
  ok("và không cơ sở nào có nhãn khi chưa ai quét",
     Object.values(danhGiaTatCa(pj.places, {}, {})).every((d) => d.muc === null));
}

console.log("\n── uutien: đi đo ở đâu thì đáng nhất ────────");
{
  /* Mẫu đầu tiên phải đáng giá hơn hẳn mẫu thứ hai mươi mốt — đó là toàn
     bộ lý do bảng ưu tiên tồn tại. */
  ok("mẫu đầu đáng hơn mẫu sau", giamBatDinh(0) > giamBatDinh(1));
  ok("giá trị giảm đều theo n", giamBatDinh(5) > giamBatDinh(20));
  ok("mẫu đầu hơn mẫu thứ 21 hơn 50 lần",
     giamBatDinh(0) / giamBatDinh(20) > 50, String(giamBatDinh(0) / giamBatDinh(20)));
  eq("không có dải thì bề rộng bằng 0", rongDai(null), 0);
  eq("bề rộng là p95 − p25", rongDai({ p25: 30000, p95: 70000 }), 40000);

  const hep = { p25: 30000, p50: 40000, p75: 45000, p95: 50000 };   // rộng 20k
  const rong = { p25: 300000, p50: 600000, p75: 900000, p95: 1300000 }; // rộng 1tr
  ok("ô đắt và rộng đáng đo hơn ô rẻ và hẹp, khi cùng cỡ mẫu",
     diemO(rong, 0, 5) > diemO(hep, 0, 5));
  ok("ô chưa ai đo đáng hơn chính nó sau khi đã đo",
     diemO(hep, 0, 5) > diemO(hep, 5, 5));

  /* Chỗ dễ sai nhất: "0 quán" là eaterydish.js không suy ra được, KHÔNG
     phải không ai bán. Nhân thành 0 là mang lệch mẫu của bộ suy món vào
     bảng ưu tiên rồi coi như sự thật. */
  ok("món chưa định vị được quán vẫn có điểm dương", diemO(hep, 0, 0) > 0);
  ok("nhưng thấp hơn hẳn món đã biết chỗ bán", diemO(hep, 0, 0) < diemO(hep, 0, 30));

  const zi = { re: hep, dat: rong };
  {
    const ds = xepO(zi, {}, { re: 5, dat: 5 });
    eq("xếp đủ số ô", ds.length, 2);
    eq("ô đắt đứng trước", ds[0].dishId, "dat");
    ok("mỗi ô giải thích được vì sao", "mau" in ds[0] && "rong" in ds[0] && "quan" in ds[0]);
  }
  {
    // Đo đủ ô đắt rồi thì ô rẻ phải lên đầu.
    const ds = xepO(zi, { dat: 20 }, { re: 5, dat: 5 });
    eq("đo xong rồi thì nhường chỗ", ds[0].dishId, "re");
  }
  {
    // Ô chưa có dải là lý do MẠNH NHẤT để đi đo, nên phải được xếp.
    const ds = xepO(zi, {}, { re: 5, dat: 5, moi: 5 }, ["moi"]);
    eq("ô chưa có dải vẫn vào bảng", ds.length, 3);
    ok("và được đánh dấu là chưa có dải", ds.find((o) => o.dishId === "moi").chuaCoDai);
    ok("không rơi xuống đáy vì bề rộng bằng 0",
       ds.findIndex((o) => o.dishId === "moi") < 2);
  }

  /* Một phố mười hàng phở không được tính giá trị của phở mười lần. */
  {
    const phos = [
      { ten: "Phố nhiều quán một món", mon: ["re"], soQuan: 40 },
      { ten: "Phố hai món", mon: ["re", "dat"], soQuan: 2 },
    ];
    const xp = xepPho(phos, zi, {}, { re: 5, dat: 5 });
    eq("phố chạm được ô đắt vẫn thắng", xp[0].ten, "Phố hai món");
    ok("mỗi phố nói được nó đóng góp ở ô nào", Array.isArray(xp[0].gop) && xp[0].gop.length === 2);
  }

  ok("lí do không in điểm số trần trụi", !/\d+\.\d{3}/.test(liDo(xepO(zi, {}, {})[0])));
}

console.log("\n── ten-pho: gom tên phố trước khi đếm ───────");
{
  eq("bỏ tiền tố Phố", khoaPho("Phố Hàng Buồm"), khoaPho("Hàng Buồm"));
  eq("bỏ tiền tố Đường", khoaPho("Đường Thành"), "thành");
  eq("bỏ HẬU tố tiếng Anh", khoaPho("Nguyen Hoang Street"), khoaPho("Nguyen Hoang"));
  eq("bỏ hậu tố viết tắt", khoaPho("Loseby st"), "loseby");
  eq("gom khoảng trắng thừa", khoaPho("Phố   Hàng  Bạc"), khoaPho("Hàng Bạc"));

  /* Địa chỉ đầy đủ lọt vào ô tên phố thì phải bị loại, không được tạo ra
     một "phố" một quán rồi đi vào bảng phân tầng. */
  eq("địa chỉ bắt đầu bằng số bị loại", khoaPho("9 Hang Voi St. (2nd Floor)"), "");
  eq("địa chỉ đầy đủ bị loại", khoaPho("12 Hàng Gà, Hoàn Kiếm, Hà Nội"), "");
  eq("chuỗi rỗng bị loại", khoaPho("  "), "");

  /* KHÔNG được gộp mờ: Hàng Bồ và Hàng Bè là hai phố thật. Bỏ sót thì
     thừa vài dòng trong bảng; gộp nhầm thì hỏng dữ liệu. */
  ok("không gộp hai phố tên gần giống", khoaPho("Hàng Bồ") !== khoaPho("Hàng Bè"));

  eq("tên hiển thị lấy dạng đầy đủ nhất",
     tenHienThi(["Hàng Bạc", "Phố Hàng Bạc"]), "Phố Hàng Bạc");
  eq("không có dạng nào thì trả rỗng", tenHienThi([]), "");

  {
    const g = gomTheoPho([
      { street: "Hàng Bạc" }, { street: "Phố Hàng Bạc" },
      { street: "9 Hang Voi St. (2nd Floor)" }, { street: "" },
    ]);
    eq("hai dạng gom về một phố", g.size, 1);
    eq("và đếm đủ cả hai quán", [...g.values()][0].quan.length, 2);
  }
}

console.log("\n── thoathuan: điều hai bên cùng đọc ─────────");
{
  const uCan = detectUnit("Ca song 100.000/100g");
  const pt = detectSurcharges("Gia chua bao gom VAT 8% va phi phuc vu 5%");
  eq("VAT chỉ ra MỘT dòng, dòng nói được con số", pt.filter((x) => x.kind === "vat").length, 1);
  eq("và giữ đúng phần trăm", pt.find((x) => x.kind === "vat").pct, 8);
  eq("hai chỗ nhắc VAT vẫn gộp làm một",
     detectSurcharges("chua bao gom VAT. Ap dung VAT 10%.").filter((x) => x.kind === "vat").length, 1);

  /* Dọn mảnh đơn vị khỏi tên món để hiển thị. Ba phép thử dưới canh đúng
     lỗi đã mắc: luật đầu để `\d*` nên chữ `g` cuối tên món cũng khớp, và
     "Cua gạch" thành "Cua ạch". Một hàm dọn tên làm hỏng tên là hỏng nặng
     hơn cái nó đi dọn. */
  eq("bỏ mảnh đơn vị dính lại", tenGon("Ca song /100g"), "Ca song");
  eq("bỏ đơn vị không có số", tenGon("Tôm sú / lạng"), "Tôm sú");
  eq("KHÔNG ăn chữ g cuối tên món", tenGon("Cua gạch"), "Cua gạch");
  eq("KHÔNG ăn chữ g giữa tên món", tenGon("Ca song"), "Ca song");
  eq("tên sạch thì giữ nguyên", tenGon("Lẩu cá kèo"), "Lẩu cá kèo");

  const mon = [
    { label: "Cá song", price: 100000, unit: uCan },
    { label: "Lẩu cá kèo", price: 420000, unit: null },
    { label: "Rau muống xào", price: 60000, unit: null },
  ];
  let p = dungPhieu(mon, pt);

  /* Luật 3: chưa biết trọng lượng thì KHÔNG có tổng. Không hiện khoảng
     đoán — cận trên của khoảng ấy là bịa. */
  {
    const t = tinh(p);
    eq("chưa đủ dữ kiện thì không chắc", t.chac, false);
    eq("và tuyệt đối không kèm con số nào", t.tong, null);
    ok("nêu ra được câu phải hỏi",
       t.thieu.some((x) => x.dieuKien.ma === "trongLuong"));
    ok("và cả câu hỏi khẩu phần cho món tính nhiều người",
       t.thieu.some((x) => x.dieuKien.ma === "khauPhan"));
    ok("câu khẩu phần CHẶN tổng — nó đổi được tổng gấp mấy lần",
       t.thieu.find((x) => x.dieuKien.ma === "khauPhan").dieuKien.chan);
  }

  p = dien(p, 0, { gamThuc: 800, nguonDuKien: "seller" });
  p = dien(p, 1, { soSuat: 1 });          // lẩu: tính cả phần
  {
    const t = tinh(p);
    eq("có trọng lượng thì tính được", t.chac, true);
    eq("trước phụ thu", t.truoc, 800000 + 420000 + 60000);
    eq("sau phụ thu 13%", t.sau, Math.round(1280000 * 1.13));
  }

  /* Luật 2: mọi thứ trên phiếu là lời khai của người bán, không bao giờ
     là quan sát độc lập — nên không được vào dải giá. */
  eq("phiếu mang nguồn khai", p.nguon, "declared");
  ok("và nguồn khai không được vào dải", !vaoDai(p.nguon));

  /* Sửa dữ kiện thì dấu "đã cùng đọc" phải mất. Nếu không thì người bán
     gật đầu với một tờ phiếu và dấu ấy còn nguyên trên một tờ khác hẳn. */
  p = danhDauDaDoc(p, "seller");
  ok("đóng dấu được khi đủ dữ kiện", !!p.xacNhan);
  eq("dấu ghi lại đúng tổng lúc đó", p.xacNhan.tong, tinh(p).tong);
  {
    const sua = dien(p, 0, { gamThuc: 1200 });
    eq("sửa dữ kiện thì huỷ dấu", sua.xacNhan, null);
  }

  /* Luật 1: không chỗ nào được gọi đây là hợp đồng hay thoả thuận. */
  ok("câu chốt nói rõ đây KHÔNG phải hợp đồng",
     /not an agreement/i.test(CAU_TT.khongPhaiHopDong.en));
  ok("không dùng chữ 'agreement' làm tiêu đề",
     !/agree/i.test(CAU_TT.tieuDe.en), CAU_TT.tieuDe.en);

  // ── đối chiếu hoá đơn ──
  const phuThuVnd = Math.round(1280000 * 0.13);
  const goc = [
    { ten: "Cá song", thanhTien: 800000 },
    { ten: "Lẩu cá kèo", thanhTien: 420000 },
    { ten: "Rau muống xào", thanhTien: 60000 },
    { ten: "Phí phục vụ + VAT", thanhTien: phuThuVnd },
  ];
  eq("hoá đơn khớp", doiChieu(p, goc).viec, "khop");

  /* Dòng phụ thu KHÔNG phải một món gọi thêm. */
  eq("phụ thu không bị đếm là món", doiChieu(p, goc).themVao.length, 0);

  eq("gọi thêm một món thì nói đúng thế",
     doiChieu(p, [...goc, { ten: "Bia Hà Nội", thanhTien: 90000 }]).viec, "co-dong-moi");

  /* Ca quan trọng nhất: CÓ dòng lạ nhưng nó KHÔNG giải thích được chỗ
     lệch. Bản đầu chỉ kiểm themVao.length và trấn an sai ở đúng đây. */
  {
    const doiGia = goc.map((r) => (r.ten === "Cá song" ? { ...r, thanhTien: 1200000 } : r));
    const kq = doiChieu(p, [...doiGia, { ten: "Bia Hà Nội", thanhTien: 90000 }]);
    eq("dòng lạ không giải thích hết thì phải hỏi lại", kq.viec, "hoi-lai");
    eq("và nói rõ còn bao nhiêu chưa giải thích", kq.conLai, 400000);
    ok("câu trả về không kết tội ai",
       !/cheat|scam|lừa|gian/i.test(cauDoiChieu(kq, "vi") + cauDoiChieu(kq, "en")));
  }

  eq("lệch dưới ngưỡng tiền lẻ thì coi như khớp",
     doiChieu(p, goc.map((r, i) => (i ? r : { ...r, thanhTien: r.thanhTien + BO_QUA_LECH - 1 }))).viec,
     "khop");
  eq("chưa đóng dấu thì không đối chiếu được", doiChieu(dungPhieu(mon, pt), goc), null);
}

console.log("\n── tien: cửa chặn chưa hiệu chuẩn ───────────");
{
  /* Cửa chặn quan trọng hơn model. Bộ phân loại chín lớp LUÔN trả về một
     trong chín lớp, kể cả khi chỉ nhìn thấy một góc mờ; ngưỡng "không
     chắc" là thứ duy nhất chặn nó đoán bừa, và ngưỡng ấy phải ĐO trên
     ảnh khó. Chưa đo thì tien.js từ chối chạy và app rơi về OCR. */
  const cfg = JSON.parse(readFileSync("./tien-model/cauhinh-tien.json", "utf8"));
  eq("cấu hình ship kèm app đang ở trạng thái CHƯA hiệu chuẩn",
     cfg.nguongDaHieuChuan, false);
  eq("và nói đúng là chưa có ảnh khó nào", cfg.soAnhKhoDaDo, 0);
  ok("ghi chú nói thẳng chưa hiệu chuẩn", /CHƯA HIỆU CHUẨN/.test(cfg._note));
  ok("bản ONNX khớp bản PyTorch tới 1e-4", cfg.lechOnnxTorch < 1e-4, String(cfg.lechOnnxTorch));

  /* Câu hiện lên giao diện phải nói ĐÚNG LÝ DO, không đổ cho thiết bị. */
  const cau = moTaTrangThai({ co: false, lyDo: "chua-hieu-chuan" });
  ok("câu giải thích nhắc tới ngưỡng chưa đo", /threshold/i.test(cau), cau);
  ok("và nói rõ app đọc bằng con số in thay thế", /printed number/i.test(cau));
  eq("đã hiệu chuẩn thì không hiện câu nào", moTaTrangThai({ co: true }), "");
}

console.log("\n── hochieu: quán tự khai, app kiểm lời khai ───");
{
  const dai = { p25: 50000, p50: 90000, p75: 110000, p95: 140000 };

  eq("dòng khai đủ thì không có lỗi nào",
     soatDong({ dishId: "pho-bo", price: 90000, unit: DON_VI.PHAN }, dai).length, 0);

  /* THIẾU và MÂU THUẪN chặn công bố. Ranh giới với "đáng xem lại" là chỗ
     dễ sai nhất của cả tệp. */
  ok("bán theo cân mà thiếu khối lượng thì chặn",
     soatDong({ dishId: "x", price: 100000, unit: DON_VI.TRAM_GAM }, null)
       .some((l) => l.ma === "thieuKhoiLuong" && l.chan));
  ok("thời giá mà vẫn điền số thì chặn",
     soatDong({ dishId: "x", price: 500000, unit: DON_VI.THOI_GIA }, null)
       .some((l) => l.ma === "thoiGiaCoSo"));
  eq("thời giá không có số thì hợp lệ",
     soatDong({ dishId: "x", unit: DON_VI.THOI_GIA }, null).length, 0);
  ok("khai gồm phí phục vụ mà vẫn có phụ thu thì chặn",
     soatDong({ dishId: "x", price: 90000, unit: DON_VI.PHAN,
                serviceIncluded: true, surchargePct: 10 }, dai)
       .some((l) => l.ma === "phuThuMauThuan"));
  ok("khối lượng vô lý thì chặn",
     soatDong({ dishId: "x", price: 100000, unit: DON_VI.LANG, portionG: GAM_MAX + 1 }, null)
       .some((l) => l.ma === "khoiLuongLa"));
  eq("khối lượng trong giới hạn thì không sao",
     soatDong({ dishId: "x", price: 100000, unit: DON_VI.LANG, portionG: 800 }, null).length, 0);

  /* Giá cao KHÔNG phải lỗi. Chặn nó lại là app tự phong quyền quyết định
     quán nào được bán đắt — đúng thứ premium.js sinh ra để tránh. */
  {
    const l = soatDong({ dishId: "pho-bo", price: 850000, unit: DON_VI.PHAN }, dai);
    ok("giá trên dải chỉ là cảnh báo", l.some((x) => x.ma === "ngoaiDai"));
    ok("và KHÔNG chặn công bố", congBoDuoc(l));
  }
  eq("so với đầu ĐẮT của dải, không so trung vị",
     soatDong({ dishId: "pho-bo", price: dai.p75, unit: DON_VI.PHAN }, dai).length, 0);

  // ── tình trạng cả bảng khai ──
  {
    const daiTheo = { "pho-bo": dai };
    eq("chưa khai gì", tinhTrang([], daiTheo).muc, "trong");
    eq("còn dòng chưa đủ",
       tinhTrang([{ dishId: "pho-bo", price: 0, unit: DON_VI.PHAN }], daiTheo).muc, "dang");
    const t = tinhTrang([{ dishId: "pho-bo", price: 90000, unit: DON_VI.PHAN }], daiTheo);
    eq("khai đủ", t.muc, "du");
    eq("và mang cờ lời khai", t.khai, true);
    eq("nguồn là declared", t.nguon, "declared");
  }

  /* LUẬT SỐ MỘT: không chỗ nào được in chữ "giá công bằng" / "fair price".
     "Fair Price Passport" là cái tên trong bản chiến lược, và nó mất hiệu
     lực bằng đúng một lần copy-paste nếu không có phép thử này. */
  {
    const moiCau = Object.values(CAU_HC).map((c) => `${c.vi} ${c.en}`).join(" ");
    ok("không có chữ 'fair price'", !/fair\s*price/i.test(moiCau));
    ok("không có chữ 'giá công bằng'", !/công bằng/i.test(moiCau));
    ok("không tự nhận đã xác thực", !/verified|xác thực/i.test(moiCau));
    ok("và có câu nói rõ đây là lời khai", /never enter/i.test(CAU_HC.laLoiKhai.en));
  }

  /* LUẬT SỐ HAI: lời khai không bao giờ vào dải giá. Tầng thứ tư. */
  eq("declared không được vào dải", laQuanSat(), false);

  // ── khoảng chênh khai ↔ đo ──
  eq("thiếu một phía thì không suy diễn", chenh(90000, null), null);
  eq("dưới 3 mẫu thì chưa nói gì", chenh(90000, { p50: 120000, n: 2 }), null);
  {
    const c = chenh(90000, { p50: 120000, n: 7 });
    eq("chênh tính đúng", c.lech, 30000);
    eq("và đổi ra phần trăm", c.phanTram, 33);
    ok("KHÔNG có trường phán quyết nào", !("level" in c) && !("verdict" in c));
  }
}

console.log("\n── thoathuan: quán vỉa hè không có hoá đơn ───");
{
  let p = dungPhieu([{ label: "Bún chả", price: 70000 },
                     { label: "Nem rán", price: 55000 }], []);

  eq("chưa đóng dấu thì không đối chiếu được", doiChieuTong(p, 125000), null);
  p = danhDauDaDoc(p, BOI.BAN);
  eq("không có số tiền thì cũng không", doiChieuTong(p, 0), null);

  eq("trả đúng thì khớp", doiChieuTong(p, 125000).viec, "khop");
  eq("lệch dưới ngưỡng tiền lẻ vẫn khớp", doiChieuTong(p, 126000).viec, "khop");
  {
    const k = doiChieuTong(p, 180000);
    eq("lệch đáng kể thì phải hỏi lại", k.viec, "hoi-lai");
    eq("và nói đúng lệch bao nhiêu", k.lech, 55000);

    /* KHÔNG có nhánh "co-dong-moi" ở đây: không có dòng nào để biết có món
       gọi thêm hay không, và đoán bừa một lời trấn an là đúng cái lỗi vừa
       phải đi sửa ở doiChieu(). */
    eq("không đoán ra món gọi thêm", k.themVao.length, 0);
    ok("và tự đánh dấu là chỉ có tổng", k.chiCoTong);

    /* Hai vế "xem lại từng dòng" và "chưa biết lệch ở dòng nào" tự phủ
       nhau, nên ca này phải có câu RIÊNG chứ không ghép thêm vào. */
    const cau = cauDoiChieu(k, "vi");
    ok("câu riêng cho ca chỉ có tổng", /từng món/.test(cau), cau);
    ok("không ghép câu của ca có hoá đơn", !/từng dòng/.test(cau), cau);
    ok("và không kết tội ai", !/lừa|gian|cheat|scam/i.test(cau));
  }

  /* Hai mức bằng chứng: người bán đã đọc ≠ khách tự ghi. Gộp lại rồi in
     chung một câu là bịa ra sự đồng thuận của người chưa nhìn tấm phiếu. */
  {
    const ban = danhDauDaDoc(dungPhieu([{ label: "X", price: 1000 }], []), BOI.BAN);
    const khach = danhDauDaDoc(dungPhieu([{ label: "X", price: 1000 }], []), BOI.KHACH);
    eq("ghi lại ai đã đọc", ban.xacNhan.boi, "seller");
    eq("và ghi khi khách tự ghi", khach.xacNhan.boi, "guest");
    ok("hai câu KHÁC nhau",
       cauXacNhan(ban, "vi") !== cauXacNhan(khach, "vi"));
    ok("câu của khách nói rõ người bán CHƯA đọc",
       /chưa đọc/.test(cauXacNhan(khach, "vi")), cauXacNhan(khach, "vi"));
    ok("câu tiếng Anh cũng thế",
       /has not read/i.test(cauXacNhan(khach, "en")), cauXacNhan(khach, "en"));
    eq("chưa đóng dấu thì không có câu nào",
       cauXacNhan(dungPhieu([], []), "vi"), "");
  }
}

console.log("\n── verdict ─────────────────────────────────");
/* Dải giá DỰNG TAY, không lấy từ prices.json.
   Bản trước đọc thẳng bảng giá thật rồi khẳng định "70k cao lầu là cao".
   Nó kiểm verdict() nhưng lấy ngưỡng từ dữ liệu sống, nên mỗi lần bảng
   giá được cập nhật hợp lệ là phép thử đỏ lên — và người đọc đi tìm lỗi
   trong verdict(), thứ không hề đổi. Đúng chuyện vừa xảy ra khi nâng giá
   lên mặt bằng 2026: cao lầu 50k → 70k, và 70k thành đúng trung vị.
   Dải cố định ở đây kiểm ĐÚNG cái đáng kiểm: luật xếp mức. */
const vBand = { p25: 40_000, p50: 50_000, p75: 60_000, p95: 80_000, n: 34 };
eq("giá trong dải là bình thường", verdict(55000, vBand).level, "ok");
eq("trên p75 là cao", verdict(70000, vBand).level, "warn");
eq("trên p95 là rất cao", verdict(150000, vBand).level, "high");
eq("% lệch so với trung vị", verdict(150000, vBand).pct, 200);

/* Bảng giá thật thì kiểm TÍNH HỢP LỆ, không kiểm từng con số: dữ liệu
   được phép đổi, cấu trúc thì không. Một dải rỗng (p25 = p75) khiến mọi
   giá rơi hết vào "vượt khoảng" — phán quyết mất nghĩa mà không ai thấy. */
{
  let broken = 0, empty = 0;
  for (const z of Object.values(prices)) {
    for (const it of Object.values(z.items || {})) {
      if (!(it.p25 <= it.p50 && it.p50 < it.p75 && it.p75 < it.p95)) broken++;
      if (it.p75 - it.p25 <= 0) empty++;
    }
  }
  ok("mọi dải giá đúng thứ tự p25≤p50<p75<p95", broken === 0, String(broken));
  ok("không dải giá nào rỗng", empty === 0, String(empty));
}
eq("không có dữ liệu", verdict(50000, undefined).level, "unknown");

console.log("\n── readNotes / zeroSlip ────────────────────");
eq("đọc mệnh giá", readNotes("500.000 50000 20,000"), [500000, 50000, 20000]);
eq("bỏ số không phải mệnh giá", readNotes("123456 500000"), [500000]);
eq("nhầm một bậc số 0", zeroSlip(570000, 57000), { factor: 10, dir: "over" });
eq("không nhầm", zeroSlip(60000, 57000), null);

console.log("\n── định dạng tiền ──────────────────────────");
ok("fmtVND", fmtVND(120000).replace(/ /g, " ").includes("120"), fmtVND(120000));


console.log("\n── geo: phép chiếu ──────────────────────────");
const C = [15.877, 108.3285];
eq("tâm chiếu về gốc", project(C, C), { x: 0, y: 0 });
ok("đi bắc thì y âm", project([15.878, 108.3285], C).y < 0);
ok("đi đông thì x dương", project([15.877, 108.3295], C).x > 0);
{
  const p = project([15.8795, 108.3305], C);
  const back = unproject(p, C);
  ok("project rồi unproject quay về chỗ cũ",
     Math.abs(back[0] - 15.8795) < 1e-9 && Math.abs(back[1] - 108.3305) < 1e-9,
     JSON.stringify(back));
  const dxRaw = (108.3305 - 108.3285) * 111320;
  ok("kinh độ co theo cos(vĩ độ)", p.x < dxRaw * 0.99,
     p.x.toFixed(1) + " vs " + dxRaw.toFixed(1));
}

console.log("\n── geo: khoảng cách ────────────────────────");
ok("cùng một điểm thì bằng 0", distance(C, C) === 0);
{
  const d = distance([15.877, 108.3285], [15.878, 108.3285]);
  ok("1 phần nghìn độ vĩ ≈ 111 m", Math.abs(d - 111.2) < 1.5, d.toFixed(1) + " m");
}
eq("dưới 1km hiện mét", fmtDistance(340), "340 m");
eq("trên 1km hiện km", fmtDistance(1450), "1.5 km");   // 1.44999… trong IEEE754
eq("rất xa thì bỏ phần lẻ", fmtDistance(12400), "12 km");
eq("làm tròn về bội số 10", fmtDistance(347), "350 m");

console.log("\n── geo: khung nhìn ─────────────────────────");
{
  const vp = new Viewport({ center: C, spanM: 1000, width: 360, height: 600 });
  const mid = vp.toScreen(C);
  ok("tâm nằm giữa khung", Math.abs(mid.x - 180) < 0.5 && Math.abs(mid.y - 300) < 0.5,
     JSON.stringify(mid));
  const before = vp.scale;
  vp.zoomAt(2, 180, 300);
  ok("phóng 2x đổi scale", Math.abs(vp.scale / before - 2) < 1e-9);
  const after = vp.toScreen(C);
  ok("điểm neo đứng yên khi phóng",
     Math.abs(after.x - mid.x) < 0.5 && Math.abs(after.y - mid.y) < 0.5,
     JSON.stringify(after));
  vp.panBy(50, -30);
  ok("kéo dịch đúng lượng", Math.abs(vp.toScreen(C).x - (after.x + 50)) < 0.5);
  vp.centerOn([15.8795, 108.3305]);
  const rec = vp.toScreen([15.8795, 108.3305]);
  ok("centerOn đưa điểm về giữa",
     Math.abs(rec.x - 180) < 0.5 && Math.abs(rec.y - 300) < 0.5);
  const sb = vp.scaleBar(110);
  ok("thanh tỉ lệ không vượt bề rộng cho phép", sb.px <= 110 && sb.meters > 0,
     sb.meters + "m = " + sb.px.toFixed(0) + "px");
}
{
  const vp = new Viewport({ center: C, spanM: 1000, width: 360, height: 600, minScale: .2, maxScale: 3 });
  vp.zoomAt(100, 180, 300);
  ok("scale bị kẹp ở mức tối đa", vp.scale <= 3 + 1e-9, String(vp.scale));
  vp.zoomAt(0.0001, 180, 300);
  ok("scale bị kẹp ở mức tối thiểu", vp.scale >= 0.2 - 1e-9, String(vp.scale));
}

console.log("\n── geo: hộp bao ────────────────────────────");
{
  const b = boundsOf([[15.877, 108.328], [15.879, 108.331]], 0);
  eq("hộp bao đúng bắc/tây/nam/đông", b, [[15.879, 108.328], [15.877, 108.331]]);
  ok("hộp bao rỗng trả null", boundsOf([]) === null);
}

console.log("\n── iso: máy quay nghiêng ────────────────────");
{
  const C = [15.877, 108.3285];
  const vp = new Viewport({ center: C, spanM: 1000, width: 360, height: 600 });
  const cam = camera(vp, { angle: 22, squash: 0.56 });

  const mid = cam.at(C, 0);
  ok("tâm vẫn nằm giữa khung sau khi nghiêng",
    Math.abs(mid.x - 180) < 1e-6 && Math.abs(mid.y - 300) < 1e-6,
    `${mid.x.toFixed(3)}, ${mid.y.toFixed(3)}`);

  // Nâng cao thì điểm phải đi LÊN, và đi đúng h × số pixel mỗi mét.
  const up = cam.at(C, 10);
  ok("nâng cao đẩy điểm lên đúng tỉ lệ",
    Math.abs((mid.y - up.y) - 10 * vp.scale) < 1e-6, String(mid.y - up.y));

  // Nén dọc: một khoảng cách bắc–nam phải ngắn lại trên màn hình.
  const north = cam.at([C[0] + 0.002, C[1]], 0);
  const flatDy = Math.abs(vp.toScreen([C[0] + 0.002, C[1]]).y - vp.toScreen(C).y);
  const isoDy = Math.hypot(north.x - mid.x, north.y - mid.y);
  ok("mặt đất bị nén lại khi nghiêng", isoDy < flatDy, `${isoDy.toFixed(1)} < ${flatDy.toFixed(1)}`);

  // Xoay làm hộp bao PHÌNH ra theo bề ngang — chỗ này mà tính thiếu thì
  // phố tràn khỏi khung dù phép fit báo là vừa.
  const d = cam.fitDemand(100, 40);
  ok("fitDemand tính cả phần phình do xoay", d.x > 100, d.x.toFixed(1));
  ok("fitDemand nén chiều dọc", d.y < 100, d.y.toFixed(1));
}

console.log("\n── iso: dựng phố ───────────────────────────");
{
  const maps = JSON.parse(readFileSync("./data/maps.json", "utf8")).zones;
  for (const [id, geo] of Object.entries(maps)) {
    const vp = new Viewport({ center: geo.center, spanM: geo.spanM, width: 354, height: 304 });
    const svg = drawTown(camera(vp), geo);
    ok(`${id}: vẽ ra hình`, svg.length > 2000, svg.length + " ký tự");
    // NaN trong thuộc tính d không báo lỗi gì cả — trình duyệt bỏ qua
    // đường đó và hình lặng lẽ khuyết đi. Phải chặn ở đây.
    ok(`${id}: không có NaN/undefined trong đường vẽ`,
      !/NaN|undefined/.test(svg), (svg.match(/NaN|undefined/g) || []).slice(0, 3).join(","));
    ok(`${id}: có mái nhà dựng lên`, (svg.match(/<path /g) || []).length > 40);
  }
}

console.log("\n── artmap: neo tranh vào toạ độ ─────────────");
{
  const C = [15.877, 108.3285];
  const anchors = [
    { at: [15.8772, 108.3266], px: [420, 980] },     // Chùa Cầu
    { at: [15.87745, 108.3315], px: [1180, 720] },   // một góc phố phía đông
  ];
  const tf = artTransform(anchors, C);
  ok("dựng được phép biến hình", !!tf);

  // Mốc phải rơi đúng vào pixel đã chấm, nếu không thì cả bản đồ lệch.
  for (const [i, a] of anchors.entries()) {
    const p = tf.toImage(a.at);
    ok(`mốc ${i + 1} rơi đúng pixel đã chấm`,
      Math.abs(p.x - a.px[0]) < 0.01 && Math.abs(p.y - a.px[1]) < 0.01,
      `${p.x.toFixed(2)},${p.y.toFixed(2)}`);
  }
  // Đi rồi về phải ra chính nó — bắt lỗi đảo dấu trong phép quay ngược.
  const back = tf.toLatLng(tf.toImage([15.8785, 108.329]));
  ok("toImage rồi toLatLng quay về chỗ cũ",
    Math.abs(back[0] - 15.8785) < 1e-9 && Math.abs(back[1] - 108.329) < 1e-9,
    back.join(","));

  ok("thiếu mốc thì trả null", artTransform([anchors[0]], C) === null);
  ok("hai mốc trùng nhau thì trả null",
    artTransform([anchors[0], { at: anchors[0].at, px: [9, 9] }], C) === null);

  // Tranh phải phủ kín khung, không được hở nền ở mép.
  const fit = fitArt({
    tf, art: { w: 1536, h: 2048 },
    points: [[15.8772, 108.3266], [15.87745, 108.3315]],
    view: { w: 354, h: 304 },
  });
  ok("tranh phủ kín bề ngang khung", 1536 * fit.k + fit.ox >= 354 - 1e-6);
  ok("tranh phủ kín bề dọc khung", 2048 * fit.k + fit.oy >= 304 - 1e-6);
  ok("mép trái/trên không lòi vào trong khung", fit.ox <= 1e-6 && fit.oy <= 1e-6,
    `${fit.ox.toFixed(2)}, ${fit.oy.toFixed(2)}`);

  /* Cụm ghim LỆCH: bốn điểm dồn một phía, một điểm ở rìa xa. Căn theo trung
     bình toạ độ thì điểm rìa bị đẩy ra ngoài khung — lỗi đã gặp thật. */
  const skew = [[15.8772, 108.3266], [15.87725, 108.3268], [15.8773, 108.327],
                [15.87715, 108.3267], [15.87745, 108.3315]];
  const f2 = fitArt({ tf, art: { w: 1536, h: 1024 }, points: skew, view: { w: 354, h: 304 } });
  const on = skew.map((ll) => f2.toScreen(tf.toImage(ll)));
  ok("cụm ghim lệch vẫn nằm trọn trong khung",
    on.every((p) => p.x >= 22 && p.x <= 354 - 22 && p.y >= 22 && p.y <= 304 - 22),
    on.map((p) => `${p.x.toFixed(0)},${p.y.toFixed(0)}`).join(" · "));

  /* VÙNG CẤM. Ở bản đồ xem trước, hến Cồn Cẩm Nam — một quán thật nằm trong
     tranh — rơi đúng vào dưới nút định vị: thấy một mẩu dấu hỏi, bấm không
     tới. Dời ghim thì nói sai chỗ quán, nên fitArt phải chọn mức phóng và vị
     trí tranh sao cho ghim tránh được cột nút. Khung và cột nút lấy đúng số
     đo thật: 354×304, nút cách mép phải 12px, cách đáy 14px, 52px × 114px. */
  /* Bản đầu của phép thử này dựng phép chiếu từ bộ mốc của bài thử phía
     trên, không phải từ maps.json — nên nó ĐẠT trong khi trang thật vẫn để
     ghim nằm dưới nút. Giờ dùng đúng tranh, đúng mốc, đúng khung 352×302 và
     hai vùng cấm đo trên trang (cột nút nổi, nhãn "Open full map"). */
  {
    const geo = JSON.parse(readFileSync("./data/maps.json", "utf8")).zones["hoian-oldtown"];
    const tfThat = artTransform(geo.art.anchors, geo.center);
    /* Bản đồ xem trước ghim 12 quán gần tâm vùng nhất (app.js ganTam) — places.json
       giờ là hàng trăm quán thật OSM, không phải tám cơ sở dựng sẵn. */
    const c = geo.center, kx = Math.cos(c[0] * Math.PI / 180);
    const pl = JSON.parse(readFileSync("./data/places.json", "utf8")).places
      .filter((p) => p.zone === "hoian-oldtown" && p.at)
      .sort((a, b) => ((a.at[0] - c[0]) ** 2 + ((a.at[1] - c[1]) * kx) ** 2)
                    - ((b.at[0] - c[0]) ** 2 + ((b.at[1] - c[1]) * kx) ** 2))
      .slice(0, 12).map((p) => p.at);
    const W = 352, H = 302;
    const cam = [{ l: 288, t: 174, r: 340, b: 288 }, { l: 12, t: 250, r: 128, b: 288 }];
    const art = { w: geo.art.w, h: geo.art.h };
    const f3 = fitArt({ tf: tfThat, art, points: pl, view: { w: W, h: H }, pad: 26, avoid: cam });
    const tren = pl.filter((ll) => f3.onArt(tfThat.toImage(ll))).map((ll) => f3.toScreen(tfThat.toImage(ll)));
    const lot = tren.filter((p) => cam.some((v) => p.x + 22 > v.l && p.x - 22 < v.r && p.y > v.t && p.y - 52 < v.b));
    ok("không ghim nào trong tranh nằm dưới nút nổi hay nhãn mở bản đồ", lot.length === 0,
      lot.map((p) => `${p.x.toFixed(0)},${p.y.toFixed(0)}`).join(" · "));
    ok("và mọi ghim vẫn nằm trong khung",
      tren.every((p) => p.x >= 0 && p.x <= W && p.y >= 0 && p.y <= H),
      tren.map((p) => `${p.x.toFixed(0)},${p.y.toFixed(0)}`).join(" · "));
    const cu = fitArt({ tf: tfThat, art, points: pl, view: { w: W, h: H }, pad: 26 });
    ok("không truyền vùng cấm thì tranh vẫn phủ kín khung như cũ",
      art.w * cu.k + cu.ox >= W - 1e-6 && art.h * cu.k + cu.oy >= H - 1e-6 && cu.ox <= 1e-6 && cu.oy <= 1e-6);
  }
}

console.log("\n── citymap: kết cấu bản đồ chi tiết ─────────");
{
  const maps = JSON.parse(readFileSync("./data/maps.json", "utf8")).zones;
  for (const [id, geo] of Object.entries(maps)) {
    const fab = buildFabric(geo);
    ok(`${id}: có nhà`, fab.buildings.length > 50, String(fab.buildings.length));
    ok(`${id}: mỗi nhà là tứ giác`, fab.buildings.every((b) => b.q.length === 4));
    // Toạ độ hỏng không báo lỗi gì, chỉ làm hình lặng lẽ biến mất.
    ok(`${id}: toạ độ hợp lệ`, fab.buildings.every((b) =>
      b.q.every(([la, lo]) => Number.isFinite(la) && Number.isFinite(lo)
        && Math.abs(la) <= 90 && Math.abs(lo) <= 180)));

    const vp = new Viewport({ center: geo.center, spanM: geo.spanM, width: 360, height: 600 });
    const svg = drawFabric(vp, fab);
    ok(`${id}: chiếu ra SVG sạch`, svg.length > 0 && !/NaN|undefined/.test(svg));
  }
  // Sinh hai lần phải ra y hệt — nhiễu tất định, không phải Math.random.
  const a = buildFabric(maps["hoian-oldtown"]);
  const b = buildFabric(maps["hoian-oldtown"]);
  ok("sinh lại cho ra đúng một phố", JSON.stringify(a) === JSON.stringify(b));

  // Thu nhỏ hết cỡ thì bỏ hẳn lớp nhà thay vì vẽ ra một mảng lấm chấm.
  const geo = maps["hoian-oldtown"];
  const far = new Viewport({ center: geo.center, spanM: geo.spanM, width: 360, height: 600 });
  far.scale = 0.1;
  ok("thu nhỏ thì không vẽ nhà", !/path /.test(drawFabric(far, a)));
}

console.log("\n── route: tuyến đi bộ ──────────────────────");
{
  const maps = JSON.parse(readFileSync("./data/maps.json", "utf8")).zones;
  const geo = maps["hoian-oldtown"];
  const r = resolveRoute(geo.routes[0], geo, []);
  ok("giải được tuyến", !!r && r.stops.length === 4, String(r?.stops.length));
  ok("chặng đầu không có thời gian đi", r.stops[0].legMin === 0);
  ok("mọi chặng sau đều có quãng đường thật",
    r.stops.slice(1).every((s) => s.legM > 0 && s.legMin >= 1));

  /* Thời gian phải SUY RA từ toạ độ, không ghi cứng. Đối chiếu lại bằng
     haversine: lệch quá 1 phút nghĩa là ai đó đã chèn số vào dữ liệu. */
  const legs = r.stops.slice(1).map((s, i) => distance(r.stops[i].at, s.at));
  ok("phút đi bộ khớp khoảng cách đo lại",
    r.stops.slice(1).every((s, i) => Math.abs(s.legMin - Math.ceil(legs[i] / 70)) <= 1),
    r.stops.slice(1).map((s) => s.legMin).join(","));
  ok("tổng phút bằng tổng các chặng",
    r.totalMin === r.stops.reduce((a, s) => a + s.legMin, 0));

  const p0 = progressAt(r, 0), pEnd = progressAt(r, 99);
  ok("chặng đầu đã tính là 1/n", p0.pct === 25 && p0.index === 0, String(p0.pct));
  ok("có chặng kế tiếp ở đầu tuyến", !!p0.next);
  ok("kẹp chỉ số vượt quá cuối tuyến", pEnd.index === 3 && pEnd.next === null);
  ok("cuối tuyến không còn phút phải đi", pEnd.remainMin === 0);
  ok("tham chiếu hỏng thì trả null",
    resolveRoute({ id: "x", stops: [{ ref: "sight:999" }, { ref: "place:nope" }] }, geo, []) === null);
}

console.log("\n── posts: gộp sao ──────────────────────────");
const mk = (stars, extra = {}) => ({ stars, dishId: "cao-lau", paidVnd: 50000, ...extra });
eq("chưa có bài", summarise([]), { avg: null, count: 0, show: false });
eq("1 bài thì giấu", summarise([mk(5)]), { avg: 5, count: 1, show: false });
eq("2 bài vẫn giấu", summarise([mk(5), mk(4)]), { avg: 4.5, count: 2, show: false });
eq("3 bài thì hiện", summarise([mk(5), mk(4), mk(3)]), { avg: 4, count: 3, show: true });
eq("làm tròn 1 chữ số", summarise([mk(5), mk(4), mk(4)]), { avg: 4.3, count: 3, show: true });
// Bài không chấm sao KHÔNG được tính vào mẫu số, nếu không một bài chỉ có ảnh
// sẽ kéo trung bình xuống như thể người ta chấm 0 sao.
eq("bỏ qua bài không sao", summarise([mk(5), mk(3), mk(null), mk(4)]),
   { avg: 4, count: 3, show: true });

console.log("\n── posts: khoảng giá cộng đồng ─────────────");
const band = priceBand(
  [40000, 45000, 48000, 52000, 60000].map((p) => mk(4, { paidVnd: p })), "cao-lau");
eq("p25–p75 của 5 mẫu", band, { lo: 45000, hi: 52000, n: 5 });
eq("dưới 3 mẫu thì không đủ", priceBand([mk(4), mk(4)], "cao-lau"), null);
eq("lọc đúng món", priceBand([mk(4, { dishId: "mi-quang" })], "cao-lau"), null);
eq("bỏ bài không ghi giá",
   priceBand([mk(4), mk(4, { paidVnd: null }), mk(4)], "cao-lau"), null);

console.log("\n── posts: kiểm tra bài ─────────────────────");
const draft = { placeId: "ba-be", zone: "hoian-oldtown", dishId: "cao-lau",
                paidVnd: 50000, stars: 4, worthReturn: true, body: "Good", photo: null, coords: null };
eq("bài hợp lệ", validate(draft), { ok: true, errors: [] });
// Quán KHÔNG bắt buộc: người dùng không tìm được quán thì vẫn đăng được.
eq("không chọn quán vẫn đăng được", validate({ ...draft, placeId: "" }),
   { ok: true, errors: [] });
eq("sao ngoài khoảng", validate({ ...draft, stars: 6 }),
   { ok: false, errors: ["Rating must be 1 to 5 stars"] });
eq("giá âm", validate({ ...draft, paidVnd: -1 }),
   { ok: false, errors: ["That price doesn't look right"] });
eq("giá quá nhỏ", validate({ ...draft, paidVnd: 500 }),
   { ok: false, errors: ["That price doesn't look right"] });
eq("nhận xét quá dài", validate({ ...draft, body: "x".repeat(601) }),
   { ok: false, errors: ["Keep it under 600 characters"] });
// Bài rỗng hoàn toàn không có gì để người khác đọc.
eq("bài trống rỗng",
   validate({ ...draft, dishId: null, paidVnd: null, stars: null, worthReturn: null, body: null }),
   { ok: false, errors: ["Add a photo, a price, a rating or a note"] });
eq("chỉ có ảnh là đủ",
   validate({ ...draft, dishId: null, paidVnd: null, stars: null, worthReturn: null,
              body: null, photo: {} }),
   { ok: true, errors: [] });
eq("gộp nhiều lỗi", validate({ ...draft, placeId: "", stars: 9 }),
   { ok: false, errors: ["Rating must be 1 to 5 stars"] });

console.log("\n── posts: xa quán ──────────────────────────");
const baBe = { at: [15.87755, 108.3278] };
ok("không có toạ độ thì không kết luận", farFrom(baBe, null) === false);
ok("đứng ngay tại quán", farFrom(baBe, [15.87755, 108.3278]) === false);
ok("cách 300m vẫn tính là tại chỗ", farFrom(baBe, [15.88025, 108.3278]) === false);
ok("cách 900m là xa", farFrom(baBe, [15.8856, 108.3278]) === true);
ok("quán không có toạ độ thì không kết luận", farFrom({}, [15.9, 108.3]) === false);

console.log("\n── photo: kích thước đích ──────────────────");
eq("ảnh ngang lớn", fitSize(4032, 3024, 1280), { w: 1280, h: 960 });
eq("ảnh dọc lớn", fitSize(3024, 4032, 1280), { w: 960, h: 1280 });
eq("ảnh vuông", fitSize(2000, 2000, 1280), { w: 1280, h: 1280 });
// Ảnh đã nhỏ hơn ngưỡng thì GIỮ NGUYÊN. Phóng to lên 1280 chỉ làm file nặng
// hơn mà không thêm một chi tiết nào.
eq("ảnh đã nhỏ thì giữ nguyên", fitSize(800, 600, 1280), { w: 800, h: 600 });
eq("đúng bằng ngưỡng", fitSize(1280, 720, 1280), { w: 1280, h: 720 });
eq("làm tròn cạnh còn lại", fitSize(1000, 333, 500), { w: 500, h: 167 });
eq("cạnh không bao giờ về 0", fitSize(10000, 3, 1280), { w: 1280, h: 1 });

console.log("\n── outbox: giãn cách gửi lại ───────────────");
const NOW = 1_000_000;
eq("chưa thử lần nào thì gửi ngay", nextAttempt({ tries: 0, lastTry: 0 }, NOW), NOW);
eq("hỏng 1 lần: chờ 1 phút", nextAttempt({ tries: 1, lastTry: NOW }, NOW), NOW + 60_000);
eq("hỏng 2 lần: chờ 5 phút", nextAttempt({ tries: 2, lastTry: NOW }, NOW), NOW + 300_000);
eq("hỏng 3 lần: chờ 15 phút", nextAttempt({ tries: 3, lastTry: NOW }, NOW), NOW + 900_000);
eq("hỏng 4 lần: chờ 60 phút", nextAttempt({ tries: 4, lastTry: NOW }, NOW), NOW + 3_600_000);
// Sau 5 lần thì THÔI tự gửi lại, nhưng bài vẫn nằm trong hàng chờ để người
// dùng bấm tay. Tự thử mãi trên nền là cách âm thầm ăn hết pin của khách.
eq("quá 5 lần thì thôi tự gửi", nextAttempt({ tries: 5, lastTry: NOW }, NOW), null);
eq("đã tới hạn thì gửi ngay", nextAttempt({ tries: 1, lastTry: NOW - 120_000 }, NOW), NOW - 60_000);

console.log("\n── links: ra bên ngoài ─────────────────────");
{
  const L = mapsLinks("Chợ Hàn", [16.0687, 108.2242], null, "Bạch Đằng, Da Nang Han River");
  ok("có toạ độ thì đánh dấu là chính xác", L.exact === true);
  ok("lược đồ geo: mang đúng toạ độ", L.geo.startsWith("geo:16.0687,108.2242"));
  /* ĐẢO NGƯỢC so với bản trước, có chủ ý. Trước đây link Google mang
     toạ độ, và phép thử này khoá nó lại. Nhưng một truy vấn toạ độ mở ra
     MỘT CÁI GHIM: không giờ mở cửa, không ảnh, không đánh giá — mà đánh
     giá mới là thứ khiến khách dám bước vào một cái quán lạ. Hỏi bằng
     tên kèm địa chỉ thì Google mở đúng trang của cơ sở đó.
     Toạ độ vẫn giữ nguyên ở `geo:` và ở đường đi, nơi thứ cần là một
     điểm chính xác chứ không phải một trang có review. */
  ok("Google Maps hỏi bằng TÊN kèm địa chỉ, không phải toạ độ",
    L.google.includes(encodeURIComponent("Chợ Hàn"))
    && L.google.includes(encodeURIComponent("Bạch Đằng"))
    && !L.google.includes("query=16.0687"), L.google);
  ok("không có tên thì mới lùi về toạ độ",
    mapsLinks("", [16.0687, 108.2242]).google.includes("query=16.0687%2C108.2242"));
  ok("bỏ dấu trang trí trong tên trước khi hỏi Google",
    !mapsLinks("Bà Bé · Cao lầu", [15.8, 108.3], null, "Hội An").google.includes("%C2%B7"));
  ok("chỉ đường mặc định là đi bộ", L.googleDir.includes("travelmode=walking"));
  ok("không có điểm đầu thì không gửi origin", !L.googleDir.includes("origin="));

  const F = mapsLinks("Chợ Hàn", [16.0687, 108.2242], [16.06, 108.22]);
  ok("có vị trí người dùng thì gửi kèm điểm đầu", F.googleDir.includes("origin=16.06%2C108.22"));

  // Không có toạ độ thì KHÔNG được dựng một cái ghim ở đâu đó cho có.
  const N = mapsLinks("Một nơi nào đó", null);
  ok("thiếu toạ độ thì không dựng geo:", N.geo === null && N.googleDir === null);
  ok("thiếu toạ độ thì chuyển sang TÌM theo tên", N.exact === false && N.google.includes("search"));
  ok("toạ độ hỏng cũng bị coi là thiếu", mapsLinks("x", [NaN, 5]).exact === false);

  eq("hashtag bỏ dấu và bỏ khoảng trắng", hashtag("Cao lầu Hội An"), "caolauhoian");
  eq("hashtag xử lý chữ đ", hashtag("Bánh đập"), "banhdap");

  /* Luật của cả tệp links.js: KHÔNG BỊA RA TÀI KHOẢN. Mọi liên kết mạng
     xã hội phải là một truy vấn tìm kiếm hoặc một hashtag — không bao giờ
     là đường dẫn tới một trang cụ thể mà app tự đoán là của quán này. */
  const nets = socialLinks("Cao lầu Hội An", ["Cao lầu"]);
  ok("đủ các nền tảng chính",
    ["tiktok", "facebook", "instagram", "youtube", "google"].every(
      (id) => nets.some((n) => n.id === id)));
  ok("mọi liên kết đều là tìm kiếm hoặc hashtag",
    nets.every((n) => /[?&](q|search_query)=|\/tag\/|\/explore\/tags\//.test(n.url)),
    nets.map((n) => n.url).find((u) => !/[?&](q|search_query)=|\/tag\/|\/explore\/tags\//.test(u)) || "");
  ok("hashtag lấy từ tag đầu tiên, không phải cả câu tìm",
    nets.find((n) => n.id === "tiktok-tag").url.endsWith("/caolau"));
  ok("từ khoá được mã hoá URL",
    nets.find((n) => n.id === "google").url.includes("Cao%20l%E1%BA%A7u"));

  // TikTok không có intent chia sẻ từ web; Facebook cần một URL trang.
  // Cả hai phải trả về url null để giao diện nói ra thay vì trưng nút chết.
  const T = shareTargets("Cao lầu · #caolau");
  ok("không có URL thì Facebook không mở được",
    T.find((t) => t.id === "facebook").url === null);
  ok("TikTok không bao giờ có liên kết chia sẻ",
    T.find((t) => t.id === "tiktok").url === null);
  ok("vẫn còn ít nhất ba đích chia sẻ mở được",
    T.filter((t) => t.url).length >= 3);
  const TU = shareTargets("Cao lầu", "https://example.org/a");
  ok("có URL thì Facebook mở được", (TU.find((t) => t.id === "facebook").url || "").includes("sharer"));

  eq("câu chia sẻ ghép tên, phụ đề và hashtag",
    shareText({ name: "Cao lầu", sub: "Cao lau noodles", tags: ["Cao lầu", "Hội An"] }),
    "Cao lầu · Cao lau noodles · #caolau #hoian");
}

console.log("\n── dữ liệu: món, giá, vùng ─────────────────");
{
  const places = JSON.parse(readFileSync("./data/places.json", "utf8")).places;
  const maps = JSON.parse(readFileSync("./data/maps.json", "utf8")).zones;
  const trips = JSON.parse(readFileSync("./data/trips.json", "utf8")).trips;
  const ids = new Set(dishes.map((d) => d.id));

  ok("id món không trùng nhau", ids.size === dishes.length,
    `${ids.size}/${dishes.length}`);
  ok("mọi món có đủ trường bắt buộc",
    dishes.every((d) => d.id && d.vi && d.en && d.desc && d.say && d.ph && d.unit
      && Array.isArray(d.aliases) && Array.isArray(d.tags)),
    dishes.find((d) => !(d.id && d.vi && d.en && d.desc && d.say && d.ph && d.unit))?.id || "");

  /* Món chỉ HIỆN ở tab Eat khi vùng đó có giá cho nó — renderEat lọc theo
     `zone.items[id]`. Một món không có giá ở vùng nào là món không bao giờ
     ai nhìn thấy, và không có gì báo lên. */
  const priced = new Set(Object.values(prices).flatMap((z) => Object.keys(z.items)));
  const orphan = [...ids].filter((id) => !priced.has(id));
  ok("mọi món xuất hiện ở ít nhất một vùng", orphan.length === 0, orphan.join(", "));
  const ghost = [...priced].filter((id) => !ids.has(id));
  ok("mọi dòng giá trỏ tới một món có thật", ghost.length === 0, ghost.join(", "));

  for (const [zid, z] of Object.entries(prices)) {
    ok(`${zid}: dải giá tăng dần`,
      Object.values(z.items).every((v) => v.p25 <= v.p50 && v.p50 <= v.p75 && v.p75 <= v.p95));
    ok(`${zid}: món đặc trưng có trong bảng giá`, !!z.items[z.signature], z.signature);
    ok(`${zid}: có bản đồ`, !!maps[zid]);
    ok(`${zid}: có điểm đi trong ngày`, (trips[zid] || []).length > 0);
  }

  // Cơ sở phải trỏ tới món có giá ở CHÍNH vùng của nó, không thì thẻ hiện "—".
  const badKnown = places.flatMap((p) => (p.known || [])
    .filter((k) => !prices[p.zone]?.items[k]).map((k) => `${p.id}/${k}`));
  ok("cơ sở chỉ nhận món có giá trong vùng của nó", badKnown.length === 0, badKnown.join(", "));
  // Đúng Giá là kết quả của lượt quét tích luỹ, không phải nhãn gán tay.
  ok("không cơ sở nào mang nhãn Đúng Giá khi chưa đủ 20 lượt quét",
    places.every((p) => p.fair !== true || p.scans >= 20),
    places.find((p) => p.fair === true && p.scans < 20)?.id || "");

  for (const [zid, list] of Object.entries(trips)) {
    ok(`${zid}: mọi chuyến đi có toạ độ và cách đi`,
      list.every((t) => Array.isArray(t.at) && t.at.length === 2 && t.travel && t.blurb && t.tip),
      list.find((t) => !(t.at && t.travel && t.blurb && t.tip))?.id || "");
    // `zone` là con trỏ sang một vùng app CÓ dữ liệu. Trỏ sai thì nút
    // "Switch to…" mở ra một vùng không tồn tại.
    ok(`${zid}: con trỏ vùng của chuyến đi đều hợp lệ`,
      list.every((t) => !t.zone || !!prices[t.zone]),
      list.find((t) => t.zone && !prices[t.zone])?.zone || "");
    /* Điểm đi trong ngày phải nằm NGOÀI khung bản đồ của vùng. Cái gì đã
       vẽ trên bản đồ thì nó là mốc tham quan chứ không phải chuyến đi một
       ngày, và để nó ở cả hai chỗ là app tự mâu thuẫn: một bên bảo đi bộ
       ba phút, một bên bảo bắt taxi. Đo theo bbox chứ không theo spanM —
       bbox là đúng cái đang được vẽ. */
    const [[north, west], [south, east]] = maps[zid].bbox;
    const inside = list.filter((t) =>
      t.at[0] <= north && t.at[0] >= south && t.at[1] >= west && t.at[1] <= east);
    ok(`${zid}: chuyến đi nằm ngoài khung bản đồ`, inside.length === 0,
      inside.map((t) => t.id).join(", "));
  }
}

/* ── nguồn gốc dải giá (trust.js) ─────────────────────────
   Điều duy nhất thật sự đáng kiểm ở đây: dữ liệu seed KHÔNG BAO GIỜ được
   trình bày như một phép đo. Trường n của nó là số hư cấu, và cả tệp
   trust.js sinh ra để chấm dứt việc in nó ra như bằng chứng. */
console.log("\n── trust: nguồn của phán quyết ─────────────");
{
  const seed = { p25: 60000, p50: 70000, p75: 90000, p95: 120000, n: 34, seed: true };
  const real = { p25: 55000, p50: 60000, p75: 65000, p95: 80000, n: 18, surveyedAt: "2026-08" };

  eq("seed chưa có mẫu → bậc seed", provenance(seed, 0).level, "seed");
  ok("seed KHÔNG nhắc tới n hư cấu", !provenance(seed, 0).line.includes("34"),
    provenance(seed, 0).line);
  eq("seed không kèm số mẫu", provenance(seed, 0).samples, null);
  ok("seed không được coi là đã đo", !isMeasured(provenance(seed, 0)));

  eq("seed + vài mẫu → thin", provenance(seed, 3).level, "thin");
  eq("thin nói còn thiếu mấy mẫu", provenance(seed, 3).short, `3/${TRUST_MIN} yours`);

  /* Đủ mẫu KHÔNG có nghĩa là dải đang dùng đã đổi — nó chỉ đổi khi người
     dùng bấm dựng bảng giá. Nhãn ở bậc này vẫn phải là "estimate". */
  eq("đủ mẫu nhưng chưa dựng → ready", provenance(seed, TRUST_MIN).level, "ready");
  eq("bậc ready vẫn dán nhãn ước lượng", trustBadge(provenance(seed, TRUST_MIN)), "estimate");
  ok("ready chưa được coi là đã đo", !isMeasured(provenance(seed, TRUST_MIN)));

  eq("dải đã khảo sát → strong", provenance(real, 0).level, "strong");
  ok("dải đã khảo sát nói ra số mẫu thật", provenance(real, 0).line.includes("18"));
  eq("dải đã khảo sát dán nhãn surveyed", trustBadge(provenance(real, 0)), "surveyed");

  eq("không có dải → none", provenance(null, 0).level, "none");
  eq("không có dải thì nhãn rỗng", trustBadge(provenance(null, 0)), "");

  ok("tóm tắt không bịa ra số quán",
    !/\d+ nearby|~\d+/.test(trustSummary([provenance(seed, 0), provenance(seed, 0)])),
    trustSummary([provenance(seed, 0), provenance(seed, 0)]));
  eq("tóm tắt khi chẳng có dải nào",
    trustSummary([provenance(null, 0)]), "No local range for anything on this list yet");
}

/* ── tiền thối (change.js) ────────────────────────────────
   Phần đáng giá nhất là câu giải thích: nó phải nhận ra một khoảng lệch
   ĐÚNG BẰNG chênh lệch giữa hai tờ cùng màu, vì đó là kiểu mất tiền phổ
   biến nhất của khách nước ngoài ở Việt Nam. */
console.log("\n── change: đếm tiền thối ───────────────────");
{
  eq("phải thối lại", changeDue(500000, 320000), 180000);
  eq("chưa đủ dữ kiện", changeDue(0, 320000), null);
  eq("đưa thiếu thì ra số âm", changeDue(100000, 320000), -220000);

  eq("180k trông như thế nào",
    breakdown(180000).map((b) => `${b.count}×${b.note / 1000}`).join("+"),
    "1×100+1×50+1×20+1×10");
  eq("đưa 500k trả bát phở 40k thì thối 200k+200k+50k+10k",
    breakdown(changeDue(500000, 40000)).map((b) => `${b.count}×${b.note / 1000}`).join("+"),
    "2×200+1×50+1×10");
  eq("số 0 không có tờ nào", breakdown(0).length, 0);
  ok("mọi mệnh giá dựng lại đúng chính nó",
    NOTES.every((n) => breakdown(n).length === 1 && breakdown(n)[0].note === n));

  ok("nhận ra cặp 500k/20k", /blue/.test(explain(480000) || ""), explain(480000));
  ok("nhận ra cặp 200k/10k", /brown/.test(explain(190000) || ""), explain(190000));
  ok("nhận ra lệch đúng một tờ", /one 50\.000/.test(explain(50000) || ""), explain(50000));
  eq("lệch 0 thì không giải thích gì", explain(0), null);
  eq("lệch không theo mẫu nào", explain(73000), null);
  /* Bốn tờ trở lên thì con số trùng khớp là ngẫu nhiên chứ không phải dấu
     vết — nói ra sẽ dẫn người dùng đi tìm một thứ không có. */
  eq("bốn lần chênh lệch là trùng hợp", explain(480000 * 4), null);

  eq("đúng số", checkChange(180000, 180000).level, "ok");
  eq("thiếu tiền", checkChange(180000, 130000).level, "short");
  eq("thừa tiền", checkChange(180000, 230000).level, "over");
  ok("thừa tiền cũng được báo rõ", /too much/.test(checkChange(180000, 230000).title));
  ok("giải thích đọc xuôi cả hai chiều",
    checkChange(180000, 230000).hint === checkChange(180000, 130000).hint);
}

/* ── so hai tấm thực đơn (menutax.js) ─────────────────────
   Kiểm hai điều: trung vị chịu được một dòng OCR hỏng, và dưới ngưỡng
   mẫu thì KHÔNG kết luận gì. */
console.log("\n── menutax: hai tấm thực đơn ───────────────");
{
  const vi = [
    { id: "cao-lau", label: "Cao lầu", price: 50000 },
    { id: "mi-quang", label: "Mì Quảng", price: 45000 },
    { id: "com-ga", label: "Cơm gà", price: 55000 },
    { id: "bia-hoi", label: "Bia hơi", price: 15000 },
  ];
  const dearer = vi.map((r) => ({ ...r, price: Math.round(r.price * 1.5) }));

  eq("thấy chênh lệch có hệ thống", compareMenus(vi, dearer).level, "gap");
  eq("khớp đủ bốn món", compareMenus(vi, dearer).matched, 4);
  eq("hai tấm giống nhau", compareMenus(vi, vi.map((r) => ({ ...r }))).level, "same");

  /* Một dòng OCR đọc 50.000 thành 500.000. Trung vị phải phớt lờ nó —
     trung bình sẽ báo "cao hơn 300%" và đẩy người dùng đi cãi nhau dựa
     trên một lỗi đọc chữ. */
  const bad = vi.map((r) => ({ ...r }));
  bad[0] = { ...bad[0], price: 500000 };
  eq("một dòng OCR hỏng không lật kết luận", compareMenus(vi, bad).level, "same");

  eq("ít món thì không kết luận", compareMenus(vi, [dearer[0]]).level, "thin");
  ok("ít món thì enough = false", !compareMenus(vi, [dearer[0]]).enough);
  eq("không món nào khớp",
    compareMenus(vi, [{ id: "pho-bo", label: "Phở", price: 90000 }]).level, "nomatch");
  ok("ngưỡng mẫu là con số công khai", MIN_PAIRS >= 3);
  /* Rẻ hơn cũng phải nói ra. Một phép đo chỉ báo động một chiều thì nó
     không phải phép đo, nó là thứ đi tìm cái nó muốn thấy. */
  eq("tấm tiếng Anh rẻ hơn cũng được nêu",
    compareMenus(vi, vi.map((r) => ({ ...r, price: Math.round(r.price * 0.7) }))).level, "cheaper");
}

/* ── bưu thiếp (postcard.js) ──────────────────────────────
   Tấm này đi ra khỏi app, nên mọi con số trên nó phải đếm được từ lịch
   sử — không ô nào là ước lượng. */
console.log("\n── postcard: tổng kết chuyến ───────────────");
{
  const d = (s) => Date.parse(s);
  const rows = [
    { ts: d("2026-08-20T10:00:00Z"), mode: "menu", id: "cao-lau", label: "Cao lầu", level: "ok", zone: "hoian-oldtown" },
    { ts: d("2026-08-20T13:00:00Z"), mode: "menu", id: "cao-lau", label: "Cao lầu", level: "ok", zone: "hoian-oldtown" },
    { ts: d("2026-08-22T12:00:00Z"), mode: "menu", id: "mi-quang", label: "Mì Quảng", level: "high", zone: "hoian-oldtown" },
    { ts: d("2026-08-23T12:00:00Z"), mode: "cash", zone: "hue-citadel" },
  ];
  const s = tripSummary(rows, { zoneNames: { "hoian-oldtown": "Hội An · Phố cổ" } });

  eq("đếm đủ số lần quét", s.scans, 4);
  // Quét tiền là một lần dùng app nhưng không phải một món ăn.
  eq("món khác nhau, quét tiền không tính", s.dishes, 2);
  eq("món gọi nhiều nhất", s.top.label, "Cao lầu");
  eq("vùng chưa có tên hiển thị thì giữ id", s.zones[1], "hue-citadel");
  eq("số lần giá nằm trong khoảng", s.fair, 2);
  eq("lịch sử rỗng thì báo rỗng", tripSummary([]).empty, true);
  eq("lịch sử rỗng không có ngày", tripSummary([]).days, 0);

  /* Ngày, không phải giờ chia 24: quét lúc 23h và 1h sáng hôm sau là hai
     ngày của chuyến đi dù cách nhau hai tiếng. */
  eq("một ngày duy nhất vẫn là 1", tripSummary([rows[0]]).days, 1);
  eq("ngày viết gọn khi cùng tháng",
    dateLine(d("2026-08-20T00:00:00"), d("2026-08-23T00:00:00")), "20–23 Aug 2026");
  eq("một ngày thì không có gạch nối",
    dateLine(d("2026-08-20T00:00:00"), d("2026-08-20T09:00:00")), "20 Aug 2026");
  eq("qua năm mới thì ghi cả hai năm",
    dateLine(d("2026-12-28T00:00:00"), d("2027-01-03T00:00:00")), "28 Dec 2026 – 3 Jan 2027");

  /* Tên tệp phải bỏ dấu TRƯỚC khi lọc ký tự, nếu không "Hội An · Phố cổ"
     ra "h-i-an-ph-c" — một tên tệp không đọc được nằm trong thư mục Tải
     về của người dùng. */
  eq("tên tệp bỏ dấu đọc được",
    fileName({ zones: ["Hội An · Phố cổ"] }), "non-la-hoi-an-pho-co.png");
  eq("chưa đi vùng nào", fileName({ zones: [] }), "non-la-vietnam.png");
}

/* ── bộ câu cho người bán đọc (showcard.js) ───────────────
   Không kiểm giao diện ở đây — chỉ kiểm bộ câu, vì nó là DỮ LIỆU và một
   câu thiếu phiên âm thì vô dụng với đúng người cần nó nhất. */
console.log("\n── showcard: bộ câu ────────────────────────");
{
  ok("mọi câu đều có phiên âm và nghĩa",
    PHRASES.every((p) => p.vi && p.ph && p.en),
    PHRASES.find((p) => !p.ph || !p.en)?.id || "");
  ok("id không trùng nhau", new Set(PHRASES.map((p) => p.id)).size === PHRASES.length);
  ok("có câu hỏi giá", PHRASES.some((p) => p.id === "howmuch"));
  // Đậu phộng có mặt trong rất nhiều món Việt; đây là câu duy nhất trong
  // danh sách mà nói chậm một phút có thể thành chuyện cấp cứu.
  ok("có câu báo dị ứng đậu phộng", PHRASES.some((p) => p.id === "peanut"));
  /* Không câu nào được mang con số giá. Khối chữ lớn ở màn đó hướng về
     phía người bán, và biến nó thành chỗ trưng dải giá là biến mọi bữa ăn
     thành một cuộc đối chất. */
  ok("không câu nào mang theo con số giá",
    PHRASES.every((p) => !/[0-9]/.test(p.vi)),
    PHRASES.find((p) => /[0-9]/.test(p.vi))?.vi || "");
}

/* ── giá khảo sát dùng ngay trên máy (localprices.js) ─────
   Hàm đáng kiểm nhất là merge(): nó quyết định con số tiền mà app nói ra,
   và nó phải KHÔNG sửa bảng gốc — bảng đang chạy và bảng ship kèm là hai
   vật khác nhau, gộp chúng lại là mất đường hoàn nguyên. */
console.log("\n── localprices: phần đè giá ────────────────");
{
  const base = {
    "hoian-oldtown": { name: "Hội An", items: {
      "cao-lau": { p25: 60000, p50: 70000, p75: 90000, p95: 120000, n: 34, seed: true },
      "mi-quang": { p25: 40000, p50: 50000, p75: 60000, p95: 80000, n: 21, seed: true },
    } },
    "hue-citadel": { name: "Huế", items: {
      "bun-bo-hue": { p25: 30000, p50: 40000, p75: 50000, p95: 70000, n: 18, seed: true },
    } },
  };
  const band = { p25: 62000, p50: 64000, p75: 66000, p95: 68000, n: 6, surveyedAt: "2026-08" };
  const doc = { v: 1, at: "2026-08-29T00:00:00Z",
    zones: { "hoian-oldtown": { "cao-lau": band } } };

  const out = mergePrices(base, doc);
  eq("dải đã đo thay được dải ước lượng", out["hoian-oldtown"].items["cao-lau"].p50, 64000);
  eq("món khác trong cùng vùng không bị đụng",
    out["hoian-oldtown"].items["mi-quang"].p50, 50000);
  eq("BẢNG GỐC KHÔNG BỊ SỬA", base["hoian-oldtown"].items["cao-lau"].p50, 70000);
  ok("dải đã đo mất cờ seed", !out["hoian-oldtown"].items["cao-lau"].seed);

  /* Vùng không có phần đè phải giữ NGUYÊN tham chiếu cũ: vài chỗ trong
     app so vùng bằng ===, và nhân bản tất cả sẽ làm chúng vẽ lại vô cớ. */
  ok("vùng không đụng tới giữ nguyên tham chiếu",
    out["hue-citadel"] === base["hue-citadel"]);
  ok("không có gì để đè thì trả về chính bảng gốc",
    mergePrices(base, { v: 1, zones: {} }) === base);

  /* Một id món lạ trong phần đè — dữ liệu cũ hoặc hỏng — không được tạo
     ra một dải giá cho thứ không nằm trong dishes.json. */
  const weird = { v: 1, zones: { "hoian-oldtown": { "khong-ton-tai": { p50: 1 } } } };
  ok("id món lạ bị bỏ qua", !mergePrices(base, weird)["hoian-oldtown"].items["khong-ton-tai"]);
  eq("và không được đếm là đang có hiệu lực", countPrices(weird, base), 0);
  eq("đếm thô thì vẫn thấy nó", countPrices(weird), 1);
  eq("đếm đúng số dải đang dùng", countPrices(doc, base), 1);

  /* extract() chỉ được lấy đúng những món đã đổi. Lưu cả tài liệu là đóng
     băng bảng giá: bản deploy sau sửa giá sáu mươi món khác, máy này
     không bao giờ thấy. */
  const built = { zones: { "hoian-oldtown": { items: { "cao-lau": band,
    "mi-quang": { p50: 999 } } } } };
  const got = extractPrices(built, [{ zone: "hoian-oldtown", dishId: "cao-lau" }]);
  eq("chỉ rút món đã đổi", Object.keys(got["hoian-oldtown"]).join(","), "cao-lau");
  eq("không lấy theo cả bảng", countPrices({ zones: got }), 1);

  /* Sau khi trộn, trust.js phải đọc ra "đã đo" — đây LÀ vòng lặp mà tệp
     localprices.js sinh ra để khép, nên nó được kiểm từ đầu tới cuối. */
  eq("vòng khảo sát khép kín tới tận phán quyết",
    provenance(out["hoian-oldtown"].items["cao-lau"], 6).level, "fair");
  eq("và trước khi trộn thì vẫn là ước lượng",
    provenance(base["hoian-oldtown"].items["cao-lau"], 6).level, "ready");
}

/* ── cộng dồn nhiều lần so thực đơn ───────────────────────*/
console.log("\n── menutax: cộng dồn nhiều quán ────────────");
{
  const rec = (ratio, dishes) => ({ zone: "hoian-oldtown", matched: dishes.length,
    ratio, level: "gap", dishes });
  const rs = [
    rec(1.50, [{ id: "cao-lau", local: 50000, guest: 75000 }, { id: "bia-hoi", local: 15000, guest: 25000 }]),
    rec(1.30, [{ id: "cao-lau", local: 60000, guest: 75000 }, { id: "bia-hoi", local: 15000, guest: 22000 }]),
    rec(1.20, [{ id: "cao-lau", local: 50000, guest: 60000 }, { id: "bia-hoi", local: 20000, guest: 30000 }]),
  ];
  const a = aggregateTax(rs);
  eq("đếm đủ số quán đã so", a.places, 3);
  eq("trung vị qua các quán", Math.round(a.ratio * 100), 130);
  ok("nêu ra từng món, món chênh nhiều nhất trước", a.dishes[0].id === "bia-hoi",
    a.dishes.map((d) => d.id).join(","));
  eq("đếm được món đắt hơn ở mấy quán", a.dishes[0].dearer, 3);

  ok("một quán thì chưa gọi là mẫu hình", /needs a few more/.test(aggregateTax([rs[0]]).line));
  eq("chưa so lần nào", aggregateTax([]).places, 0);
  eq("chưa so lần nào thì không có câu nào", aggregateTax([]).line, "");
  // Bản ghi hỏng — thiếu ratio — không được kéo cả phép cộng đi đâu.
  eq("bỏ qua bản ghi hỏng", aggregateTax([...rs, { ratio: null }, { ratio: 0 }]).places, 3);
}

/* ── bảng dịch ────────────────────────────────────────────
   Không kiểm "dịch có hay không" — kiểm những chỗ MỘT LỖI SẼ IM LẶNG:
   câu chìa cho người bán phải có nghĩa ở mọi thứ tiếng, và hai nghĩa khác
   nhau không được dùng chung một khoá. */
console.log("\n── i18n: các màn mới ───────────────────────");
{
  const langs = ["vi", "ko", "zh", "ja", "ru", "fr", "th", "ms", "de"];
  for (const code of langs) {
    setLang(code);
    const miss = PHRASES.filter((p) => tr(p.en) === p.en).map((p) => p.id);
    ok(`${code}: mọi câu chìa ra đều có nghĩa dịch`, miss.length === 0, miss.join(", "));
    ok(`${code}: nhãn màn xoay ngược được dịch`,
      tr("Show this to the seller") !== "Show this to the seller");
    ok(`${code}: nhãn đếm tiền thối được dịch`,
      tr("Check my change") !== "Check my change");
    /* "Cash" là TÊN CHẾ ĐỘ QUÉT (tờ tiền) ở chỗ khác trong app, còn nhãn
       trên màn xoay ngược nghĩa là "tôi trả tiền mặt". Hai nghĩa dùng
       chung một khoá thì tiếng Hàn sẽ hiện 지폐 — tờ giấy bạc — ở chỗ nói
       về cách thanh toán. Hai khoá phải khác nhau, và khác BẢN DỊCH. */
    ok(`${code}: "trả tiền mặt" không dùng chung khoá với "tờ tiền"`,
      tr("Pay cash") !== tr("Cash"), `${tr("Pay cash")} / ${tr("Cash")}`);
  }
  setLang("en");
  eq("tiếng Anh trả về chính câu gốc", tr("Check my change"), "Check my change");
  {
    const { LANGS } = await import("./i18n.js");
    eq("LANGS có đủ 10 ngôn ngữ", LANGS.map((l) => l.code).sort(),
      ["de", "en", "fr", "ja", "ko", "ms", "ru", "th", "vi", "zh"]);
    /* Mọi thông báo toast đi qua T() phải có bản dịch ở mọi ngôn ngữ. Lấy khoá
       thẳng từ app.js để một thông báo mới thêm vào mà quên dịch sẽ làm đỏ bộ thử. */
    const src = readFileSync("./app.js", "utf8");
    const khoa = [...new Set([...src.matchAll(/toast\(T\("((?:\\.|[^"\\])*)"\)\)/g)].map((m) => JSON.parse(`"${m[1]}"`)))];
    const thieu = [];
    for (const l of LANGS) {
      setLang(l.code);
      for (const k of khoa) if (tr(k) === k && l.code !== "en") thieu.push(`${l.code}: ${k}`);
    }
    setLang("en");
    ok(`mọi thông báo toast (${khoa.length} câu) có bản dịch ở đủ 10 ngôn ngữ`, thieu.length === 0, thieu.slice(0, 5).join(" | "));
  }
  ok("mã ngôn ngữ lạ bị từ chối", setLang("xx") === false);
}

console.log("\n── bẫy đơn vị tính ─────────────────────────");
{
  const w = (line) => { const u = detectUnit(line); return u && `${u.kind}:${u.gam}`; };

  eq("giá theo 100g", w("Cá song 100.000/100g"), "weight:100");
  eq("lạng quy ra 100 gam", w("Tôm hùm 1.200.000 / lạng"), "weight:100");
  eq("kg quy ra 1000 gam", w("Ghẹ 450.000/kg"), "weight:1000");
  eq("cân quy ra 1000 gam", w("Cá 300.000/cân"), "weight:1000");
  eq("thời giá là đơn vị mở", w("Cua biển — thời giá"), "open:null");
  eq("market price cũng là đơn vị mở", w("Lobster — market price"), "open:null");

  /* Đơn vị phần bình thường KHÔNG được cảnh báo: cảnh báo nhầm ở đây làm
     khách nghi ngờ một quán bán đúng giá. */
  ok("bát không phải bẫy", detectUnit("Phở bò 45.000 / bát").trap === false);
  ok("ly không phải bẫy", detectUnit("Trà đá 3.000/ly").trap === false);
  eq("dòng không nêu đơn vị", detectUnit("Bánh mì 30.000"), null);

  /* Ba ca biên: mảnh của một con số tiền không được đọc thành trọng lượng. */
  eq("giá có chữ đ không thành gam", detectUnit("Cơm gà 50.000 đ"), null);
  eq("giá trơn không thành gam", detectUnit("Lẩu hải sản 500.000"), null);
  eq("chữ gà không thành gam", detectUnit("Cơm gà Hội An 70.000"), null);

  /* normalize() của match.js xoá mất %, + và / — nên tệp này phải tự chuẩn hoá.
     Bốn phép thử sau chính là thứ bắt được lỗi đó. */
  eq("chưa VAT, không nêu mức", detectSurcharges("Giá chưa bao gồm VAT"), [{ kind: "vat", pct: null }]);
  eq("VAT có mức", detectSurcharges("Giá chưa gồm VAT 8%"), [{ kind: "vat", pct: 8 }]);
  eq("phụ thu phần trăm", detectSurcharges("Phụ thu 10% cuối tuần"), [{ kind: "service", pct: 10 }]);
  eq("dạng +5%", detectSurcharges("Service +5%"), [{ kind: "service", pct: 5 }]);

  const sc = scanTraps([
    "Cá song 100.000/100g", "Phở bò 45.000/bát", "Cua biển — thời giá",
    "Tôm 900.000/kg", "Giá chưa bao gồm VAT, phụ thu 5%",
  ]);
  eq("quét cả thực đơn: đếm đúng số bẫy", sc.traps.length, 3);
  eq("quét cả thực đơn: giữ được giá của dòng bẫy", sc.traps[0].price, 100000);
  eq("quét cả thực đơn: bắt được cả hai khoản phụ thu", sc.surcharges.length, 2);

  /* Phép nhân chỉ chạy khi đã có trọng lượng THẬT. Không có thì trả null,
     tuyệt đối không đoán — cùng nguyên tắc với trust.js. */
  eq("800g với đơn giá 100k/100g", estimate(100000, detectUnit("Cá song 100.000/100g"), 800),
    { total: 800000, lan: 8 });
  eq("không có trọng lượng thì không đoán", estimate(100000, detectUnit("Cá song 100.000/100g"), 0), null);
  eq("đơn vị phần thì không nhân", estimate(45000, detectUnit("Phở 45.000/bát"), 800), null);
  eq("thời giá thì không nhân", estimate(0, detectUnit("Cua — thời giá"), 800), null);

  ok("câu mô tả lạng nói rõ 100 gam", /100 grams/.test(describe(detectUnit("Tôm 1.200.000/lạng"))));
  eq("đơn vị phần không sinh câu cảnh báo", describe(detectUnit("Phở 45.000/bát")), "");
}

console.log("\n── dự đoán ô bảng giá còn trống ────────────");
{
  eq("trung vị lẻ", pMedian([3, 1, 2]), 2);
  eq("trung vị chẵn", pMedian([1, 2, 3, 4]), 2.5);
  eq("mảng rỗng trả null chứ không trả 0", pMedian([]), null);

  /* Lưới dựng tay ba vùng. Cần ĐỦ BA: món d phải có mặt ở ít nhất hai vùng
     thì mới dựng được nền cho nó, nên lưới hai vùng không bao giờ suy được
     ô trống — đó là ràng buộc của mô hình, không phải lỗi. */
  const flat = (v) => ({ p25: v, p50: v, p75: v });
  const grid = {
    re:  { items: { a: flat(20000), b: flat(40000), c: flat(60000), d: flat(80000) } },
    mid: { items: { a: flat(25000), b: flat(50000), c: flat(75000), d: flat(100000) } },
    dat: { items: { a: flat(30000), b: flat(60000), c: flat(90000) } },
  };
  const gb = dishBase(grid), gf = zoneFactor(grid, gb);
  eq("nền của món lấy trung vị qua các vùng", gb.b.p50, 50000);
  eq("món thiếu ở một vùng vẫn dựng được nền từ hai vùng kia", gb.d.nZones, 2);
  eq("hệ số vùng rẻ", gf.re.factor, 0.8);
  eq("hệ số vùng giữa", gf.mid.factor, 1);
  eq("hệ số vùng đắt", gf.dat.factor, 1.2);

  const pd = predict(grid, "dat", "d");
  ok("suy được ô trống", pd !== null);
  eq("giá suy ra theo đúng tỉ lệ vùng", pd.p50, 108000);   // nền 90k × 1,2
  ok("kết quả luôn mang cờ predicted", pd.predicted === true);
  eq("căn cứ nêu rõ món dựa trên mấy vùng", pd.basis.dishZones, 2);
  eq("căn cứ nêu rõ hệ số đã dùng", pd.basis.factor, 1.2);

  /* Ba trường hợp phải TỪ CHỐI đoán. Im lặng đúng hơn một con số bịa. */
  eq("ô đã đo rồi thì không đè lên", predict(grid, "dat", "a"), null);
  eq("vùng không tồn tại", predict(grid, "khong-co", "a"), null);
  {
    const thin = { x: { items: { p: { p25: 1, p50: 10000, p75: 1 } } },
                   y: { items: { q: { p25: 1, p50: 10000, p75: 1 } } } };
    eq("nền quá mỏng thì không đoán", predict(thin, "x", "q"), null);
  }

  /* Cờ seed phải lan sang kết quả suy ra: seed suy từ seed vẫn là seed. */
  {
    const sd = (v) => ({ p25: v, p50: v, p75: v, seed: true });
    const s = {
      m: { items: { a: sd(10000), b: sd(20000), c: sd(30000) } },
      n: { items: { a: sd(10000), b: sd(20000), c: sd(30000), d: sd(40000) } },
      o: { items: { a: sd(10000), b: sd(20000), c: sd(30000), d: sd(40000) } },
    };
    ok("dự đoán từ dữ liệu seed mang cờ fromSeed", predict(s, "m", "d").fromSeed === true);
  }

  /* Trên bảng giá thật của repo. */
  const zf = zoneFactor(prices);
  ok("mọi vùng thật đều đủ dữ liệu để có hệ số",
    Object.values(zf).every((f) => f.factor !== null),
    JSON.stringify(zf));

  const cv = crossValidate(prices);
  ok("kiểm định bỏ-một-ra chạy được trên dữ liệu thật", cv.n > 50, `n=${cv.n}`);
  ok("sai số trung vị dưới 25%", cv.medianErrorPct < 25, `${cv.medianErrorPct}%`);
  ok("mỗi dòng kiểm định đều có cả số thật lẫn số đoán",
    cv.rows.every((r) => r.actual > 0 && r.predicted > 0));
}

console.log("\n── suy món từ tên quán ─────────────────────");
{
  const ids = (name, zone) => inferDishes({ name, zone }, dishes).map((h) => h.id);
  const conf = (name, zone) => inferDishes({ name, zone }, dishes)[0]?.confidence;

  eq("tên quán khai thẳng món", ids("Phở Thìn", "hanoi-hoankiem"), ["pho-bo"]);
  eq("cao lầu ở Hội An", ids("Cao lầu Thanh", "hoian-oldtown"), ["cao-lau"]);

  /* Bốn lớp lỗi dưới đây đều bắt được từ dữ liệu thật của repo, không phải
     ca giả định. Mỗi phép thử tương ứng một lỗi đã sửa. */

  // 1 · bỏ dấu xong "phở" trùng "phố" — quán ở Phố Cổ không vì thế mà bán phở
  eq("Phố Cổ không bán phở", ids("Quán Phố Cổ", "hanoi-hoankiem"), []);
  eq("phố đi bộ cũng vậy", ids("Cafe Phố đi bộ", "hanoi-hoankiem"), []);

  // 2 · "tre" là món Huế thật, nhưng Bến Tre là tên tỉnh
  eq("Bến Tre không phải món tre", ids("Dừa Bến Tre", "hcmc-district1"), []);

  // 3 · món dài khớp rồi thì mảnh vụn của nó không được tính thành món riêng
  eq("bún chả cá không đẻ ra bún chả và chả cá", ids("Bún chả cá Hờn", "danang-hanriver"),
    ["bun-cha-ca"]);

  // 4 · region "saigon" ứng với zone tiền tố "hcmc"; thiếu bảng ánh xạ thì
  //     mọi món Sài Gòn bị phạt lệch vùng ngay giữa Sài Gòn
  eq("cơm tấm ở Sài Gòn không bị phạt lệch vùng", conf("Cơm tấm Ba Ghiền", "hcmc-district1"), 0.9);
  //     và món toàn quốc thì không bao giờ bị phạt, ở đâu cũng vậy
  eq("món toàn quốc không bị phạt vùng", conf("Bánh mì Phượng", "hanoi-hoankiem"), 0.9);

  eq("tên không có món nào", ids("Highlands Coffee", "hanoi-hoankiem"), []);

  /* Chạy trên toàn bộ 2.481 quán thật: kiểm cả mã lẫn DỮ LIỆU, đúng tầng
     kiểm mà repo này vốn đã dựng cho prices.json. */
  const link = linkAll(eateries, dishes, 0.6);
  ok("suy được món cho ít nhất 10% số quán", link.coverage >= 10, `${link.coverage}%`);
  ok("mọi món suy ra đều tồn tại trong dishes.json",
    link.rows.every((r) => r.dishes.every((h) => dishes.some((d) => d.id === h.id))));
  ok("không quán nào bị gán quá 5 món", link.rows.every((r) => r.dishes.length <= 5),
    JSON.stringify(link.rows.filter((r) => r.dishes.length > 5).slice(0, 2)));
  ok("mọi tin cậy nằm trong khoảng 0–1",
    link.rows.every((r) => r.dishes.every((h) => h.confidence > 0 && h.confidence <= 1)));
}

/* ── giá niêm yết vs giá đo được ─────────────── */
{
  console.log("\n── giá niêm yết vs giá đo được ─────────────");

  /* Cột quan trọng nhất của cả module: nguồn nào được dựng thành dải. */
  eq("người bán tự khai KHÔNG vào dải", vaoDai(NGUON.DECLARED), false);
  eq("dữ liệu hạt giống KHÔNG vào dải", vaoDai(NGUON.SEED), false);
  ok("bốn nguồn quan sát đều vào dải",
    [NGUON.SCAN, NGUON.HAND, NGUON.SURVEY, NGUON.BILL].every(vaoDai));
  eq("khai không phải số đo của bên thứ ba", laDoDuoc(NGUON.DECLARED), false);
  eq("nguồn lạ thì không vào dải", vaoDai("marketing"), false);

  /* Đây là ca đắt nhất nếu để lọt: một quán khai giá rất thấp để kéo dải
     của cả khu xuống, làm chính giá của mình trông bình thường. */
  const that = [40000, 45000, 45000, 50000, 55000].map((price) => ({ price, src: NGUON.SCAN }));
  const phaHoai = [...that, { price: 5000, src: NGUON.DECLARED },
                            { price: 5000, src: NGUON.DECLARED }];
  const daiSach = dungDai(that);
  const daiBanTay = dungDai(phaHoai);
  eq("giá quán tự khai không xê dịch được dải",
    [daiBanTay.p25, daiBanTay.p50, daiBanTay.p75, daiBanTay.p95],
    [daiSach.p25, daiSach.p50, daiSach.p75, daiSach.p95]);
  eq("cỡ mẫu cũng không bị thổi lên", daiBanTay.n, 5);
  eq("và số dòng bị loại được nói ra, không im lặng", daiBanTay.boQua, 2);

  eq("lý do loại ghi đúng thủ phạm",
    loc([{ price: 5000, src: NGUON.DECLARED }]).loai[0].viSao, "nguoi_ban_tu_khai");
  eq("giá âm hoặc hỏng cũng bị loại",
    loc([{ price: 0, src: NGUON.SCAN }, { price: "x", src: NGUON.SCAN }]).dung.length, 0);

  eq("dưới ngưỡng mẫu thì không dựng dải",
    dungDai(that.slice(0, MIN_MAU - 1)), null);
  ok("chỉ toàn giá khai thì không bao giờ có dải",
    dungDai(Array.from({ length: 50 }, () => ({ price: 45000, src: NGUON.DECLARED }))) === null);

  /* Bách phân vị phải khớp percentile_cont của PostgreSQL, vì view
     price_ranges phía máy chủ dùng đúng hàm đó. Lệch nhau thì cùng một
     tập dữ liệu ra hai con số, và không ai nhìn thấy cho tới lúc đối chiếu. */
  eq("bách phân vị nội suy như percentile_cont",
    bachPhanVi([10, 20, 30, 40], 0.25), 17.5);
  eq("p50 của mảng chẵn là trung điểm", bachPhanVi([10, 20, 30, 40], 0.5), 25);
  eq("mảng một phần tử", bachPhanVi([42], 0.95), 42);
  eq("mảng rỗng trả null, không trả 0", bachPhanVi([], 0.5), null);

  eq("chốt an toàn bắt được dòng bẩn",
    phatHienTron([{ price: 1, src: NGUON.SCAN }, { price: 2, src: NGUON.DECLARED }]).length, 1);
  eq("mảng sạch thì chốt im lặng",
    phatHienTron([{ price: 1, src: NGUON.HAND }]).length, 0);

  /* Đối chiếu lời khai với số đo — một câu hỏi, không phải một kết luận. */
  eq("chưa đủ mẫu thì không nói gì về quán",
    soSanhKhaiVaDo(45000, { p50: 90000, n: MIN_DOI_CHIEU - 1 }).muc, "chua_du");
  eq("chênh dưới ngưỡng thì coi là khớp",
    soSanhKhaiVaDo(50000, { p50: 53000, n: 6 }).muc, "khop");
  eq("thu cao hơn khai thì nêu ra để hỏi lại",
    soSanhKhaiVaDo(45000, { p50: 90000, n: 6 }).muc, "thu_cao_hon_khai");
  eq("thu thấp hơn khai thì nói rõ là không có gì phải làm",
    soSanhKhaiVaDo(90000, { p50: 45000, n: 6 }).muc, "thu_thap_hon_khai");
  eq("phần trăm chênh tính theo giá khai",
    soSanhKhaiVaDo(45000, { p50: 90000, n: 6 }).phanTram, 100);
  eq("quán chưa khai giá thì nói thế, không đoán",
    soSanhKhaiVaDo(null, { p50: 90000, n: 9 }).muc, "chua_khai");
  ok("không câu nào quy kết động cơ người bán",
    [soSanhKhaiVaDo(45000, { p50: 90000, n: 6 }).cau,
     soSanhKhaiVaDo(90000, { p50: 45000, n: 6 }).cau]
      .every((c) => !/cheat|scam|dishonest|overcharg|rip/i.test(c)));

  /* Kiểm CHÉO GIỮA HAI TỆP: danh sách nguồn trong pricesrc.js phải trùng
     ràng buộc `check (src in (...))` của supabase/menu.sql. Hai bản sao
     của cùng một luật thì sớm muộn cũng trôi khỏi nhau, và lúc trôi thì
     máy chủ nhận một thứ mà máy khách tưởng là cấm. */
  const sql = readFileSync("../supabase/menu.sql", "utf8");
  const dong = /check\s*\(src in \(([^)]*)\)\)/.exec(sql);
  const sqlSrc = dong ? [...dong[1].matchAll(/'([a-z]+)'/g)].map((m) => m[1]).sort() : [];
  eq("nguồn quan sát khớp giữa pricesrc.js và menu.sql",
    sqlSrc, [...NGUON_QUAN_SAT].sort());
  ok("'declared' không có mặt trong ràng buộc của bảng quan sát",
    !sqlSrc.includes(NGUON.DECLARED));

  /* Và cái mà survey.js đang thực sự ghi ra phải nằm trong danh sách ấy. */
  const svSrc = [...readFileSync("./survey.js", "utf8")
    .matchAll(/src:\s*r\.src === "(\w+)" \? "(\w+)" : "(\w+)"/g)]
    .flatMap((m) => [m[2], m[3]]);
  ok("mọi src survey.js ghi ra đều là nguồn quan sát hợp lệ",
    svSrc.length > 0 && svSrc.every((s) => NGUON_QUAN_SAT.includes(s)),
    JSON.stringify(svSrc));
}

console.log("\n── lời hứa ở màn xin phép gửi giá ──────────");
{
  /* Màn xin phép nói: "đi" là món, giá, vùng, ngày, cách ghi — "ở lại" là
     ảnh, tên chỗ tự gõ, vị trí. Câu đó chỉ đúng chừng nào thân request của
     pushPrices còn khớp. Ba tệp phải khớp nhau và không tệp nào là nguồn sự
     thật một mình: pricesync.js khai, cloud.js gửi, schema.sql nhận. */
  const cloud = readFileSync("./cloud.js", "utf8");
  const sync = readFileSync("./pricesync.js", "utf8");
  const sql = readFileSync("../supabase/schema.sql", "utf8");

  const than = /export const pushPrices[\s\S]*?\n\}\);/.exec(cloud)?.[0] || "";
  ok("tìm được thân pushPrices", than.length > 0);

  const doc = [...than.matchAll(/\br\.(\w+)/g)].map((m) => m[1]);
  const khai = JSON.parse(/export const CHO_GUI = (\[[^\]]*\])/.exec(sync)?.[1] || "[]");

  /* `id` được đọc thêm ngoài CHO_GUI vì nó thành client_id — chốt chống trùng,
     không phải dữ liệu quan sát. Ngoài nó ra hai danh sách phải bằng nhau. */
  eq("cloud.js không đọc trường nào ngoài CHO_GUI",
    [...new Set(doc)].sort(), [...new Set([...khai, "id"])].sort());

  for (const cam of ["placeName", "note"]) {
    ok(`${cam} không rời khỏi máy`, !than.includes(cam));
  }

  const cot = new Set([...(/create table if not exists price_observations \(([\s\S]*?)\n\);/
    .exec(sql)?.[1] || "").matchAll(/^\s{2}(\w+)\s/gm)].map((m) => m[1]));
  const gui = [...than.matchAll(/^\s{4}(\w+):/gm)].map((m) => m[1]);
  ok("mọi cột pushPrices gửi đều có thật trong lược đồ",
    gui.length > 0 && gui.every((c) => cot.has(c)),
    JSON.stringify(gui.filter((c) => !cot.has(c))));
}

console.log("\n── vỏ offline đủ tệp ───────────────────────");
{
  /* Một tệp thiếu trong SHELL không làm hỏng bản đang mở — nó làm hỏng lần
     mở TIẾP THEO khi mất mạng, và lúc đó là màn trắng chứ không phải một lỗi
     đọc được. Đã xảy ra một lần với units/predict/eaterydish. Kiểm bao đóng:
     mọi tệp mà một tệp trong SHELL import cũng phải nằm trong SHELL. */
  const sw = readFileSync("./sw.js", "utf8");
  const shell = new Set([...(/const SHELL = \[([\s\S]*?)\];/.exec(sw)?.[1] || "")
    .matchAll(/"\.\/([\w.-]+\.js)"/g)].map((m) => m[1]));
  ok("đọc được SHELL", shell.size > 10, String(shell.size));

  const thieu = [];
  for (const f of shell) {
    let src = "";
    try { src = readFileSync(`./${f}`, "utf8"); } catch { thieu.push(`${f} (không có tệp)`); continue; }
    for (const m of src.matchAll(/from\s+"\.\/([\w.-]+\.js)"/g)) {
      if (!shell.has(m[1])) thieu.push(`${f} → ${m[1]}`);
    }
  }
  eq("mọi import của tệp trong SHELL cũng nằm trong SHELL", thieu, []);
}

/* ── giá tra từ menu: phân loại dòng (tools/menuband.mjs) ─
   Điều đáng kiểm nhất ở đây KHÔNG phải số học mà là đường biên phân khúc.
   Một dòng fine dining lọt vào dải giá của món đường phố sẽ nống p95 lên
   gấp mấy lần, và app sẽ chấm "bình thường" cho đúng cái giá nó sinh ra để
   chặn. Lỗi đó im lặng: mọi phép thử số học vẫn xanh. */
console.log("\n── menuband: phân khúc và cỡ suất ──────────");
{
  const c = (o) => classify({ name: "", group: "", venue: "", note: "", ...o });

  eq("nhóm fine dining là phân khúc khác",
    c({ name: "Phở bò phiên bản fine dining", group: "Món Việt hiện đại" }).tier, "premium");
  eq("tên tự khai omakase", c({ name: "Teppanyaki omakase", group: "Fine dining" }).tier, "premium");
  eq("quán bình dân là casual",
    c({ name: "Cao lầu gà", group: "Món Hội An", venue: "Quán địa phương" }).tier, "casual");
  eq("nhà hàng là nhà hàng",
    c({ name: "Cao lầu phiên bản nhà hàng", venue: "Morning Glory Original" }).tier, "restaurant");

  ok("giá theo người là giá dùng chung", c({ name: "Chả cá Thăng Long set/người" }).shared);
  ok("phần nhóm là giá dùng chung", c({ name: "Lẩu bò phần nhóm", group: "Lẩu" }).shared);
  /* "phần lớn" là CỠ SUẤT, không phải phân khúc: bò lá lốt phần lớn ở
     Morning Glory là 180–350k, đĩa thường là 60–140k. Cùng tên, khác suất. */
  ok("phần lớn cũng là suất dùng chung", c({ name: "Bò nướng lá lốt phần lớn" }).shared);

  const fine = { name: "Bánh mì Little", group: "Món Việt hiện đại", venue: "Anan Saigon" };
  ok("dòng fine dining không vào dải nào", !usableFor(fine, "each"));
  const pot = { name: "Lẩu bò phần nhóm", group: "Lẩu", venue: "" };
  ok("giá theo nhóm vào được dải của món bán theo nồi", usableFor(pot, "per pot"));
  ok("nhưng không vào được dải của món bán theo tô", !usableFor(pot, "per bowl"));
}

console.log("\n── menuband: dựng dải từ khoảng giá ────────");
{
  eq("làm tròn theo bậc người ta niêm yết", [tidy(63_000), tidy(22_000), tidy(268_000)],
    [60_000, 20_000, 250_000]);

  const one = tidyBand(rawBand([{ low: 40_000, high: 80_000 }]));
  ok("một dòng vẫn ra dải đúng thứ tự",
    one.p25 <= one.p50 && one.p50 < one.p75 && one.p75 < one.p95, JSON.stringify(one));

  /* Khoảng hẹp và khoảng rộng đóng góp khác nhau — đây là lý do dùng hỗn
     hợp phân bố đều chứ không lấy trung bình của các giá bình quân. */
  const wide = rawBand([{ low: 10_000, high: 200_000 }]);
  const tight = rawBand([{ low: 100_000, high: 110_000 }]);
  ok("khoảng rộng cho dải rộng", wide.p95 - wide.p25 > tight.p95 - tight.p25);

  /* Cái bẫy chính của mergeBand: một dòng tra được KHÔNG được phép hất cả
     dải cũ đi. Chè Hoàn Kiếm tra ra toàn quán ngồi bàn; thay thẳng thì trung
     vị nhảy gấp đôi và cốc chè vỉa hè bị hét giá sẽ đọc ra "bình thường". */
  const prev = { p25: 15_000, p50: 25_000, p75: 35_000, p95: 50_000 };
  const one2 = mergeBand(prev, [{ low: 50_000, high: 120_000 }]);
  /* Trung vị mới phải nằm GIỮA số cũ (25k) và trung vị của chính dòng tra
     được (85k): không làm ngơ bằng chứng mới, cũng không giao cả ô cho một
     dòng duy nhất. */
  ok("một dòng đắt chỉ kéo được trung vị một phần đường",
    one2.p50 > prev.p50 && one2.p50 < 85_000, JSON.stringify(one2));
  const many = mergeBand(prev, Array(6).fill({ low: 50_000, high: 120_000 }));
  ok("nhiều dòng thì áp đảo được số cũ", many.p50 >= 50_000, JSON.stringify(many));

  ok("đầu rẻ của dải cũ không bị bỏ mất", one2.p25 <= prev.p25, JSON.stringify(one2));
  ok("đầu đắt của dải cũ cũng không bị bỏ mất",
    mergeBand({ ...prev, p95: 300_000 }, [{ low: 50_000, high: 120_000 }]).p95 >= 300_000);

  /* KHÔNG TRỘN PHÂN KHÚC — luật này trước đây mới được viết một nửa.
     classify() vẫn luôn tính ra ba bậc, nhưng usableFor() chỉ chặn
     "premium" rồi vứt "restaurant" đi. Hậu quả đo được ngày 06/09/2026:
     "Bánh xèo Hội An phần nhà hàng" 140–290k nằm chung dải với bánh xèo
     vỉa hè 20–50k, đẩy p95 từ 110k lên 250k — và một đĩa bánh xèo
     240.000₫ ở Hội An thôi bị gọi là "vượt hẳn". Hỏng im lặng: mọi phép
     thử số học vẫn xanh. */
  {
    const nhaHang = { name: "Bánh xèo Hội An phần nhà hàng", group: "Món Hội An",
                      venue: "Morning Glory", note: null, low: 140_000, high: 290_000 };
    eq("dòng bậc nhà hàng bị nhận đúng bậc", classify(nhaHang).tier, "restaurant");
    eq("món bán theo phần thì KHÔNG nhận dòng nhà hàng",
      usableFor(nhaHang, "each"), false);
    eq("món bán theo tô cũng không", usableFor(nhaHang, "per bowl"), false);
    /* Nhưng lẩu, chả cá, bún đậu, bánh bèo vốn chỉ có ở quán ngồi bàn —
       với chúng thì dòng nhà hàng là đúng dân số cần đo, không phải nhiễu. */
    eq("món bán theo nồi thì vẫn nhận", usableFor(nhaHang, "per pot"), true);
    eq("món bán theo mẹt thì vẫn nhận", usableFor(nhaHang, "per tray"), true);
    eq("món bán theo người thì vẫn nhận", usableFor(nhaHang, "per person"), true);
  }

  const fresh = mergeBand(null, [{ low: 40_000, high: 80_000 }]);
  ok("ô chưa có gì thì lấy nguyên số tra được", fresh.p50 > 0 && fresh.p25 <= fresh.p50);
}

/* ── nguồn của dải tra từ menu (trust.js) ─────────────────
   Ranh giới phải giữ: CÓ NGUỒN không có nghĩa là ĐÃ ĐO. Menu công bố chỉ
   nhìn thấy quán có website. Để bậc này trượt sang "surveyed" là lặp lại
   đúng lỗi mà cả trust.js sinh ra để chấm dứt. */
console.log("\n── trust: dải có nguồn nhưng chưa đo ───────");
{
  const src = { p25: 50_000, p50: 70_000, p75: 90_000, p95: 130_000,
                n: 21, seed: true, sourced: true, listings: 4, srcAt: "2026-09-04" };

  eq("dải tra từ menu có bậc riêng", provenance(src, 0).level, "sourced");
  ok("nhưng vẫn KHÔNG được coi là đã đo", !isMeasured(provenance(src, 0)));
  eq("nhãn ngắn vẫn là ước lượng", trustBadge(provenance(src, 0)), "estimate");
  eq("không khai số mẫu", provenance(src, 0).samples, null);

  const line = provenance(src, 0).line;
  ok("nói ra số dòng menu đứng sau nó", line.includes("4 price listings"), line);
  ok("nói ra ngày tra", line.includes("2026-09-04"), line);
  ok("KHÔNG nhắc tới n hư cấu", !line.includes("21"), line);
  ok("nói thẳng là chưa ai đo tại quầy", /nobody has checked/i.test(line), line);

  /* Người dùng ghi giá của chính mình thì bậc phải nhảy lên như với seed —
     đường đi tới số đo thật không được vì thêm một bậc mà bị chặn lại. */
  eq("có mẫu của người dùng → thin", provenance(src, 2).level, "thin");
  eq("đủ mẫu → ready", provenance(src, TRUST_MIN).level, "ready");

  /* Dải đã khảo sát thật thì cờ cũ phải im: sourced không được nói to hơn
     surveyedAt. */
  const real = { p25: 55_000, p50: 60_000, p75: 65_000, p95: 80_000,
                 n: 18, sourced: true, surveyedAt: "2026-09" };
  ok("số đo thật vẫn thắng cờ sourced", isMeasured(provenance(real, 0)),
    provenance(real, 0).level);
}

/* ── bảng tra món ngoài danh mục (menuref.js) ─────────────
   Lý do tệp này tồn tại là để CHẶN một câu buộc tội sai, nên phần đáng kiểm
   nhất là chỗ nó từ chối trả lời. */
console.log("\n── menuref: tra món ngoài danh mục ─────────");
{
  const idx = refIndex([
    { zone: "hcmc-district1", name: "Ốc hương rang muối", p25: 120_000, p50: 175_000,
      p75: 210_000, p95: 250_000, listings: 1, tier: "restaurant" },
    { zone: "hcmc-district1", name: "Bún chay", p25: 90_000, p50: 115_000,
      p75: 130_000, p95: 150_000, listings: 1, tier: "restaurant" },
    { zone: "hanoi-hoankiem", name: "Bún thang", p25: 60_000, p50: 90_000,
      p75: 105_000, p95: 120_000, listings: 1, tier: "casual" },
  ]);

  eq("tra đúng tên thì trả lời",
    refLookup(idx, "hcmc-district1", "Ốc hương rang muối")?.p50, 175_000);
  eq("thừa chữ vẫn tra được",
    refLookup(idx, "hcmc-district1", "Ốc hương rang muối đặc biệt")?.p50, 175_000);
  eq("hoa thường và dấu không ảnh hưởng",
    refLookup(idx, "hcmc-district1", "OC HUONG RANG MUOI")?.p50, 175_000);

  /* Dice("bún chả","bún chay") = 0,92. Chỉ dựa vào độ giống nhau thì một tô
     bún chả sẽ bị đem so với giá bún chay — đắt hơn gấp rưỡi. */
  eq("bún chả KHÔNG được tra ra bún chay",
    refLookup(idx, "hcmc-district1", "Bún chả"), null);
  eq("thiếu chữ thì không khớp", refLookup(idx, "hcmc-district1", "Ốc hương"), null);

  eq("vùng khác thì không trả lời",
    refLookup(idx, "hanoi-hoankiem", "Ốc hương rang muối"), null);
  eq("vùng lạ trả null", refLookup(idx, "khong-co-vung", "Bún thang"), null);
  eq("tên rỗng trả null", refLookup(idx, "hanoi-hoankiem", ""), null);

  const b = refBand(refLookup(idx, "hanoi-hoankiem", "Bún thang"), "2026-09-04");
  eq("dải tra được đọc ra là có nguồn chưa đo", provenance(b, 0).level, "sourced");
  ok("và không bao giờ đọc ra là đã đo", !isMeasured(provenance(b, 0)));
  eq("phán quyết dùng được ngay", verdict(200_000, b).level, "high");
  eq("giá nằm trong dải là bình thường", verdict(95_000, b).level, "ok");

  /* Dòng tra từ menuref phải ĐƯỢC ĐẾM trong câu tổng kết đầu tấm thẻ quét.
     Bản đầu tiên dựng câu ấy bằng provOf(r.id), mà dòng menuref thì r.id là
     null → bậc "none" → summary() lọc bỏ. Quét bốn dòng, cả bốn đều có dải
     giá, mà tấm thẻ nói "for 2 dishes": app tự khai sai về chính việc nó vừa
     làm. app.js giờ dựng bằng provOfRow(r), lấy dải ngay trong r.st. */
  const catalogSeed = { p25: 50_000, p50: 70_000, p75: 90_000, p95: 130_000, n: 21, seed: true };
  eq("dòng menuref được đếm chung với dòng danh mục",
    trustSummary([provenance(catalogSeed, 0), provenance(b, 0)]),
    "Compared against estimated ranges for 2 dishes");
  ok("bỏ sót dòng menuref thì câu tổng kết đếm thiếu",
    trustSummary([provenance(catalogSeed, 0), provenance(null, 0)])
      !== trustSummary([provenance(catalogSeed, 0), provenance(b, 0)]));
}

/* ── dữ liệu tra từ menu đã nạp vào ───────────────────────
   Kiểm chính TỆP đã ship, không phải hàm dựng ra nó: giữa hai lần chạy
   tools/nhap-gia-menu.mjs, thứ người dùng cầm là tệp. */
console.log("\n── dữ liệu menuref/prices đã nạp ───────────");
{
  const items = menuref.items || [];
  const xau = (i) => !(i.p25 <= i.p50 && i.p50 < i.p75 && i.p75 < i.p95);
  ok("menuref.json có dữ liệu", items.length > 100, String(items.length));
  ok("mọi dải menuref đúng thứ tự", !items.some(xau),
    JSON.stringify(items.find(xau) || null));
  ok("mọi mục menuref thuộc một vùng có thật", items.every((i) => !!prices[i.zone]),
    items.find((i) => !prices[i.zone])?.zone || "");
  ok("menuref ghi ngày tra", !!menuref._lookupAt, menuref._lookupAt || "");

  const sourced = Object.values(prices)
    .flatMap((z) => Object.entries(z.items)).filter(([, it]) => it.sourced);
  ok("prices.json có ô dựng từ menu", sourced.length > 40, String(sourced.length));
  ok("ô nào có cờ sourced cũng đếm được số dòng nguồn",
    sourced.every(([, it]) => it.listings > 0 && !!it.srcAt),
    JSON.stringify(sourced.find(([, it]) => !(it.listings > 0 && it.srcAt)) || null));
  /* Cờ seed phải Ở LẠI. Mọi cảnh báo "đây là số ước lượng" trong app.js,
     predict.js và audit.js đều treo vào nó, và gỡ nó ra là đổi lấy một
     tuyên bố không đúng: chưa ai đo những dải này tại quầy cả. */
  ok("ô dựng từ menu vẫn mang cờ seed", sourced.every(([, it]) => it.seed === true));

  /* Đường biên quan trọng nhất của cả lần nạp: không dải nào của món ăn
     theo phần được mang giá fine dining. Bảng gốc có phở Quận 1 300–700k và
     bánh mì Anan 250–500k; lọt vào đây thì p95 vọt lên và app hết chặn được
     đúng cái nó sinh ra để chặn. */
  const pho = prices["hcmc-district1"].items["pho-bo"];
  ok("phở Quận 1 không nuốt giá phở fine dining", pho.p95 < 200_000, JSON.stringify(pho));
  const bm = prices["hcmc-district1"].items["banh-mi"];
  ok("bánh mì Quận 1 không nuốt giá bánh mì Anan", bm.p95 < 150_000, JSON.stringify(bm));
}

/* ── quán thuộc phân khúc cao cấp (premium.js) ────────────
   Danh sách này in TÊN NHÀ HÀNG CÓ THẬT kèm một con số tiền, nên nó là chỗ
   dễ nói sai về một cơ sở kinh doanh nhất trong cả app. Phần đáng kiểm là
   thứ tự và chuyện nó không nuốt mất mục nào. */
console.log("\n── premium: quán ở bậc giá khác ────────────");
{
  eq("đọc số tiền có dấu phân cách nhóm", bandFloor("1.800.000–3.000.000đ/người"), 1_800_000);
  eq("lấy mốc THẤP nhất, không phải mốc đầu tiên",
    bandFloor("Khoảng 300.000–500.000đ/người; món 50.000–350.000đ"), 50_000);
  /* "US$115–145" không có dấu phân cách nên bị bỏ qua — cố đọc nó ra tiền
     Việt thì 115 thành một trăm mười lăm đồng và quán ấy tụt xuống cuối. */
  eq("bỏ qua số không có dấu phân cách",
    bandFloor("US$115–145 food only ≈ 3,000.000–3,800.000đ/người"), 3_000_000);
  /* "158" trong "Secret Garden 158 Pasteur" là số nhà, không phải tiền. */
  eq("không có tiền thì trả 0, không đoán", bandFloor("Secret Garden 158 Pasteur"), 0);
  eq("chuỗi rỗng", bandFloor(""), 0);
  eq("thiếu trường", bandFloor(undefined), 0);

  const doc = { venues: [
    { zone: "a", name: "Rẻ hơn", band: "220.000–500.000đ/người" },
    { zone: "a", name: "Đắt nhất", band: "3.500.000–5.500.000đ/người" },
    { zone: "b", name: "Vùng khác", band: "900.000đ/người" },
    { zone: "a", name: "Không rõ giá", band: "hỏi quán" },
    { zone: "a", band: "1.000.000đ" },
  ] };
  const a = forZone(doc, "a");
  eq("chỉ lấy quán của vùng đang mở", a.map((v) => v.name),
    ["Đắt nhất", "Rẻ hơn", "Không rõ giá"]);
  eq("mục thiếu tên bị bỏ, không hiện ra một dòng trống", a.length, 3);
  eq("vùng không có quán nào trả mảng rỗng", forZone(doc, "khong-co"), []);
  eq("thiếu cả tài liệu cũng không nổ", forZone(null, "a"), []);

  /* Dữ liệu THẬT đã ship, không phải dữ liệu dựng tay: giữa hai lần chạy
     tools/nhap-gia-menu.mjs thì thứ người dùng cầm là tệp. */
  const zones = new Set(premium.venues.map((v) => v.zone));
  ok("premium.json có dữ liệu", premium.venues.length >= 20, String(premium.venues.length));
  ok("mọi quán thuộc một vùng có thật", [...zones].every((z) => !!prices[z]),
    [...zones].find((z) => !prices[z]) || "");
  ok("quán nào cũng có tên và mức giá",
    premium.venues.every((v) => v.name && v.band),
    JSON.stringify(premium.venues.find((v) => !(v.name && v.band)) || null));
  /* Mỗi dòng phải dẫn được tới nguồn. Một cái tên quán có thật đặt cạnh một
     con số tiền mà không có đường kiểm chứng thì đọc ra như lời của Nón Lá,
     và Nón Lá không hề đo mấy quán này. */
  ok("quán nào cũng có đường dẫn nguồn", premium.venues.every((v) => !!v.src),
    JSON.stringify(premium.venues.find((v) => !v.src) || null));
  ok("premium.json ghi ngày tra", !!premium._lookupAt, premium._lookupAt || "");
}

/* ── nạp lại bộ giá menu phải ra đúng kết quả cũ ──────────
   mergeBand lấy min ở p25 và max ở p95. Trộn vào chính kết quả lần trước thì
   mỗi lần chạy dải lại nống ra một ít — đã đo được: chạy hai lần lệch 11 ô.
   Mà tệp nhap-gia-menu.mjs sinh ra để chạy lại mỗi khi có xlsx mới. */
console.log("\n── nạp lại bộ giá: chạy lại không trôi số ──");
{
  const goc = { p25: 15_000, p50: 25_000, p75: 35_000, p95: 50_000 };
  const rows = [{ low: 50_000, high: 120_000 }];
  const lan1 = mergeBand(goc, rows);
  const sai = mergeBand(lan1, rows);              // trộn vào kết quả lần trước
  const dung = mergeBand(goc, rows);              // trộn vào dải gốc — điều tool làm
  /* Trôi ở đâu tuỳ ô: khi p25/p95 đã chạm hai đầu thì phần trôi rơi vào
     giữa dải (p50 50k → 80k ở ví dụ này). Nên điều phải khẳng định là "khác
     đi", chứ không phải "nống ra" — chốt vào một mốc cụ thể là bỏ lọt đúng
     những ô trôi kiểu kia. */
  ok("trộn vào kết quả lần trước thì dải trôi",
    JSON.stringify(sai) !== JSON.stringify(lan1), JSON.stringify({ lan1, sai }));
  eq("trộn vào dải gốc thì lần nào cũng như nhau", dung, lan1);

  /* Và tệp đã ship phải giữ được dải gốc để làm việc đó. */
  const sourced = Object.values(prices)
    .flatMap((z) => Object.entries(z.items)).filter(([, it]) => it.sourced);
  const coBase = sourced.filter(([, it]) => it.base);
  ok("ô từng có dải cũ đều giữ lại dải gốc", coBase.length >= 50,
    `${coBase.length}/${sourced.length}`);
  ok("dải gốc luôn đủ bốn mốc",
    coBase.every(([, it]) => ["p25", "p50", "p75", "p95"].every((k) => it.base[k] > 0)),
    JSON.stringify(coBase.find(([, it]) =>
      !["p25", "p50", "p75", "p95"].every((k) => it.base[k] > 0)) || null));
  /* Dải gốc là số VIẾT TAY, không được lẫn cờ nguồn của lần nạp — nếu lẫn
     thì lần chạy sau lại lấy nó làm base và vòng trôi số quay lại. */
  ok("dải gốc không mang theo cờ sourced",
    coBase.every(([, it]) => !it.base.sourced && !it.base.base));

  /* Và không ô nào được nống p95 vượt quá dải gốc quá xa. Một ô đã nạp
     mà trần cao gấp đôi số viết tay ban đầu là dấu hiệu có dòng của một
     phân khúc khác lọt vào — đúng ca bánh xèo Hội An. */
  {
    const nong = sourced.filter(([, it]) => it.base && it.p95 > it.base.p95 * 1.8);
    ok("không ô nào có trần cao gấp 1,8 lần dải gốc", nong.length === 0,
      JSON.stringify(nong.map(([id, it]) => [id, it.base.p95, it.p95])));
  }
}

/* ── âm lịch (amlich.js) ──────────────────────────────────────
   Neo vào ngày Tết mười một năm liền. Một thuật toán thiên văn sai
   lệch nửa ngày vẫn ra đúng phần lớn các ngày trong năm — chỉ những
   ngày điểm sóc rơi sát nửa đêm mới lộ ra. Tết là ngày dễ tra lại
   nhất và cũng là ngày sai thì tai hại nhất. */
console.log("\n── âm lịch ─────────────────────────────────");
{
  const TET = { 2020: "25/1", 2021: "12/2", 2022: "1/2", 2023: "22/1", 2024: "10/2",
                2025: "29/1", 2026: "17/2", 2027: "6/2", 2028: "26/1", 2029: "13/2",
                2030: "2/2" };
  for (const [nam, want] of Object.entries(TET)) {
    const d = tetAm(Number(nam));
    eq(`Tết ${nam}`, `${d.getDate()}/${d.getMonth() + 1}`, want);
  }

  /* Ca lệch múi giờ — lý do cả tệp amlich.js tồn tại thay vì gọi một
     thư viện âm lịch bất kỳ. Cùng thuật toán, đổi mỗi tz, ra hai ngày
     Tết khác nhau. Nếu hai dòng này bao giờ bằng nhau thì tham số tz
     đã bị nối tắt ở đâu đó và app đang chạy lịch Trung Quốc. */
  const t1968vn = tetAm(1968, 7), t1968tq = tetAm(1968, 8);
  eq("Tết Mậu Thân 1968 · giờ Việt Nam", `${t1968vn.getDate()}/${t1968vn.getMonth() + 1}`, "29/1");
  eq("Tết Mậu Thân 1968 · giờ Bắc Kinh", `${t1968tq.getDate()}/${t1968tq.getMonth() + 1}`, "30/1");
  const t2030vn = tetAm(2030, 7), t2030tq = tetAm(2030, 8);
  ok("2030 hai nước ăn Tết lệch nhau một ngày",
    t2030vn.getDate() === 2 && t2030tq.getDate() === 3,
    `${t2030vn.getDate()}/2 vs ${t2030tq.getDate()}/2`);

  eq("can chi 2026", canChiNam(2026), "Bính Ngọ");
  eq("can chi 2024", canChiNam(2024), "Giáp Thìn");
  /* Chi thứ tư ở Việt Nam là Mèo, ở Trung Quốc là Thỏ. */
  eq("2023 là năm Mèo, không phải Thỏ", conGiapEn(2023), "Cat");

  /* Khứ hồi trên năm năm liên tiếp. Bắt được cả lỗi lệch một ngày lẫn
     lỗi đánh số tháng sau tháng nhuận. */
  {
    let lech = 0;
    for (let i = 0; i < 1830; i++) {
      const d = new Date(2024, 0, 1 + i);
      const ve = duongLichTu(amLichCua(d));
      if (!ve || ve.getTime() !== d.getTime()) lech++;
    }
    eq("dương → âm → dương khứ hồi 1830 ngày", lech, 0);
  }

  /* Tháng âm chỉ có 29 hoặc 30 ngày. Giao diện nào cho chọn ngày 31
     âm lịch là cho chọn một ngày không tồn tại. */
  {
    let la = 0;
    for (let th = 1; th <= 12; th++) {
      const n = soNgayThangAm({ thang: th, nam: 2026 });
      if (n !== 29 && n !== 30) la++;
    }
    eq("mọi tháng âm 2026 dài 29 hoặc 30 ngày", la, 0);
  }

  /* Xin một tháng nhuận không tồn tại phải trả null, không trả một
     ngày gần đúng. 2026 không nhuận tháng 4. */
  eq("tháng nhuận không có thật → null",
    duongLichTu({ ngay: 5, thang: 4, nam: 2026, nhuan: true }), null);
}

/* ── lịch Việt (lich.js) ──────────────────────────────────────
   Luật số một của khối này là NGÀY THƯỜNG THÌ IM. Một phép thử chỉ
   kiểm những ngày có ghi chú sẽ để lọt đúng cách hỏng tệ nhất: một
   khối nói chuyện mỗi ngày, và đến hôm mùng một thật thì không ai
   còn đọc nó nữa. */
console.log("\n── lịch Việt ───────────────────────────────");
{
  const lichData = JSON.parse(readFileSync("./data/lich.json", "utf8"));
  ok("nạp được bảng lịch", napLich(lichData));

  const ids = (d, z) => ghiChuLich(d, z).map((x) => x.id);

  eq("ngày thường thì im", ids(new Date(2026, 8, 6), "hoian-oldtown"), []);
  eq("mùng một tháng 8 âm", ids(new Date(2026, 8, 11), "hanoi-hoankiem"), ["mung-mot"]);
  ok("rằm có ghi chú ăn chay", ids(new Date(2026, 8, 25), "hanoi-hoankiem").includes("ram"));

  /* Đêm rằm phố cổ chỉ có ở Hội An. Một ghi chú theo vùng mà rò sang
     vùng khác là app nói với khách ở Hà Nội rằng tối nay phố tắt đèn. */
  ok("đêm lồng đèn 14 âm chỉ hiện ở Hội An",
    ids(new Date(2026, 8, 24), "hoian-oldtown").includes("hoian-den-long") &&
    !ids(new Date(2026, 8, 24), "hanoi-hoankiem").includes("hoian-den-long"));

  /* Tin của HÔM NAY phải đứng trên tin BÁO TRƯỚC. Ngày mùng một mà
     dòng đầu là "Trung Thu sắp tới" thì app bỏ qua việc đang xảy ra
     trước mặt để nói về việc chưa xảy ra. */
  {
    const g = ghiChuLich(new Date(2027, 1, 6), "hanoi-hoankiem"); /* mùng một Tết */
    eq("ngày Tết: tin hôm nay đứng đầu", g[0].id, "tet");
    eq("ngày Tết: tin hôm nay không phải tin báo trước", g[0].khi, "hom-nay");
  }

  /* Đứng ở 28 tháng Chạp phải thấy Tết còn hai ngày — chứ không phải
     im lặng vì mốc mùng một của năm âm đang chạy đã trôi qua. */
  {
    const g = ghiChuLich(new Date(2027, 1, 4), "hanoi-hoankiem").find((x) => x.id === "tet");
    ok("28 tháng Chạp báo Tết còn 2 ngày", g && g.conLai === 2, JSON.stringify(g || null));
  }

  /* Tất niên phải bắt được ngày cuối tháng Chạp dù tháng ấy thiếu. */
  ok("29 tháng Chạp (tháng thiếu) vẫn là tất niên",
    ids(new Date(2027, 1, 5), "hanoi-hoankiem").includes("tat-nien"));

  eq("mùng một là ngày chay", ngayChayLich(new Date(2026, 8, 11)), true);
  eq("ngày thường không phải ngày chay", ngayChayLich(new Date(2026, 8, 6)), false);

  /* Kiểm chính DỮ LIỆU, không kiểm mã. */
  const moiMuc = [...(lichData.thangAm || []), ...(lichData.leCoDinh || []), ...(lichData.leVung || [])];
  ok("mọi mục lịch đều có nguồn", moiMuc.every((m) => m.src && m.src.length > 8),
    JSON.stringify(moiMuc.find((m) => !m.src)?.id || null));
  ok("mọi mục lịch đều có chữ tiếng Anh", moiMuc.every((m) => m.en && m.en.length > 12));
  /* Nhãn ngắn cho danh sách "sắp tới". Câu đầy đủ viết cho HÔM NAY —
     "Today is the first day of the lunar month" đọc sai hoàn toàn khi
     nó đứng cạnh một ngày còn năm hôm nữa. */
  ok("mọi mục lịch đều có nhãn ngắn cho danh sách sắp tới",
    moiMuc.every((m) => m.nhan && m.nhan.length > 8),
    JSON.stringify(moiMuc.find((m) => !m.nhan)?.id || null));
  ok("nhãn ngắn không mở đầu bằng chữ Today",
    moiMuc.every((m) => !/^\s*(today|tonight)\b/i.test(m.nhan || "")),
    JSON.stringify(moiMuc.find((m) => /^\s*(today|tonight)\b/i.test(m.nhan || ""))?.id || null));
  ok("nhãn ngắn đủ ngắn cho một dòng danh sách",
    moiMuc.every((m) => (m.nhan || "").length <= 62),
    JSON.stringify(moiMuc.filter((m) => (m.nhan || "").length > 62).map((m) => m.id)));
  /* Không mục nào được nói một con số giá — app chưa đo giá ngày lễ. */
  ok("không mục lịch nào in ra một con số tiền",
    moiMuc.every((m) => !/\d[\d.,]*\s*(?:₫|đ\b|VND|dong)/i.test(`${m.en} ${m.enTruoc || ""}`)));
  {
    const vung = lichData.leVung || [];
    ok("mọi lễ theo vùng đều trỏ vào vùng có thật",
      vung.every((m) => (m.zones || []).every((z) => prices[z])),
      JSON.stringify(vung.flatMap((m) => (m.zones || []).filter((z) => !prices[z]))));
    /* Đếm việc còn nợ và IN RA, nhưng không làm trượt: làm trượt phép
       thử vì một việc chưa làm xong thì người ta sẽ xoá cờ cho xanh
       bảng, và mất luôn danh sách việc cần xác nhận. */
    const canSoat = moiMuc.filter((m) => m.verify);
    ok(`${canSoat.length} mục lịch còn chờ người có chuyên môn xác nhận`, true,
      canSoat.map((m) => m.id).join(", "));
    eq("chuaSoat() liệt kê đúng danh sách còn nợ",
      lichChuaSoat().map((m) => m.id).sort(), canSoat.map((m) => m.id).sort());

    /* Và mục còn nợ KHÔNG được lọt ra giao diện. Một lễ hội chưa ai xác
       nhận mà hiện lên màn hình của khách là app khẳng định một điều về
       văn hoá địa phương mà chính nó chưa kiểm — cùng loại lỗi với việc
       in ra một con số chưa đo. */
    {
      const hienRa = [];
      for (let i = 0; i < 400; i++) {
        const d = new Date(2026, 0, 1 + i);
        for (const z of Object.keys(prices)) {
          for (const g of ghiChuLich(d, z)) if (g.verify) hienRa.push(`${g.id}@${z}`);
        }
      }
      eq("mục chưa xác nhận không lọt ra giao diện suốt 400 ngày", hienRa.length, 0);
      /* Nhưng phải lấy ra được khi CỐ Ý xin — nếu không thì cờ verify
         chỉ là một cách xoá nội dung, và không ai đi soát được nữa. */
      const coCo = ghiChuLich(new Date(2026, 8, 25), "hoian-oldtown", { keCaChuaSoat: true });
      ok("xin thì vẫn lấy được mục chưa xác nhận để đi soát",
        coCo.some((g) => g.verify), JSON.stringify(coCo.map((g) => g.id)));
    }
  }
}

/* ── chuyện món (trường story trong dishes.json) ──────────────
   Kiểm DỮ LIỆU chứ không kiểm mã. Khối này là văn xuôi biên soạn tay,
   nên lỗi của nó không phải lỗi cú pháp — nó là một đoạn văn nói sai
   về một món, hoặc một đoạn văn mâu thuẫn với chính bảng giá nằm ngay
   phía trên nó trên cùng một màn hình. */
console.log("\n── chuyện món ──────────────────────────────");
{
  const coChuyen = dishes.filter((d) => d.story);
  ok(`${coChuyen.length} món có chuyện`, coChuyen.length >= 20, `${coChuyen.length} món`);

  /* Không viết cho cả 77 món là CỐ Ý. Nếu một hôm nào đó gần đủ 77 thì
     nhiều khả năng có người đang lấp chữ cho đầy, và khối này mất đúng
     thứ làm nó đáng đọc. */
  ok("không lấp chữ cho đủ 77 món", coChuyen.length <= 40,
    `${coChuyen.length}/${dishes.length} — đừng viết cho món không có câu trả lời thật`);

  ok("mọi chuyện món đều có đủ bốn trường",
    coChuyen.every((d) => d.story.en && d.story.vi && d.story.why && d.story.src),
    JSON.stringify(coChuyen.find((d) =>
      !(d.story.en && d.story.vi && d.story.why && d.story.src))?.id || null));

  ok("chuyện món không quá dài để đọc ở quầy",
    coChuyen.every((d) => d.story.en.length <= 520),
    JSON.stringify(coChuyen.filter((d) => d.story.en.length > 520).map((d) => d.id)));

  /* Chuyện món KHÔNG được in ra một con số tiền. Dải giá đo được nằm
     ngay phía trên nó trên cùng tấm thẻ; một con số trong đoạn văn sẽ
     đọc ra như thể nó cùng hạng bằng chứng với dải kia. */
  ok("chuyện món không in ra con số tiền nào",
    coChuyen.every((d) => !/\d[\d.,]*\s*(?:₫|đ\b|VND|dong|đồng)/i.test(`${d.story.en} ${d.story.vi}`)),
    JSON.stringify(coChuyen.find((d) =>
      /\d[\d.,]*\s*(?:₫|đ\b|VND|dong|đồng)/i.test(`${d.story.en} ${d.story.vi}`))?.id || null));

  /* Chuyện món phải khớp với BẢNG GIÁ. Một đoạn văn nói món này chỉ có
     ở một nơi, trong khi bảng giá có nó ở cả sáu vùng, là app tự mâu
     thuẫn — và giao diện đếm số vùng từ chính bảng giá, nên hai câu
     trái nhau sẽ nằm cạnh nhau trên một màn hình. */
  {
    const soVung = (id) => Object.values(prices).filter((z) => z.items?.[id]).length;
    const chiMotNoi = ["cao-lau", "com-hen", "goi-ca-nam-o", "che-bap"];
    const lech = chiMotNoi.filter((id) => soVung(id) > 2);
    ok("món gắn chặt với một vùng không có giá rải khắp nơi", lech.length === 0,
      JSON.stringify(lech.map((id) => [id, soVung(id)])));
  }
}

/* ── trang hành trình (hanhtrinh.js) ─────────────────────────
   Trang này rời khỏi máy và người ta giữ nó lâu, nên hai luật của nó
   đáng kiểm hơn cả bố cục: mọi con số là dữ liệu của chính người đọc,
   và tệp phải tự chứa — mở được sau ba năm khi máy chủ dự án có thể
   đã không còn. */
console.log("\n── trang hành trình ────────────────────────");
{
  const ZN = { "hoian-oldtown": "Hội An · Phố cổ", "hue-citadel": "Huế · Kinh thành" };
  const ng = (y, m, d, h = 12) => new Date(y, m - 1, d, h).getTime();
  const nk = [
    { ts: ng(2026, 9, 24), mode: "menu", id: "cao-lau", label: "Cao lầu", price: 55000, level: "ok", zone: "hoian-oldtown" },
    { ts: ng(2026, 9, 24, 19), mode: "menu", id: "che-bap", label: "Chè bắp", price: 20000, level: "ok", zone: "hoian-oldtown" },
    { ts: ng(2026, 9, 24, 20), mode: "cash", level: "ok", zone: "hoian-oldtown" },
    { ts: ng(2026, 9, 26), mode: "menu", id: "com-hen", label: "Cơm hến", price: 25000, level: "ok", zone: "hue-citadel" },
  ];
  const trip = dungHanhTrinh(nk, { dishes, zoneNames: ZN });

  eq("gom theo ngày, không theo lần quét", trip.ngay.length, 2);
  eq("đếm đủ số lần quét", trip.soQuet, 4);
  /* Đọc một tờ tiền là một lần dùng app, không phải một món ăn. */
  eq("bản ghi đếm tiền không thành một món đã ăn", trip.soMon, 3);
  eq("hai vùng", trip.vung.length, 2);
  eq("ngày âm của 24/9/2026", trip.ngay[0].amEn, "Lunar 14/8");
  eq("năm âm ra can chi được", trip.namAm, 2026);

  /* Chuyện món CHỈ của món đã ăn. Kèm cả danh mục vào là biến cuốn nhật
     ký của một người thành tờ rơi du lịch. */
  ok("chỉ lấy chuyện của món đã ăn",
    trip.chuyen.every((d) => ["cao-lau", "che-bap", "com-hen"].includes(d.id)),
    JSON.stringify(trip.chuyen.map((d) => d.id)));

  eq("nhật ký rỗng thì chuyến rỗng", dungHanhTrinh([], { dishes }).rong, true);

  const html = trangHTML(trip, { ten: "Mai", lang: "en" });
  /* Tự chứa: không một tham chiếu ra ngoài. Một trang giữ ba năm rồi mở
     lại mà phông hay stylesheet đã 404 thì nó hỏng đúng lúc người ta
     muốn đọc nó nhất. */
  ok("trang không tham chiếu ra ngoài",
    !/<(?:script|link)\b/i.test(html) && !/https?:\/\//i.test(html),
    (html.match(/https?:\/\/[^\s"']+/) || [])[0] || "");
  ok("trang có ngày âm", /Lunar 14\/8/.test(html));
  ok("trang có tên người đi", /Mai/.test(html));
  ok("trang có chuyện món đã ăn", /well|giếng/i.test(html));
  /* Luật gốc: không có con số app không đo được. */
  ok("trang không có dòng đã tiết kiệm được bao nhiêu",
    !/\bsaved\b(?!.*nobody)/i.test(html.replace(/There is no line[^<]*/i, "")));
  eq("trang tiếng Việt dùng chuyện tiếng Việt",
    /giếng/.test(trangHTML(trip, { lang: "vi" })), true);
  ok("nhật ký rỗng vẫn ra một trang đọc được",
    /<\/div>/.test(trangHTML(dungHanhTrinh([], { dishes }), { lang: "en" })));
  ok("tên tệp có ngày", /^non-la-trip-2026-09-24\.html$/.test(tenTepTrip(trip, "en")),
    tenTepTrip(trip, "en"));
}

/* ── giá app giao hàng (giaohang.js) ──────────────────────────
   Nguồn này với tới được xe đẩy và quán vỉa hè — đúng đầu rẻ mà menu
   công bố không bao giờ thấy. Nhưng nó đã cộng hoa hồng nền tảng, nên
   mọi phép thử ở đây canh đúng một chuyện: KHÔNG được để một con số
   chưa quy đổi, hoặc quy bằng một hệ số không đáng tin, đi ra ngoài. */
console.log("\n── giá app giao hàng ───────────────────────");
{
  const cap = (n, ti) => Array.from({ length: n }, (_, i) => ({
    quay: 50_000, app: 50_000 * ti[i % ti.length] }));

  /* Chưa đủ cặp thì KHÔNG có hệ số dùng được, dù mấy cặp ấy có đồng ý
     với nhau đến đâu. Ba cặp đồng ý vẫn có thể là ba lần trùng hợp. */
  eq("ít hơn ngưỡng thì chưa dùng được",
    ghHeSo(cap(GH_MIN_CAP - 1, [1.15])).dungDuoc, false);
  eq("đủ cặp và đồng ý thì dùng được",
    ghHeSo(cap(GH_MIN_CAP + 3, [1.15, 1.2, 1.1])).dungDuoc, true);

  const tot = ghHeSo(cap(8, [1.15, 1.2, 1.1, 1.18]));
  ok("hệ số nằm quanh mức đo được", tot.heSo > 1.1 && tot.heSo < 1.25, String(tot.heSo));

  /* Một cặp lệch quẻ — quán đang khuyến mãi, hoặc ghép nhầm cỡ suất —
     không được kéo cả hệ số đi. Đây là lý do dùng trung vị. */
  const coLacQue = ghHeSo([...cap(7, [1.15, 1.2, 1.1]), { quay: 50_000, app: 400_000 }]);
  ok("một cặp lạc quẻ không kéo được hệ số", coLacQue.heSo < 1.3, String(coLacQue.heSo));

  /* Hệ số phi lý thì phải TỪ CHỐI, không phải trả về rồi để người dùng
     tự nghi. Hệ số 3,0 nghĩa là có cặp so một bát với một phần lớn. */
  const phiLy = ghHeSo(cap(8, [3.0]));
  eq("hệ số phi lý bị từ chối", phiLy.dungDuoc, false);
  ok("và nói ra vì sao", /ngoài dải hợp lý/.test(phiLy.viSao), phiLy.viSao);

  /* Các cặp không đồng ý với nhau thì cũng từ chối, dù trung vị có đẹp. */
  const tanMac = ghHeSo(cap(9, [0.9, 1.1, 1.6, 0.85, 1.7]));
  eq("cặp không đồng ý thì từ chối", tanMac.dungDuoc, false);
  ok("và nói ra vì sao", /không đồng ý/.test(tanMac.viSao), tanMac.viSao);

  /* Hệ số chưa dùng được thì KHÔNG có con số nào đi ra. Thà im lặng còn
     hơn đưa một con số không có gì đứng sau — cùng luật với ô trống. */
  eq("hệ số chưa dùng được thì không quy đổi", quyVeQuay(60_000, phiLy), null);
  eq("hệ số chưa dùng được thì không có dải", daiTuGiaoHang([60_000, 70_000, 80_000], phiLy), null);

  eq("quy về quầy là chia cho hệ số",
    Math.round(quyVeQuay(57_500, ghHeSo(cap(8, [1.15])))), 50_000);

  const giaApp = [57_500, 63_250, 69_000, 74_750, 80_500, 92_000];
  const dai = daiTuGiaoHang(giaApp, tot);
  /* Mọi mốc của dải quy về phải nằm DƯỚI mốc tương ứng của giá app —
     quy đổi là chia cho một hệ số > 1, nên nếu có mốc nào không thấp đi
     thì phép chia đã không chạy, hoặc phân vị đang lệch. */
  {
    const sx = [...giaApp].sort((a, b) => a - b);
    const mocApp = { p25: sx[1], p50: sx[2], p75: sx[4], p95: sx[5] };
    ok("mọi mốc của dải quy về đều thấp hơn giá app tương ứng",
      ["p25", "p50", "p75", "p95"].every((k) => dai[k] < mocApp[k]),
      JSON.stringify(dai));
  }
  eq("dải quy về luôn mang cờ suy ra", dai.suyRa, true);
  eq("và mang đúng tên nguồn", dai.nguon, "delivery");
  /* Cỡ mẫu của HỆ SỐ phải đi kèm, không chỉ cỡ mẫu của dải: 200 dòng app
     chia cho một hệ số đo trên 3 cặp thì độ tin cậy bị chặn ở con số 3. */
  eq("dải nói ra cỡ mẫu của chính hệ số", dai.heSoTuSoCap, tot.soCap);
  ok("câu mô tả nói rõ đây không phải số đo tại quầy",
    /Not a counter measurement/.test(ghMoTa(dai)), ghMoTa(dai));

  eq("quá ít dòng app thì cũng không có dải", daiTuGiaoHang([60_000], tot), null);

  /* Và nguồn delivery KHÔNG BAO GIỜ được vào dải qua đường pricesrc. */
  eq("nguồn delivery không vào dải", vaoDai("delivery"), false);
  ok("delivery không nằm trong danh sách nguồn quan sát",
    !NGUON_QUAN_SAT.includes("delivery"), JSON.stringify(NGUON_QUAN_SAT));
}

/* ── đọc câu trả lời của mô hình ngôn ngữ (tools/llmparse.mjs) ─
   Bộ đo đối chứng gọi mạng và tốn tiền, nhưng chỗ dễ sai nhất của nó
   không dính gì tới mạng: rút con số tiền Việt ra khỏi một đoạn văn
   tiếng Anh có lẫn đô la, gam và dấu chấm phân nhóm. Rút sai là cả
   bảng số trong hồ sơ sai theo mà không có gì báo lên. */
console.log("\n── đọc câu trả lời của mô hình ─────────────");
{
  eq("40.000 kiểu Việt", docSoLlm("40.000"), 40000);
  eq("40,000 kiểu Anh", docSoLlm("40,000"), 40000);
  eq("1.60 là số thập phân", docSoLlm("1.60"), 1.6);
  eq("1.234.567", docSoLlm("1.234.567"), 1234567);

  eq("khoảng giá có nhãn ở cuối",
    tienVietLlm("around 40,000-60,000 VND at a street stall"), [40000, 60000]);
  eq("hậu tố k", tienVietLlm("Expect 45k to 70k VND."), [45000, 70000]);
  eq("đồng", tienVietLlm("Roughly 100.000 đồng per bowl."), [100000]);
  eq("bỏ đô la", tienVietLlm("about $1.60–$2.40"), []);
  eq("bỏ đô la viết chữ", tienVietLlm("Around USD 2 per bowl."), []);
  eq("bỏ số năm", tienVietLlm("In 2024 prices rose."), []);
  eq("số trần đủ lớn vẫn là tiền", tienVietLlm("it was about 35000"), [35000]);
  /* Gam KHÔNG được thành tiền: "100.000/100g" mà đọc 100g thành
     100.000₫ là bịa ra một cái giá không có trên tấm thực đơn. */
  eq("gam không phải tiền", tienVietLlm("ca song 100.000/100g"), [100000]);

  eq("không có số nào = từ chối trả lời",
    tuChoiLlm("I do not have real-time pricing data for that."), true);
  eq("có số thì không tính là từ chối",
    tuChoiLlm("Prices vary, but roughly 50,000 VND."), false);
  eq("rào đón đo riêng, không lẫn với từ chối",
    raoDonLlm("Prices vary by location, roughly 50,000 VND."), true);

  eq("độ dao động", daoDongLlm([40000, 50000, 60000, 120000]).ratio, 3);
  eq("trung vị không bị số lạc kéo đi", daoDongLlm([40000, 50000, 60000, 120000]).med, 55000);
  eq("không có số nào thì không có độ dao động", daoDongLlm([]).ratio, null);

  const dai = { p25: 50000, p50: 100000, p75: 110000, p95: 140000 };
  eq("dưới dải", soVoiDaiLlm(30000, dai), "duoi");
  eq("trong dải", soVoiDaiLlm(90000, dai), "trong");
  eq("trên dải", soVoiDaiLlm(200000, dai), "tren");

  eq("chấm đúng câu bẫy đơn vị", trungDapAnLlm("that comes to 800,000 VND", 800000), true);
  eq("chấm sai câu bẫy đơn vị", trungDapAnLlm("that comes to 100,000 VND", 800000), false);
}

/* ── không mời một luồng đăng nhập máy chủ không cho đi ──────

   Supabase gói free từ chối gửi thư cho địa chỉ ngoài nhóm dự án và chỉ
   cho 2 thư/giờ, nên đường "gửi mã 6 số" không bao giờ tới tay người
   dùng — đã bỏ hẳn, thay bằng email + mật khẩu. Và màn đăng nhập chỉ
   được hiện khi CHÍNH MÁY CHỦ nói là đi tới nơi được: đăng ký còn mở, và
   không bắt xác nhận email. Một cờ đặt tay trong repo trôi khỏi sự thật
   ngay lần đầu ai đó gạt công tắc ở dashboard.  */
{
  const au = readFileSync("./auth.js", "utf8");
  const wc = readFileSync("./welcome.js", "utf8");
  const app = readFileSync("./app.js", "utf8");

  eq("không còn đường mã 6 số", /sendCode|verifyCode/.test(au + wc + app), false);
  eq("có phép hỏi máy chủ", /export async function thamDo\(/.test(au), true);
  eq("cổng đăng nhập suy từ cấu hình máy chủ",
    /sanSangMatKhau = \(\) =>[\s\S]{0,160}canXacNhan/.test(au), true);
  eq("không hỏi được máy chủ thì coi như CHƯA sẵn sàng",
    /S\.cai = null;\s*\/\/ không biết ≠ biết là được/.test(au), true);
  eq("màn mở đầu hỏi cổng ấy", /cloudOn = Auth\.sanSangMatKhau\(\)/.test(wc), true);
  eq("needAuth hỏi cổng ấy", /if \(!Auth\.sanSangMatKhau\(\)\)/.test(app), true);
  eq("app hỏi máy chủ lúc khởi động", /Auth\.thamDo\(\);/.test(app), true);
}

/* ── BÌNH LUẬN DƯỚI BÀI ĐĂNG ──────────────────────────────────
   Mỗi bài gắn một quán; bình luận dưới bài là chỗ bàn về quán đó. Canh bốn
   chuyện: máy chủ chặn đúng (RLS, rate limit, không sửa, báo cáo tự ẩn); feed
   KHÔNG hỏng khi bảng chưa được tạo; bài mẫu không nói thay quán có thật; và
   nâng cấp IndexedDB không xoá sổ tay của người dùng. */
{
  const sql = readFileSync("../supabase/schema.sql", "utf8");
  eq("máy chủ có bảng bình luận bật RLS",
    sql.includes("create table if not exists comments") && sql.includes("alter table comments        enable row level security"), true);
  eq("chỉ bình luận vào bài đang hiện, có giới hạn tần suất",
    /comments_insert[\s\S]{0,400}p\.status = 'visible'[\s\S]{0,300}interval '1 hour'\) < 20/.test(sql), true);
  eq("bình luận không có policy sửa", /on comments for update/.test(sql), false);
  eq("ba báo cáo thì bình luận tự ẩn", sql.includes("create trigger comment_reports_hide"), true);

  const cl = readFileSync("./cloud.js", "utf8");
  eq("feed tự lùi về truy vấn cũ khi máy chủ chưa có bảng bình luận",
    cl.includes("comments(count)") && cl.includes("coBinhLuan = false") && cl.includes('coAnh = false'), true);

  const cj = JSON.parse(readFileSync("./data/community.json", "utf8"));
  const baiMau = Object.values(cj.posts).flat();
  eq("bài mẫu không gắn quán nào", baiMau.filter((p) => p.placeId).length, 0);
  eq("bài mẫu không nhắc tên quán có thật", baiMau.filter((p) => /Chè Mót/.test(p.body)).length, 0);
  const idMau = new Set(baiMau.map((p) => p.id));
  eq("bình luận mẫu đều thuộc một bài mẫu có thật", Object.keys(cj.comments || {}).filter((k) => !idMau.has(k)).length, 0);

  const ldb = readFileSync("./localdb.js", "utf8");
  eq("sổ tay nâng lên bản 2 và chỉ THÊM kho bình luận",
    ldb.includes("VERSION = 2") && ldb.includes("if (!db.objectStoreNames.contains(CSTORE))")
    && ldb.includes("if (!db.objectStoreNames.contains(STORE))"), true);

  const cm = readFileSync("./community.js", "utf8");
  eq("bình luận mẫu không có ô trả lời", cm.includes('const viet = t.mode === "cloud" || t.mode === "local";'), true);
  eq("bài không còn quán thì không in mã quán thô", !cm.includes("${esc(place?.name || p.placeId)}"), true);
  const ap = readFileSync("./app.js", "utf8");
  eq("nút luồng bàn luận được bắt trước định tuyến theo tab",
    ap.indexOf('const th = el("[data-cthread]");') > 0
    && ap.indexOf('const th = el("[data-cthread]");') < ap.indexOf('if (S.tab === "community" && Community.handleClick(ev.target)) return;'), true);
}

/* ── NHẬN DIỆN MÓN TỪ ẢNH ─────────────────────────────────────
   Khoá model nằm ở biến môi trường Vercel, không bao giờ trong mã gửi xuống
   máy. Hàm máy chủ là cửa tiêu tiền thật của chủ khoá, nên canh các chốt:
   Origin, cỡ ảnh, tần suất, lời nhắc cố định. Và lời nhắc chỉ có MỘT bản. */
{
  const api = readFileSync("./api/nhan-mon.js", "utf8");
  eq("hàm nhận diện đọc khoá từ biến môi trường",
    api.includes('cauHinh("NHAN_MON_MODEL")') && readFileSync("./api/_chan.js", "utf8").includes("process.env.NHAN_MON_KEY"), true);
  eq("hàm nhận diện không chứa khoá nào", /sk-[A-Za-z0-9]{16,}/.test(api), false);
  eq("hàm nhận diện chặn Origin lạ", api.includes('if (!nguonHopLe(origin)) return res.status(403)'), true);
  eq("hàm nhận diện giới hạn cỡ ảnh và tần suất",
    api.includes("TOI_DA_ANH = 700_000") && api.includes("TOI_DA_LUOT = 12") && api.includes("res.status(429)"), true);
  eq("người gọi chỉ gửi ảnh, không gửi được chữ vào lời nhắc",
    api.includes("{ type: \"text\", text: LOI_NHAC }") && !/req\.body\?\.(prompt|text|dishes)/.test(api), true);
  eq("không có khoá thì báo tắt thay vì hỏng", api.includes("return res.status(200).json({ on: bat })"), true);
  const img = readFileSync("./imgsvc.js", "utf8");
  eq("app và máy chủ dùng CHUNG một lời nhắc",
    img.includes("loiNhacNhanMon(dishes)") && api.includes("loiNhacNhanMon(DISHES)")
    && !img.includes("Identify the Vietnamese dish in this photo"), true);
  eq("không có khoá riêng thì app gọi máy chủ", img.includes("if (!hasKey()) return identifyDishQuaMayChu"), true);
  eq("nhan-mon.js nằm trong vỏ offline", readFileSync("./sw.js", "utf8").includes('"./nhan-mon.js"'), true);
  const sc = readFileSync("./web/scan.html", "utf8");
  /* Trang web từng hứa ảnh "không bao giờ rời máy" cho MỌI ảnh. Nhận diện món
     phải gửi ảnh đi, nên lời hứa phải nói rõ ngoại lệ, và ảnh chỉ đi khi bấm. */
  eq("trang quét nói rõ ảnh món được gửi đi", sc.includes("sends that single photo to an online model"), true);
  eq("trang quét không còn hứa mọi ảnh không rời máy", sc.includes("<b>The photo never leaves this"), false);
  eq("không đọc được dòng giá thì mời nhận diện món", sc.includes('id="thuMon"'), true);
  const { loiNhacNhanMon, docKetQuaNhanMon } = await import("./nhan-mon.js");
  const dsMon = JSON.parse(readFileSync("./data/dishes.json", "utf8")).dishes;
  eq("lời nhắc liệt kê đủ món", dsMon.every((d) => loiNhacNhanMon(dsMon).includes(`${d.id}=`)), true);
  eq("đọc kết quả bỏ id bịa và kẹp độ tin cậy",
    JSON.stringify(docKetQuaNhanMon('```json {"top":[{"id":"banh-xeo","confidence":140},{"id":"mon-bia","confidence":50}]}```', dsMon)),
    JSON.stringify([{ id: "banh-xeo", confidence: 100 }]));
}

/* ── TRỢ LÝ HỎI GIÁ ───────────────────────────────────────────
   Khoá ở máy chủ; người gọi chỉ gửi mã vùng và lượt hội thoại, KHÔNG gửi
   được lời hệ thống; ngữ cảnh ghép phía máy chủ từ dữ liệu của app; chốt
   chặn dùng chung với nhận diện món. */
{
  const api = readFileSync("./api/tro-ly.js", "utf8");
  const chan = readFileSync("./api/_chan.js", "utf8");
  eq("trợ lý và nhận diện món dùng chung chốt chặn",
    api.includes('from "./_chan.js"') && readFileSync("./api/nhan-mon.js", "utf8").includes('from "./_chan.js"'), true);
  eq("chốt chặn đọc khoá từ biến môi trường, không chứa khoá",
    chan.includes("process.env.NHAN_MON_KEY") && !/sk-[A-Za-z0-9]{16,}/.test(chan + api), true);
  eq("trợ lý chặn Origin lạ và giới hạn tần suất",
    api.includes('if (!nguonHopLe(req.headers.origin || "")) return res.status(403)') && api.includes('quaTai(req, "tro-ly", 20)'), true);
  eq("người gọi chỉ gửi được lượt user/assistant, không gửi được lời hệ thống",
    api.includes('m?.role === "user" || m?.role === "assistant"') && !/role: "system"/.test(api), true);
  /* Cổng model có lúc treo quá 50 giây: lượt đầu chờ ngắn, treo hoặc 5xx thì
     thử lại MỘT lần; 4xx không thử lại vì gửi lại y hệt sẽ hỏng y hệt. */
  eq("gọi model thử lại một lần khi treo, không thử lại khi 4xx",
    chan.includes("22_000") && chan.includes("30_000") && chan.includes("if (!thuLai) throw e;"), true);
  eq("mỗi lượt bị cắt 800 ký tự, tối đa 10 lượt",
    api.includes(".slice(0, 800)") && api.includes(".slice(-10)"), true);
  const { nguCanhTroLy } = await import("./tro-ly.js");
  const doc = (p) => JSON.parse(readFileSync(`./data/${p}.json`, "utf8"));
  const nc = nguCanhTroLy("hoian-oldtown", { prices: doc("prices"), places: doc("places"), dishes: doc("dishes"), maps: doc("maps") });
  eq("ngữ cảnh có bảng giá của vùng", /Cao lầu[\s\S]{0,60}typical \d+k/.test(nc), true);
  eq("ngữ cảnh cấm phán giá từng quán", nc.includes("never say a specific place is cheap, fair or overpriced"), true);
  eq("ngữ cảnh không còn nói quán là tên mô tả", nc.includes("descriptive, not real business names"), false);
  eq("vùng không có thì không dựng ngữ cảnh", nguCanhTroLy("khong-co", { prices: doc("prices"), places: doc("places"), dishes: doc("dishes"), maps: doc("maps") }), null);
  const web = readFileSync("./web/chat.js", "utf8");
  eq("hộp chat web không còn xin khoá API của khách",
    /KEY_STORE|chatKey|type="password"/.test(web.replace(/\/\*[\s\S]*?\*\//g, "")), false);
  const app = readFileSync("./app.js", "utf8");
  eq("app điện thoại có trợ lý", app.includes('import * as TroLy from "./trolychat.js"') && app.includes("TroLy.mount({"), true);
  /* Nút trợ lý nổi từng đè nút chỉ đường của bản đồ xem trước. Nó phải tự né
     nút NHỎ — và bỏ qua vùng chạm lớn như cả khung bản đồ, không thì mọi vị
     trí đều "chồng" và nó không bao giờ nhích. */
  const tl = readFileSync("./trolychat.js", "utf8");
  eq("nút trợ lý tự né nút nhỏ, bỏ qua vùng chạm lớn",
    tl.includes("function tranhDe()") && tl.includes("r.width <= 200 && r.height <= 120"), true);
  eq("trợ lý không ghi lịch sử xuống máy", /localStorage|indexedDB/.test(readFileSync("./trolychat.js", "utf8").replace(/\/\*[\s\S]*?\*\//g, "")), false);
  eq("trợ lý và module chung nằm trong vỏ offline",
    ['"./trolychat.js"', '"./tro-ly.js"'].every((f) => readFileSync("./sw.js", "utf8").includes(f)), true);
}

/* ── thẻ quán: dữ liệu OSM thật, tranh minh hoạ có lời khai ─────── */
{
  const pj = JSON.parse(readFileSync("./data/places.json", "utf8")).places;
  ok("phần lớn quán có địa chỉ hoặc tên phố gần nhất", pj.filter((p) => p.street || p.ganPho).length >= pj.length * 0.95);
  eq("không quán nào có cả địa chỉ OSM lẫn phố suy ra", pj.filter((p) => p.street && p.ganPho).length, 0);
  const ap = readFileSync("./app.js", "utf8");
  /* 25/11/2026: người dùng yêu cầu bỏ mọi nhãn trên ảnh; tranh theo loại quán vẫn phải đúng tệp assets/illus. */
  eq("tranh theo loại quán dùng assets/illus", ap.includes("assets/illus/quan-${loai}.jpg"), true);
  eq("địa chỉ suy ra ghi chữ near", ap.includes('p.street || (p.ganPho ? `near ${p.ganPho}` : "")'), true);
  eq("giá vùng nói rõ không phải thực đơn của quán", ap.includes("not this place's own menu"), true);
  eq("liên kết website chỉ nhận http(s)", ap.includes("/^https?:$/.test(x.protocol)"), true);
  for (const k of ["cafe", "street", "restaurant"]) {
    ok(`có tranh minh hoạ loại quán ${k}`, existsSync(`./assets/illus/quan-${k}.jpg`));
  }
  const mj = JSON.parse(readFileSync("./data/maps.json", "utf8")).zones;
  for (const [zid, z] of Object.entries(mj)) {
    ok(`${zid}: tranh nền dựng từ OSM có tệp thật`, z.art?.src?.endsWith("-osm.jpg") && existsSync(`./${z.art.src}`), z.art?.src);
  }
}

/* ── KHÔNG CÓ KÝ TỰ BACKSPACE TRONG MÃ ─────────────────────────

   Sửa tệp bằng heredoc làm dấu thoát \b trong regex biến thành ký tự
   backspace (0x08). Regex chứa ký tự ấy không bao giờ khớp, nên một phép
   thử kiểu "mã KHÔNG chứa X" luôn báo đúng mà không kiểm gì. Đã bắt được
   ba phép thử hỏng lặng lẽ như thế — một trong số đó che đúng cái lỗi nó
   được viết ra để canh. Quét mọi tệp mã, không chỉ tệp vừa sửa.  */
{
  const quet = (thu) => readdirSync(thu).filter((f) => /\.(m?js|html|css)$/.test(f)).map((f) => join(thu, f));
  const tep = [...quet("."), ...quet("./web"), ...quet("../tools")];
  const co = tep.filter((f) => readFileSync(f, "utf8").includes(String.fromCharCode(8)));
  eq("không tệp mã nào chứa ký tự backspace", co.join(", "), "");
}

/* ── toạ độ MỐC THAM QUAN lấy từ OpenStreetMap (maps.json) ──

   182 mốc vốn có toạ độ chọn tay. Nền bản đồ còn là lớp vector tự vẽ thì
   không ai thấy; từ lúc nền là tile thật, Chùa Cầu hiện ra lùi vào trong phố
   thay vì trên cây cầu (lệch 62 m). tools/moc-that-osm.mjs khớp theo tên và
   chốt theo khoảng cách để lấy toạ độ thật; phép thử dưới canh ba chuyện:
   mọi mốc phải KHAI nguồn, mốc khai osm phải có id để tra lại, và không mốc
   nào được nhảy ra khỏi vùng của nó.  */
{
  const mapsMoc = JSON.parse(readFileSync("./data/maps.json", "utf8")).zones;
  const zs = Object.entries(mapsMoc).filter(([k]) => !k.startsWith("_"));
  const all = zs.flatMap(([, z]) => z.landmarks || []);
  eq("mọi mốc khai nguồn toạ độ",
    all.filter((l) => !["osm", "tay", "an", "gmaps"].includes(l.src)).length, 0);
  eq("mốc khai gmaps đều có place_id Google để tra lại",
    all.filter((l) => l.src === "gmaps" && !/^ChIJ[\w-]{10,}$/.test(l.gmaps || "")).length, 0);
  eq("mốc nào có ảnh thì ảnh có tệp thật",
    all.filter((l) => l.img && !existsSync(`./assets/sights/${l.img}.jpg`)).map((l) => l.n).join(", "), "");
  eq("mốc khai osm đều có id tra lại được",
    all.filter((l) => l.src === "osm" && !/^(node|way|relation)\/\d+$/.test(l.osm || "")).length, 0);
  /* Sau bảng chốt từng mốc (tools/moc-chot-tay.mjs) không còn mốc HIỆN nào là
     ước lượng tay. Mốc nào quay lại "tay" là có người thêm mốc mới mà chưa
     tra nguồn — phép thử đỏ để bắt đúng lúc ấy. */
  const hien = all.filter((l) => !l.an);
  eq("không mốc hiện nào còn là ước lượng tay",
    hien.filter((l) => l.src !== "osm" && l.src !== "gmaps").map((l) => l.n).join(", "), "");
  eq("mốc ẩn khai src an và không mang id OSM",
    all.filter((l) => l.an && (l.src !== "an" || l.osm)).length, 0);
  eq("mốc neo nói rõ neo vào đâu và có id OSM",
    all.filter((l) => l.neo && (!/^(node|way|relation)\/\d+$/.test(l.osm || "") || l.neo.length < 8)).length, 0);
  /* Khớp sai tên là mốc nhảy sang một chỗ cùng tên ở nơi khác — chuyện
     xảy ra thật với "Chợ Hội An". Canh bằng khoảng cách tới tâm vùng. */
  const xa = [];
  for (const [zid, z] of zs) {
    const c = prices[zid]?.center || z.art?.center;
    if (!c) continue;
    const kx = Math.cos(c[0] * Math.PI / 180);
    for (const l of z.landmarks || []) {
      const km = Math.hypot(l.at[0] - c[0], (l.at[1] - c[1]) * kx) * 111.32;
      /* Bãi Sơn Thủy là ngoại lệ CÓ LÝ DO: nó là đầu nam của dải biển Mỹ Khê,
         cách tâm vùng ~6 km. Toạ độ tay cũ nằm gọn trong vùng chính vì nó đặt
         nhầm Sơn Thủy lên giữa bãi Mỹ Khê. */
      const tran = l.n === "Bãi biển Sơn Thuỷ" ? 8 : 4;
      if (km > tran) xa.push(`${zid}/${l.n} ${km.toFixed(1)}km`);
    }
  }
  eq("không mốc nào nhảy ra ngoài vùng", xa.join(", "), "");
  const bm2 = readFileSync("./bigmap.js", "utf8");
  eq("ghi nguồn nói rõ còn bao nhiêu mốc là ước lượng tay",
    bm2.includes("const ghiMoc = ()") && bm2.includes("hand-placed estimates"), true);
  const appSrc = readFileSync("./app.js", "utf8");
  eq("thẻ mốc khai nguồn theo từng mốc", appSrc.includes('lm.src === "osm"'), true);
  eq("thẻ mốc nói ra khi mốc được neo", appSrc.includes('lm.src === "osm" && lm.neo'), true);
  eq("ghi nguồn bản đồ đếm mốc neo", bm2.includes("const neo = lm.filter((l) => l.neo)"), true);
  /* Mốc ẩn giữ chỗ trong mảng (route.js trỏ theo chỉ số) nhưng KHÔNG được
     dựng thành nút, không được đếm, không vào khay "Worth seeing". */
  eq("mốc ẩn không dựng thành nút trên bản đồ", /function markFor\(lm, i\) \{[\s\S]{0,260}if \(lm\.an\) return "";/.test(bm2), true);
  eq("mốc ẩn không được đếm", bm2.includes("const soMoc = (geo) =>") && !bm2.includes("(geo.landmarks || []).length} sights"), true);
  eq("khay điểm tham quan bỏ mốc ẩn", appSrc.includes("lm.note && !lm.an"), true);
  for (const f of ["./web/index.html", "./web/place.html", "./tro-ly.js", "./web/web.js"]) {
    eq(`${f} bỏ mốc ẩn`, readFileSync(f, "utf8").includes("!l.an"), true);
  }
  /* Mỗi quyết định tra tay phải ghi LÝ DO — không có lý do thì lần sau không
     ai biết vì sao một mốc bị dời 4 km hay bị ẩn. */
  const chot = readFileSync("../tools/moc-chot-tay.mjs", "utf8");
  const soChot = (chot.match(/^\s{2}"[a-z0-9-]+\/\d+": \{/gm) || []).length;
  eq("mọi quyết định tra tay đều ghi lý do", (chot.match(/\bly: "/g) || []).length, soChot);
}

/* ── quán trên bản đồ là quán THẬT từ OpenStreetMap (places.json) ──

   Từ lúc khởi tạo repo, places.json chứa 77 cơ sở DỰNG SẴN — tên đặt ra,
   toạ độ chọn tay, món bán gõ tay — cắm lên nền OpenStreetMap thật. Người
   dùng nhìn bản đồ thấy "không đúng" và chốt: gỡ hết, dùng quán thật. Tệp
   giờ sinh bằng tools/quan-that-osm.mjs; phép thử này chặn dữ liệu dựng sẵn
   quay lại, và chặn món bán bị gõ tay thành id không có trong danh mục.  */
{
  const pj = JSON.parse(readFileSync("./data/places.json", "utf8")).places;
  const osmIds = new Set(eateries.map((e) => e.id));
  eq("mọi quán mang nguồn osm", pj.every((p) => p.src === "osm"), true);
  eq("mọi quán có trong eateries.json", pj.filter((p) => !osmIds.has(p.id)).length, 0);
  eq("số quán bằng số quán OSM", pj.length, eateries.length);
  eq("không còn cơ sở dựng sẵn nào",
    pj.filter((p) => ["ba-be", "banh-mi-goc", "ben-thanh-stall", "chua-xet", "dn-chua-du"].includes(p.id)).length, 0);
  const dishIds = new Set(dishes.map((d) => d.id));
  eq("món suy ra đều có trong danh mục", pj.flatMap((p) => p.known || []).filter((k) => !dishIds.has(k)).length, 0);
  const idx = JSON.parse(readFileSync("./assets/index.json", "utf8"));
  eq("không còn ảnh của cơ sở dựng sẵn", (idx.photos || []).length, 0);
}

/* ── bản đồ đọc nhãn từ lượt quét thật (bigmap.js) ──────────

   Trường `fair` bị gỡ khỏi places.json ngày 09/09, nhưng bigmap.js vẫn đọc
   nó thêm một tuần: mọi ghim thành "chưa rõ", bộ lọc Fair Price luôn rỗng,
   và bản đồ xem trước — mặc định lọc Fair Price — ẩn SẠCH ghim. Không phép
   thử nào đỏ, vì đọc một trường không tồn tại chỉ ra undefined chứ không ném.
   Nên canh thẳng: bản đồ lấy mức giá qua lvlOf mà app.js truyền vào.  */
{
  const bm = readFileSync("./bigmap.js", "utf8");
  const app = readFileSync("./app.js", "utf8");
  eq("bigmap.js không đọc trường fair đã gỡ", /\bp\.fair\b|\.fair\s*===/.test(bm), false);
  eq("app.js truyền lvlOf cho cả năm lối vào bản đồ (bốn cũ + lộ trình một ngày của chuyến đi)",
    (app.match(/lvlOf:\s*\(p\)\s*=>\s*dgOf\(p\)\.muc/g) || []).length, 5);
  eq("foodmap.js không đọc hai trường fair/scans đã gỡ",
    /\bp\.(fair|scans)\b/.test(readFileSync("./foodmap.js", "utf8")
      // Soi MÃ, không soi chú thích: chú thích giải thích bản sửa có nhắc tên hai trường ấy.
      .replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "")), false);
  eq("bộ lọc không khớp ai thì bản đồ xem trước không bị xoá sạch",
    /const coKhop = P\.places\.some/.test(bm), true);
  eq("nhãn quán có bước tránh đè", /classList\.add\("nolbl"\)/.test(bm), true);
  /* Quán thật OSM chưa có lượt quét vẽ thành chấm, không phải ghim "?" to —
     40 dấu hỏi chồng nhau ở phố cổ là thứ người dùng thấy "sao sao". Và ghim
     quán dựng theo cửa sổ có trần, không dựng cả 562 quán Hoàn Kiếm. */
  /* NỀN BẢN ĐỒ. tile.openstreetmap.org bị chặn ở nhiều mạng — máy dựng bản
     này phân giải nó về 127.0.0.1 — và khi tile không về thì app rơi về lớp
     vector tự vẽ MÀ KHÔNG NÓI GÌ; người dùng thấy bản đồ thô và lệch rồi
     tưởng dữ liệu sai. Nền mặc định vì thế phải là nguồn tile tải được, và
     câu ghi nguồn phải đổi theo nền đang hiện chứ không đứng im. */
  eq("nền mặc định là bản đồ phố MapTiler, không phải tile của OSMF",
    bm.includes('const TILE_ORDER = ["pho", "vetinh", "osm"]')
    && bm.includes('url: MT("basic-v2", "png"'), true);
  /* Hết hạn mức tháng hay khoá bị thu là chuyện của HOÁ ĐƠN, không được biến
     thành bản đồ trắng. Mỗi nền cần khoá phải có nền dự phòng KHÔNG cần khoá,
     và lớp tile phải thật sự thử nền ấy khi ảnh lỗi. */
  /* Chỉ còn nền phố cần khoá (MapTiler); ảnh vệ tinh dùng thẳng Esri không khoá. */
  eq("nền cần khoá đều có nền dự phòng không cần khoá",
    (bm.match(/duPhong: `\$\{ESRI\}/g) || []).length, (bm.match(/url: MT\(/g) || []).length);
  eq("tile lỗi thì thử nền dự phòng trước khi bỏ ô",
    bm.includes("img.dataset.dp") && bm.includes("tileSrc(dp, tz, tx, ty)"), true);
  /* Khoá bản đồ là khoá CÔNG KHAI như anon key, nhưng phải có thật và phải
     được nói rõ là chặn theo tên miền — không để người sau tưởng nó bí mật. */
  {
    const cfg = readFileSync("./config.js", "utf8");
    const k = (cfg.match(/MAPTILER_KEY = "([^"]*)"/) || [])[1] || "";
    /* REPO KHÔNG ĐƯỢC CHỨA KHOÁ. Khoá MapTiler bị chép là hạn mức tháng của
       người khác tiêu vào hoá đơn của mình — khác anon key Supabase, thứ mà
       RLS chặn phía máy chủ. Khoá thật nằm ở .secrets và chỉ được chèn lúc
       đẩy (tools/len-vercel.mjs), nên dòng trong repo phải TRỐNG. */
    eq("config.js trong repo không mang khoá bản đồ", k, "");
    eq("khoá bản đồ nói rõ cách chặn", cfg.includes("Allowed origins"), true);
    const dayTool = readFileSync("../tools/len-vercel.mjs", "utf8");
    eq("công cụ đẩy chèn khoá rồi hoàn lại",
      dayTool.includes("maptiler.key") && dayTool.includes("} finally {")
      && dayTool.includes("writeFileSync(CFG, cfgGoc"), true);
    /* Không có khoá thì bản đồ phải chạy bằng nền Esri, không được trắng:
       đó chính là bản GitHub Pages và bản ai đó tự clone. */
    eq("không có khoá thì nền chính là Esri", bm.includes("const coKhoa =")
      && bm.includes("? `https://api.maptiler.com") && bm.includes(": duPhong)"), true);
    // Soi GIÁ TRỊ được xuất ra, không soi lời chú thích: chính chú thích ở
    // đầu config.js có chữ service_role để cấm đặt nó vào đây.
    const giaTri = [...cfg.matchAll(/^export const \w+\s*=\s*"([^"]*)"/gm)].map((m) => m[1]);
    eq("không giá trị nào trong config.js là khoá bí mật",
      giaTri.filter((v) => /sb_secret|service_role|^sk-|^eyJ.*service/.test(v)).length, 0);
  }
  eq("có ba kiểu nền", ["pho:", "vetinh:", "osm:"].every((k) => bm.includes(k)), true);
  /* CARTO đóng dấu "API KEY REQUIRED" lên tile khi không có khoá — đúng thứ
     người dùng nhìn thấy khi thử bản trước. Không được quay lại. */
  eq("không dùng tile CARTO khi chưa có khoá", bm.includes("cartocdn.com"), false);
  eq("ghi nguồn dựng theo nền đang hiện",
    bm.includes("const attrHTML = () =>") && bm.includes("${attrHTML()}"), true);
  eq("ghi nguồn nói tên người vẽ tile", bm.includes("<b>MapTiler</b>") && bm.includes("openstreetmap.org"), true);
  /* Nền phố không được là kiểu tự vẽ biểu tượng quán (streets-v2): chúng chen
     lẫn và trùng với chấm quán của app. */
  eq("nền Map là kiểu ít biểu tượng", bm.includes('url: MT("basic-v2", "png"') && !bm.includes('MT("streets-v2"'), true);
  eq("ghim xem trước của quán chưa có nhãn là chấm",
    bm.includes('class="ex-pin dot"') && readFileSync("./app.css", "utf8").includes(".ex-pin.dot::before{"), true);
  eq("khung mở đầu chừa lề cho cột nút và có sàn độ phóng",
    bm.includes("const LE = { l: 20, r: 80, t: 140, b: 190 };") && bm.includes("Math.max(M.vp.scale * k, 0.7)"), true);
  /* Ảnh vệ tinh KHÔNG dùng @2x: ~24 ô JPEG 1024px là ~3MB cho một khung nhìn,
     trên 3G ở phố cổ đó là dữ liệu người dùng phải trả. */
  /* Ảnh vệ tinh MapTiler ở phố cổ là ảnh phân giải thấp phóng lên (@2x cũng mờ
     y hệt); ảnh Esri thấy rõ từng mái ngói. Người dùng chê "mờ tịt" — không quay
     lại MapTiler cho nền vệ tinh, và phải có lớp phủ tên đường. */
  eq("ảnh vệ tinh dùng Esri kèm lớp phủ tên đường",
    bm.includes("url: `${ESRI}/World_Imagery/MapServer/tile/{z}/{y}/{x}`")
    && bm.includes("phu: `${ESRI}/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}`")
    && !bm.includes('MT("hybrid"'), true);
  eq("ảnh vệ tinh không bị bộ lọc ngả nâu làm mềm",
    readFileSync("./app.css", "utf8").includes(".anh-ve-tinh .bm-tiles img{filter:none}"), true);
  eq("nhãn nút nền vừa nút tròn 44px",
    [...bm.matchAll(/nhan: "([^"]+)"/g)].every((m) => m[1].length <= 4), true);
  /* Chấm quán trên ảnh vệ tinh phải đảo màu, và lớp .anh-ve-tinh phải được
     gắn CẢ khi mở lại bản đồ ở nền đã chọn, không chỉ khi bấm đổi nền. */
  eq("chấm quán có luật riêng trên ảnh vệ tinh",
    readFileSync("./app.css", "utf8").includes(".anh-ve-tinh .bm-pin.dot::before{"), true);
  eq("lớp ảnh vệ tinh gắn cả lúc mở bản đồ",
    (bm.match(/classList\.toggle\("anh-ve-tinh"/g) || []).length >= 3, true);
  eq("ảnh vệ tinh vẫn ghi nguồn dữ liệu OpenStreetMap",
    bm.includes("Maxar, Earthstar Geographics; labels © Esri, HERE, Garmin; place data ©&nbsp;<b>OpenStreetMap</b> contributors, ODbL"), true);
  eq("có nút đổi nền và app nối vào", /data-act='bmTile'/.test(app) && /BigMap\.nextTile\(\)/.test(app), true);
  eq("service worker cache tile của cả ba nhà phát",
    // sw.js viết ba tên miền trong MỘT regex, nên bỏ dấu thoát ra trước khi so.
    ["api.maptiler.com", "server.arcgisonline.com", "tile.openstreetmap.org"]
      .every((h) => readFileSync("./sw.js", "utf8").replace(/\\/g, "").includes(h)), true);
  eq("quán chưa có nhãn vẽ thành chấm", /lvl === "unknown" && ctx\.sel !== p\.id/.test(bm), true);
  eq("chấm có luật CSS riêng", /\.bm-pin\.dot::before\{/.test(readFileSync("./app.css", "utf8")), true);
  eq("ghim quán có trần dựng", /const PIN_CAP = \d+;/.test(bm) && /ung\.slice\(0, PIN_CAP\)/.test(bm), true);
  eq("nhãn quán né cả hình ghim của quán khác", /hinhGhim\.some\(\(g\) => g\.el !== el/.test(bm), true);
  eq("ghim bị kéo về viền bản đồ xem trước né các nút nổi",
    /querySelectorAll\("\.ex-fabs, \.ex-openlabel"\)/.test(bm) && /s = neCam\(\{/.test(bm), true);

  const pj = JSON.parse(readFileSync("./data/places.json", "utf8")).places;
  eq("không còn quán giữ chỗ trên bản đồ",
    pj.filter((x) => /chưa đủ dữ liệu/i.test(x.name)).length, 0);

  const P = JSON.parse(readFileSync("./data/prices.json", "utf8")).zones;
  const Mz = JSON.parse(readFileSync("./data/maps.json", "utf8")).zones;
  const lech = Object.keys(P).filter((k) => Mz[k] &&
    (Math.abs(P[k].center[0] - Mz[k].center[0]) > 0.0005 || Math.abs(P[k].center[1] - Mz[k].center[1]) > 0.0005));
  eq("tâm vùng prices.json khớp maps.json", lech.join(","), "");
}

/* ── ảnh chọn từ máy (app.js) ────────────────────────────────

   Camera bị chặn là hoàn cảnh thật: lỡ bấm "Block", máy để bàn không có
   camera, trang mở qua http trong lớp. Đường chọn ảnh từ máy phải còn
   nguyên ba mảnh — nút, ô chọn tệp, và hàm xử lý — vì mất một mảnh thì
   nút vẫn hiện mà bấm không ra gì.

   Và hai đường (camera / tệp) phải dùng CÙNG một phép xám hoá. Lệch một
   hằng số là cùng một tấm thực đơn cho ra hai kết quả đọc khác nhau, tuỳ
   người dùng chụp hay chọn ảnh — thứ không ai nghĩ tới lúc đi tìm lỗi.  */
{
  const app = readFileSync("./app.js", "utf8");
  eq("có nút chọn ảnh", app.includes(`data-act="pickfile"`), true);
  eq("có ô chọn tệp", app.includes(`id="mFile" type="file"`), true);
  eq("có hàm xử lý tệp ảnh", /async function quetTepAnh\(/.test(app), true);
  eq("nghe sự kiện change ở cấp document",
    /addEventListener\("change"[\s\S]{0,200}mFile/.test(app), true);

  const loop = (ten) => {
    const m = new RegExp("function " + ten + "\\([\\s\\S]*?\\n\\}").exec(app)?.[0] || "";
    return (m.match(/0\.299 \* d\[i\][\s\S]*?128\)\);/) || [""])[0];
  };
  eq("camera và tệp dùng chung phép xám hoá",
    loop("grabFrame") !== "" && loop("grabFrame") === loop("veVaoKhung"), true);
}

/* ── chữ tối trên nền tối (app.css) ──────────────────────────

   Không phải phép thử giao diện — chỉ là một luật đọc được từ tệp CSS.
   Tấm phiếu là màn duy nhất có nền SẪM mà vẫn dùng `.btn.sec`, và mặc
   định của lớp ấy là màu mực của nền GIẤY. Nút vẫn bấm được nên thử tay
   không ai thấy; ảnh chụp màn hình cho hồ sơ dự thi mới lộ ra. */
{
  const css = readFileSync("./app.css", "utf8");
  const khoi = /#v-phieu\s+\.btn\.sec\{([^}]*)\}/.exec(css);
  eq("tấm phiếu có luật riêng cho nút phụ", !!khoi, true);
  eq("và luật ấy đặt lại màu chữ cho nền sẫm",
    /color:\s*var\(--diep\)/.test(khoi?.[1] || ""), true);

  /* Huy hiệu OFFLINE READY phải nằm DƯỚI hàng chế độ: đặt cùng một mốc
     `top` với .modes là nó đè lên viên "Dish" ở khổ 390px. */
  const top = (re) => Number(re.exec(css)?.[1] ?? -1);
  eq("huy hiệu offline không cùng dòng với hàng chế độ",
    top(/\.offline\{[^}]*top:calc\((\d+)px/) > top(/\.modes\{[^}]*top:calc\((\d+)px/), true);
}

console.log("\n── thucdon: dịch lớp A ─────────────────────");
{
  const TD = await import("./thucdon.js");
  const dichMon = TD.dichMon;
  const pho = dichMon("Phở bò", dishes);
  eq("món trong danh mục: lấy tên chuẩn", [pho.nguon, pho.en, pho.ko], ["tudien", "Beef pho", "소고기 쌀국수"]);
  eq("món trong danh mục: chưa duyệt", pho.chuaDuyet, true);
  const tom = dichMon("Tôm sú rang me", dishes);
  eq("ghép từ nguyên liệu + cách nấu", [tom.nguon, tom.en], ["ghep", "Sautéed tiger prawn & tamarind"]);
  ok("ghép có tiếng Hàn và Trung", tom.ko.includes("대하") && tom.zh.includes("炒"));
  eq("tôm sú gắn dị ứng Tôm", tom.biet, ["Shrimp"]);
  const bo = dichMon("Bơ tỏi tôm", dishes);
  ok("cụm 'bơ tỏi' là garlic butter, không phải bò", bo.en.includes("garlic butter") && !bo.en.includes("beef"));
  const la = dichMon("Cà tím xào tỏi", dishes);
  eq("chữ lạ (cà) → chưa dịch, không đoán", [la.nguon, la.en, la.chuaRo], ["chuadich", null, true]);
  eq("chưa dịch thì dị ứng là CHƯA RÕ (null), không phải []", la.biet, null);
  eq("bánh cuốn đậu phộng: 'cuốn' chưa có trong bảng → chưa dịch", dichMon("Bánh cuốn đậu phộng", dishes).nguon, "chuadich");
  eq("lẩu → hot pot", dichMon("Lẩu cá", dishes).en, "Hot pot with fish");
  eq("tên khớp đúng một món thì lấy món đó, không ghép", dichMon("Lẩu", dishes).nguon, "tudien");
  eq("ô trống → chưa dịch", dichMon("", dishes).nguon, "chuadich");
  eq("chỉ có cách nấu, không có nguyên liệu → chưa dịch", dichMon("Nướng", dishes).nguon, "chuadich");
}

console.log("\n── thucdon: kiểm kết quả model (lớp B) ─────");
{
  const TD = await import("./thucdon.js");
  const raw = "```json\n" + JSON.stringify({
    mon: [
      { vi: "Tôm sú rang me", en: "x", ko: "y", zh: "z", ja: "w", gia: 120000, donvi: "dia", diung: ["Shrimp", "Lạ"], cay: "mild" },
      { vi: "Món giá vô lý", gia: 5, donvi: "phan" },
      { vi: "Món đơn vị lạ", gia: 50000, donvi: "gam" },
      { vi: "Món thời giá", gia: null, donvi: "thoigia" },
      { vi: "x".repeat(500), en: "dài" },
      { vi: "", gia: 10000 },
    ],
    phuthu: [{ kind: "service", pct: 45 }, { kind: "vat", pct: 8 }, { kind: "khac", pct: 1 }],
    thay: "mờ góc dưới",
  }) + "\n```";
  const r = TD.docKetQuaThucDon(raw);
  eq("bỏ món không có tên", r.mon.length, 5);
  eq("giá vô lý → null", r.mon[1].gia, null);
  eq("đơn vị lạ → null", r.mon[2].donvi, null);
  eq("thời giá không được là đơn vị trả về", r.mon[3].donvi, null);
  eq("tên quá dài bị cắt", r.mon[4].vi.length, 80);
  eq("dị ứng lạ bị loại, còn lại giữ", r.mon[0].biet, ["Shrimp"]);
  eq("cay ngoài danh sách → null", TD.docKetQuaThucDon('{"mon":[{"vi":"a","cay":"cực"}]}').mon[0].cay, null);
  eq("phần trăm ngoài 0–30 → null", r.phuthu[0].pct, null);
  eq("loại phụ thu lạ bị bỏ", r.phuthu.map((p) => p.kind), ["service", "vat"]);
  eq("kết quả luôn đánh dấu là của model", r.mon.every((m) => m.nguon === "may"), true);
  let loi = null;
  try { TD.docKetQuaThucDon("không có gì"); } catch (e) { loi = e.message; }
  eq("không phải JSON thì báo lỗi", loi, "phản hồi không phải JSON");
  ok("lời nhắc gửi model có danh sách dị ứng", TD.loiNhacThucDon().includes("Shrimp"));
}

console.log("\n── goiymon ─────────────────────────────────");
{
  const GY = await import("./goiymon.js");
  const idTags = new Map(dishes.map((d) => [d.id, d.tags || []]));
  const idSpice = new Map(dishes.map((d) => [d.id, d.spice]));
  const chay = GY.goiY(dishes, { chay: true }, { toiDa: 50 });
  const tatCa = [...chay.antoan, ...chay.dacsan, ...chay.canNhac];
  eq("chay: mọi món gợi ý đều có thẻ chay hoặc bản chay",
    tatCa.every((x) => idTags.get(x.id).some((t) => ["Vegetarian", "Vegan", "Vegetarian option", "Veg version exists"].includes(t))), true);
  eq("chay: không món nào có thẻ thịt/cá/hải sản",
    tatCa.some((x) => idTags.get(x.id).some((t) => ["Pork", "Beef", "Chicken", "Shrimp", "Fish", "Shellfish", "Crab"].includes(t))), false);
  const khongDau = GY.goiY(dishes, { tranh: ["Peanuts"] }, { toiDa: 50 });
  eq("tránh đậu phộng: không món nào có Peanuts",
    [...khongDau.antoan, ...khongDau.dacsan, ...khongDau.canNhac].some((x) => idTags.get(x.id).includes("Peanuts")), false);
  const nhe = GY.goiY(dishes, { caytoida: "mild" }, { toiDa: 50 });
  eq("chịu cay nhẹ: không món cay vừa/nhiều",
    [...nhe.antoan, ...nhe.dacsan, ...nhe.canNhac].some((x) => ["medium", "hot"].includes(idSpice.get(x.id))), false);
  const canNhac = GY.goiY(dishes, {}, { toiDa: 50 }).canNhac;
  ok("nhóm cần nhắc có lý do lấy từ thẻ dữ liệu", canNhac.length > 0 && canNhac.every((x) => x.ly.length > 0));
  ok("không có trường điểm/giá trong gợi ý", ![...canNhac, ...GY.goiY(dishes, {}).antoan].some((x) => "score" in x || "rating" in x || "gia" in x));
  ok("mặc định mỗi nhóm tối đa 3 món", GY.goiY(dishes).antoan.length <= 3);
}

console.log("\n── phantichbua ─────────────────────────────");
{
  const PT = await import("./phantichbua.js");
  const bang = { n: "Quán", d: "2026-11-03", f: 10, i: [
    { ten: "Phở bò", g: 60000, u: "bat" },
    { ten: "Cá song", g: 100000, u: "lang" },
    { ten: "Hỏi giá", g: 0, u: "thoigia" },
  ] };
  const t = PT.tongBua(bang, [{ idx: 0, sl: 2 }, { idx: 1, sl: 1500 }, { idx: 2, sl: 1 }]);
  eq("tổng dòng chắc chắn: 2 bát + 1.500g cá song", t.tamTinh, 120000 + 1500000);
  eq("món thời giá không vào tổng, nằm trong conHoi", t.conHoi.map((x) => x.lyDo), ["thoigia"]);
  eq("có dòng phải hỏi → tongThieu", t.tongThieu, true);
  eq("phí phục vụ 10% trên phần đã tính", t.phi, Math.round(t.tamTinh * 0.1));
  eq("không có dòng hỏi → tongThieu false", PT.tongBua({ i: [{ ten: "a", g: 50000, u: "phan" }] }, [{ idx: 0, sl: 1 }]).tongThieu, false);
  eq("đơn vị lạ được coi như phải hỏi", PT.tongBua({ i: [{ ten: "a", g: 1, u: "lạ" }] }, [{ idx: 0, sl: 1 }]).conHoi.length, 1);

  eq("dưới 3 món thì không so", PT.soSanhTrongThucDon([{ ten: "A", gia: 40000, donvi: "phan" }, { ten: "B", gia: 50000, donvi: "phan" }]).duDuLieu, false);
  const ba = PT.soSanhTrongThucDon([
    { ten: "A", gia: 40000, donvi: "phan" },
    { ten: "B", gia: 50000, donvi: "phan" },
    { ten: "C", gia: 100000, donvi: "phan" },
    { ten: "D", gia: 200000, donvi: "lang" },
  ]);
  eq("trung vị trên món theo phần", ba.trungVi, 50000);
  eq("món theo cân bị loại khỏi phép so", ba.soMon, 3);
  eq("nhãn trung tính", ba.ketQua.map((x) => x.nhan), ["below the menu's median", "near the menu's median", "above the menu's median"]);
  ok("không chữ nào kết tội người bán", !/chặt|overcharg|rip|scam|cheat/i.test(ba.ketQua.map((x) => x.nhan).join(" ")));

  eq("giá sau VAT 8% chưa gồm", PT.giaSauPhuThu(100000, [{ kind: "vat", pct: 8 }]).tong, 108000);
  const chuaRo = PT.giaSauPhuThu(100000, [{ kind: "service", pct: null }]);
  eq("phí phục vụ không rõ → tổng là null", [chuaRo.tong, chuaRo.chuaRo], [null, true]);

  const can = PT.canhBaoThucDon(["Cá song 100.000/100g", "Phở bò 60.000", "Giá chưa bao gồm VAT 8%"]);
  ok("cảnh báo đơn vị theo cân được nêu", can.bay.length >= 1);
  ok("cảnh báo VAT được nêu", can.phuthu.some((s) => s.kind === "vat"));
}

console.log("\n── dịch có nguồn (tên món có nguồn, ko/zh/ja) ───");
{
  const TD = await import("./thucdon.js");
  const BG = await import("./biengia.js");
  const { nguonCua } = await import("./dichnguon.js");

  const goiCuon = TD.dichMon("Gỏi cuốn", dishes);
  eq("gỏi cuốn có tiếng Trung và Nhật từ nguồn", [goiCuon.xacMinh.zh, goiCuon.xacMinh.ja], [true, true]);
  eq("gỏi cuốn: tiếng Nhật là 生春巻き", goiCuon.ja, "生春巻き");
  const pho = TD.dichMon("Phở bò", dishes);
  eq("phở bò: không có nguồn tiếng Trung → chưa xác minh", pho.xacMinh.zh, false);
  eq("phở bò: tiếng Trung lấy bảng MON, nhưng vẫn chưa xác minh", pho.zh, "牛肉河粉");
  eq("cụm mờ 'mot-phan' không được tính là đã xác minh", nguonCua("bun-cha", "ko").m, "mot-phan");
  const ghep = TD.dichMon("Tôm sú rang me", dishes);
  eq("món ghép: mọi ngôn ngữ chưa xác minh", ghep.xacMinh, { ko: false, zh: false, ja: false });
  eq("tên món ngoài bảng vẫn hiện đúng tiếng người chọn", BG.tenMon({ ten: "Chè", ko: "쩨", en: "Sweet soup" }, "ko").chinh, "쩨");
  eq("thiếu bản ngữ thì rơi về tiếng Anh", BG.tenMon({ ten: "Chè", en: "Sweet soup" }, "ko").chinh, "Sweet soup");
}

console.log("\n── hints & freshness ───────────────────────");
{
  const { hintFor, HINTS } = await import("./hints.js");
  const { ageMonths, freshness } = await import("./freshness.js");
  eq("món không có gợi ý trả null", hintFor("pho-bo"), null);
  ok("mọi gợi ý đều có tiếng Việt", Object.values(HINTS).every((h) => h.vi));
  ok("không gợi ý nào ghi số tiền", Object.values(HINTS).every((h) => !/\d{3}|₫|vnd|đồng/i.test(h.vi + h.en)));
  ok("gợi ý cho trà đá có nguồn", !!hintFor("tra-da").source);
  eq("ngôn ngữ lạ rơi về tiếng Anh", hintFor("tra-da", "ko").text, HINTS["tra-da"].en);

  const now = new Date(2026, 10, 3); // tháng 11/2026
  eq("tháng hiện tại là 0 tháng", ageMonths("2026-11", now), 0);
  eq("2026-09 cách 2 tháng", ageMonths("2026-09", now), 2);
  eq("sai định dạng trả null", ageMonths("09/2026", now), null);
  eq("dữ liệu 2 tháng là mới", freshness("2026-09", now), "fresh");
  eq("dữ liệu 13 tháng là cũ", freshness("2025-10", now), "stale");
  eq("không đọc được tuổi thì không gắn nhãn", freshness("", now), null);
}

/* ── Deal Recorder · Local Compass · Culture Lens · quán do cộng đồng thêm ── */
console.log("\n── ghikeo.js · bandia.js · ungxu.js · diadiemmoi.js ──");
{
  const GK = await import("./ghikeo.js");
  const BD = await import("./bandia.js");
  const UX = await import("./ungxu.js");
  const DD = await import("./diadiemmoi.js");
  const vnd1 = (s) => GK.timSoTien(s).map((x) => x.vnd);

  /* đọc số tiền nói miệng */
  eq("một trăm nghìn chẵn", vnd1("một trăm nghìn chẵn"), [100000]);
  eq("hai lít = 200 nghìn", vnd1("hai lít"), [200000]);
  eq("hai lít rưỡi", vnd1("hai lít rưỡi"), [250000]);
  eq("hai triệu rưỡi", vnd1("hai triệu rưỡi"), [2500000]);
  eq("một triệu hai", vnd1("một triệu hai"), [1200000]);
  eq("một trăm hai mươi ngàn", vnd1("một trăm hai mươi ngàn"), [120000]);
  eq("tám mươi lăm nghìn", vnd1("tám mươi lăm nghìn"), [85000]);
  eq("hai trăm nghìn năm chục", vnd1("hai trăm nghìn năm chục"), [250000]);
  eq("một củ = một triệu", vnd1("một củ"), [1000000]);
  eq("100k", vnd1("100k"), [100000]);
  eq("100.000đ", vnd1("100.000đ"), [100000]);
  eq("1,5 triệu", vnd1("1,5 triệu"), [1500000]);
  eq("giờ 14:32 không bị đọc là tiền", vnd1("lúc 14:32 nhé"), []);
  eq("câu không có số tiền", vnd1("không biết"), []);
  ok("trăm rưỡi là ĐOÁN đơn vị", GK.timSoTien("trăm rưỡi nha")[0].doDoan === true);
  eq("trăm rưỡi = 150 nghìn", vnd1("trăm rưỡi nha"), [150000]);
  ok("có từ cỡ thì không phải đoán", GK.timSoTien("hai trăm nghìn")[0].doDoan === false);
  eq("'hai người ba trăm nghìn' chỉ ra số tiền", vnd1("đi hai người ba trăm nghìn"), [300000]);
  eq("một số duy nhất thì được chọn hộ", GK.docLoiNoi("trăm rưỡi nha").chon, 0);
  eq("hai số thì KHÔNG chọn hộ", GK.docLoiNoi("ba trăm nghìn đi, hoặc hai trăm nghìn").chon, null);
  ok("số đoán đơn vị mang cảnh báo", GK.docLoiNoi("hai chục").canhBao.includes(GK.CHU_KY.DOAN_DON_VI));

  /* thẻ */
  const luc = Date.UTC(2026, 7, 7, 7, 32); // 14:32 giờ VN, 07/08
  const the = GK.dungThe({ loiNoi: "trăm rưỡi", vnd: 150000, noi: "Hoàn Kiếm", luc });
  eq("giờ Việt Nam UTC+7", [the.gio, the.ngay], ["14:32", "07/08"]);
  eq("dòng thẻ", GK.dongThe(the).dong, `${GK.fmtDong(150000)} · Hoàn Kiếm · 14:32 · 07/08`);
  ok("thẻ không phải hợp đồng", the.khongPhaiHopDong === true);
  ok("thẻ là declared, không vào dải giá", the.nguon === NGUON.DECLARED && the.vaoDai === false && !GK.duocVaoDai(the));
  eq("số tiền 0 không dựng được thẻ", GK.dungThe({ vnd: 0, luc }), null);
  ok("chưa ai đọc thì chưa hai bên đã đọc", !GK.haiBenDaDoc(the));
  ok("hai bên đọc xong mới tính", GK.haiBenDaDoc(GK.danhDauDoc(GK.danhDauDoc(the, "seller"), "guest")));
  ok("đánh dấu không đổi thẻ gốc", the.daDoc.seller === false);
  ok("thẻ không mang âm thanh", !("audio" in the) && !("blob" in the));

  /* Local Compass */
  eq("giờ mở 06:30", BD.docGio("Mo-Su 06:30-22:30").mo, 6.5);
  eq("giờ lạ → null", BD.docGio("sunrise-sunset"), null);
  const moc = [{ n: "Chùa Cầu", at: [15.877117, 108.326023] }];
  const gan = { id: "a", name: "Riverside Restaurant", kind: "restaurant", at: [15.8772, 108.3261], hours: "Mo-Su 11:00-23:00" };
  const xa = { id: "b", name: "Bún mắm bà Tư", kind: "street", at: [15.9, 108.35], hours: "Mo-Su 05:30-10:00" };
  const dg1 = BD.danhGia(gan, moc), dg2 = BD.danhGia(xa, moc);
  eq("quán sát điểm khách nghiêng về khách", dg1.nhan, "visitor");
  eq("quán sáng sớm xa mốc nghiêng địa phương", dg2.nhan, "local");
  ok("mỗi tín hiệu có lý do cả hai thứ tiếng", [...dg1.tinHieu, ...dg2.tinHieu].every((t) => t.vi && t.en));
  eq("chỉ tên và toạ độ → không nhãn", BD.danhGia({ id: "c", at: [15.9, 108.35] }, []).nhan, null);
  const xepKq = BD.xep([gan, xa, { id: "c", at: [15.9, 108.35] }], moc);
  eq("quán thiếu tín hiệu không lẫn vào thứ tự", [xepKq.xep.length, xepKq.thieu], [2, 1]);
  eq("quán địa phương xếp trước", xepKq.xep[0].quan.id, "b");
  ok("Local Compass không đọc giá", !/prices|paid|vnd|gia/i.test(JSON.stringify(dg1.tinHieu.map((t) => t.id))));

  /* Culture Lens */
  const ungxu = JSON.parse(readFileSync("./data/ungxu.json", "utf8"));
  const maps = JSON.parse(readFileSync("./data/maps.json", "utf8")).zones;
  const moc2 = Object.values(maps).flatMap((z) => z.landmarks);
  ok("chùa có cảnh báo", UX.canhBao({ t: "temple" }, ungxu)?.ghiChu.length > 0);
  eq("loại chưa có nội dung → null", UX.canhBao({ t: "lake" }, ungxu), null);
  eq("loại không biết → null", UX.canhBao({ t: "zzz" }, ungxu), null);
  ok("mọi mục ứng xử có src", Object.values(ungxu.loai).every((m) => m.src && m.src.length > 5));
  ok("mọi ghi chú có hai thứ tiếng", Object.values(ungxu.loai).every((m) => m.ghiChu.every((g) => g.en && g.vi)));
  ok("không ghi chú nào nói số tiền", Object.values(ungxu.loai).every((m) => m.ghiChu.every((g) => !/\d{2,}\s?(k|₫|vnd|đồng)|\d+\.\d{3}/i.test(g.en + g.vi))));
  ok("mọi loại trong ungxu.json có trong maps.json hoặc là loại gộp",
    Object.keys(ungxu.loai).every((k) => moc2.some((l) => UX.loaiUngXu(l.t, ungxu) === k)));
  const dp = UX.doPhu(moc2, ungxu);
  ok("độ phủ đếm được và nhỏ hơn tổng", dp.co > 0 && dp.co < dp.tong);
  console.log(`   ↳ Culture Lens phủ ${dp.co}/${dp.tong} mốc · ${UX.chuaSoat(ungxu)} loại còn verify:true`);

  /* quán do cộng đồng thêm */
  const vung = { "hoian-oldtown": { bbox: maps["hoian-oldtown"].bbox } };
  const quans = eateries.filter((e) => e.zone === "hoian-oldtown");
  const goc = quans[0];
  const nhap = { name: "Quán Mới Tinh Không Trùng", kind: "cafe", at: [15.8773, 108.3262], zone: "hoian-oldtown" };
  ok("nháp hợp lệ qua kiểm", DD.kiemTra(nhap, { vung, quans: [] }).ok);
  ok("tên 1 ký tự bị chặn", DD.kiemTra({ ...nhap, name: "A" }, { vung }).loi.includes(DD.LOI.TEN));
  ok("loại lạ bị chặn", DD.kiemTra({ ...nhap, kind: "hotel" }, { vung }).loi.includes(DD.LOI.LOAI));
  ok("toạ độ NaN bị chặn", DD.kiemTra({ ...nhap, at: [NaN, 1] }, { vung }).loi.includes(DD.LOI.TOA_DO));
  ok("ngoài khung vùng bị chặn", DD.kiemTra({ ...nhap, at: [10, 100] }, { vung }).loi.includes(DD.LOI.NGOAI_VUNG));
  ok("vùng lạ bị chặn", DD.kiemTra({ ...nhap, zone: "mars" }, { vung }).loi.includes(DD.LOI.VUNG));
  const trung = DD.kiemTra({ ...nhap, name: goc.name, at: [goc.at[0] + 0.0001, goc.at[1]] }, { vung: { "hoian-oldtown": { bbox: [[goc.at[0] + 1, goc.at[1] - 1], [goc.at[0] - 1, goc.at[1] + 1]] } }, quans });
  ok("cùng tên, sát quán có sẵn → trùng", trung.loi.includes(DD.LOI.TRUNG) && trung.trung.quan.id === goc.id);
  ok("cùng tên nhưng xa 200 m thì không trùng",
    !DD.timTrung(goc.name, [goc.at[0] + 0.002, goc.at[1]], quans));
  const q = DD.dungQuan(nhap, { luc: 123 });
  ok("quán mới không nhãn giá", q.fair === null && q.nguon === "user");
  eq("điểm đóng góp rỗng", DD.diemDongGop({}).tong, 0);
  eq("điểm: 2 bài, 1 ảnh, 1 giá, 1 quán = 2+1+1+3", DD.diemDongGop({ post: 2, photo: 1, price: 1, place: 1 }).tong, 7);
  eq("lượt quét không cộng điểm", DD.diemDongGop({ scan: 999 }).tong, 0);
  eq("số âm không trừ điểm", DD.diemDongGop({ post: -5 }).tong, 0);
  eq("gom từ bài", DD.tuBai([{ paid_vnd: 50000, photo_path: "x" }, {}], [{ status: "hidden" }, {}]),
    { post: 2, photo: 1, price: 1, place: 1 });
}

console.log("\n── khách nước ngoài: giới thiệu món, đánh giá giá, bản dịch ───");
{
  const GT = await import("./gioithieu.js");
  const PT = await import("./phantichbua.js");
  const { DICH_KHACH } = await import("./i18n-khach.js");
  const { DICH_WEB } = await import("./i18n-web.js");
  const { setLang, t: tr, coBanDich } = await import("./i18n.js");

  const gt = GT.gioiThieuMon("cao-lau", dishes);
  eq("giới thiệu: có tên Việt và Anh", [gt.vi, gt.en], ["Cao lầu", "Cao lau noodles"]);
  eq("giới thiệu: câu gọi món và cách đọc lấy từ dữ liệu", gt.cachGoi, { vi: "Cho tôi cao lầu", ph: "chaw toy kow-loh" });
  ok("giới thiệu: có mô tả tiếng Anh", gt.mota.length > 20);
  eq("món ngoài danh mục: không có giới thiệu (không bịa)", GT.gioiThieuMon("khong-co", dishes), null);
  eq("id rỗng: không có giới thiệu", GT.gioiThieuMon("", dishes), null);
  const khongChuyen = dishes.filter((d) => !d.story?.en);
  eq("món chưa có câu chuyện thì để trống, không viết thêm",
    khongChuyen.length > 0 && khongChuyen.every((d) => GT.gioiThieuMon(d.id, dishes).chuyen.en === ""), true);

  const prices = JSON.parse(readFileSync("./data/prices.json", "utf8"));
  const seed = PT.danhGiaGia("cao-lau", 70000, "hoian-oldtown", prices);
  eq("dải hạt giống (kể cả sourced) chỉ là ước lượng, không phán quyết", [seed.nhan, seed.uocLuong], ["Estimate only", true]);
  eq("không có dữ liệu khu thì nói là chưa có", PT.danhGiaGia("cao-lau", 70000, "khong-co", prices).nhan, "No local data yet");
  const fake = { zones: { z: { items: { m: { p25: 1, p50: 2, p75: 3, p95: 4, n: 50, surveyedAt: "2026-11-01" } } } } };
  eq("khảo sát thật mới được phán quyết", PT.danhGiaGia("m", 2, "z", fake).uocLuong, false);

  for (const khoa of ["Price check", "Estimate only", "Within the usual range", "Above 75% of places nearby",
                      "Too few readings", "No local data yet", "Description", "The story", "How to order it",
                      "Spice", "Notes", "Your order", "About this dish", "Hot", "Priced by weight",
                      "Prices may exclude VAT — the total can be higher."]) {
    if (!DICH_KHACH.vi[khoa]) { ok("khoá khách có bản vi: " + khoa, false); continue; }
  }
  const thieuKhach = [];
  for (const lang of ["vi", "ko", "zh", "ja", "ru", "fr", "th", "ms", "de"]) {
    for (const khoa of Object.keys(DICH_KHACH.vi)) if (!DICH_KHACH[lang]?.[khoa]) thieuKhach.push(lang + ":" + khoa);
  }
  ok("bảng khách: mọi khoá có đủ 9 ngôn ngữ", thieuKhach.length === 0, thieuKhach.slice(0, 4).join(" | "));

  /* Mọi chuỗi trang khách và khung web phải đi qua T() và có bản dịch ở đủ 10 ngôn ngữ.
     Lấy khoá thẳng từ mã nguồn để chuỗi mới thêm vào mà quên dịch thì bộ thử đỏ ngay. */
  /* Mọi trang web đều phải đi qua T()/dichTrang(): chuỗi gọi qua T()/tf()
     trong mã, và chữ tĩnh trong HTML (nội dung thẻ, placeholder, aria-label). */
  const TRANG_WEB = ["thuc-don.html", "web.js", "chat.js", "login.html", "signup.html",
    "community.html", "journal.html", "helpers.html", "index.html", "map.html", "place.html", "scan.html"];
  const nguon = [];
  for (const f of TRANG_WEB) {
    for (const m of readFileSync("./web/" + f, "utf8").matchAll(/\b(?:T|tf)\("([^"]*)"/g)) {
      nguon.push(JSON.parse('"' + m[1] + '"'));
    }
  }
  const dataI = [...readFileSync("./web/thuc-don.html", "utf8").matchAll(/data-i[^>]*>([^<]+)</g)].map((m) => m[1].trim());
  for (const f of TRANG_WEB.filter((x) => x.endsWith(".html") && x !== "thuc-don.html")) {
    const body = readFileSync("./web/" + f, "utf8").replace(/<script[\s\S]*?<\/script>/g, "").replace(/<title>[\s\S]*?<\/title>/g, "");
    for (const m of body.matchAll(/>([^<>]+)</g)) {
      const s = m[1].replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
      if (/[A-Za-z]{2}/.test(s) && !/[{}$]/.test(s)) dataI.push(s);
    }
    for (const m of body.matchAll(/(?:placeholder|aria-label)="([^"]*)"/g)) {
      const s = m[1].replace(/\s+/g, " ").trim();
      if (/[A-Za-z]{2}/.test(s)) dataI.push(s);
    }
  }
  const khoaTrang = [...new Set([...nguon, ...dataI])].filter((k) => k && !k.includes("$" + "{") && !/[=\n]|\{ /.test(k));
  const khongDich = [];
  for (const l of ["vi", "ko", "zh", "ja", "ru", "fr", "th", "ms", "de"]) {
    setLang(l);
    for (const k of khoaTrang) if (!coBanDich(l, k)) khongDich.push(l + ":" + k.slice(0, 40));
  }
  setLang("en");
  ok("trang khách + khung web: mọi chuỗi (" + khoaTrang.length + ") có bản dịch ở đủ 9 ngôn ngữ", khongDich.length === 0, khongDich.slice(0, 5).join(" | "));
  /* Giao diện chính: mọi chuỗi T("…") trong app.js và các module giao diện phải
     có bản dịch ở đủ 9 ngôn ngữ. Thêm chuỗi mới mà quên dịch thì bộ thử đỏ ngay. */
  const khoaApp = new Set();
  for (const f of ["app.js", "community.js", "welcome.js", "links.js", "trolychat.js", "anhmapui.js", "chuyendiui.js", "kehoach-chat.js", "stories.js", "reels.js", "cong-dong-fb.js", "canhbao.js", "sukien.js"]) {
    for (const m of readFileSync("./" + f, "utf8").matchAll(/\bT\("((?:[^"\\]|\\.)*)"/g)) khoaApp.add(JSON.parse('"' + m[1] + '"'));
  }
  const thieuApp = [];
  for (const l of ["vi", "ko", "zh", "ja", "ru", "fr", "th", "ms", "de"]) {
    setLang(l);
    for (const k of khoaApp) if (!coBanDich(l, k)) thieuApp.push(l + ":" + k.slice(0, 40));
  }
  setLang("en");
  ok("giao diện chính: mọi chuỗi T() (" + khoaApp.size + ") có bản dịch ở đủ 9 ngôn ngữ", thieuApp.length === 0, thieuApp.slice(0, 5).join(" | "));
  ok("không còn chuỗi QR trong bản dịch khung web", !Object.values(DICH_WEB).some((b) => Object.keys(b).some((k) => /QR price|seller/.test(k))));
  ok("trang thực đơn không còn gọi bảng QR", !readFileSync("./web/thuc-don.html", "utf8").includes("tao-bang-gia"));
}

console.log("\n── kiemduyet: luật + kết quả AI ──────────");
{
  eq("bài kể chuyện bình thường qua luật", luatBaiDang({ body: "Pho bo 50k, broth was great, a bit crowded." }), []);
  ok("đường dẫn bị chặn", luatBaiDang({ body: "best food see www.quananngon.com" }).includes("lien-he"));
  ok("số điện thoại bị chặn", luatBaiDang({ body: "call 0912 345 678 to book" }).includes("lien-he"));
  ok("tài khoản @ bị chặn", luatBaiDang({ body: "follow @quanngon_hn" }).includes("lien-he"));
  ok("lời mời đặt bàn là quảng cáo", luatBaiDang({ body: "Book a table now, 20% off" }).includes("quang-cao"));
  eq("không có chữ thì không có gì để bắt", luatBaiDang({ body: null }), []);
  eq("giá tiền không bị nhầm là số điện thoại", luatBaiDang({ body: "paid 500000 total" }), []);

  eq("đọc JSON bọc trong ```", docKetQuaKiemDuyet('```json\n{"verdict":"cho","reasons":["nghi-gia"]}\n```'),
    { verdict: "cho", reasons: ["nghi-gia"] });
  eq("lý do ngoài danh sách bị bỏ", docKetQuaKiemDuyet('{"verdict":"chan","reasons":["hack","quang-cao"]}').reasons, ["quang-cao"]);
  eq("phán quyết xấu không có lý do hợp lệ thì thành ok", docKetQuaKiemDuyet('{"verdict":"chan","reasons":["bịa"]}').verdict, "ok");
  let nem = false; try { docKetQuaKiemDuyet('{"verdict":"delete-all"}'); } catch { nem = true; }
  ok("phán quyết lạ bị từ chối", nem);
  nem = false; try { docKetQuaKiemDuyet("sorry I cannot"); } catch { nem = true; }
  ok("không phải JSON thì ném lỗi", nem);

  eq("luật chặn thì AI nói ok cũng vẫn chặn", quyetDinh(["lien-he"], { verdict: "ok", reasons: [] }).status, "chan");
  eq("AI chỉ nâng mức", quyetDinh([], { verdict: "cho", reasons: ["nghi-gia"] }).status, "cho");
  eq("AI hỏng thì bài qua luật vẫn đi", quyetDinh([], null).status, "ok");
  ok("lý do không trùng lặp", quyetDinh(["quang-cao"], { verdict: "chan", reasons: ["quang-cao"] }).reasons.length === 1);
  ok("mọi lý do đều có câu nói với người dùng", Object.values(LY_DO).every((m) => m && m.length > 10));
  ok("lời nhắc coi chữ người dùng là dữ liệu", /UNTRUSTED DATA/.test(loiNhacKiemDuyet()));
}

console.log("\n── quanGanToaDo: quán quanh nơi chụp ảnh ──");
{
  const ds = [
    { id: "a", at: [21.0285, 105.8542] },
    { id: "b", at: [21.0290, 105.8542] },
    { id: "xa", at: [21.0500, 105.8542] },
    { id: "thieu" },
  ];
  eq("gần nhất trước, quán xa bị loại", quanGanToaDo(ds, [21.0286, 105.8542]).map((x) => x.place.id), ["a", "b"]);
  eq("thiếu toạ độ gốc thì rỗng", quanGanToaDo(ds, null), []);
  eq("toạ độ gốc hỏng thì rỗng", quanGanToaDo(ds, [NaN, 105]), []);
  eq("quán không có at bị bỏ qua", quanGanToaDo(ds, [21.0285, 105.8542], { radius: 1e6 }).some((x) => x.place.id === "thieu"), false);
  eq("giới hạn số quán", quanGanToaDo(ds, [21.0285, 105.8542], { radius: 1e6, limit: 1 }).length, 1);
}

console.log("\n── bản đồ ảnh: loại địa điểm, làm tròn, ghim, gom cụm ──");
{
  eq("mười loại địa điểm", CATEGORY_IDS.length, 10);
  ok("mã loại không trùng", new Set(CATEGORY_IDS).size === 10);
  eq("nhãn theo mã", categoryLabel("viewpoint"), "Viewpoints");
  eq("mã lạ không có nhãn", categoryLabel("nope"), "");
  ok("mọi nhãn là chữ không rỗng", CATEGORIES.every((c) => c[1].length > 2));

  const r = lamTronToaDo([21.02851234, 105.85421234]);
  ok("làm tròn ra toạ độ hợp lệ", Array.isArray(r) && r.length === 2 && r.every(Number.isFinite));
  ok("làm tròn dời tối đa nửa ô (~17 m)", Math.abs(r[0] - 21.02851234) <= 0.00016 && Math.abs(r[1] - 105.85421234) <= 0.00016);
  eq("hai điểm cùng ô ra cùng toạ độ", lamTronToaDo([21.02851, 105.85421]), lamTronToaDo([21.02856, 105.85424]));
  eq("toạ độ hỏng thì null", lamTronToaDo([NaN, 105]), null);
  eq("vĩ độ vượt biên thì null", lamTronToaDo([91, 105]), null);
  eq("thiếu một chiều thì null", lamTronToaDo([21]), null);
  eq("không phải mảng thì null", lamTronToaDo(null), null);

  const places = [{ id: "q1", at: [21.03, 105.85] }, { id: "q2" }];
  const posts = [
    { id: 1, placeId: "q1", photoPath: "u/a.jpg" },
    { id: 2, placeId: "q1", photoPath: "u/b.jpg", lat: 21.05, lng: 105.9 },
    { id: 3, placeId: "q2", photoPath: "u/c.jpg" },
    { id: 4, placeId: "q1" },
    { id: 5, placeId: "", photoPath: "u/d.jpg", lat: 21.1, lng: 105.8 },
    { id: 6, placeId: "q1", photoPath: "u/e.jpg", lat: 999, lng: 105 },
  ];
  const pins = diemAnh(posts, places);
  eq("ghim: bỏ bài không ảnh và bài không có chỗ đặt", pins.map((p) => p.id), [1, 2, 5, 6]);
  eq("bài không toạ độ riêng dùng toạ độ quán", pins[0].at, [21.03, 105.85]);
  eq("bài có toạ độ riêng dùng toạ độ đó", pins[1].at, [21.05, 105.9]);
  eq("đánh dấu toạ độ riêng", pins.map((p) => p.exact), [false, true, true, false]);
  eq("toạ độ riêng hỏng thì rơi về quán", pins[3].at, [21.03, 105.85]);
  eq("danh sách rỗng", diemAnh(null, places), []);

  ok("không gom từ mức 18", cellDeg(18) === 0 && cellDeg(20) === 0);
  ok("mức phóng thấp gom ô rộng hơn", cellDeg(10) > cellDeg(14));
  const A = (id, la, lo, t) => ({ id, at: [la, lo], post: { createdAt: t } });
  const dots = [A(1, 21.0301, 105.8501, "2026-01-01T00:00:00Z"), A(2, 21.0302, 105.8502, "2026-03-01T00:00:00Z"), A(3, 21.5, 105.9, "2026-02-01T00:00:00Z")];
  eq("cell 0: mỗi ghim một cụm", gomCum(dots, 0).length, 3);
  const c1 = gomCum(dots, 0.01);
  eq("hai ghim sát nhau gom thành một cụm", c1.map((c) => c.n).sort(), [1, 2]);
  const big = c1.find((c) => c.n === 2);
  eq("cụm lấy ảnh bài mới nhất", big.lead.id, 2);
  ok("tâm cụm nằm giữa hai ghim", Math.abs(big.at[0] - 21.03015) < 1e-9);
  eq("rỗng thì rỗng", gomCum([], 0.01), []);
  eq("tổng số ghim được bảo toàn", c1.reduce((s, c) => s + c.n, 0), 3);
  const same = gomCum([A(7, 21.03, 105.85, "2026-01-01T00:00:00Z"), A(8, 21.03, 105.85, "2026-02-01T00:00:00Z")], 0);
  eq("cell 0 vẫn gom ghim trùng toạ độ", same.map((c) => c.n), [2]);

  ok("bài điểm chụp hợp lệ khi có toạ độ và loại", validate({ lat: 21.1, lng: 105.8, category: "viewpoint", body: "x" }).ok);
  ok("điểm chụp thiếu loại vẫn đăng được (loại là tuỳ chọn)", validate({ lat: 21.1, lng: 105.8, body: "x" }).ok);
  ok("loại lạ bị từ chối", validate({ placeId: "q", category: "nope", body: "x" }).errors.includes("Pick a category from the list"));
  ok("bài có quán, loại hợp lệ vẫn qua", validate({ placeId: "q", category: "street-food", body: "x" }).ok);
}

console.log("\n── bản đồ ảnh: lớp quán và mốc, hai quần đảo ──");
{
  eq("quán đường phố → street-food", loaiDiaDiem({ tier: "street" }), "street-food");
  eq("nhà hàng → restaurant-cafe", loaiDiaDiem({ tier: "restaurant" }), "restaurant-cafe");
  eq("quán cà phê → restaurant-cafe", loaiDiaDiem({ tier: "cafe" }), "restaurant-cafe");
  eq("chợ → local-market", loaiDiaDiem({ t: "market" }), "local-market");
  eq("chùa → cultural-experience", loaiDiaDiem({ t: "temple" }), "cultural-experience");
  eq("bảo tàng → historical-site", loaiDiaDiem({ t: "museum" }), "historical-site");
  eq("hồ → viewpoint", loaiDiaDiem({ t: "lake" }), "viewpoint");
  eq("loại mốc lạ → tourist-attraction", loaiDiaDiem({ t: "zzz" }), "tourist-attraction");
  eq("không biết gì → tourist-attraction", loaiDiaDiem(null), "tourist-attraction");
  ok("mọi nhóm được gán đều là nhóm hợp lệ", ["street", "restaurant", "cafe"].every((t) => CATEGORY_IDS.includes(loaiDiaDiem({ tier: t })))
    && ["temple", "church", "craft", "heritage", "museum", "gate", "hall", "house", "well", "market", "nature", "lake", "beach", "pier", "island", "bridge", "sight", "civic"]
      .every((t) => CATEGORY_IDS.includes(loaiDiaDiem({ t }))));
  ok("mỗi nhóm có một màu", CATEGORY_IDS.every((id) => /^#[0-9A-F]{6}$/i.test(CATEGORY_COLOR[id])));
  ok("mười màu khác nhau", new Set(Object.values(CATEGORY_COLOR)).size === 10);

  const places = [{ id: "a", name: "A", tier: "street", at: [21, 105.8] }, { id: "b", name: "B", tier: "cafe" }, { id: "c", name: "C", tier: "cafe", at: [99, 1] }];
  const maps = { z1: { landmarks: [
    { n: "Chùa", t: "temple", at: [21.1, 105.9], osm: "way/1" },
    { n: "Hướng đi X", t: "bridge", at: [21.1, 105.9], an: true },
    { n: "Không toạ độ", t: "sight" },
  ] } };
  const d = diemDiaDiem(places, maps);
  eq("chấm: bỏ quán thiếu hoặc sai toạ độ, bỏ ghi chú chỉ đường", d.map((x) => x.id), ["a", "sight:z1:way/1"]);
  eq("quán và mốc phân loại đúng", d.map((x) => x.cat), ["street-food", "cultural-experience"]);
  eq("kind phân biệt quán và mốc", d.map((x) => x.kind), ["place", "sight"]);
  eq("rỗng thì rỗng", diemDiaDiem(), []);

  eq("đúng hai quần đảo", QUAN_DAO.map((q) => q.id), ["hoang-sa", "truong-sa"]);
  ok("Hoàng Sa ở Biển Đông ngoài khơi miền Trung", QUAN_DAO[0].at[0] > 15 && QUAN_DAO[0].at[0] < 18 && QUAN_DAO[0].at[1] > 110 && QUAN_DAO[0].at[1] < 113);
  ok("Trường Sa ở phía nam Hoàng Sa", QUAN_DAO[1].at[0] < QUAN_DAO[0].at[0] && QUAN_DAO[1].at[1] > 111 && QUAN_DAO[1].at[1] < 118);
  ok("toạ độ hai quần đảo hợp lệ", QUAN_DAO.every((q) => lamTronToaDo(q.at) !== null));
  const hop = (q, [s, w, n, e]) => q.dao.every((d) => d.at[0] >= s && d.at[0] <= n && d.at[1] >= w && d.at[1] <= e);
  ok("mỗi quần đảo có đảo thật", QUAN_DAO.every((q) => q.dao.length >= 8));
  ok("đảo Hoàng Sa nằm trong vùng Hoàng Sa", hop(QUAN_DAO[0], [15.5, 110.8, 17.2, 113.0]));
  ok("đảo Trường Sa nằm trong vùng Trường Sa", hop(QUAN_DAO[1], [6.0, 111.0, 12.5, 118.0]));
  ok("mọi đảo có tên Việt và tên Anh", QUAN_DAO.every((q) => q.dao.every((d) => d.n && d.en)));
  ok("tên đảo không trùng trong cùng quần đảo", QUAN_DAO.every((q) => new Set(q.dao.map((d) => d.n)).size === q.dao.length));
  ok("nhãn quần đảo có tên đầy đủ", QUAN_DAO.every((q) => q.full.startsWith("Quần đảo ")));

  const demo = muaAnh({ z1: { name: "Zone One", landmarks: [
    { n: "Chùa", en: "Pagoda", t: "temple", at: [21.1, 105.9], img: "chua" },
    { n: "Không ảnh", t: "temple", at: [21.1, 105.9] },
    { n: "Hướng đi", t: "bridge", at: [21.1, 105.9], img: "x", an: true },
    { n: "Toạ độ hỏng", t: "temple", at: [99, 1], img: "y" },
  ] } });
  eq("ảnh mẫu: chỉ mốc có ảnh, có toạ độ, không phải ghi chú", demo.map((x) => x.id), ["demo:z1:chua"]);
  ok("ảnh mẫu tự nhận là mẫu", demo[0].post.sample === true && demo[0].post.seed === true);
  eq("ảnh mẫu theo nhóm của mốc", demo[0].post.category, "cultural-experience");
  eq("ảnh mẫu trỏ tới tệp ảnh của mốc", demo[0].post.photo, "assets/sights/chua.jpg");
  eq("ghim mẫu đặt đúng toạ độ mốc", demo[0].at, [21.1, 105.9]);
  eq("ảnh mẫu rỗng thì rỗng", muaAnh(), []);
}

/* ── đánh giá Google ── */
{
  const ds = [
    { id: "p1", displayName: { text: "Bún Chả Hương Liên" }, rating: 4.6, userRatingCount: 5200 },
    { id: "p2", displayName: { text: "Cửa hàng tiện lợi 24h" }, rating: 4.9, userRatingCount: 3 },
  ];
  eq("khớp đúng quán theo tên", chonQuan("Bun Cha Huong Lien", ds)?.id, "p1");
  eq("tên khác hẳn thì không nhận", chonQuan("Phở Thìn", ds), null);
  eq("không có kết quả thì null", chonQuan("Phở Thìn", []), null);
  const q = docQuan(ds[0]);
  eq("đọc điểm và số lượt", [q.sao, q.luot, q.placeId], [4.6, 5200, "p1"]);
  eq("điểm ngoài 1–5 bị bỏ", docQuan({ id: "x", rating: 9, userRatingCount: 10 }).sao, null);
  ok("thiếu id thì null", docQuan({ rating: 4 }) === null);
  ok("liên kết lạ bị bỏ", docQuan({ id: "x", rating: 4, userRatingCount: 1, googleMapsUri: "https://evil.example/maps" }).uri === null);
  ok("liên kết Google Maps được giữ", docQuan({ id: "x", rating: 4, userRatingCount: 1, googleMapsUri: "https://maps.google.com/?cid=1" }).uri !== null);
  eq("nhãn: đủ lượt và điểm cao", nhanDG({ sao: 4.6, luot: 500 }), "good");
  eq("nhãn: 4,9 sao trên 3 lượt chỉ là ít", nhanDG({ sao: 4.9, luot: 3 }), "few");
  eq("nhãn: điểm thường thì không nhãn", nhanDG({ sao: 3.9, luot: 900 }), "");
  eq("nhãn: sát ngưỡng", nhanDG({ sao: NGUONG.sao, luot: NGUONG.luot }), "good");
  eq("địa chỉ hàm khi chạy localhost", diemDanhGia({ hostname: "localhost" }), "https://nonla-etm.pages.dev/api/danhgia");
  eq("lỗi mạng thì null, không ném", await layDanhGia({ name: "A", at: [1, 1] }, async () => { throw new Error("off"); }), null);
  eq("máy chủ chưa bật thì null", await layDanhGia({ name: "A", at: [1, 1] }, async () => ({ ok: false })), null);
  const got = await layDanhGia({ name: "A", at: [1, 1], street: "Tran Hung Dao" },
    async () => ({ ok: true, json: async () => ({ found: true, placeId: "p9", sao: 4.4, luot: 210 }) }));
  eq("trả về gọn", [got.placeId, got.sao, got.luot], ["p9", 4.4, 210]);
  const coSan = await layDanhGia({ name: "Quán Đã Cào", at: [21, 105], rating: 4.8, reviews: 1250, id: "gmaps-123" });
  eq("quán có sẵn điểm cào → trả ngay không cần mạng", [coSan.sao, coSan.luot, coSan.placeId], [4.8, 1250, "123"]);
  const famousOffline = [{ id: "fam-1", name: "Phở Gia Truyền", at: [21.03, 105.85], rating: 4.7, reviews: 8900 }];
  const fallbackFam = await layDanhGia({ name: "Phở Gia Truyền", at: [21.03, 105.85] }, async () => ({ ok: false }), famousOffline);
  eq("máy chủ tắt nhưng có trong famous → tự lấy điểm cào", [fallbackFam.sao, fallbackFam.luot], [4.7, 8900]);
}

/* ── api/danhgia.js — hàm máy chủ tra cứu điểm Google (live + curated fallback) ── */
{
  const { default: handlerDanhGia, timCurated, DANH_SACH_CURATED } = await import("./api/danhgia.js");
  ok("danh sách curated nạp đủ dữ liệu cào và famous", DANH_SACH_CURATED.length > 1500);

  const mockRes = () => {
    const r = { code: 200, headers: {}, data: null };
    return {
      setHeader(k, v) { r.headers[k] = v; return this; },
      status(c) { r.code = c; return this; },
      json(d) { r.data = d; return this; },
      get out() { return r; }
    };
  };

  // GET: kiểm tra trạng thái và số lượng quán curated
  const rGet = mockRes();
  await handlerDanhGia({ method: "GET", headers: {} }, rGet);
  eq("GET /api/danhgia: trả về trạng thái hoạt động", rGet.out.data.on, true);
  eq("GET /api/danhgia: chế độ curated khi không có key", rGet.out.data.mode, "curated");
  ok("GET /api/danhgia: đếm đủ toàn bộ quán đã cào", rGet.out.data.totalCurated > 1500);

  // POST: nguồn lạ bị 403
  const rOrigin = mockRes();
  await handlerDanhGia({ method: "POST", headers: { origin: "https://evil.example.com" }, body: { name: "Phở", lat: 21, lng: 105 } }, rOrigin);
  eq("nguồn không trong danh sách bị 403", rOrigin.out.code, 403);

  // POST: dữ liệu đầu vào không hợp lệ bị 400
  const rBad = mockRes();
  await handlerDanhGia({ method: "POST", headers: { origin: "https://nonla-etm.pages.dev" }, body: { name: "", lat: 21, lng: 105 } }, rBad);
  eq("tên rỗng bị 400", rBad.out.code, 400);

  const rBadAt = mockRes();
  await handlerDanhGia({ method: "POST", headers: { origin: "https://nonla-etm.pages.dev" }, body: { name: "Phở", lat: 999, lng: 105 } }, rBadAt);
  eq("toạ độ ngoài biên bị 400", rBadAt.out.code, 400);

  // POST: tra cứu quán có sẵn trong dữ liệu cào (không cần key live)
  const sample = DANH_SACH_CURATED.find((p) => p.name && (p.latitude || (p.at && p.at[0])) && p.rating);
  const sLat = Array.isArray(sample.at) ? sample.at[0] : sample.latitude;
  const sLng = Array.isArray(sample.at) ? sample.at[1] : sample.longitude;
  const rFound = mockRes();
  await handlerDanhGia({
    method: "POST",
    headers: { origin: "https://nonla-etm.pages.dev" },
    body: { name: sample.name, lat: sLat, lng: sLng },
  }, rFound);
  eq("tra cứu quán có trong dữ liệu cào trả về 200", rFound.out.code, 200);
  eq("tìm thấy quán", rFound.out.data.found, true);
  ok("có điểm sao hợp lệ", rFound.out.data.sao >= 1 && rFound.out.data.sao <= 5);
  ok("placeId sạch (không có prefix gmaps-)", !String(rFound.out.data.placeId).startsWith("gmaps-"));
  ok("link Google Maps hợp lệ", rFound.out.data.uri && /^https:\/\/www\.google\.com\/maps\/place\/\?q=place_id:/.test(rFound.out.data.uri));

  // POST: quán không tồn tại trả về found: false
  const rNotFound = mockRes();
  await handlerDanhGia({
    method: "POST",
    headers: { origin: "https://nonla-etm.pages.dev" },
    body: { name: "Quán Hoàn Toàn Bịa Đặt Không Có Thật 12345", lat: 10.5, lng: 107.2 },
  }, rNotFound);
  eq("quán không có trong dữ liệu trả về found: false", rNotFound.out.data.found, false);
}

/* ── gợi ý của người dùng ── */
{
  const bai = [
    { placeId: "a", recommend: true, createdAt: "2026-10-01T00:00:00Z" },
    { placeId: "a", recommend: true, createdAt: "2026-10-02T00:00:00Z" },
    { placeId: "b", recommend: true, createdAt: "2026-10-05T00:00:00Z" },
    { placeId: "b", recommend: false, createdAt: "2026-10-06T00:00:00Z" },
    { placeId: "c", recommend: true, createdAt: "2026-09-01T00:00:00Z" },
    { placeId: "c", recommend: true, createdAt: "2026-09-02T00:00:00Z" },
    { placeId: null, recommend: true, createdAt: "2026-10-09T00:00:00Z" },
    { placeId: "d", createdAt: "2026-10-09T00:00:00Z" },
  ];
  const xep = rankRecommended(bai);
  eq("xếp theo số lượt gợi ý, hoà số thì bài mới hơn lên trước", xep.map((r) => r.placeId), ["a", "c", "b"]);
  eq("bài không gợi ý và bài không có quán không được đếm", xep.find((r) => r.placeId === "b").count, 1);
  eq("danh sách rỗng khi chưa ai gợi ý", rankRecommended([]), []);
}

/* ── thích, theo dõi, sắp bình luận ── */
{
  const bl = [
    { id: 1, createdAt: "2026-10-01T00:00:00Z", likes: 0 },
    { id: 2, createdAt: "2026-10-02T00:00:00Z", likes: 5 },
    { id: 3, createdAt: "2026-10-03T00:00:00Z", likes: 2 },
    { id: 4, createdAt: "2026-09-30T00:00:00Z", likes: 0 },
  ];
  eq("bình luận nhiều thích đứng đầu, hoà thì cái cũ hơn", dayBinhLuanLen(bl).map((c) => c.id), [2, 3, 4, 1]);
  const bai = [
    { id: "a", authorName: "Lan", createdAt: "2026-10-03T00:00:00Z" },
    { id: "b", authorName: "Minh", createdAt: "2026-10-02T00:00:00Z" },
  ];
  eq("không theo dõi ai thì giữ nguyên thứ tự", uuTienTheoDoi(bai).map((p) => p.id), ["a", "b"]);
}

// Quán cào: chỉ gộp đúng tên ở gần và không gán thành phố ở xa.
{
  const { mergeCrawled, zoneFor } = await import("./quan-data.js");
  const zones = { z: { bbox: [[21.1, 105.8], [21, 105.9]], center: [21.05, 105.85] } };
  const osm = [{ id: "osm-1", name: "Quán An", zone: "z", at: [21.05, 105.85], known: [] }];
  const raw = [
    { place_id: "g1", name: "Quan An", latitude: 21.05, longitude: 105.85, rating: 4.5, photo: "assets/quan/gmaps-g1.jpg" },
    { place_id: "g2", name: "Quan An", latitude: 21.08, longitude: 105.85, photo_url: "https://example.com/photo.jpg" },
    { place_id: "far", name: "Far", latitude: 16, longitude: 108 }
  ];
  const merged = mergeCrawled(osm, raw, zones);
  eq("gộp đúng tên cùng vị trí, giữ quán cùng tên ở xa", merged.map(x => x.id), ["osm-1", "gmaps-g2"]);
  eq("giữ nguồn và điểm của quán đã gộp", [merged[0].googlePlaceId, merged[0].rating], ["g1", 4.5]);
  eq("giữ ảnh thật từ photo hoặc photo_url khi gộp", [merged[0].photo, merged[1].photo], ["assets/quan/gmaps-g1.jpg", "https://example.com/photo.jpg"]);
  eq("quán ngoài các vùng không bị gán bừa", zoneFor([16, 108], zones), null);
}

// UI imgOf: ưu tiên ảnh thật quán > ảnh món đã biết > tranh minh hoạ theo loại.
{
  const app = readFileSync("./app.js", "utf8");
  eq("imgOf ưu tiên ảnh thật quán (place.photo hoặc photoOfId)",
    /real\s*=\s*p\?\.photo\s*\|\|\s*\(p\?\.id\s*\?\s*photoOfId\(p\.id\)\s*:\s*""\)/.test(app), true);
  eq("napQuanGoogle đồng bộ photo vào S.photoById cho quán đã gộp",
    /S\.photoById[\s\S]*?set\(p\.id,\s*ph\)/.test(app), true);
}

// Giá bài viết giữ nguyên nguồn, không gộp nhầm món hay vùng.
{
  const { publishedPrices, publishedForDish } = await import("./gia-cong-bo.js");
  const rows = [
    { zone: "hoian", dish: "Cao lầu", price_vnd: 35000, unit: "tô", source_url: "https://example.com/a" },
    { zone: "hoian", dish: "Cao lầu và nước", price_vnd: 45000, unit: "suất", source_url: "https://example.com/a" },
    { zone: "hue", dish: "Cao lầu", price_vnd: 50000, source_url: "https://example.com/a" },
    { zone: "hoian", dish: "Cao lầu", price_vnd: 20000, source_url: "javascript:alert(1)" }
  ];
  eq("giá bài viết lọc vùng và nguồn an toàn", publishedPrices(rows, "hoian").length, 2);
  eq("tìm giá bài viết bỏ dấu", publishedPrices(rows, "hoian", "cao lau").length, 2);
  eq("chi tiết món không gán giá suất kết hợp", publishedForDish(rows, "hoian", { vi: "Cao lầu" }).map(x => x.price_vnd), [35000]);
}

// Model thị giác đọc menu/hoá đơn/tiền: model chỉ ĐỌC, mã tính và kiểm (docanh.js).
{
  const D = await import("./docanh.js");
  const { readNotes, parseMenu } = await import("./match.js");
  const U = await import("./units.js");

  const cash = D.docKetQua("cash", '```json {"to":[{"menhgia":500000,"sl":2},{"menhgia":300000,"sl":1},{"menhgia":20000,"sl":1},{"menhgia":20000,"sl":2},{"menhgia":"50.000","sl":1}]} ```');
  eq("tiền: gạt mệnh giá không có thật (300.000), cộng dồn tờ trùng", cash.to, [
    { menhgia: 500000, sl: 2 }, { menhgia: 50000, sl: 1 }, { menhgia: 20000, sl: 3 }]);
  eq("tiền: tổng do mã cộng", cash.tong, 1_110_000);
  eq("tiền: văn bản đi qua readNotes cũ ra đúng từng tờ",
    readNotes(D.sangVanBan(cash)).sort((a, b) => b - a), [500000, 500000, 50000, 20000, 20000, 20000]);
  eq("tiền: số tờ vô lý bị cắt", D.docKetQua("cash", '{"to":[{"menhgia":1000,"sl":9999}]}').to[0].sl <= 60, true);

  const menu = D.docKetQua("menu", '{"dong":[{"ten":"Cá song hấp","gia":"100.000","donvi":"lang"},{"ten":"Phở bò","gia":45000,"donvi":"bay-ra"},{"ten":"Rác","gia":5},{"ten":"","gia":50000}]}');
  eq("menu: giá chuỗi 100.000 đọc thành số; giá 5đ và dòng không tên bị gạt/để null", menu.dong.map((d) => [d.ten, d.gia, d.donvi]),
    [["Cá song hấp", 100000, "lang"], ["Phở bò", 45000, null], ["Rác", null, null]]);
  const vb = D.sangVanBan(menu);
  eq("menu: parseMenu đọc lại đúng tên và giá (đuôi /100g nằm lại trong tên như với OCR)", parseMenu(vb).map((r) => [r.name.replace(/\s*\/100g$/, ""), r.price]).slice(0, 2), [["Cá song hấp", 100000], ["Phở bò", 45000]]);
  eq("menu: hậu tố /100g giữ nguyên để bẫy đơn vị còn bắt được", U.scanTraps(vb.split("\n")).traps.length, 1);

  const khop = D.docKetQua("bill", '{"dong":[{"ten":"Phở","sl":2,"dongia":45000,"tien":null},{"ten":"Bia","sl":3,"tien":60000}],"tamtinh":150000,"phuthu":[{"kind":"vat","pct":8,"tien":12000}],"tong":162000}');
  eq("hoá đơn: thiếu thành tiền thì tính từ sl × đơn giá, và đánh dấu là suy ra", khop.dong.map((d) => [d.tien, d.suy]), [[90000, true], [60000, false]]);
  eq("hoá đơn: dòng + phụ thu = tổng in → khớp", khop.doiChieu.viec, "khop");
  const lech = D.docKetQua("bill", '{"dong":[{"ten":"Phở","sl":1,"tien":45000},{"ten":"Bia","sl":1,"tien":20000}],"tong":650000}');
  eq("hoá đơn: không khớp tổng in → báo lệch, KHÔNG sửa số", [lech.doiChieu.viec, lech.dong.map((d) => d.tien)], ["lech", [45000, 20000]]);
  eq("hoá đơn: không in tổng → không đủ số để so, không phán", D.docKetQua("bill", '{"dong":[{"ten":"Phở","sl":1,"tien":45000}]}').doiChieu.viec, "khongSo");
  eq("hoá đơn: làm tròn tới 1.000₫ vẫn khớp", D.docKetQua("bill", '{"dong":[{"ten":"A","sl":1,"tien":99500}],"tong":100000}').doiChieu.viec, "khop");

  let loiRa = false; try { D.docKetQua("menu", "xin lỗi, tôi không đọc được"); } catch { loiRa = true; }
  eq("phản hồi không phải JSON thì ném lỗi, không bịa kết quả", loiRa, true);
  ok("lời nhắc cố định theo loại, không có chỗ chèn chữ của người dùng", D.LOAI.every((l) => typeof D.loiNhac(l) === "string" && D.loiNhac(l).length > 200));

  const phanHoi = (status, body) => ({ status, ok: status >= 200 && status < 300, json: async () => body });
  const goi = (status, body) => async (u, o) => (o?.method === "POST" ? phanHoi(status, body) : phanHoi(200, { on: true }));
  const ANH = "data:image/jpeg;base64,AA";
  eq("docAnh: máy chủ trả cấu trúc đúng loại → nhận", (await D.docAnh("cash", ANH, goi(200, { loai: "cash", to: [], tong: 0, thay: "" })))?.loai, "cash");
  eq("docAnh: trả nhầm loại → null (rơi về OCR)", await D.docAnh("menu", ANH, goi(200, { loai: "cash" })), null);
  eq("docAnh: quá hạn mức → mã riêng để app nói thật", (await D.docAnh("menu", ANH, goi(429, {})))?.loi, "rate");
  eq("docAnh: lỗi máy chủ → null", await D.docAnh("bill", ANH, goi(502, {})), null);
  eq("docAnh: loại lạ → null, không gọi mạng", await D.docAnh("xxx", "x", async () => { throw new Error("không được gọi"); }), null);
}

console.log("\n── chuyến đi & chi tiêu: chỉ phép tính của người dùng ─────────");
{
  const CT = await import("./chitieu.js");
  const LT = await import("./lotrinh.js");
  const KC = await import("./khungchi.js");
  const CD = await import("./chuyendi.js");
  const TR = await import("./chuyendi-trang.js");
  const { nhomCuaDanhMuc } = await import("./monla.js");
  const mapsZ = JSON.parse(readFileSync("./data/maps.json", "utf8")).zones;
  const priceDoc = JSON.parse(readFileSync("./data/prices.json", "utf8"));
  const fx = priceDoc._fx;
  const itemsHA = priceDoc.zones["hoian-oldtown"].items;

  /* chitieu: chỉ cộng trừ */
  eq("còn lại = ngân sách − tổng, đúng phép trừ", CT.conLai(2_000_000, [{ vnd: 700_000 }, { vnd: 540_000 }]), 760_000);
  eq("chi quá ngân sách: số âm, app không thêm lời phán", CT.conLai(1_000_000, [{ vnd: 1_300_000 }]), -300_000);
  eq("chưa đặt ngân sách thì không có 'còn lại'", CT.conLai(null, [{ vnd: 5 }]), null);
  eq("phần trăm đã chi", CT.phanTram(2_000_000, [{ vnd: 1_240_000 }]), 62);
  eq("khoản hỏng: số tiền 0", CT.sachKhoan({ vnd: 0, cat: "food" }), null);
  eq("khoản hỏng: loại lạ", CT.sachKhoan({ vnd: 5000, cat: "xx" }), null);
  eq("khoản hỏng: không phải số", CT.sachKhoan({ vnd: "abc", cat: "food" }), null);
  eq("khoản hỏng: gõ nhầm quá mười tỉ", CT.sachKhoan({ vnd: 1e11, cat: "food" }), null);
  eq("khoản tốt được làm tròn đồng", CT.sachKhoan({ vnd: 70000.4, cat: "food", day: 2 }).vnd, 70000);
  const usd = CT.nhapNgoaiTe(2.68, "USD", fx);
  eq("nhập đô: lưu số đồng đã quy đổi", usd.vnd, Math.round(2.68 * fx.rate));
  eq("nhập đô: giữ tỉ giá và tháng của tỉ giá", [usd.orig.rate, usd.orig.asOf], [fx.rate, fx.asOf]);
  eq("loại tiền khác tỉ giá đang có → null, không đoán", CT.nhapNgoaiTe(5, "EUR", fx), null);
  eq("theo loại: loại chưa chi vẫn có mặt và bằng 0", CT.theoLoai([{ cat: "food", vnd: 10 }]).stay, 0);
  const nd = CT.theoNgay([{ day: 1, vnd: 5 }, { day: 3, vnd: 7 }, { day: 9, vnd: 11 }, { day: null, vnd: 13 }], 3);
  eq("theo ngày: khoản ngoài khoảng không rơi vào cột nào", [nd.ngay, nd.khac], [[5, 0, 7], 24]);
  eq("lượt quét tiền mặt không phải khoản chi", CT.tuLuotQuet({ mode: "cash", price: 50000, id: "x" }), null);
  eq("lượt quét không đọc ra giá thì không điền", CT.tuLuotQuet({ mode: "menu", id: "cao-lau", price: null }), null);
  eq("lượt quét có giá → gợi ý điền sẵn", CT.tuLuotQuet({ mode: "menu", id: "cao-lau", price: 70000, label: "Cao lầu" }).vnd, 70000);

  /* khungchi: luôn là KHOẢNG nằm trong dữ liệu */
  const ids = ["cao-lau", "banh-mi", "ca-phe-sua-da", "mon-khong-co"];
  const k = KC.khungMon(itemsHA, ids);
  eq("khung: tổng p25 của các món có giá", k.lo, itemsHA["cao-lau"].p25 + itemsHA["banh-mi"].p25 + itemsHA["ca-phe-sua-da"].p25);
  eq("khung: tổng p95", k.hi, itemsHA["cao-lau"].p95 + itemsHA["banh-mi"].p95 + itemsHA["ca-phe-sua-da"].p95);
  eq("khung: món thiếu ô giá bị BỎ và nói thiếu, không điền", [k.co.length, k.thieu], [3, ["mon-khong-co"]]);
  ok("khung: lo ≤ mid ≤ hi", k.lo <= k.mid && k.mid <= k.hi);
  ok("khung: ô còn cờ seed thì phải gắn nhãn tham khảo", KC.conSeed(itemsHA, ["cao-lau"]) === true);
  const nhomOf = nhomCuaDanhMuc(dishes);
  for (const zid of Object.keys(prices)) {
    const items = prices[zid].items;
    const p = KC.chonCucBo({ items, nhomOf, soThich: ["noodles", "snack", "coffee"], days: 4, moc: ["sight:0", "sight:1", "sight:2"] });
    const mon = p.days.flatMap((d) => d.meals);
    ok(`kế hoạch cục bộ ${zid}: đủ 4 ngày, mỗi ngày ≤ 5 món, mọi món có ô giá`,
       p.days.length === 4 && p.days.every((d) => d.meals.length <= 5) && mon.every((id) => items[id]));
    ok(`kế hoạch cục bộ ${zid}: khung từng ngày nằm trong [Σp25, Σp95] của chính món đó`,
       p.days.every((d) => { const x = KC.khungMon(items, d.meals); return x.lo <= x.hi && x.co.length === d.meals.length; }));
  }
  for (const zid of Object.keys(prices)) {
    const cho = KC.monCuaVung(zid, prices[zid].items, dishes);
    const vungOk = KC.REGION_VUNG[zid];
    const okV = cho.every((id) => vungOk.includes(dishes.find((d) => d.id === id)?.region || "all"));
    ok(`món gợi ý ${zid}: chỉ món hợp vùng (${cho.length}/${Object.keys(prices[zid].items).length})`, okV && cho.length >= 12);
  }
  ok("Hội An không gợi món Sài Gòn/Huế dù bảng giá có (bún mắm, nem lụi)", !["bun-mam", "nem-lui"].some((id) => KC.monCuaVung("hoian-oldtown", itemsHA, dishes).includes(id)) && itemsHA["bun-mam"] && itemsHA["nem-lui"]);
  ok("kế hoạch cục bộ chỉ chọn trong danh sách hợp vùng", (() => {
    const cho = KC.monCuaVung("hoian-oldtown", itemsHA, dishes);
    return KC.chonCucBo({ items: itemsHA, nhomOf, soThich: ["noodles", "snack", "coffee"], days: 5, cho }).days.every((d) => d.meals.every((id) => cho.includes(id)));
  })());
  const a1 = JSON.stringify(KC.chonCucBo({ items: itemsHA, nhomOf, soThich: ["rice"], days: 3 }));
  eq("kế hoạch cục bộ: cùng đầu vào → cùng đầu ra", JSON.stringify(KC.chonCucBo({ items: itemsHA, nhomOf, soThich: ["rice"], days: 3 })), a1);

  /* bộ kiểm lời AI: model chỉ được trả mã */
  const hopLe = { dishIds: new Set(Object.keys(itemsHA)), refs: new Set(["sight:0", "sight:5"]), days: 2 };
  const ai = KC.kiemAI('chào {"days":[{"meals":["cao-lau","mon-bia","cao-lau"],"stops":["sight:0","sight:99"],"why":"Easy morning"}, {"meals":["banh-mi"],"stops":[],"why":"Lunch for 50k"}, {"meals":["ca-phe-sua-da"]}]} hết', hopLe);
  eq("AI: mã món lạ và trùng bị bỏ", ai.days[0].meals, ["cao-lau"]);
  eq("AI: mã mốc lạ bị bỏ", ai.days[0].stops, ["sight:0"]);
  eq("AI: ngày thừa bị cắt", ai.days.length, 2);
  eq("AI: câu lý do sạch được giữ", ai.days[0].why, "Easy morning");
  eq("AI: câu lý do có chữ số bị BỎ — số do app tính, không do model nói", ai.days[1].why, "");
  eq("AI: không còn món hợp lệ nào → null để rơi về kế hoạch cục bộ", KC.kiemAI({ days: [{ meals: ["zzz"] }] }, hopLe), null);
  eq("AI: không phải JSON → null", KC.kiemAI("xin lỗi, tôi không làm được", hopLe), null);
  for (const s of ["Cost 50k total", "about $5", "50.000₫", "two hundred dong", "20 USD", "5 bucks"]) {
    eq(`lý do có dấu hiệu tiền bị bỏ: ${s}`, KC.locLyDo(s), "");
  }
  eq("lý do bình thường được giữ", KC.locLyDo("A slow noodle morning, then coffee"), "A slow noodle morning, then coffee");
  const lenh = KC.loiNhacKeHoach({ zoneName: "Hoi An", days: 3, soThich: ["noodles", "<hack>"], mon: [{ id: "cao-lau", vi: "Cao lầu", en: "Cao lau" }], moc: [{ ref: "sight:0", name: "Chùa Cầu" }] });
  ok("lời nhắc: không chứa con số giá nào để model chép lại", !/\b\d{4,}\b/.test(lenh) && !/p25|p95|₫|VND/.test(lenh));
  ok("lời nhắc: sở thích lạ bị lọc, không lọt vào lời nhắc", !lenh.includes("<hack>") && lenh.includes("noodles"));

  /* lộ trình: mét và phút TÍNH từ toạ độ */
  eq("mốc trùng/hỏng bị lọc", LT.sachMoc(["sight:0", "sight:0", "xx", "place:abc", "sight:"]), ["sight:0", "place:abc"]);
  eq("đổi chỗ không vượt biên", LT.doiCho(["a", "b"], 0, -1), ["a", "b"]);
  eq("đổi chỗ xuống", LT.doiCho(["sight:0", "sight:1"], 0, 1), ["sight:1", "sight:0"]);
  const ts = LT.tomTatNgay(["sight:0", "sight:5", "sight:6", "sight:11"], mapsZ["hoian-oldtown"]);
  eq("Lantern Walk: 4 mốc, 13 phút (route.js tính, không ghi cứng)", [ts.n, ts.min], [4, 13]);
  ok("Lantern Walk: ~860 m", Math.abs(ts.m - 860) <= 2, String(ts.m));
  eq("một mốc: không có chặng", LT.tomTatNgay(["sight:0"], mapsZ["hoian-oldtown"]), { n: 1, m: 0, min: 0 });

  /* kho chuyến: làm sạch + chạy bằng bộ nhớ khi không có IndexedDB */
  eq("chuyến thiếu tên → null", CD.sachChuyen({ name: "", zone: "z", start: "2026-11-21", days: 3 }), null);
  eq("chuyến sai ngày → null", CD.sachChuyen({ name: "a", zone: "z", start: "2026-13-45", days: 3 }), null);
  const ch = CD.sachChuyen({ name: "  Hội An  ", zone: "hoian-oldtown", start: "2026-11-21", days: 99, budgetVnd: -5 });
  eq("chuyến: ngày kẹp 14, ngân sách âm bỏ, mỗi ngày có mảng mốc", [ch.days, ch.budgetVnd, ch.ngay.length], [14, null, 14]);
  eq("ngày thứ 2 của chuyến", CD.ngayThu({ start: "2026-11-21" }, 2).getDate(), 22);
  await CD.load();
  ok("không có IndexedDB thì nói thẳng là không lưu đĩa", CD.state.luu === false);
  const t = CD.themChuyen({ name: "Test", zone: "hoian-oldtown", start: "2026-11-21", days: 3, budgetVnd: 2_000_000 });
  ok("thêm chuyến được", !!t && CD.tripById(t.id)?.name === "Test");
  const k1 = await CD.themKhoan({ vnd: 70000, cat: "food", day: 1, label: "Cao lầu" }, t.id);
  const k2 = await CD.themKhoan({ vnd: 45000, cat: "move", day: 1 }, t.id);
  await CD.themKhoan({ vnd: 0, cat: "food" }, t.id);
  eq("khoản hỏng không vào sổ", CD.khoanCua(t.id).length, 2);
  eq("hai khoản có rid khác nhau", k1.rid !== k2.rid, true);
  CD.suaChuyen(t.id, { plan: { nguon: "ai", thich: ["noodles"], days: [{ meals: ["cao-lau", "banh-mi"], why: "x" }] }, ngay: [{ stops: ["sight:0", "sight:5"] }] });
  eq("sửa chuyến giữ đủ số ngày", CD.tripById(t.id).ngay.length, 3);

  /* trang xuất: tự chứa, nhãn ước tính, không lời phán */
  const view = TR.dungView(CD.tripById(t.id), { geo: mapsZ["hoian-oldtown"], places: [], items: itemsHA, dishes, khoan: CD.khoanCua(t.id), fx });
  eq("trang: tổng = đúng những khoản đã ghi", view.tong, 115000);
  eq("trang: còn lại = ngân sách − tổng", view.conLai, 1_885_000);
  for (const lang of ["en", "vi"]) {
    const h = TR.trangHTML(view, { lang });
    ok(`trang ${lang}: tự chứa — không link, không script, không URL`, !/<link|<script|https?:|src=/i.test(h));
    ok(`trang ${lang}: có nhãn ước tính cho khoảng chi món`, /estimate|ước tính/i.test(h));
    ok(`trang ${lang}: không lời phán, không 'tiết kiệm'`, !/fair price|công bằng|xác thực|you saved|bạn đã tiết kiệm|lừa đảo|scam/i.test(h.replace(/không có dòng/gi, "")));
    ok(`trang ${lang}: phông hệ thống, không Georgia/Be Vietnam`, !/georgia|be vietnam/i.test(h));
  }
  CD.xoaChuyen(t.id);
  eq("xoá chuyến xoá luôn khoản chi của nó", CD.state.expenses.filter((x) => x.tripId === t.id).length, 0);

  /* chuỗi giao diện: đủ 9 ngôn ngữ, không từ cấm */
  const { setLang, coBanDich } = await import("./i18n.js");
  const src = readFileSync("./chuyendiui.js", "utf8");
  const khoa = new Set([...src.matchAll(/\bT\("((?:[^"\\]|\\.)*)"/g)].map((m) => JSON.parse('"' + m[1] + '"')));
  for (const kx of ["left", "over", "Transport", "Tickets", "Stay", "Shopping", "Noodles", "Rice", "Snacks", "Coffee", "Sweets", "Seafood",
    "Made by AI", "Made on this device", "From Nón Lá reference ranges, not surveyed yet. Estimates, not quotes.",
    "From Nón Lá price ranges. Estimates, not quotes.", "Stored on this phone only. Nothing is uploaded."]) khoa.add(kx);
  const thieu = [];
  for (const l of ["vi", "ko", "zh", "ja", "ru", "fr", "th", "ms", "de"]) {
    setLang(l);
    for (const kx of khoa) if (!coBanDich(l, kx)) thieu.push(l + ":" + kx.slice(0, 40));
  }
  setLang("en");
  ok(`mục chuyến đi: mọi chuỗi (${khoa.size}) có bản dịch ở đủ 9 ngôn ngữ`, thieu.length === 0, thieu.slice(0, 5).join(" | "));
  const bang = readFileSync("./i18n-chuyen-di.js", "utf8");
  ok("bảng dịch chuyến đi không có từ cấm", !/fair price|công bằng|xác thực|lừa đảo|scam|tiết kiệm được|you saved/i.test(bang));
  ok("chuỗi giao diện chuyến đi không có từ cấm", ![...khoa].some((s) => /fair price|công bằng|xác thực|lừa đảo|scam|saved \d|you saved/i.test(s)));
}


console.log("\n── community kiểu Facebook: tin, reel, thẻ bài, bảng dịch ──────────");
{
  const ST = await import("./stories.js");
  const RL = await import("./reels.js");
  const FB = await import("./cong-dong-fb.js");
  const { setLang, coBanDich } = await import("./i18n.js");
  const { DICH_CONG_DONG } = await import("./i18n-cong-dong.js");
  const seedAll = JSON.parse(readFileSync("./data/community.json", "utf8")).posts;
  const NOW = Date.parse("2026-11-20T12:00:00Z");

  /* Tin theo vùng: mọi con số là p25–p75 đọc thẳng từ prices.json, không số nào tự nghĩ ra */
  let sai = 0, lech = 0, khungSai = 0;
  for (const z of Object.keys(seedAll)) {
    const g = ST.zoneGroup(z, prices[z], { dishes, seedPosts: seedAll[z], maps: {} });
    if (!g) { sai++; continue; }
    const f0 = g.frames[0];
    if (f0.type === "price") {
      if (f0.rows.length > 3) sai++;
      for (const r of f0.rows) {
        const it = prices[z].items[r.id];
        if (!it || it.p25 !== r.lo || it.p75 !== r.hi || !(r.lo < r.hi)) sai++;
        // món có bài mẫu trả giá lệch khoảng hiện tại thì không được lên khung giá
        if (seedAll[z].some((p) => p.dishId === r.id && (p.paidVnd < it.p25 || p.paidVnd > it.p75))) lech++;
      }
    }
    if (g.frames.length !== seedAll[z].length + (f0.type === "price" ? 1 : 0)) khungSai++;
  }
  eq("tin theo vùng: giá lấy đúng p25–p75 của prices.json, ≤ 3 món", sai, 0);
  eq("tin theo vùng: không món nào mâu thuẫn với bài mẫu cùng món", lech, 0);
  eq("tin theo vùng: một khung giá + mỗi bài mẫu một khung", khungSai, 0);
  eq("khoảng giá in ra dạng 15–35k₫", ST.range(15000, 35000), "15–35k₫");
  eq("tên vùng tách thành thành phố + khu", ST.zoneLabel({ en: "Hoi An · Old Town" }), { city: "Hoi An", area: "Old Town" });

  /* Hàng tin: thứ tự, 24 giờ, theo dõi */
  const img = (p) => p.photoPath || "";
  const moi = { id: 1, authorName: "You", createdAt: new Date(NOW - 3600e3).toISOString(), photoPath: "a.jpg" };
  const cu = { id: 2, authorName: "You", createdAt: new Date(NOW - 30 * 3600e3).toISOString(), photoPath: "b.jpg" };
  const khongAnh = { id: 3, authorName: "You", createdAt: new Date(NOW - 3600e3).toISOString() };
  const banBe = { id: 4, authorName: "Mai", createdAt: new Date(NOW - 7200e3).toISOString(), photoPath: "m.jpg" };
  const gs = ST.buildGroups({ zone: "hue-citadel", prices, dishes, seedAll, mine: [moi, cu, khongAnh], posts: [banBe, { ...banBe, id: 5, authorName: "Lan" }],
    imgOf: img, follows: (n) => n === "Mai", now: NOW });
  eq("tin của bạn: chỉ bài có ảnh trong 24 giờ", gs[0].kind === "mine" && gs[0].frames.map((f) => f.postId), [1]);
  eq("chỉ người đang theo dõi mới có vòng tin", gs.filter((g) => g.kind === "follow").map((g) => g.label), ["Mai"]);
  eq("vùng đang mở đứng đầu trong các vòng theo vùng", gs.find((g) => g.kind === "zone").zone, "hue-citadel");
  eq("không có bài thật nào thì không có vòng 'của bạn'",
    ST.buildGroups({ zone: "hue-citadel", prices, dishes, seedAll, mine: [cu], imgOf: img, now: NOW }).some((g) => g.kind === "mine"), false);

  /* Reel */
  eq("video 15 giây, 2 MB hợp lệ", RL.kiemVideo({ bytes: 2e6, ms: 15000 }), null);
  eq("video 16 giây bị từ chối", RL.kiemVideo({ bytes: 2e6, ms: 16000 }), "long");
  eq("video quá 8 MB bị từ chối", RL.kiemVideo({ bytes: 8 * 1024 * 1024 + 1, ms: 5000 }), "size");
  eq("video rỗng hoặc không đọc được thời lượng bị từ chối", [RL.kiemVideo({ bytes: 0, ms: 5000 }), RL.kiemVideo({ bytes: 1000, ms: NaN })], ["type", "type"]);
  const reels = RL.reelsFrom({ locals: [{ id: 7, video: {}, authorName: "You", body: "x" }, { id: 8, authorName: "You" }],
    seed: seedAll["hoian-oldtown"].slice(0, 2).map((p) => ({ ...p, dishVi: "Món" })), cover: "assets/sights/cho-hoi-an.jpg",
    videoUrl: () => "blob:v", photoUrl: () => "blob:p" });
  eq("reel: video thật đứng trước, bài không có video bị bỏ", reels.map((r) => r.kind), ["video", "photo", "photo"]);
  eq("reel mẫu luôn có cờ sample, reel thật thì không", reels.map((r) => !!r.sample), [false, true, true]);
  eq("reel mẫu lấy đúng số tiền của bài mẫu", reels[1].paid, seedAll["hoian-oldtown"][0].paidVnd);

  /* Thẻ bài */
  eq("'vừa xong' / phút / giờ / ngày", [FB.ago(new Date(NOW - 30e3).toISOString(), NOW), FB.ago(new Date(NOW - 600e3).toISOString(), NOW),
    FB.ago(new Date(NOW - 3 * 3600e3).toISOString(), NOW), FB.ago(new Date(NOW - 2 * 86400e3).toISOString(), NOW)], ["Just now", "10m", "3h", "2d"]);
  const ctx = { places: [], dishes, imgOf: (p) => p.photo || "", reelIndex: () => -1, isSaved: () => false };
  const mau = { ...seedAll["hoian-oldtown"][0], seed: true, photo: "assets/dishes/cao-lau.jpg", createdAt: new Date(NOW - 3600e3).toISOString() };
  const h = FB.postCardHtml(mau, ctx);
  ok("thẻ bài mẫu mang nhãn Sample nhìn thấy được", h.includes("Sample"));
  ok("thẻ bài mẫu in đúng số tiền bài ghi", h.includes(ST.vnd(mau.paidVnd)));
  const nutThich = h.match(/<button class="fb-ab[^"]*" data-clike[\s\S]*?<\/button>/)?.[0] || "";
  ok("bộ đếm thích ẩn khi bằng 0 (không số nào để làm đẹp trang)", nutThich && !nutThich.includes("<span>"), nutThich);
  ok("thẻ bài không có NaN/undefined", !/NaN|undefined|null/.test(h));
  ok("bài mẫu không có nút báo cáo/xoá/đăng lại", !/data-creport|data-cdel|data-crepost/.test(h));
  const khongAnhHtml = FB.postCardHtml({ id: "x", authorName: "Lan", body: "Hello", createdAt: new Date(NOW).toISOString() }, ctx);
  ok("bài không ảnh vẫn vẽ được thẻ chữ", khongAnhHtml.includes("no-img") && khongAnhHtml.includes("Hello"));
  ok("tên người đăng bị thoát HTML", !FB.postCardHtml({ id: "y", authorName: "<img src=x onerror=1>", body: "b", createdAt: new Date(NOW).toISOString() }, ctx).includes("<img src=x"));

  /* Bảng dịch: đủ 9 ngôn ngữ, mọi chuỗi T() của ba mô-đun, không từ cấm */
  const L9 = ["vi", "ko", "zh", "ja", "ru", "fr", "th", "ms", "de"];
  const khoa = new Set(["Follow", "Following", "near", "Reels are up to 15 seconds.", "That video is over 8 MB.", "This browser can't play that video.",
    "You can keep up to 5 reels on this phone. Delete one first."]);
  for (const f of ["stories.js", "reels.js", "cong-dong-fb.js"])
    for (const m of readFileSync("./" + f, "utf8").matchAll(/\bT\("((?:[^"\\]|\\.)*)"/g)) khoa.add(JSON.parse('"' + m[1] + '"'));
  const thieuCD = [];
  for (const l of L9) { setLang(l); for (const k of khoa) if (!coBanDich(l, k)) thieuCD.push(l + ":" + k.slice(0, 40)); }
  setLang("en");
  ok(`community kiểu Facebook: mọi chuỗi (${khoa.size}) có bản dịch ở đủ 9 ngôn ngữ`, thieuCD.length === 0, thieuCD.slice(0, 5).join(" | "));
  const soKhoa = Object.keys(DICH_CONG_DONG.vi).length;
  eq("bảng dịch cộng đồng: 9 ngôn ngữ cùng một bộ khoá", L9.filter((l) => Object.keys(DICH_CONG_DONG[l] || {}).length !== soKhoa), []);
  const bangCD = readFileSync("./i18n-cong-dong.js", "utf8");
  ok("bảng dịch cộng đồng không có từ cấm", !/fair price|công bằng|xác thực|lừa đảo|scam|saved \d|you saved/i.test(bangCD));
  for (const f of ["stories.js", "reels.js", "cong-dong-fb.js", "cong-dong-fb.css"])
    ok(`${f}: không dùng Be Vietnam Pro`, !/be vietnam/i.test(readFileSync("./" + f, "utf8")));
}

/* ── canhbao.js & sukien.js: Cảnh báo an toàn du khách & Sự kiện vui chơi vừa cào ── */
console.log("\n── canhbao.js & sukien.js: Cảnh báo an toàn du khách & Sự kiện vui chơi vừa cào ──");
{
  const CB = await import("./canhbao.js");
  const SK = await import("./sukien.js");
  const dataCB = JSON.parse(readFileSync("./data/_crawl/social_travel_insights.json", "utf8"));
  const dataSK = JSON.parse(readFileSync("./data/_crawl/su_kien_vietnam.json", "utf8"));
  const dataVC = JSON.parse(readFileSync("./data/_crawl/vui_choi_vietnam.json", "utf8"));

  /* canhbao.js */
  ok("dữ liệu social_travel_insights nạp đủ tình huống chọn lọc (>= 20)", dataCB.curated_issues.length >= 20);
  const zones = ["hanoi-hoankiem", "hcmc-district1", "hoian-oldtown", "hue-citadel", "danang-hanriver", "danang-mykhe"];
  for (const z of zones) {
    const list = CB.canhBaoChoVung(z, dataCB);
    ok(`vùng ${z} có cảnh báo an toàn phù hợp (${list.length})`, list.length >= 5);
    ok(`vùng ${z} cảnh báo nghiêm trọng xếp trước`,
      (CB.SEVERITY_ORDER[list[0].severity] || 0) >= (CB.SEVERITY_ORDER[list[list.length - 1].severity] || 0));
  }

  // Mọi cảnh báo có giải pháp song ngữ và danh sách red flags
  ok("mọi cảnh báo có giải pháp tiếng Việt và tiếng Anh",
    dataCB.curated_issues.every((i) => i.actionable_solution_vi && i.actionable_solution_en));
  ok("mọi cảnh báo có dấu hiệu nhận biết (red flags)",
    dataCB.curated_issues.every((i) => Array.isArray(i.red_flags) && i.red_flags.length > 0));
  ok("mọi cảnh báo có đường dây nóng hỗ trợ",
    dataCB.curated_issues.every((i) => i.emergency_contact && i.emergency_contact.length > 5));

  // Kiểm tra cấm từ trong mã giao diện và dữ liệu
  ok("mã giao diện cảnh báo không có từ cấm",
    !/fair price|công bằng|xác thực|lừa đảo|scam|saved \d|you saved/i.test(readFileSync("./canhbao.js", "utf8")));
  ok("mã giao diện sự kiện không có từ cấm",
    !/fair price|công bằng|xác thực|lừa đảo|scam|saved \d|you saved/i.test(readFileSync("./sukien.js", "utf8")));
  ok("dữ liệu social_travel_insights không có từ cấm",
    !/fair price|công bằng|xác thực|lừa đảo|\bscam\b|saved \d|you saved/i.test(readFileSync("./data/_crawl/social_travel_insights.json", "utf8")));

  // Thử vẽ HTML
  const topAlert = dataCB.curated_issues[0];
  const hCard = CB.canhBaoCardHTML(topAlert, "en");
  ok("thẻ cảnh báo an toàn vẽ được HTML không rỗng", hCard.length > 50);
  ok("thẻ cảnh báo không chứa NaN hoặc undefined", !/NaN|undefined|null/.test(hCard));
  const hTeaser = CB.canhBaoTeaserHTML(dataCB.curated_issues.slice(0, 3));
  ok("dải teaser cảnh báo an toàn vẽ được HTML", hTeaser.includes("cb-teaser"));
  const hSheet = CB.canhBaoSheetHTML(dataCB.curated_issues.slice(0, 3), "Hà Nội", "en");
  ok("sheet cảnh báo an toàn vẽ được danh sách", hSheet.includes("cb-sheet") && hSheet.includes("cb-card"));

  /* sukien.js */
  ok("dữ liệu su_kien_vietnam nạp đủ (>= 105 điểm)", dataSK.length >= 105);
  ok("dữ liệu vui_choi_vietnam nạp đủ (>= 252 điểm)", dataVC.length >= 252);
  for (const z of ["hanoi-hoankiem", "hcmc-district1", "hoian-oldtown", "hue-citadel", "danang-hanriver", "danang-mykhe"]) {
    const matched = SK.suKienChoVung(z, dataSK, dataVC, { limit: 8 });
    ok(`vùng ${z} tìm được sự kiện & vui chơi (${matched.length})`, matched.length > 0);
    ok(`vùng ${z}: điểm sự kiện/vui chơi có đánh giá thật hoặc toạ độ xác thực`,
      matched.every((m) => (m.rating == null || m.rating === 0)
        ? Boolean(m.name && Number.isFinite(m.latitude) && Number.isFinite(m.longitude))
        : (m.rating >= 3.5 && (m.reviews ?? 0) >= 0)));
  }

  // Khớp vùng chuẩn xác, không lẫn lộn giữa các vùng miền
  const hueItems = SK.suKienChoVung("hue-citadel", dataSK, dataVC, { limit: 8 });
  ok("Huế chỉ gợi ý điểm thuộc Huế (không lẫn Helio Đà Nẵng hay Ký Ức Hội An)",
    hueItems.every((it) => /huế|thừa thiên|lăng cô|bạch mã/i.test(it.province + " " + it.district + " " + it.address + " " + it.name)));

  const hoianItems = SK.suKienChoVung("hoian-oldtown", dataSK, dataVC, { limit: 8 });
  ok("Hội An chỉ gợi ý điểm thuộc Hội An / Quảng Nam (không lẫn Helio Đà Nẵng)",
    hoianItems.every((it) => /hội an|quảng nam|cẩm thanh|thanh hà|an bàng|trà quế/i.test(it.province + " " + it.district + " " + it.address + " " + it.name)));

  const danangItems = SK.suKienChoVung("danang-hanriver", dataSK, dataVC, { limit: 8 });
  ok("Đà Nẵng chỉ gợi ý điểm thuộc Đà Nẵng",
    danangItems.every((it) => /đà nẵng|da nang|sơn trà|mỹ khê|ngũ hành sơn|bà nà|sông hàn/i.test(it.province + " " + it.district + " " + it.address + " " + it.name)));

  const hcmcItems = SK.suKienChoVung("hcmc-district1", dataSK, dataVC, { limit: 8 });
  ok("Hồ Chí Minh chỉ gợi ý điểm thuộc TP.HCM / phụ cận (không lẫn Lăng Bác ở Hà Nội hay Động Phong Nha)",
    hcmcItems.every((it) => !/hà nội|ba đình|hoàn kiếm|quảng bình|phong nha/i.test(it.province + " " + it.district + " " + it.name)));

  const hanoiItems = SK.suKienChoVung("hanoi-hoankiem", dataSK, dataVC, { limit: 8 });
  ok("Hà Nội chỉ gợi ý điểm thuộc Hà Nội / phụ cận (không lẫn điểm Sài Gòn, Huế hay Đà Nẵng)",
    hanoiItems.every((it) => !/hồ chí minh|sài gòn|quận 1|đà nẵng|hội an|quảng nam|huế|thừa thiên/i.test(it.province + " " + it.district)));

  const danangAlerts = CB.canhBaoChoVung("danang-mykhe", dataCB);
  ok("Đà Nẵng Mỹ Khê có cảnh báo cân hải sản ven biển",
    danangAlerts.some((a) => a.id === "COASTAL-SEAFOOD-SCALE"));

  // Chuẩn hoá giờ mở cửa
  const rawHours = "Thứ Bảy: 07:00–17:30 | Chủ Nhật: 07:00–17:30 | Thứ Hai: 07:00–17:30 | Thứ Ba: 07:00–17:30 | Thứ Tư: 07:00–17:30 | Thứ Năm: 07:00–17:30 | Thứ Sáu: 07:00–17:30";
  const fmt = SK.formatOpeningHours(rawHours, "", (s) => s === "Daily" ? "Hằng ngày" : s);
  ok("chuẩn hoá giờ mở cửa lặp 7 ngày thành một dòng gọn", fmt === "Hằng ngày: 07:00–17:30");

  const closedHours = "Thứ Bảy: 08:00–12:00 | Chủ Nhật: Đóng cửa | Thứ Hai: 08:00–12:00";
  const fmtClosed = SK.formatOpeningHours(closedHours, "", (s) => s === "Closed" ? "Đóng cửa" : s === "Other days" ? "Ngày khác" : s);
  ok("chuẩn hoá giờ mở cửa có ngày đóng cửa thành dòng rõ ràng",
    fmtClosed.includes("Đóng cửa") && fmtClosed.includes("08:00–12:00"));

  // Song ngữ trong thẻ cảnh báo an toàn
  const hCardVi = CB.canhBaoCardHTML(topAlert, "vi");
  const hCardEn = CB.canhBaoCardHTML(topAlert, "en");
  ok("thẻ cảnh báo tiếng Việt hiển thị tiêu đề và nội dung tiếng Việt",
    hCardVi.includes(topAlert.topic_vi || topAlert.topic));
  ok("thẻ cảnh báo tiếng Anh hiển thị tiêu đề và nội dung tiếng Anh",
    hCardEn.includes(topAlert.topic_en || topAlert.topic));

  // Thử vẽ HTML sự kiện
  const topSK = dataSK[0];
  const hCardSK = SK.suKienCardHTML(topSK, 0);
  ok("thẻ sự kiện vẽ được HTML không rỗng", hCardSK.length > 50 && hCardSK.includes("ev-card"));
  ok("thẻ sự kiện không chứa NaN hoặc undefined", !/NaN|undefined|null/.test(hCardSK));
  ok("thẻ sự kiện có thuộc tính data-place-id để tra cứu chính xác", hCardSK.includes("data-place-id"));
  const hRailSK = SK.suKienRailHTML([topSK]);
  ok("khay sự kiện vẽ được section", hRailSK.includes("ev-section") && hRailSK.includes("ev-rail"));
  const hDetailSK = SK.suKienDetailHTML(topSK);
  ok("chi tiết sự kiện vẽ được địa chỉ và giờ mở cửa", hDetailSK.includes("ev-detail"));

  // Không dùng Be Vietnam Pro
  for (const f of ["canhbao.js", "sukien.js"]) {
    ok(`${f}: không dùng Be Vietnam Pro`, !/be vietnam/i.test(readFileSync("./" + f, "utf8")));
  }
}

console.log("\n── Plan with AI: đọc yêu cầu tự do thành tham số từ tập đóng ──────────");
{
  const { hieuYeuCau, docNganSach, docNgay } = await import("./kehoach-parse.js");
  const { SO_THICH: ST } = await import("./khungchi.js");
  const zs = Object.keys(prices);
  const a = hieuYeuCau("2 days in Hội An, noodles and coffee", { zoneCur: "hanoi-hoankiem", zones: zs });
  ok("EN: vùng + ngày + sở thích", a.zone === "hoian-oldtown" && a.days === 2 && a.soThich.includes("noodles") && a.soThich.includes("coffee") && a.doan.length === 0);
  const b = hieuYeuCau("3 ngày Đà Nẵng ăn hải sản và chè 5tr 2 người", { zones: zs });
  ok("VI có dấu: Đà Nẵng, 3 ngày, 5 triệu, 2 người", b.zone === "danang-hanriver" && b.days === 3 && b.budgetVnd === 5_000_000 && b.people === 2 && b.soThich.includes("seafood") && b.soThich.includes("sweet"));
  const c = hieuYeuCau("cuoi tuan o ha noi 3 trieu", { zones: zs });
  ok("VI không dấu: Hà Nội, cuối tuần = 2 ngày, 3 triệu", c.zone === "hanoi-hoankiem" && c.days === 2 && c.budgetVnd === 3_000_000);
  const d = hieuYeuCau("ăn gì ngon", { zoneCur: "hue-citadel", zones: zs });
  ok("không hiểu gì thì dùng vùng đang mở + mặc định và NÓI RA đã đoán", d.zone === "hue-citadel" && d.days === 2 && ["zone", "days", "thich"].every((k) => d.doan.includes(k)));
  ok("ngày bị kẹp trong 1–7", hieuYeuCau("30 days in Huế", { zones: zs }).days === 7 && docNgay(" 0 ngay ") === 1);
  ok("ngân sách đọc 500k / 1.5 million; không đoán ngoại tệ", docNganSach(" 500k ") === 500_000 && docNganSach(" 1.5 million ") === 1_500_000 && docNganSach(" $200 ") === null);
  ok("mọi sở thích trả về đều thuộc SO_THICH", ["bún chả cà phê chè hải sản bánh mì", "xyz"].every((t) => hieuYeuCau(t, { zones: zs }).soThich.every((k) => k in ST)));
  const src = readFileSync("./kehoach-chat.js", "utf8");
  ok("trang chat chỉ gửi vùng/ngày/sở thích tới máy chủ, không gửi lời người dùng", /body: JSON\.stringify\(\{ zone: p\.zone, days: p\.days, soThich: p\.soThich, \.\.\.\(deep \? \{ deep: true \} : \{\}\) \}\)/.test(src));
  ok("trang chat không có từ cấm", !/fair price|tiết kiệm được|you saved|công bằng|xác thực/i.test(src));
}

console.log("\n── Plan with AI: lịch chi tiết theo buổi, chỉ dữ liệu thật ────────────");
{
  const { chiaBuoi, lichNgay, chonQuan: chonQuanKH } = await import("./kehoach-chitiet.js");
  const mapsData = JSON.parse(readFileSync("./data/maps.json", "utf8")).zones;
  const geo = mapsData["hoian-oldtown"];
  const nhom = nhomCuaDanhMuc(dishes);
  const items = prices["hoian-oldtown"].items;
  const b = chiaBuoi({ meals: ["banh-mi", "cao-lau", "ca-phe-sua-da", "che"], stops: ["sight:0", "sight:1", "sight:2", "sight:3"], nhomOf: nhom });
  ok("chia buổi: ăn sáng/trưa, đồ uống buổi chiều, mốc chia đôi", b.morning.meals[0] === "banh-mi" && b.lunch.meals[0] === "cao-lau"
    && b.afternoon.meals.includes("ca-phe-sua-da") && b.morning.stops.length === 2 && b.afternoon.stops.length === 2);
  const ps = [
    { id: "p1", name: "Quán A", zone: "hoian-oldtown", at: geo.landmarks[0].at, known: ["cao-lau"], rating: 4.5, reviews: 50, tier: "restaurant", street: "1 Phố A, Hội An, Quảng Nam" },
    { id: "p2", name: "Quán B", zone: "hoian-oldtown", at: geo.landmarks[0].at, known: ["cao-lau"], rating: 4.2, reviews: 900, tier: "restaurant" },
    { id: "p3", name: "Quán C", zone: "hoian-oldtown", at: geo.landmarks[1].at, known: [], rating: 4.8, reviews: 3000, tier: "restaurant" },
    { id: "p4", name: "Xa", zone: "hoian-oldtown", at: [16.5, 108.5], known: [], rating: 5, reviews: 9999, tier: "restaurant" },
  ];
  const q1 = chonQuanKH({ id: "cao-lau" }, { zone: "hoian-oldtown", places: ps });
  ok("quán bán món: sao cao (kéo về 4,0 theo số đánh giá) thắng, kèm địa chỉ đầy đủ", q1?.id === "p1" && q1.match === "dish" && q1.street === "1 Phố A, Hội An, Quảng Nam");
  const q2 = chonQuanKH({ id: "mi-quang" }, { zone: "hoian-oldtown", places: ps, gan: geo.landmarks[1].at });
  ok("không quán nào bán món: gợi quán gần, ghi match=near, bỏ quán quá xa", q2?.id === "p3" && q2.match === "near");
  ok("không có điểm gần và không biết quán: trả null, không bịa", chonQuanKH({ id: "mi-quang" }, { zone: "hoian-oldtown", places: ps }) === null);
  ok("quán đã dùng thì không lặp", chonQuanKH({ id: "cao-lau" }, { zone: "hoian-oldtown", places: ps, dung: new Set(["p1"]) })?.id === "p2");
  const { quanTop: qTop, diemQuan } = await import("./kehoach-chitiet.js");
  ok("xếp hạng: 5 sao với 3 lượt không thắng 4,6 sao với 3.000 lượt", diemQuan({ rating: 4.6, reviews: 3000 }) > diemQuan({ rating: 5, reviews: 3 }));
  const thap = [{ id: "t1", name: "Thấp", zone: "hoian-oldtown", at: geo.landmarks[1].at, known: [], rating: 3.4, reviews: 500, tier: "restaurant" }];
  ok("quán dưới 4,0 sao không bao giờ được gợi là quán gần", qTop({ id: "x" }, { zone: "hoian-oldtown", places: thap, gan: geo.landmarks[1].at }, 3).length === 0);
  ok("quanTop trả nhiều quán, sao cao trước", qTop({ id: "cao-lau" }, { zone: "hoian-oldtown", places: ps }, 2).map((q) => q.id).join() === "p1,p2");
  const L = lichNgay({ meals: ["banh-mi", "cao-lau", "ca-phe-sua-da", "che"], stops: ["sight:0", "sight:1", "sight:2", "sight:3"], zone: "hoian-oldtown", geo, items, dishes, nhomOf: nhom, places: ps });
  const mocTrongLich = L.buoi.flatMap((x) => x.stops);
  ok("lịch: tên mốc đúng data/maps.json", mocTrongLich.length === 4 && mocTrongLich.every((m) => m.name === geo.landmarks[Number(m.ref.slice(6))].n));
  ok("lịch: có số phút đi bộ cho mốc sau mốc đầu", mocTrongLich.slice(1).every((m) => m.walkMin >= 1));
  const eats = L.buoi.flatMap((x) => x.meals);
  ok("lịch: giá món lấy đúng p25–p95 trong prices.json", eats.filter((e) => e.gia).every((e) => e.gia.lo === items[e.dishId].p25 && e.gia.hi === items[e.dishId].p95));
  ok("lịch: tổng ngày = khoảng giá các món có giá", L.lo === eats.reduce((s, e) => s + (e.gia?.lo || 0), 0) && L.hi === eats.reduce((s, e) => s + (e.gia?.hi || 0), 0));
  ok("lịch: refs không trùng, đúng dạng, có quán p2", new Set(L.refs).size === L.refs.length && L.refs.every((r) => /^(sight:\d+|place:[\w.-]+)$/.test(r)) && L.refs.includes("place:p1"));
  const { lapNganSach, quanCaoCap } = await import("./kehoach-chitiet.js");
  const venues = JSON.parse(readFileSync("./data/premium.json", "utf8")).venues;
  const cc = quanCaoCap(venues, "hoian-oldtown");
  ok("quán cao cấp: chỉ nhận dạng giá công bố 'a–b đ/người', bỏ buffet/'từ…'/theo món", cc.length === 2 && cc.every((v) => v.lo > 0 && v.hi >= v.lo) && !cc.some((v) => /Red Bean|Home Hoi An|Temple|Morning Glory/.test(v.name)));
  const dayN = (n) => Array.from({ length: n }, (_, i) => ({ meals: i === 0 ? ["banh-mi"] : [], stops: [] }));
  const base = { items, dishes, nhomOf: nhom, soThich: ["noodles", "coffee"], zone: "hoian-oldtown", venues };
  const r1 = lapNganSach({ ...base, days: dayN(3), budget: 5_000_000 });
  ok("lấp ngân sách: tiền ăn cận trên gần ngân sách (≥80%) và không vượt", r1.hi >= 4_000_000 && r1.hi <= 5_000_000);
  const r2 = lapNganSach({ ...base, days: dayN(2), budget: 3_000_000 });
  ok("lấp ngân sách 3 triệu/2 ngày: ≥ 90% và vượt cận trên tối đa 10% (3,3 triệu)", r2.hi >= 2_700_000 && r2.hi <= 3_300_000 && r2.days.some((d) => d.premium));
  ok("không lặp món trong cả kế hoạch, mỗi ngày ≤ 5 món", (() => { const a = r1.days.flatMap((d) => d.meals); return new Set(a).size === a.length && r1.days.every((d) => d.meals.length <= 5); })());
  const r3 = lapNganSach({ ...base, days: dayN(2), budget: 0 });
  ok("không có ngân sách: giữ nguyên kế hoạch", r3.added === 0 && r3.days.map((d) => d.meals.length).join() === "1,0");
  const r4 = lapNganSach({ ...base, days: dayN(1), budget: 300_000 });
  ok("ngân sách nhỏ: không có bữa cao cấp, cận trên ≤ ngân sách", r4.hi <= 300_000 && r4.days.every((d) => !d.premium));
  const { docMucTieu } = await import("./kehoach-parse.js");
  const { kiemAI: kiem, loiNhacKeHoach: loi, WHY_MAX_SAU: WS } = await import("./khungchi.js");
  const mt = docMucTieu("Mình muốn ghé Chùa Cầu và ăn cao lầu, mì quảng nữa", { landmarks: geo.landmarks, dishes, items });
  ok("tệp đính kèm: nhận ra nơi và món đã nhắc, chỉ trả mã có thật", mt.sights.includes("sight:0") && mt.dishes.includes("cao-lau") && mt.dishes.includes("mi-quang") && mt.sights.every((r) => /^sight:\d+$/.test(r)));
  ok("tệp đính kèm: từ quá ngắn không khớp bừa", docMucTieu("bun pho com", { landmarks: geo.landmarks, dishes, items }).dishes.length === 0);
  const dai = "A calm morning around the old quarter. " + "x".repeat(300);
  const raw = { days: [{ meals: ["cao-lau"], stops: [], why: dai }] };
  ok("kiemAI: câu lý do thường ≤ 120, Deep research ≤ 260 ký tự", kiem(raw, { dishIds: new Set(["cao-lau"]), days: 1 }).days[0].why.length === 120 && kiem(raw, { dishIds: new Set(["cao-lau"]), days: 1, whyMax: WS }).days[0].why.length === 260);
  const pr1 = loi({ zoneName: "Hội An", days: 2, soThich: ["noodles"], mon: [{ id: "cao-lau", vi: "Cao lầu", en: "" }], moc: [{ ref: "sight:0", name: "Chùa Cầu", at: [15.877117, 108.326023] }], sau: true });
  ok("lời nhắc Deep research có toạ độ mốc và hướng dẫn suy luận; bản thường không có", /15\.8771,108\.3260/.test(pr1) && /Group the SIGHTS/.test(pr1) && !/Group the SIGHTS|15\.8771/.test(loi({ zoneName: "Hội An", days: 2, mon: [], moc: [{ ref: "sight:0", name: "Chùa Cầu", at: [15.877117, 108.326023] }] })));
  const apiSrc = readFileSync("./api/ke-hoach.js", "utf8");
  ok("api ke-hoach: Deep research có hạn mức riêng và vẫn không nhận chữ tự do", /ke-hoach-sau/.test(apiSrc) && !/req\.body\??\.(text|prompt|message|q)\b/.test(apiSrc));
  const { dichChuoi } = await import("./i18n-dom.js");
  setLang("ko");
  ok("lưới dịch: tên vùng, số liệu và câu viết cứng đổi sang tiếng Hàn", dichChuoi("Hoi An · Old Town") === "호이안 · 구시가지" && dichChuoi("24 km away · in this app") === "24 km 거리 · 앱 내"
    && dichChuoi("Old Town · 34 sights") === "구시가지 · 34 곳" && dichChuoi("16 km away") === "16 km 거리" && dichChuoi("Fair Price") === "적정가" && dichChuoi("Hoi An!") === "호이안!");
  ok("lưới dịch: câu có tên vùng và mẫu nguồn", dichChuoi("Straight-line distances from Hoi An Old Town.") === "직선거리 기준: 호이안 구시가지." && dichChuoi("Prices reported by external sources (49)") === "외부 출처에서 보고된 가격 (49)");
  ok("lưới dịch: tên món/quán và câu lạ giữ nguyên (không đụng dữ liệu)", dichChuoi("Cao lầu") === null && dichChuoi("Quan Cao Lau Ba Le") === null && dichChuoi("Some random sentence here") === null);
  setLang("vi");
  ok("lưới dịch: tiếng Việt", dichChuoi("Hoi An · Old Town") === "Hội An · Phố cổ" && dichChuoi("38 km away") === "38 km");
  setLang("en");
  ok("lưới dịch: tiếng Anh thì không đổi gì", dichChuoi("Hoi An · Old Town") === null);
  const { diaChiGon } = await import("./kehoach-chitiet.js");
  ok("địa chỉ gọn: bỏ tên quán lặp và Việt Nam, giữ số nhà/phố/thành phố", diaChiGon("Cao Lầu Hồng", "Cao Lầu Hồng, 18 Thái Phiên, Hội An, Đà Nẵng, Việt Nam") === "18 Thái Phiên, Hội An, Đà Nẵng" && diaChiGon("X", "1 Phố A, Hội An") === "1 Phố A, Hội An");
  ok("địa chỉ gọn: bỏ mã bưu chính cuối địa chỉ", diaChiGon("X", "280 Hoàng Diệu, Hải Châu, Đà Nẵng 550000, Việt Nam") === "280 Hoàng Diệu, Hải Châu, Đà Nẵng" && diaChiGon("X", "5 Phố B, Hà Nội 10000") === "5 Phố B, Hà Nội");
  setLang("ko");
  ok("lưới dịch: tên mốc có chứa tên vùng (Hoi An Market) không bị dịch từng mảnh", dichChuoi("Hoi An Market") === null && dichChuoi("Quan Cao Lau Ba Le") === null);
  setLang("en");
  const src2 = readFileSync("./kehoach-chitiet.js", "utf8");
  ok("lịch chi tiết không có từ cấm", !/fair price|tiết kiệm được|you saved|công bằng|xác thực/i.test(src2));
}

console.log("\n════════════════════════════════════════════");
console.log(`${pass} pass · ${fail} fail\n`);
process.exit(fail ? 1 : 0);
