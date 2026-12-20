-- Bouncinn blog: table, access rules and image storage.
-- Run once in the Supabase SQL editor (Dashboard → SQL Editor → New query → paste → Run).
-- Safe to run again: every statement is idempotent.

-- 1) Who may write: the same superusers who can open /admin (public.users.role = 'su').
create or replace function public.is_blog_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.users u
    where u.id = auth.uid() and u.role = 'su'
  );
$$;

revoke all on function public.is_blog_admin() from public;
grant execute on function public.is_blog_admin() to anon, authenticated;

-- 2) Posts
create table if not exists public.blog_posts (
  id               uuid primary key default gen_random_uuid(),
  locale           text not null default 'tr' check (locale in ('tr', 'en', 'de')),
  slug             text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  status           text not null default 'draft' check (status in ('draft', 'published')),
  category         text not null default 'rehber',
  title            text not null,
  excerpt          text,                       -- one-paragraph summary under the title and on cards
  short_answer     text,                       -- "Kısa cevap" box: the 2-3 sentence direct answer
  body             text not null default '',   -- Markdown
  faq              jsonb not null default '[]'::jsonb,   -- [{ "q": "...", "a": "..." }]
  sources          jsonb not null default '[]'::jsonb,   -- [{ "title": "...", "url": "..." }]
  cover_url        text,
  cover_alt        text,
  meta_title       text,                       -- <title>, under 60 characters
  meta_description text,                       -- under 155 characters
  geo_questions    text[] not null default '{}',         -- e.g. {A1,A4,E4}
  featured         boolean not null default false,
  reading_minutes  integer,
  author_name      text not null default 'Bouncinn Ekibi',
  published_at     timestamptz,
  created_at       timestamptz not null default now(),
  translation_group uuid not null default gen_random_uuid(),
  updated_at       timestamptz not null default now(),
  unique (locale, slug)
);

create index if not exists blog_posts_public_idx
  on public.blog_posts (locale, status, published_at desc);

create or replace function public.blog_posts_touch()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists blog_posts_touch on public.blog_posts;
create trigger blog_posts_touch
  before insert or update on public.blog_posts
  for each row execute function public.blog_posts_touch();

alter table public.blog_posts enable row level security;

drop policy if exists "blog: read published" on public.blog_posts;
create policy "blog: read published" on public.blog_posts
  for select to anon, authenticated
  using (status = 'published' and published_at <= now());

drop policy if exists "blog: admins read all" on public.blog_posts;
create policy "blog: admins read all" on public.blog_posts
  for select to authenticated
  using (public.is_blog_admin());

drop policy if exists "blog: admins write" on public.blog_posts;
create policy "blog: admins write" on public.blog_posts
  for all to authenticated
  using (public.is_blog_admin())
  with check (public.is_blog_admin());

-- 3) Images: public bucket "blog", only admins can upload, replace or delete.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('blog', 'blog', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "blog images: admins insert" on storage.objects;
create policy "blog images: admins insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'blog' and public.is_blog_admin());

drop policy if exists "blog images: admins update" on storage.objects;
create policy "blog images: admins update" on storage.objects
  for update to authenticated
  using (bucket_id = 'blog' and public.is_blog_admin());

drop policy if exists "blog images: admins delete" on storage.objects;
create policy "blog images: admins delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'blog' and public.is_blog_admin());
