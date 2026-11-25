# Nón Lá — tiến độ (24/11/2026)

Thay cho bản 22/11. Đã **commit** (git sạch, 0 tệp chờ) và **deploy** lên `https://nonla-etm.pages.dev` (Cloudflare Pages, dự án `nonla`). Chưa push GitHub. `node test.mjs`: **1402 pass, 0 fail**.

## Đã xong từ 22/11
- **Hiệu ứng chuyển tác vụ** (`ui-kit.css`, cuối tệp): trượt giữa tab, lớp toàn màn trượt lên, sheet mượt, thẻ hiện lần lượt, nhấn co nhẹ, tab nảy, nút Quét "thở", chat hiện dần. Tôn trọng `prefers-reduced-motion`. Kiểm DOM: không phần tử nào kẹt ẩn.
- **Trang "Plan with AI"** kiểu Gemini/ChatGPT (`kehoach-chat.js/.css`, `kehoach-parse.js`): gõ tự do → hiểu tại chỗ thành vùng/ngày/ngân sách/sở thích; không gửi chữ người dùng lên máy chủ.
- **Sửa bố cục bị đè:** màn lỗi camera (bỏ khung ngắm, thẻ kính + icon), dropdown chọn vùng (danh sách một cột, không cắt chữ), thẻ địa điểm không ảnh (ô màu riêng + chữ cái đầu thay 3 tranh chung lặp lại).
- **Ảnh quán Google Maps** (session `anh-quan-gmaps`): thêm ảnh bìa thật; hiện **1864/1880 quán** có ảnh trên đĩa, 16 thiếu (xem `data/_crawl/anh-quan-that-bai.json`). Google từng chặn bằng CAPTCHA, không vượt. Prompt giao Antigravity: `docs/prompt-antigravity-anh-quan.md`.
- **Ảnh mốc:** 3 mốc Hội An còn tranh màu nước đã vẽ nốt.
- **Máy tính bảng/máy tính** (session ảnh món): lưới món 3–5 cột, thanh tab dọc bên trái ≥1100px, thẻ chi tiết thành hộp thoại giữa.

## Còn lại
1. **Soát ảnh quán mới:** mẫu 60 ảnh thấy ít nhất 1 ảnh có người rõ mặt (trái luật) và 4 ảnh kém; chưa soát hết, và các ảnh đã lên bản sống.
2. Đặt `KE_HOACH_MODEL` cho hàm AI kế hoạch; thử trang Plan với model thật.
3. Đẩy GitHub (chưa push); bump cache `sw.js` nếu người dùng thấy giao diện cũ.
4. Thử quay Reels và quét bằng camera thật (Browser pane chặn camera).
5. Nội dung: số mô phỏng "34 scans nearby" ở Welcome slide 2; 11/29 bài mẫu Community lệch khoảng giá; nhãn "AI-generated image" cho mọi ảnh AI.
6. 51 mốc tranh màu nước + icon ghim còn lại khi ChatGPT mở hạn mức.
7. Chạy lại `audit.js` ở 375×812 sau các đợt sửa gần đây; xem lại bố cục máy tính do session khác làm (mình chưa kiểm).
