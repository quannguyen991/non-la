-- ═══════════════════════════════════════════════════════════════
-- posts-many.sql — nhiều ảnh trong một bài, bỏ giới hạn 5 bài/giờ.
--   1. photo_paths (text[]): mọi ảnh của bài, theo thứ tự. photo_path vẫn là ảnh đầu.
--   2. layout: cách sắp xếp ảnh (grid, feature, row, stack).
--   3. posts_insert: bỏ điều kiện "tối đa 5 bài trong 1 giờ"; vẫn chặn tài khoản bị khoá.
-- Chạy một lần trong Supabase → SQL Editor. Chạy lại vẫn an toàn.
-- ═══════════════════════════════════════════════════════════════

alter table posts add column if not exists photo_paths text[];
alter table posts add column if not exists layout text not null default 'grid';

drop policy if exists posts_insert on posts;
create policy posts_insert on posts for insert with check (
  auth.uid() = author
  and not coalesce((select banned from profiles where id = auth.uid()), true)
);
