-- Обновление базы: несколько фото, комментарий, ссылка и PDF к заданию.
-- Вставьте в SQL Editor (New query) и нажмите Run. Можно запускать повторно.

alter table public.homework
  add column if not exists photo_paths text[] not null default '{}',
  add column if not exists note text check (note is null or length(note) <= 1000),
  add column if not exists link text check (link is null or (length(link) <= 500 and link ~* '^https?://')),
  add column if not exists file_path text,
  add column if not exists file_name text;

-- Старые одиночные фото переносим в новый список
update public.homework
   set photo_paths = array[photo_path]
 where photo_path is not null and cardinality(photo_paths) = 0;
