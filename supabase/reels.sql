-- BẢN NHÁP — CHƯA CHẠY trên bất kỳ dự án nào.
-- Reels: video dọc ngắn đi kèm một bài. Hiện app lưu video CHỈ trên máy người dùng
-- (IndexedDB, xem nonla-app/localdb.js và reels.js); chạy tệp này là bước đầu để
-- video có thể lên máy chủ. Chưa chạy tệp này thì mọi reel vẫn là "This phone only".
--
-- Trước khi bật nút "gửi lên máy chủ" trong app còn phải làm đủ ba việc:
--   1. Tạo bucket `reels` (công khai để đọc, giới hạn 8 MB mỗi tệp, chỉ video/mp4|webm|quicktime).
--   2. Kiểm duyệt khung hình đại diện (poster) qua api/kiemduyet.js như bài ảnh; khung
--      giữa video không kiểm được, nên giữ cơ chế báo cáo (3 báo cáo thì tự ẩn).
--   3. Chạy lại phép thử RLS trên dự án thật.
-- Không có bảng đếm lượt xem: app không in con số nào mà nó không đo được.

alter table posts add column if not exists video_path        text;
alter table posts add column if not exists video_poster_path text;
alter table posts add column if not exists video_ms          integer;

-- Giới hạn khớp với app: ≤ 15 giây. Video phải đi kèm poster.
alter table posts drop constraint if exists posts_video_chk;
alter table posts add constraint posts_video_chk check (
  (video_path is null and video_poster_path is null and video_ms is null)
  or (video_path is not null and video_poster_path is not null
      and video_ms between 500 and 15500)
);

create index if not exists posts_video_idx on posts (created_at desc) where video_path is not null;

-- Kho chứa. Chạy trong SQL Editor của Supabase; đường dẫn tệp là <uid>/<tên>.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('reels', 'reels', true, 8388608, array['video/mp4', 'video/webm', 'video/quicktime'])
on conflict (id) do nothing;

-- Ai cũng xem được; chỉ chủ của thư mục <uid>/ được tải lên hoặc xoá.
drop policy if exists "reels read" on storage.objects;
create policy "reels read" on storage.objects for select using (bucket_id = 'reels');
drop policy if exists "reels own insert" on storage.objects;
create policy "reels own insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'reels' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "reels own delete" on storage.objects;
create policy "reels own delete" on storage.objects for delete to authenticated
  using (bucket_id = 'reels' and (storage.foldername(name))[1] = auth.uid()::text);
