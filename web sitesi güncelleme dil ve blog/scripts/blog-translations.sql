-- Bouncinn blog: links the Turkish and English versions of a post.
-- Run once in the Supabase SQL editor (after blog-schema.sql). Safe to run again.

-- Every post belongs to a translation group; versions of the same post share it.
alter table public.blog_posts
  add column if not exists translation_group uuid not null default gen_random_uuid();

create index if not exists blog_posts_translation_group_idx
  on public.blog_posts (translation_group);

-- One version per language in a group.
create unique index if not exists blog_posts_group_locale_key
  on public.blog_posts (translation_group, locale);
