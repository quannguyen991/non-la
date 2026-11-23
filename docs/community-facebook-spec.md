# Community kiểu Facebook — spec ngắn (bước 1)

Ngày 19/11/2026. Phạm vi: tab **Community** của `nonla-app`. Chưa dựng gì trong app; chỉ có spec này và 3 bản phác ở `docs/phac-community/` (`index.html`, ảnh `phac-3-huong.png`).

## 1. Hiện trạng (đã đọc)

| Phần | Tệp | Ghi chú |
|---|---|---|
| Vẽ màn hình | `community.js` (729 dòng) | `paint()` dựng header + banner hàng chờ + nút "Share a place" + `cview` (Feed / Photo map). Một khối `postHtml()` cho mọi bài; click đi qua `handleClick()` (`data-clike`, `data-cthread`, `data-crepost`, `data-creport`…) |
| Kiểu | `community.css` (679 dòng) + `ui-kit.css` mục "Community" | Thẻ ngang: ảnh 96 px bên trái, chữ bên phải; chữ phụ 10–13 px (vi phạm sàn 14 px) |
| Thích / theo dõi | `social.js` | `localStorage` (`nl.social.*`). Số thích = `p.likes` có sẵn + 1 nếu chính người dùng thích. Bài mẫu không có `likes` ⇒ hiện 0 |
| Dữ liệu | `data/community.json` | 29 bài mẫu / 6 vùng, mỗi bài có `dishId`, `paidVnd`, `stars`, `hoursAgo`, `body`; 7 luồng bình luận mẫu. Ảnh bài mẫu = `assets/dishes/<dishId>.jpg` (tranh món) |
| Bài thật | `cloud.js` (Supabase) / `localdb.js` (IndexedDB, 60 bài, chỉ máy này) | Một nguồn mỗi lần theo `ready()`; không trộn |
| Hàng chờ gửi | `outbox.js` | IndexedDB, backoff 5 mức, `MAX_TRIES` rồi chờ bấm tay |
| Bản đồ ảnh | `anhmapui.js`, `anhmap.js`, `posts.js` (`diemAnh`, `gomCum`) | Chế độ `view:"map"` gắn lớp toàn màn hình vào `#app` |
| Kiểm duyệt | `kiemduyet.js` (luật) + `api/kiemduyet.js` (AI) | Chữ + **một** ảnh `data:image` ≤ 700 KB; phán quyết `ok/cho/chan`, lý do cố định |
| Schema | `../supabase/schema.sql`, `social.sql` (bản nháp, chưa chạy) | `posts` có `photo_path`, `photo_paths[]`, `layout`, `review`; **không có** cột video, bảng story |

**Không có sẵn:** video (không tệp, không cột, không bucket), story, đếm người theo dõi, đếm lượt xem. Đây là chỗ phải thiết kế mới, và là chỗ dễ bịa số nhất.

## 2. Ràng buộc nội dung (không thương lượng)

1. Chỉ in số đo được. **Không** lượt thích/lượt xem/người theo dõi "cho đẹp". Bộ đếm hiện khi > 0, ẩn khi 0.
2. Bài mẫu, reel mẫu, tin mẫu luôn mang nhãn **Sample** nhìn thấy được, nằm trong khối/đối tượng riêng như hôm nay; không gắn lời nhận xét vào quán có tên.
3. Không sao đánh giá trộn thành điểm, không gọi cơ sở nào là lừa đảo, không cỡ mẫu giả. Giá hiện là *số tiền người ta đã trả* hoặc khoảng p25–p75 từ `prices.json` (nói rõ là giá tham khảo).
4. Bài người dùng riêng tư mặc định: chưa có máy chủ ⇒ "this phone only".
5. Không AI vẽ người. Avatar = chữ cái trong ô pastel (đã có `frames.js`). Ảnh nền tin/reel = tranh địa điểm trong `assets/sights/` (125 tranh) và tranh món `assets/dishes/`.
6. Chữ ≥ 14 px, một phông (Plus Jakarta Sans), không Be Vietnam Pro, icon nét một màu trên ô pastel phẳng.
7. Mọi chuỗi qua `T()`, đủ 9 ngôn ngữ (`vi ko zh ja ru fr th ms de`); phép thử ở `test.mjs` bắt thiếu.

## 3. Ba phần mới và dữ liệu thật của chúng

### 3.1 Feed
- Dữ liệu y hệt hôm nay (`listPosts` / `Local.listPosts` + khối bài mẫu riêng). Chỉ đổi cách trình bày: thẻ lớn, ảnh là nhân vật chính, **giá là huy hiệu trên ảnh** (số người dùng đã trả), chữ ghi chú tối đa 2 dòng, "Show more" mở luồng bình luận sẵn có.
- Hàng hành động: thích (♥ + số nếu > 0), bình luận (số nếu > 0), chia sẻ (Web Share, sẵn trong `handleClick`), lưu (`AnhUI.toggleSaved`, sẵn).
- Thanh tạo bài (avatar + "What did you eat today?" + icon ảnh + icon video) mở `composer()` hiện có; icon video mở nhánh Reels (3.2).
- Giữ: banner hàng chờ/stuck, "Notebook mode", danh sách "Recommended by travellers" (thu thành một hàng ngang gọn, vẫn là phép đếm).

### 3.2 Reels (video dọc ngắn)
- **Thật (người dùng quay):** `<input type=file accept="video/*" capture>`; kiểm độ dài ≤ 15 s và dung lượng ≤ 8 MB bằng `loadedmetadata`; lấy **khung poster** bằng canvas. Lưu Blob vào IndexedDB như ảnh (store mới `reels`, nâng `localdb` lên VERSION 3 *chỉ thêm*; trần 5 reel trên máy). Không transcode, không tải video đi đâu khi chưa có máy chủ.
- **Cuộn dọc:** một `<div>` `scroll-snap-type:y mandatory`, mỗi reel cao 100% khung; chỉ reel đang hiện được `play()` (IntersectionObserver), mặc định tắt tiếng, chạm để bật.
- **Mẫu (không ship video):** mỗi bài trong `community.json` ⇒ một "reel ảnh": 1–2 tranh (tranh món + tranh địa điểm của vùng) chạy Ken Burns bằng CSS, huy hiệu giá = `paidVnd` của bài. Nhãn Sample. Không thêm byte video nào vào app.
- **Kiểm duyệt:** chữ qua `luatBaiDang`; khung poster gửi vào `image` của `api/kiemduyet.js` (đã nhận ảnh). Khung hình giữa video không kiểm được ⇒ ghi rõ trong spec là giới hạn; bài có video ở máy chủ vẫn chịu cơ chế báo cáo (3 báo cáo tự ẩn) như bài ảnh.
- **Máy chủ (bản nháp, không chạy):** `supabase/reels.sql`: `alter table posts add column video_path text, video_poster_path text, video_ms int`; dùng bucket `posts` thư mục `reels/`. Không bảng đếm lượt xem.

### 3.3 Tin / Stories (hàng tròn ở đầu trang)
Tin ở đây **không** là người này đăng cho người kia xem 24 giờ (chưa có mạng xã hội thật để có người). Ba nguồn, đều thật:
1. **Của bạn:** vòng nét đứt có dấu +. Có bài ảnh của chính bạn trong 24 giờ qua (bài trên máy) ⇒ vòng đầy, bấm xem lại.
2. **Theo vùng (6 vùng `prices.json`):** mỗi vòng là một vùng, ảnh vòng = tranh địa điểm của vùng. Khung tin: (a) tranh vùng + **thẻ giá tham khảo** p25–p75 của 3 món có `n` lớn nhất, ghi "Reference price"; (b) các bài mẫu của vùng (Sample). Đã xem ⇒ vòng xám (localStorage `nl.stories.seen`).
3. **Người bạn theo dõi** (`Social.dangTheoDoi`) có bài thật mới trong 24 giờ ⇒ vòng của họ.
- Trình xem: toàn màn hình, thanh tiến độ trên cùng, chạm trái/phải, kéo xuống để đóng, hộp "Reply…" chỉ mở luồng bình luận của bài (không có DM).

## 4. Kiến trúc tệp (ưu tiên tệp mới, ít đụng tệp dùng chung)

| Tệp mới | Việc |
|---|---|
| `cong-dong-fb.js` | Dựng HTML Feed/Reels/Stories từ dữ liệu `community.js` đã có; không biết mạng |
| `reels.js` | Trình cuộn dọc, quay/chọn video, poster, kiểm độ dài |
| `stories.js` | Nguồn tin, trình xem, trạng thái đã xem |
| `cong-dong-fb.css` | Kiểu; nạp sau `community.css` |
| `i18n-cong-dong.js` | 9 ngôn ngữ cho mọi chuỗi mới |
| `../supabase/reels.sql` | Bản nháp |

Sửa tệp dùng chung ở mức tối thiểu: `community.js` (`paint()` gọi bộ dựng mới, `handleClick()` ủy quyền thêm `data-creel`, `data-cstory`), `index.html` + `sw.js` (thêm tệp vào bộ nhớ đệm, tăng phiên bản), `i18n.js` (nạp bảng dịch mới). `community.js` vẫn là nơi giữ `M` (state); `postHtml()` cũ giữ nguyên cho bản đồ ảnh/pinSheet.

Thanh chọn (chip) trong Community: **Feed · Reels · Photo map**. `M.view` mở rộng từ `feed|map` thành `feed|reels|map`.

## 5. Kiểm thử
- `node test.mjs` xanh; thêm: đủ 9 ngôn ngữ cho chuỗi mới, không từ cấm (`scam|lừa đảo|fair price|…`), bộ đếm 0 không hiển thị, bài mẫu có nhãn Sample, tin vùng chỉ dùng số từ `prices.json`, độ dài/dung lượng video bị chặn đúng ngưỡng.
- Xem thật trong Browser pane ở 390 px + chụp ảnh; thử Reels bằng một video ngắn tự tạo ở thư mục tạm (không đưa vào repo).

## 6. Ba bản phác (xem `docs/phac-community/phac-3-huong.png`)

| | Ý tưởng | Hợp khi |
|---|---|---|
| **A · Bảng tin quen mắt** | Hàng tin tròn → thanh tạo bài → chip → thẻ trắng; Reels là chế độ toàn màn hình riêng | muốn giống Facebook nhất, người dùng không phải học |
| **B · Ảnh trước, chữ sau** | Tin là thẻ cao có ảnh; hàng Reels cuộn ngang ngay trong bảng tin; bài là ảnh lớn đè chữ + huy hiệu giá | muốn **ít chữ, nhiều ảnh** nhất; hợp bài mẫu toàn tranh |
| **C · Một dòng chảy dọc** | Mỗi vuốt một bài/reel toàn màn hình; tin thu thành hàng nhỏ; bình luận là tấm trượt | muốn cảm giác Reels thuần; khó đọc nhiều bài một lúc, tốn pin hơn |

**Đề xuất:** B, kèm thanh tạo bài của A (một dòng) — vì dữ liệu thật của app là *ảnh món + số tiền*, đúng cái B làm to nhất, và B ít chữ nhất. C dễ sai lệch với "danh sách để so giá" của app.

## 7. Câu hỏi cho người dùng
1. Chọn A, B, C hay ghép (ví dụ "B + thanh tạo bài của A")?
2. Reels thật (quay/tải video ≤ 15 s lưu trên máy) có làm ngay trong lượt này, hay làm sau và lượt này chỉ có reel ảnh mẫu?
3. Tin theo vùng với thẻ giá tham khảo có ổn không (thay cho tin của người khác, vì chưa có người thật)?
