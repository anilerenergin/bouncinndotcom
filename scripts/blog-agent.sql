-- Bouncinn blog: drafts written by the blog agent, and a separate bucket for draft images.
-- Run once in Supabase Studio → SQL Editor (after blog-schema.sql and blog-translations.sql). Safe to run again.

-- 1) The agent's notes for the editor (what to check, chosen keywords). Never shown on the site.
alter table public.blog_posts
  add column if not exists import_notes text;

create or replace function public.blog_posts_clear_import_notes()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'published' then
    new.import_notes := null;
  end if;
  return new;
end;
$$;

drop trigger if exists blog_posts_clear_import_notes on public.blog_posts;
create trigger blog_posts_clear_import_notes
  before insert or update on public.blog_posts
  for each row execute function public.blog_posts_clear_import_notes();

-- 2) Images of drafts live in their own bucket, "blog-drafts". Publishing moves them to "blog".
--    The bucket is public so the editor's preview can show them; its file names are random.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('blog-drafts', 'blog-drafts', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "blog draft images: admins insert" on storage.objects;
create policy "blog draft images: admins insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'blog-drafts' and public.is_blog_admin());

drop policy if exists "blog draft images: admins update" on storage.objects;
create policy "blog draft images: admins update" on storage.objects
  for update to authenticated
  using (bucket_id = 'blog-drafts' and public.is_blog_admin());

drop policy if exists "blog draft images: admins delete" on storage.objects;
create policy "blog draft images: admins delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'blog-drafts' and public.is_blog_admin());

drop policy if exists "blog draft images: admins read" on storage.objects;
create policy "blog draft images: admins read" on storage.objects
  for select to authenticated
  using (bucket_id = 'blog-drafts' and public.is_blog_admin());
