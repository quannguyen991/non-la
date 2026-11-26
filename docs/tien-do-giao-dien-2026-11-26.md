# Nón Lá — tiến độ (26/11/2026)

Thay cho bản 24/11. Đã **commit** (`8fd3645`, sau đó phiên khác thêm `e81be88`) và **deploy** lên `https://nonla-etm.pages.dev` (Cloudflare Pages, dự án `nonla`, bản `a808088d`). Chưa push GitHub. `node test.mjs`: **1435 pass, 0 fail**. `audit.js` ở 375×812: **233/233**. Cache service worker `nonla-v150`.

## Đã xong từ 24/11
- **Plan with AI nâng cấp** (`kehoach-chat.js`, `kehoach-chitiet.js`, `kehoach-parse.js`, `khungchi.js`, `api/ke-hoach.js`):
  - lịch theo buổi (sáng/trưa/chiều/tối), mốc có số phút đi bộ, giá lấy từ `data/prices.json`;
  - quán chọn theo điểm sao (có tính số lượt đánh giá), kèm địa chỉ đầy đủ và nút mở Google Maps; quán thấp hơn 4,0 sao chỉ dùng khi không còn quán đạt;
  - ngân sách lấp gần kịch trần, có thể thêm một nhà hàng cao cấp;
  - **Deep research** (nút bật dưới ô nhập): 5 bước tiến độ, model nhận toạ độ + hướng dẫn suy luận, 2 quán thay thế mỗi món, khối "How this plan was checked", hạn mức máy chủ riêng 3 lượt;
  - **đính kèm ảnh/tệp** (ảnh đọc chữ bằng Tesseract tại máy; `.txt/.md/.csv/.json`), tối đa 3 tệp;
  - **nhớ ngữ cảnh cuộc trò chuyện** (26/11): nơi đi, số ngày, ngân sách, sở thích, số người, điểm/món đã nhắc được giữ cho các tin sau; "thêm 1 ngày" cộng dồn; đổi nơi thì bỏ phần nhớ cũ; nút làm mới xoá bộ nhớ.
- **Đa ngôn ngữ:** lưới tự dịch chuỗi viết cứng (`i18n-dom.js`, `i18n-phu.js`); kiểm sâu tiếng Hàn, 7 ngôn ngữ còn lại mới qua test chuỗi.
- **Mượt hơn:** thẻ hiện lần lượt chỉ 8 thẻ đầu, `content-visibility` cho thẻ ngày/bài đăng; bỏ `backdrop-filter` ở nhãn/nút lặp lại; nút trợ lý kiểm vị trí 4 giây/lần lúc rảnh; ảnh danh sách `lazy` + `decoding=async`. Chưa đo khung hình.
- **Ảnh:**
  - sự kiện và vui chơi: 356 ảnh Google tải về `assets/su-kien/` (trước đó gọi thẳng link Google nên nhiều thẻ trống), 22 điểm link hết hạn đã sinh bằng Codex CLI (`photo_ai`);
  - mốc tham quan: sinh thêm 48 ảnh (`assets/sights/`), còn 180/184 có ảnh — 4 mục còn lại không phải địa điểm ("0 km", "Hướng đi …", "Vòng xoay …");
  - thẻ "Đi trong ngày": sửa lỗi ảnh co thành ô nhỏ do CSS trang Chuyến đi đè.
- Cache service worker: `nonla-v148`.

## Số liệu ảnh hiện tại
| Nhóm | Có ảnh |
|---|---|
| Món | 77/77 |
| Chuyến đi trong ngày | 51/51 |
| Sự kiện + vui chơi | 378/378 |
| Mốc tham quan | 180/184 |
| Quán Google Maps | 1864/1880 |

## Còn lại
1. **16 quán thiếu ảnh** — phải là ảnh thật (không AI); cần Antigravity tải tiếp theo `docs/prompt-antigravity-anh-quan.md`. Hiện hiện ô chữ cái đầu.
2. **Soát ảnh:** ảnh quán Google Maps mới (có ảnh người rõ mặt, vài ảnh kém); 22 ảnh sự kiện + 48 ảnh mốc do AI sinh mới xem thử vài tấm.
3. **Đã thử thật (26/11):** Deep research (~8 s, có khối kiểm tra), đọc ảnh bằng OCR, nhớ ngữ cảnh Plan; địa chỉ quán đã bỏ mã bưu chính. Còn lại: Deep research dùng ~52% ngân sách ở ca Hội An 2 ngày/2 triệu.
4. Dịch: câu mô tả điểm tham quan và câu lý do của model vẫn tiếng Anh; "Day" ở tiếng Hàn, đơn vị trong `biengia.js`, bài đăng mẫu Community chưa dịch; bản dịch do máy soạn, chưa người bản ngữ duyệt.
5. `premium.json` (22 nơi cao cấp) chưa có trường ảnh nên app không hiện ảnh cho chúng.
6. Nội dung: số mô phỏng "34 scans nearby" ở Welcome; 11/29 bài mẫu Community lệch khoảng giá.
7. Đẩy GitHub; thử quay Reels/quét bằng camera thật (Browser pane chặn camera).
