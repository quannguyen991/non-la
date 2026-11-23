# Ảnh tham chiếu cho các mốc chưa có ảnh (20/11/2026)

Mục tiêu: 52/184 mốc trong `data/maps.json` chưa có ảnh (`assets/sights/`). Quy tắc: công trình thật phải vẽ **giống thật**, nên mỗi mốc chỉ vẽ khi có ảnh tham chiếu mở (Wikimedia Commons) để đưa cho ChatGPT.

## Kết quả tra cứu
Tra Commons (API `list=search`, vùng tệp) cho 25 mốc đại diện: **gần như không có ảnh**. Kết quả trả về là sách/PDF/bản đồ cũ hoặc ảnh của nơi khác (nhiễu từ khoá). Chỉ có **một** mốc có ảnh tham chiếu dùng được:

| Mốc | Tệp Commons | Giấy phép | Tác giả |
|---|---|---|---|
| Chùa Long Thơ (Đà Nẵng, `danang-hanriver` idx 19) | `Danang Chuà Long Tho 1 sept2019.jpg` (2560×1920) và `…2…` (1920×2560) | CC BY-SA 4.0 | Contributeur2019 |

Cổng chùa đô thị kẹp giữa hai nhà: mái ngói đỏ xám cong, bảng đỏ sẫm, hai tay đỡ kem hình cuộn, cột gạch đỏ với sư tử đỏ, cổng sắt có hai bánh xe Pháp luân vàng, tháp hai tầng mái vàng phía sau.

Không tìm được nguồn mô tả đáng tin cho Masjid Al Rahim (Wikipedia chỉ nói chung chung, hai nguồn khác nhau về địa chỉ). Các bia kỷ niệm, miếu, công viên, chợ nhỏ, cầu nhỏ ở Huế/Đà Nẵng/TP.HCM không có ảnh mở.

## Thử nghiệm đã làm
Đưa ảnh Chùa Long Thơ lên ChatGPT bằng `upload_image` (ô tệp "Đính kèm ảnh") kèm prompt mô tả công trình, nhờ vẽ ảnh MỚI cùng cổng chùa ở góc khác. Đã tải lên được (có cảnh báo "không đủ dung lượng lưu tệp" của tài khoản — đóng hộp thoại, ảnh vẫn đính kèm). **ChatGPT trả lời đã hết hạn mức tạo ảnh của gói Plus, đặt lại sau ~7 giờ** (sau ~45 ảnh trong ngày), nên chưa có ảnh.

## Làm tiếp khi hạn mức đặt lại
1. Mở tab ChatGPT, `ctrl+a`+Delete ô soạn (bản nháp bị đồng bộ), đính ảnh tham chiếu, gửi prompt ở trên.
2. Lấy ảnh bằng overlay + chụp màn hình `scale` 1, lưu `assets/sights/chua-long-tho.jpg` (1024×640), gắn `img:"chua-long-tho"` cho mốc idx 19 của `danang-hanriver` trong `data/maps.json`, `node test.mjs`.
3. Ghi nguồn tham chiếu (bảng trên) vào chú thích nếu muốn ghi công; ảnh cuối là ảnh AI mới, không sao chép ảnh gốc.
4. Muốn vẽ thêm mốc nào: gửi ảnh tham chiếu thật (hoặc tên nguồn) cho từng nơi.
