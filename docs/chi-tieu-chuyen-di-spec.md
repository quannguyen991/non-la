# Mục “Chuyến đi & Chi tiêu” — spec (19/11/2026)

Trạng thái: **chờ người dùng chọn bản phác A / B / C** (xem `docs/phac-chi-tieu/index.html`, ảnh `phac-3-huong.png`, khổ 390px). **Chưa có dòng mã app nào được viết.** Khi chọn xong mới dựng; spec này là hợp đồng để dựng.

Yêu cầu gốc: “làm thêm phần chi tiêu, quản lý chi tiêu, AI lên plan chi tiêu, lộ trình địa điểm, chuyến đi.”

## 1. Hiện trạng đã khảo sát (đừng viết lại những thứ này)

| Có sẵn | Ở đâu | Dùng lại thế nào |
|---|---|---|
| Khoảng giá món × vùng (p25/p50/p75/p95, VND) | `data/prices.json` (6 vùng, 77 món, `_fx` = 26.100 ₫/$, 2026-08) | **Nguồn duy nhất** của mọi con số AI đề xuất. Vẫn mang cờ `seed`: là khoảng tham khảo, chưa khảo sát thực địa |
| Tuyến đi bộ, đo mét/phút từ toạ độ (4,2 km/h, làm tròn lên) | `route.js` (`resolveRoute`, `progressAt`), `data/maps.json` → `routes`, `landmarks` | Lộ trình theo ngày = một “định nghĩa tuyến” do người dùng/AI chọn `sight:<i>` / `place:<id>`; không sao chép toạ độ. Lantern Walk Hội An đo thật: 4 mốc, 860 m, 13 phút |
| Điểm đến trong ngày | `data/trips.json`, `tripsSectionHTML()` ở `app.js:2728` | Gợi ý mốc cho lộ trình. Vé/thời gian ở đó là **viết tay**, không in thành số của chuyến |
| Nhật ký quét (IndexedDB `nl-history`, `rid` tự tăng, bản ghi `scan` có `id` món, `price`, `zone`, `mode` menu/cash/bill/dish) | `history.js`, `journal` ở `app.js:488` | Nguồn “ghi chi tiêu từ lượt quét”; **không** đổi `keyPath`, không thêm loại vào `KINDS` của kho đó |
| Phân tích bữa ăn, đối chiếu hoá đơn, phụ thu | `phantichbua.js`, `tong`/`canhBaoThucDon` | Tổng bữa → một khoản chi (người dùng bấm lưu) |
| Trang chuyến đi tự chứa (HTML một tệp, không mạng, không phông tải về, lõi thuần) | `hanhtrinh.js` | **Mẫu** cho “xuất trang chuyến”: cùng ba luật (chỉ dữ liệu của người đọc; tự chứa; lõi thuần). Phông phải là phông hệ thống có glyph Việt (không Georgia) |
| Hàm AI sau chốt chặn chung | `api/_chan.js` (`NGUON`, `cors`, `quaTai`, `cauHinh`, `goiModel` có dự phòng), `api/tro-ly.js`; bản `functions/api/*` cho Cloudflare Pages | Hàm mới `api/ke-hoach.js` + `functions/api/ke-hoach.js` theo đúng khuôn |
| Thanh tab icon-only: Nearby · Eat · [Quét] · Community · You | `TABS` ở `app.js:4910` | Xem §3 |
| Lớp giao diện Trời Sông | `ui-kit.css` (phiên khác đang sửa) | Chỉ **dùng** token/thẻ/nút của nó, không sửa tệp đó |

Hạ tầng sống hôm nay: bản chạy là **Cloudflare Pages `nonla-etm.pages.dev`**; Vercel bị khoá thanh toán; khoá codex (`TRO_LY_MODEL`) chết; cổng `home.ai-box.vn` (Qwen) chạy được nhưng phải `enable_thinking:false`. Nên hàm mới phải **chịu được việc model tắt** (§6.3).

## 2. Bất biến (không phá — từ ghi nhớ `non-la-*`)

1. **Chỉ in số đo được hoặc số chính người dùng nhập.** Cho phép: tổng/phân loại/còn lại **tính từ khoản người dùng ghi và ngân sách người dùng đặt**; mét, phút đi bộ **tính từ toạ độ**; khoảng giá p25–p95 **lấy từ `prices.json`**. Cấm: “bạn tiết kiệm X”, sao/điểm/xếp hạng chuyến, “ngân sách hợp lý/đắt”, cỡ mẫu, so với người khác.
2. **Con số AI đề xuất nằm trong khoảng giá thật và mang nhãn “ước tính”.** Cách bảo đảm là kiến trúc, không phải lời nhắc: **model không bao giờ phát ra con số được hiển thị** (§6.2).
3. Không gọi cơ sở nào là lừa đảo, không phán xét quán; gợi ý là **món**, không phải “quán tốt nhất”. Không gán nhãn Đúng Giá bằng tay (nhãn vẫn suy từ lượt quét, `coso.js`).
4. Không dùng `fair price` / `công bằng` / `xác thực` trong bất kỳ chuỗi hiển thị nào (phép thử quét chuỗi).
5. Tỷ giá luôn ghi là **tham khảo, không phải tỷ giá quầy đổi**, kèm tháng `asOf`.
6. Dữ liệu chuyến/chi tiêu **ở máy**, không tài khoản, không lên máy chủ (khác nhật ký: không có đường sync). Xuất là hành động chủ ý của người dùng.
7. Chữ ≥ 14px, phông Plus Jakarta Sans (cấm Be Vietnam Pro), icon nét một màu trên ô pastel phẳng (không gradient bóng), không AI vẽ người.
8. Mọi chuỗi UI qua `T()`; chuỗi mới có đủ 9 ngôn ngữ (phép thử bắt thiếu). `node test.mjs` xanh.

## 3. Chỗ đặt và ba bản phác

| | A · Tab “Trip” | B · Ví chi tiêu | C · Lộ trình trên bản đồ |
|---|---|---|---|
| Lối vào | Tab riêng; **thay Community** (Community chuyển vào You) | Thẻ lớn đầu tab You | Chế độ “Trip” trong tab Nearby |
| Trọng tâm | Chuyến đi (tiền + ngày + bản đồ trong một chỗ) | Tiền: số lớn, vòng loại chi, cột theo ngày | Bản đồ + ảnh; tiền chỉ là chip “còn lại” |
| Đụng thanh dưới | Có (đổi 1 tab) | Không | Không |
| Nổi bật khi thi | Cao nhất | Thấp | Cao (trông giống app du lịch nhất) |
| Rủi ro | Dọn Community, đổi `TABS`, audit | Mục nằm sâu một chạm | Ghi/xem chi tiêu yếu hơn |
| Công dựng | Lớn nhất | Nhỏ nhất | Vừa |

**Khuyến nghị: ghép “khung B + màn bản đồ của C”, không đổi thanh dưới.** Lý do: bất biến chức năng của quy hoạch giao diện (giữ nguyên 5 tab) và `audit.js` đang 249/249 xanh; mục mới vào qua You (thẻ “Hội An trip”) **và** một nút Trip trên bản đồ Nearby, hai lối vào cùng mở một màn. Nếu người dùng muốn nổi nhất khi thi thì chọn A và chấp nhận dọn Community — đó là việc của người dùng, không phải của tôi.

Phần chung của cả ba (không phụ thuộc bản chọn): lõi dữ liệu, AI plan, lộ trình, xuất trang.

## 4. Mô hình dữ liệu (cục bộ, kho riêng)

IndexedDB mới **`nl-trip`** (bài học `history.js`: không nhét store vào kho cũ để khỏi bump `VERSION` và vướng `onblocked`). Mọi ghi đều gọi-rồi-quên, đọc có bản sao trong bộ nhớ như `journal`.

```
trips:    { id, name, zone, start:"YYYY-MM-DD", days:1-14, budgetVnd|null, createdAt, plan|null }
expenses: { rid(tự tăng), tripId, ts, day:1..n, cat:"food|move|ticket|stay|shop",
            vnd, orig:{cur,amt,rate,asOf}|null, label, src:"manual|scan|meal",
            scanRid|null }          // scanRid trỏ lượt quét trong nl-history, không sao chép ảnh
stops:    { tripId, day, order, ref:"sight:<i>"|"place:<id>" }   // lộ trình theo ngày
```

- **VND là sự thật.** Nhập USD thì lưu `vnd = round(amt × rate)` cùng `orig`; đổi tỷ giá sau này không sửa khoản cũ.
- Một khoản **không bắt buộc** gắn chuyến (chi tiêu lẻ) — `tripId:null`.
- Xoá một khoản/chuyến là xoá thật, có xác nhận; xuất JSON toàn bộ để người dùng tự giữ.

## 5. Lõi thuần (mới, có phép thử trong `test.mjs`, không đụng DOM)

- `chitieu.js`: `tong`, `theoLoai`, `theoNgay`, `conLai(budget, khoan)`, `quyDoi(vnd, fx)`, `nhapNgoaiTe(amt, cur, fx)`. Không có hàm nào trả “đánh giá”.
- `lotrinh.js`: `dungTuyen(stopsCuaNgay)` → định nghĩa cho `route.js`; `tomTatNgay` (mét, phút, số mốc). Mốc hỏng bị bỏ, như `resolveRoute`.
- `khungchi.js`: `khungNgay(zone, monIds, prices)` → `{lo, giua, hi}` = tổng p25 / p50 / p95 các món. Luôn trả khoảng; không có hàm trả một con số “nên chi”. Thiếu ô giá thì bỏ món đó **và nói thiếu**, không điền.
- `chuyendi-trang.js`: dựng HTML tự chứa (mẫu `hanhtrinh.js`): chuyến, ngày, mốc, tổng chi do người dùng ghi, khoảng ước tính nếu có (gắn nhãn).

## 6. AI lập plan chi tiêu

### 6.1 Vào / ra
Vào: `zone`, `days` (1–7), `budgetVnd`, `interests` — **tập đóng** (street food, coffee, sweet, seafood, vegetarian…), **không có ô gõ tự do** (không có đường cho chỉ dẫn lạ lọt vào).
Ra (model): `{ days:[{ meals:[dishId…], stops:["sight:<i>"…] }] }` và **một câu lý do ngắn mỗi ngày** (chữ, không số).

### 6.2 Kiến trúc chống bịa số
1. Máy chủ ghép ngữ cảnh gồm **danh sách `dishId` hợp lệ của vùng** (đủ để chọn, không gửi giá cho model chọn theo tiền).
2. Máy chủ **kiểm đầu ra**: mọi `dishId` phải thuộc `prices.zones[zone].items`; mọi `ref` phải tồn tại; ngày đúng số; loại bỏ phần thừa. Sai là bỏ phần sai, không sửa số.
3. **Con số hiển thị luôn do app tính lại** từ `prices.json` bằng `khungchi.js` — không bao giờ lấy số từ lời model. Câu lý do bị quét chuỗi: có chữ số hoặc “₫/VND/$/đồng” thì **bỏ câu**.
4. Mỗi con số mang `≈ estimate` + dòng chân “From Nón Lá price ranges (reference, not surveyed)” khi ô còn cờ `seed`.
5. Ngân sách người dùng đặt chỉ dùng để **so tổng khoảng ước tính với ngân sách bằng phép trừ**, không phán “đủ/thiếu”: hiện “khoảng ước tính / ngân sách” cạnh nhau, người dùng tự đọc.

### 6.3 Hàm và vận hành
- `api/ke-hoach.js` + `functions/api/ke-hoach.js`: tái dùng `NGUON`, `cors`, `quaTai(req,"ke-hoach",8)` (mỗi lượt gọi một model dài hơn trợ lý nên trần thấp hơn 20), `cauHinh("KE_HOACH_MODEL")`, `goiModel` (có thử lại + cổng dự phòng). Khoá chỉ ở biến môi trường; client không giữ khoá.
- `GET` trả `{on}` như `tro-ly`. **Model tắt/lỗi → app vẫn lập được plan bằng luật cục bộ** (`khungchi` + chọn món theo `interests`, mốc theo khoảng cách), nút ghi “Make plan” không hứa AI; chữ “AI” chỉ hiện ở kết quả khi model thật sự trả lời. Đây cũng là đường lui khi cổng chết như 19/11.
- Env cần đặt khi deploy: `KE_HOACH_MODEL` (trỏ cổng ai-box, `NHAN_MON_EXTRA={"enable_thinking":false}` đã có). **Deploy chưa làm, chưa được yêu cầu.**
- Đo trước khi tuyên bố: ghi vào `docs/` tỉ lệ phản hồi có `dishId` hợp lệ và độ trễ trên mẫu nhỏ; chưa đo thì không nói “chính xác”.

## 7. Màn hình (chung, theo bản được chọn)

1. **Trang chuyến**: tên + ngày + vùng; số lớn “đã chi” (≈ USD kèm nhãn tham khảo); thanh ngân sách (chỉ khi người dùng đặt); chip Day 1…n; lịch ngày: mốc ảnh bo, “n phút đi bộ” giữa các mốc (tính), món/bữa với khoảng giá; nút **+** ghi khoản, nút **✦** lập plan.
2. **Ghi khoản** (ngăn kéo): số lớn, ₫/$, 5 loại (ô pastel icon), ngày/chuyến, lối tắt “Scan bill” và 2–3 lượt quét gần nhất (chạm là điền sẵn món + giá đã đọc, người dùng sửa được), bàn số, Lưu.
3. **Lập plan AI** (ngăn kéo): ngân sách, số ngày, vùng, chip sở thích, “Make plan”; kết quả theo ngày với thanh khoảng p25–p95 và vạch p50 từng món.
4. **Lộ trình trên bản đồ** (từ `bigmap.js`/`citymap.js`): ghim ảnh có số, đường chấm, thẻ mốc cuộn ngang, chip mét/phút/số mốc.
5. **Xuất trang chuyến**: một tệp HTML tự chứa (`chuyendi-trang.js`).
6. Rỗng: một câu + một nút (“Start a trip”). Không minh hoạ người.

Nội dung chữ tối thiểu: nhãn một–hai từ, không đoạn giải thích; chữ phụ ≤ một câu.

## 8. Tệp sẽ thêm / đụng

Mới (không xung đột phiên khác): `chitieu.js`, `lotrinh.js`, `khungchi.js`, `chuyendi-trang.js`, `chuyendi.js` (lưu trữ `nl-trip`), `chuyendiui.js` (màn hình), `chuyendi.css`, `i18n-chuyen-di.js` (9 ngôn ngữ, import vào `i18n.js`), `api/ke-hoach.js`, `functions/api/ke-hoach.js`.
Đụng tệp dùng chung, mỗi chỗ **kiểm `git status` trước**: `app.js` (lối vào + gọi module), `i18n.js` (1 dòng import), `sw.js` (thêm vào danh sách tiền lưu + tăng phiên bản), `index.html` (modulepreload nếu cần), `test.mjs` (thêm phép thử). **Không sửa** `ui-kit.css`.

Phép thử phải có: `conLai` chỉ là phép trừ; `quyDoi` giữ VND làm gốc; `khungNgay` luôn nằm trong [Σp25, Σp95] và bỏ món thiếu giá; bộ kiểm đầu ra AI loại id lạ và câu có số; quét chuỗi cấm (`fair price`, `công bằng`, `xác thực`, “saved”, “tiết kiệm”); chuỗi mới đủ 9 ngôn ngữ; trang xuất không có `<link>`/`<script src>`/`http`.

## 9. Thứ tự dựng (sau khi chọn bản)
1. Lõi thuần + phép thử + kho `nl-trip`.
2. Trang chuyến + ghi khoản (+ lối tắt từ lượt quét).
3. Lộ trình trên bản đồ + tính phút/mét.
4. Hàm `ke-hoach` + ngăn kéo AI plan + đường lui cục bộ.
5. Xuất trang chuyến.
6. Dịch 9 ngôn ngữ, `audit.js` ở 375×812, chụp 390px và máy tính, `node test.mjs`.
Mỗi bước chạy được và kiểm riêng; không commit/deploy khi chưa được yêu cầu.

## 10. Việc cần người dùng quyết
1. **Chọn bản A / B / C** (hoặc ghép; tôi khuyên “B + bản đồ của C”).
2. Có chấp nhận **dọn Community vào You** không (chỉ cần nếu chọn A).
3. Có muốn **giữ đường lui cục bộ** khi AI tắt (tôi khuyên có — cổng model hiện đang mong manh).
4. Hiển thị USD cạnh VND mọi nơi, hay chỉ ở trang chuyến và ghi khoản (tôi khuyên: chỉ hai nơi đó để bớt số).

## 11. Ngoài phạm vi
Đặt phòng/vé thật, thanh toán, đồng bộ đám mây/tài khoản, chia tiền nhóm, nhắc chi tiêu, so sánh với người dùng khác, mọi phán đoán “hợp lý/đắt” của chuyến.
