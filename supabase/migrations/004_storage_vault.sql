-- Private vault: passwords, documents, notes

create table if not exists public.vault_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('password', 'document', 'note')),
  title text not null default '',
  username text,
  password text,
  url text,
  body text,
  storage_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists vault_items_user_kind_idx
  on public.vault_items (user_id, kind, created_at desc);

alter table public.vault_items enable row level security;

drop policy if exists "vault_items_select_own" on public.vault_items;
create policy "vault_items_select_own" on public.vault_items
  for select using (auth.uid() = user_id);

drop policy if exists "vault_items_insert_own" on public.vault_items;
create policy "vault_items_insert_own" on public.vault_items
  for insert with check (auth.uid() = user_id);

drop policy if exists "vault_items_update_own" on public.vault_items;
create policy "vault_items_update_own" on public.vault_items
  for update using (auth.uid() = user_id);

drop policy if exists "vault_items_delete_own" on public.vault_items;
create policy "vault_items_delete_own" on public.vault_items
  for delete using (auth.uid() = user_id);

drop trigger if exists vault_items_updated_at on public.vault_items;
create trigger vault_items_updated_at
  before update on public.vault_items
  for each row execute function public.set_updated_at();

-- Private documents bucket
insert into storage.buckets (id, name, public)
values ('vault', 'vault', false)
on conflict (id) do nothing;

drop policy if exists "vault_select_own" on storage.objects;
create policy "vault_select_own" on storage.objects
  for select using (
    bucket_id = 'vault' and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "vault_insert_own" on storage.objects;
create policy "vault_insert_own" on storage.objects
  for insert with check (
    bucket_id = 'vault' and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "vault_update_own" on storage.objects;
create policy "vault_update_own" on storage.objects
  for update using (
    bucket_id = 'vault' and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "vault_delete_own" on storage.objects;
create policy "vault_delete_own" on storage.objects
  for delete using (
    bucket_id = 'vault' and auth.uid()::text = (storage.foldername(name))[1]
  );
