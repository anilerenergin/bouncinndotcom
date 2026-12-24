-- Bouncinn blog: lets the site bring the blog agent's Drive drafts into the admin panel.
-- Run once in the Supabase SQL editor (after blog-schema.sql and blog-translations.sql). Safe to run again.

-- The Drive file a draft came from, so each file is imported only once.
alter table public.blog_posts
  add column if not exists source_drive_id text;

-- The agent's "Kontrol edilecekler" notes and chosen keywords, shown in the editor. Never published.
alter table public.blog_posts
  add column if not exists import_notes text;

create index if not exists blog_posts_source_drive_id_idx
  on public.blog_posts (source_drive_id);

-- The notes are for the editor only: clear them when a post goes live.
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
