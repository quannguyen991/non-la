# Prompt cho Antigravity — tải nốt ảnh quán từ Google Maps (Nón Lá)

Dán nguyên khối bên dưới vào Antigravity.

---

Bạn làm việc trong repo `D:\Claude\nón lá\nonla-app` (PWA du lịch Việt Nam "Nón Lá"). Chỉ làm một việc: **tải ảnh bìa thật từ Google Maps cho các quán còn thiếu ảnh**. Không sửa code giao diện (`app.js`, `ui-kit.css`, …), không commit, không deploy.

## Hiện trạng
- `data/_crawl/quan-an-google-maps.json` có 1880 quán: `name`, `address`, `province`, `maps_url`, `place_id`, `photo`.
- Ảnh đã có nằm ở `assets/quan/gmaps-<place_id>.jpg`; trường `photo` của quán trỏ tới `assets/quan/gmaps-<place_id>.jpg`.
- Còn khoảng **656 quán chưa có ảnh** (đã tải thêm 96 quán, 27 quán Maps chỉ có Street View nên bỏ qua, phần còn lại chưa thử). Đừng tin trường `photo` — hãy kiểm tệp có thật trên đĩa rồi mới tính danh sách thiếu.
- Thứ tự ưu tiên: Hội An → Hà Nội → TP.HCM → Đà Nẵng → Huế → các tỉnh còn lại.
- Lần chạy trước bị Google chặn bằng CAPTCHA giữa chừng. Nếu gặp CAPTCHA: dừng, báo người dùng tự giải; **không tìm cách vượt**.

## Cách làm
1. Lập danh sách quán thiếu ảnh (tệp không tồn tại trên đĩa) và bỏ những quán đã ghi trong `data/_crawl/anh-quan-that-bai.json` nếu tệp này có và lý do là "chỉ có Street View".
2. Với mỗi quán mở `maps_url`, lấy **ảnh bìa của chính quán đó** (ảnh đầu của nơi này, không phải quán lân cận). Lưu JPG, cạnh dài ≤ 800 px, vào `assets/quan/gmaps-<place_id>.jpg`.
3. Chỉ nhận ảnh khi chắc đúng quán (khớp tên/địa chỉ). Bỏ qua: Street View, ảnh bản đồ, logo, ảnh có người rõ mặt. Không dùng ảnh AI sinh, không bịa.
4. Chạy theo lô nhỏ (~20 quán), giãn cách vài giây giữa các request, thử trước ~10 quán rồi mới chạy lớn.
5. Sau mỗi lô: cập nhật `photo` trong `data/_crawl/quan-an-google-maps.json` cho quán thành công (chỉ đổi trường này, giữ nguyên UTF-8, không định dạng lại cả tệp); ghi quán thất bại và lý do (`streetview`, `khong-khop`, `captcha`, `loi-mang`) vào `data/_crawl/anh-quan-that-bai.json`.
6. Cuối cùng báo: số quán đã thêm, số còn thiếu, số thất bại theo lý do.

## Ràng buộc
- Chỉ thêm ảnh trong `assets/quan/` và sửa hai tệp JSON nói trên.
- Thư mục có nhiều phiên cùng làm: chạy `git status` trước, không đụng tệp khác.
- Nếu `data/_crawl/quan-an-google-maps.json` đổi giữa chừng do phiên khác, đọc lại trước khi ghi.
