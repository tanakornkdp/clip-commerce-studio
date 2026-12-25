begin;
create table public.yung_projects (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 document jsonb not null check (
  jsonb_typeof(document) = 'object' and document ?& array['name','version','seq']
  and document->>'version' = '1' and jsonb_typeof(document->'seq')='array'
  and jsonb_array_length(document->'seq')<=100 and octet_length(document::text)<=100000
 )
);
create index yung_owner_date on public.yung_projects(owner_id,created_at desc);
alter table public.yung_projects enable row level security;
revoke all on public.yung_projects from public,anon,authenticated;
grant select,insert(document) on public.yung_projects to authenticated;
create policy read_own on public.yung_projects for select to authenticated using ((select auth.uid())=owner_id);
create policy save_own on public.yung_projects for insert to authenticated with check ((select auth.uid())=owner_id);
commit;
