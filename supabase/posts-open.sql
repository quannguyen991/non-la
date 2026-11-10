-- ═══════════════════════════════════════════════════════════════
-- posts-open.sql — mở lại việc đăng bài:
--   1. Bỏ chỉ mục UNIQUE (author, photo_hash): trước đây đăng lại cùng một ảnh
--      bị từ chối ("đã đăng bài này"). Giờ được đăng lại; chỉ giữ chỉ mục thường.
--   2. Thêm cột review: lý do kiểm duyệt tự động, để người duyệt xem sau khi bài
--      đã lên. Kiểm duyệt không còn chặn bài.
-- Chạy một lần trong Supabase → SQL Editor. Chạy lại vẫn an toàn.
-- ═══════════════════════════════════════════════════════════════

drop index if exists posts_hash_idx;
create index if not exists posts_hash_idx on posts (author, photo_hash)
  where photo_hash is not null;

alter table posts add column if not exists review text;
