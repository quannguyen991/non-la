# Quy hoạch giao diện Nón Lá — hướng "sáng, kiểu Apple" (19/11/2026)

Trạng thái: **chờ người dùng chọn hướng A / B / C**. Chưa sửa mã app. Bản phác xem ở `docs/phac-giao-dien/index.html` (khổ 390px, mỗi hướng hai màn Nearby + Eat; dữ liệu lấy thật từ app).

## 1. Hiện trạng (khảo sát)
- PWA thuần, không build. Giao diện nằm ở `app.css` (150 KB), `welcome.css`, `you.css`, `community.css`, `foodmap.css`, `frames.css`, `web/web.css` (bản máy tính). `design.html` là bộ 10 màn hình cũ.
- Phong cách cũ: kem + ngọc bích + vàng đồng, họa tiết trống đồng, chữ tiêu đề **Playfair Display** (serif) + Inter. Thẻ viền vàng mảnh, thanh dưới đã là viên thuốc tối màu nổi, nút quét giữa là nón lá.
- Màn: Welcome (4 slide) → đăng nhập/tên → 5 tab **Nearby · Eat · [Quét] · Community · You**; lớp toàn màn hình: bản đồ lớn, bản đồ món, khảo sát giá, bảng khai, phiếu, ghi kèo, màn xoay ngược cho người bán; ngăn kéo `#sheet` dùng chung.
- Nhận xét: nội dung dày, tiêu đề nhỏ, chữ phụ 11–13px, viền vàng làm giao diện "bảo tàng" hơn là "app du lịch"; không có màu nhấn vui; icon tab là nét đơn sắc.
- Chưa chụp: tab Quét có camera (Browser pane chặn camera), các lớp toàn màn hình.

## 2. Hướng thẩm mỹ rút từ 14 ảnh tham chiếu
Nền gradient mềm (trời xanh / kem), thẻ trắng bo 24–34px bóng nhẹ, tiêu đề lớn đậm gọn, nhiều khoảng trắng, nút viên thuốc (đen hoặc màu nhấn), chip lọc tròn, thanh dưới kính mờ nổi, ảnh bo góc trong thẻ, bản đồ có thẻ ảnh làm ghim, nhóm ảnh xếp lớp; ảnh cuối: ô icon bo tròn nhiều màu, mascot/hình dán, emoji 3D.

## 3. Ba hướng (xem bản phác)
| | Nền | Nhấn | Thanh dưới | Hợp |
|---|---|---|---|---|
| **A · Trời Sông** | trời xanh → trắng | đen + ngọc bích | kính mờ trắng, tab đang chọn đen | sát ảnh tham chiếu nhất, gọn |
| **B · Kem Lá** | kem + lá non | lục non `#C6E25A` trên ngọc đậm | ngọc đậm đặc | giữ hồn nón lá/ngọc bích |
| **C · Kẹo Phố** | pastel hồng–đào–xanh | tím/hồng, ô icon nhiều màu | kính mờ, tab chọn hồng | sát ảnh cuối, nhộn, hợp bộ icon rực rỡ |

Gợi ý: **A làm nền + lấy ô icon màu và hình dán của C** (icon rực rỡ nhưng nền vẫn sáng, dễ đọc). Bản B nếu muốn giữ bản sắc cũ.

## 4. Token thiết kế (đề xuất chung, thay bằng biến `:root` mới `--nl-*`)
- **Phông**: tối đa 2 — `Inter` (thân) + `Bricolage Grotesque` (tiêu đề, số giá; có đủ dấu tiếng Việt, đã kiểm "Cao lầu", "Mì Quảng"). **Bỏ Playfair Display.** Cấm Be Vietnam Pro. Chữ nghiêng/trích dẫn: Newsreader nếu cần (chỉ chỗ rất ít).
- **Cỡ chữ** (px): nhỏ nhất 14 (chip, chú thích); thân 15–16; tiêu đề thẻ 18–20; tiêu đề màn 32–34; số giá 22–24. Thay mọi `font-size` < 14 trong `app.css` (hiện còn 8.5–13px).
- **Bo góc**: chip/nút `999px`; thẻ `24–28px`; khung bản đồ/ảnh lớn `30–34px`; ô icon `18–22px`; ảnh nhỏ `16–22px`.
- **Bóng**: thẻ `0 10px 28px -12px rgba(tông nền, .28)`; thanh dưới `0 18px 36px -10px rgba(0,0,0,.35)`. Không viền vàng trừ huy hiệu.
- **Khoảng cách**: lưới 4px; lề màn 18px; giữa thẻ 12px; vùng chạm ≥ 44px.
- **Màu ngữ nghĩa giữ nguyên ý nghĩa** (không đổi logic): xanh = trong khoảng giá, cam/đỏ = cao hơn khoảng giá, xám = chưa đủ dữ liệu. Chữ trên nền màu đạt 4.5:1.
- **Chuyển động**: sheet trượt 280ms ease-out, nút nhấn scale .97; tôn trọng `prefers-reduced-motion`.

## 5. Thành phần dùng chung (tệp mới `ui-kit.css`, nạp sau `app.css`)
`.k-card` (thẻ trắng bo lớn), `.k-pill` (nút viên thuốc: `--dark`, `--acc`, `--ghost`), `.k-chip` (+`.on`), `.k-glass` (kính mờ), `.k-photo` (ảnh bo góc + chữ lớp phủ), `.k-tile` (ô icon màu), `.k-dock` (thanh dưới nổi + nút quét tròn), `.k-sheet` (ngăn kéo: tay nắm, đỉnh bo 32px), `.k-stat` (số lớn + nhãn), `.k-stack` (ảnh xếp lớp cho nhóm món/điểm). Mỗi màn đổi dần từ lớp cũ sang lớp mới; không xoá CSS cũ cho tới khi màn cuối chuyển xong.

## 6. Bộ icon màu
- Đã có sẵn: 122 icon món/điểm vẽ màu nước (`assets/icons/*.webp`) — dùng làm ghim bản đồ và ô món; thêm nền ô màu để chúng nổi.
- Icon chức năng (Quét, Tiền, Hoá đơn, Món, Bản đồ, Nói, Nhật ký, Cộng đồng…): **vẽ SVG riêng**: ô bo gradient + ánh bóng + nét trắng 2px (bản phác đã dùng, hàm `ico()` trong `phac-giao-dien/index.html`), icon tab nét đơn; emoji hệ thống bị loại vì phẳng, xấu.
- Mascot/hình dán: vẽ bằng SVG mã (nón lá có mặt cười, đèn lồng, hoa giấy), **không dùng AI vẽ người**.
- Thanh dưới: icon 24px, nhãn 12→14px không cần; chỉ hiện nhãn cho tab đang chọn nếu thiếu chỗ.

## 7. Sơ đồ màn hình & điều hướng mới
Giữ nguyên 5 tab và mọi lối vào (bất biến chức năng):
- **Nearby** (tiêu đề lớn, chip vùng, thẻ bản đồ có ghim ảnh, hai ô số thật, cuộn tới danh sách điểm).
- **Eat** (tìm kiếm viên thuốc, chip loại món, thẻ món ảnh bo + giá lớn, hàng ngang điểm gần).
- **Quét** (nút tròn giữa dock; trong màn: 4 chế độ Menu/Cash/Bill/Dish thành 4 ô icon màu).
- **Community** (feed thẻ ảnh bo, chip Feed/Photo map).
- **You** (thẻ hồ sơ, ba ô số, "Coming up").
Lớp toàn màn hình (bản đồ lớn, khảo sát, bảng khai, phiếu, màn xoay ngược) đổi diện mạo sau cùng; **màn xoay ngược cho người bán giữ chữ rất lớn, nền sáng tương phản cao**.

## 8. Thứ tự thay (mỗi bước chạy được, chạy `node test.mjs` + chụp 390px và desktop)
1. Token + `ui-kit.css` + nền gradient + đổi phông (chưa đổi bố cục).
2. Dock/tab bar.
3. Nearby.
4. Eat + thẻ món + sheet kết quả (Menu/Cash/Bill/Dish).
5. Quét (4 chế độ).
6. You, Community.
7. Welcome/đăng nhập.
8. Lớp toàn màn hình: bản đồ, khảo sát, bảng khai, phiếu, ghi kèo, màn xoay ngược.
9. `web/*.html` (bản máy tính) dùng chung token.
10. `audit.js` ở 375×812 (hiện 249/249 xanh) + sửa test nếu có phép thử khớp CSS/chuỗi.

## 9. Bất biến (không đổi)
Nhãn Đúng Giá suy từ lượt quét (hôm nay hiện 0 nhãn là đúng), bảng khai không phải chứng nhận (cấm chuỗi `fair price`/`công bằng`/`xác thực`), bảng giá trước khi gọi món, khớp tên món chặt, không trộn phân khúc giá, không in số app không đo được. Mọi chuỗi UI giữ qua `T()`; không thêm chuỗi mới ngoài bộ i18n. Chỉ đổi diện mạo.

## 10. Rủi ro
`app.css` 150 KB dùng `--disp` (Playfair) ở ~50 chỗ — đổi biến một lần rồi rà từng chỗ; vài phép thử/`audit.js` đo kích thước (vùng chạm 44px, khối bản đồ ≥ 260px) cần chạy lại sau từng bước; ảnh icon màu nước nền kem cần khung ô màu để không "bẩn" trên nền xanh.
