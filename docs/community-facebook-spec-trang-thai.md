# Community kiểu Facebook — trạng thái dựng (21/11/2026)

Spec gốc: `community-facebook-spec.md`. Hướng đã chọn: **B (ảnh trước, chữ sau) + thanh tạo bài một dòng của A**.

## Đã dựng (chưa commit, chưa deploy)
| Tệp | Việc |
|---|---|
| `nonla-app/cong-dong-fb.js` + `.css` | tiêu đề, chip Feed/Reels/Photo map, thanh tạo bài, thẻ bài ảnh lớn (giá là huy hiệu, nút hành động là cột kính mờ, menu ⋯ gồm Follow/Repost/Report/Delete) |
| `nonla-app/stories.js` | hàng Tin (thẻ ảnh cao), trình xem toàn màn hình; nguồn: của bạn (bài ảnh 24 giờ), 6 vùng (khung giá tham khảo p25–p75 + bài mẫu), người đang theo dõi |
| `nonla-app/reels.js` | hàng Reels cuộn ngang, trình cuộn dọc, thêm video (chọn/quay, ≤ 15 s, ≤ 8 MB, poster tự lấy), xoá |
| `nonla-app/i18n-cong-dong.js` | 30 chuỗi × 9 ngôn ngữ |
| sửa: `community.js`, `localdb.js` (thêm `video`, `countVideos`, `videoUrl`, trần 5 reel), `app.js` (`Community.leave()` khi rời tab), `index.html`, `sw.js` (v136), `i18n.js`, `audit.js` (selector mới), `test.mjs` (+31 phép thử), `README.md` |

## Quyết định khi dựng
- **Video chỉ nằm trên máy** (IndexedDB), nhãn "This phone only". Chưa có `supabase/reels.sql`, chưa có kho video trên máy chủ ⇒ không có gì công khai để kiểm duyệt; luật chữ vẫn chạy trên chú thích và ghi lý do vào `review` cho ngày có máy chủ.
- Reel mẫu = reel ảnh (tranh món + giá bài mẫu), nhãn Sample. Không ship video.
- Khung giá trong Tin **bỏ món có bài mẫu trả giá lệch p25–p75 hiện tại** (11/29 bài mẫu đã lệch sau khi `prices.json` được làm mới). Bài mẫu vẫn nguyên; nên rà lại `community.json` hoặc giá.
- Bộ đếm thích/bình luận ẩn khi bằng 0.

## Kiểm
- `node test.mjs`: 1323 pass · 0 fail.
- Browser pane 390 px: hàng Tin, khung giá, khung bài mẫu, mở luồng bình luận từ Tin, Reels (mẫu + video thật quay bằng canvas/MediaRecorder: lưu, phát, xoá), rời tab gỡ lớp phủ, thích tại chỗ.
- `audit.js` trong trình duyệt (chạy lại 21/11 ở trạng thái sạch): 230/233. Cả ba phép đỏ đều do màn mở đầu/đăng nhập `#v-welcome` (z-index 80) không đóng được nên che toàn app: "màn mở đầu đóng được", "ghim không bị nút mở bản đồ che", "ghim tham quan thực sự nhận cú chạm". Mọi phép thử của Community (selector đã đổi sang `.fb-*`) đều xanh.

## Chưa làm / chưa kiểm
- Quay video bằng camera điện thoại thật (Browser pane chặn camera; chỉ thử bằng tệp tổng hợp).
- Đồng bộ video lên máy chủ: bản nháp `supabase/reels.sql` đã viết (cột video, ràng buộc ≤ 15 s, bucket `reels`, RLS), CHƯA chạy; app chưa có nút gửi; lượt thích/người theo dõi vẫn ở `localStorage`.
- Bài nhiều ảnh chỉ hiện ảnh đầu + "+N"; đủ bố cục vẫn xem trong luồng bình luận.
