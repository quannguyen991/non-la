# Nón Lá — tiến độ (22/11/2026)

Chưa commit, chưa deploy. 184 tệp đổi (105 sửa, 79 mới, chưa tính `data/_crawl`). `node test.mjs`: **1390 pass, 0 fail**. `audit.js` ở 375×812: **234/234** (chạy 21/11, sau khi sửa audit cho khớp mã mới). Cache service worker: `nonla-v138`.

## 1. Hướng giao diện (đã chốt 20/11)
"Travel xanh trời" theo ảnh tham chiếu 28/32: nền xanh biển → trắng, thẻ trắng bo 26–32px, nút viên thuốc, chip vàng khi chọn, phông Plus Jakarta Sans (một họ, không Be Vietnam Pro), chữ ≥ 14px, icon nét đơn / ô pastel phẳng (đã bỏ icon gradient bóng và mọi thử nghiệm bố cục làm lại bị bác: bản đồ tràn màn, thanh danh mục 4 ô).
Bản mẫu hệ thống: `docs/phac-giao-dien/he-thong/` (ảnh `he-thong.png`). Quy hoạch: `docs/quy-hoach-giao-dien-2026.md`.

## 2. Giao diện đã đổi trong app thật (`ui-kit.css`, nạp sau mọi CSS khác)
- **Thanh tab:** viên thuốc nổi, chỉ icon (nhãn vẫn có cho trình đọc màn hình), tab chọn = ô đen, nút quét xanh có vòng trắng. Phiên ảnh làm bản v2 (21/11) đè lên; `ui-kit.css` có hai khối tab bar, khối sau thắng.
- **Header chung** (avatar chữ cái đầu + viên thuốc vùng + nút tròn) và **tiêu đề hai độ đậm**: Nearby, Eat, You, Community.
- **Nearby:** bố cục cũ, vùng thành dropdown, chip lọc vàng, ô số liệu pastel.
- **Eat:** ô tìm kính mờ, 6 ô danh mục có ảnh món thật (lọc được), lưới thẻ món 2 cột.
- **You, Quét** (kính mờ trên nền xanh đêm), **Welcome + đăng nhập**, ngăn kéo bản đồ ảnh, lớp toàn màn hình (xoay ngược cho người bán, bảng khai, khảo sát, phiếu, ghi kèo), **bản web** (`web/ui-kit-web.css`, 10 trang).
- **Community kiểu Facebook** (phiên riêng): Tin theo vùng, Reels (video ≤ 15 s lưu trên máy), thanh tạo bài, thẻ bài ảnh lớn; không bịa lượt thích/người theo dõi.
- Chuỗi mới (9 ngôn ngữ): danh mục món, "Ready to explore", "Hungry in", "AI-generated image".

## 3. Tính năng mới (phiên riêng)
**Chuyến đi & Chi tiêu** — thẻ ở tab You, sổ chi tiêu, lộ trình theo ngày, AI lập kế hoạch có đường lui cục bộ, xuất trang chuyến (`chitieu.js`, `chuyendi*.js`, `lotrinh.js`, `khungchi.js`, `api/ke-hoach.js`). Spec: `docs/chi-tieu-chuyen-di-spec.md`. Model chỉ trả mã, số bám khoảng giá trong `data/`.

## 4. Ảnh
| | Trạng thái |
|---|---|
| Ảnh món | **77/77** thật xoá phông (`assets/food`) + 77 ô pastel đặc (`assets/food-tile`, sinh bằng `tools/make-food-tiles.py`) |
| Điểm đến trong ngày | **39/39** (`dt-*`), nhãn "AI-generated image" |
| Mốc tham quan | 116/167 tệp mới; **còn 51 mốc tranh màu nước** (chợ, chùa nhỏ, công viên, cầu…) |
| Ảnh quán không có ảnh thật | 3 tranh `illus/quan-*` còn tranh cũ |
| Icon ghim không phải món | còn icon màu nước |
| Màn mở đầu | đã bỏ tranh có người; dùng ảnh Chùa Cầu, nhà cổ Tấn Ký |

ChatGPT Plus báo hết hạn mức tạo ảnh (21/11, đặt lại sau ~10 giờ). Chrome Windows đã nối lại. Phiên ảnh đã chốt kế hoạch ~46 mốc / 12 bảng 2×2, chờ "làm tiếp". Tiến độ chi tiết: `anh-mon-that-tien-do.md` (thư mục ghi chú chung).

## 5. Còn lại trước khi deploy
1. Commit (184 tệp, nên chia nhiều commit: giao diện / ảnh / chuyến đi & chi tiêu / Community).
2. Đặt `KE_HOACH_MODEL` cho hàm AI kế hoạch; kiểm giới hạn tần suất.
3. Quyết định nhãn ảnh AI ("AI-generated image") cho mọi ảnh do AI tạo, không chỉ điểm đến trong ngày.
4. Thử quay video thật ở Reels và quét bằng camera thật (trình duyệt trong app chặn camera).
5. Xem nốt slide 2–4 Welcome; bản web ở khổ máy tính rộng.
6. **Nội dung cần sửa:** slide 2 Welcome có thẻ minh hoạ "Fair price · 34 scans nearby" là số mô phỏng, trái nguyên tắc không in số app không đo được; 11/29 bài mẫu Community lệch khoảng giá mới.
7. 51 mốc + 3 ảnh quán + icon ghim khi ChatGPT mở lại hạn mức (hoặc dùng ảnh Commons cho mốc nổi tiếng).
