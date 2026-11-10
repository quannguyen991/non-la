-- Nón Lá · ảnh đại diện, khung ảnh, bài của tôi
-- Chạy trong Supabase SQL Editor. Chạy lại được.

-- 1. Cột mới trên hồ sơ: đường dẫn ảnh đại diện và tên khung đã chọn.
alter table profiles add column if not exists avatar_path text;
alter table profiles add column if not exists frame text not null default 'none';

-- Chỉ cho sửa đúng các cột người dùng được tự đổi. banned / is_local vẫn khoá.
revoke update on profiles from authenticated, anon;
grant  update (id, name, country, avatar_path, frame) on profiles to authenticated;

-- 2. Kho ảnh đại diện: công khai để đọc, chỉ chủ tài khoản được thêm/xoá trong thư mục của mình.
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

drop policy if exists avatars_insert on storage.objects;
create policy avatars_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists avatars_delete on storage.objects;
create policy avatars_delete on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
