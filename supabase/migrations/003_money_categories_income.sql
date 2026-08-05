-- Custom money categories + income/expense support

create table if not exists public.money_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  kind text not null check (kind in ('expense', 'income')),
  created_at timestamptz not null default now(),
  unique (user_id, kind, name)
);

create index if not exists money_categories_user_kind_idx
  on public.money_categories (user_id, kind);

alter table public.money_categories enable row level security;

drop policy if exists "money_categories_select_own" on public.money_categories;
create policy "money_categories_select_own" on public.money_categories
  for select using (auth.uid() = user_id);
drop policy if exists "money_categories_insert_own" on public.money_categories;
create policy "money_categories_insert_own" on public.money_categories
  for insert with check (auth.uid() = user_id);
drop policy if exists "money_categories_update_own" on public.money_categories;
create policy "money_categories_update_own" on public.money_categories
  for update using (auth.uid() = user_id);
drop policy if exists "money_categories_delete_own" on public.money_categories;
create policy "money_categories_delete_own" on public.money_categories
  for delete using (auth.uid() = user_id);

-- Expand expenses into income + expense ledger
alter table public.expenses drop constraint if exists expenses_category_check;

alter table public.expenses
  alter column category type text;

alter table public.expenses
  alter column category set default 'Other';

alter table public.expenses
  add column if not exists type text not null default 'expense';

alter table public.expenses
  drop constraint if exists expenses_type_check;

alter table public.expenses
  add constraint expenses_type_check check (type in ('expense', 'income'));

-- Normalize legacy category keys to display names
update public.expenses
set category = case lower(category)
  when 'food' then 'Food'
  when 'travel' then 'Transport'
  when 'transport' then 'Transport'
  when 'bills' then 'Bills'
  when 'shopping' then 'Shopping'
  when 'other' then 'Other'
  else category
end;

-- Seed defaults for existing users
insert into public.money_categories (user_id, name, kind)
select u.id, c.name, c.kind
from auth.users u
cross join (
  values
    ('Food', 'expense'),
    ('Transport', 'expense'),
    ('Bills', 'expense'),
    ('Shopping', 'expense'),
    ('Other', 'expense'),
    ('Salary', 'income'),
    ('Gift', 'income'),
    ('Side hustle', 'income'),
    ('Other', 'income')
) as c(name, kind)
on conflict (user_id, kind, name) do nothing;

-- Seed defaults when a new user signs up
create or replace function public.seed_money_categories()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.money_categories (user_id, name, kind)
  values
    (new.id, 'Food', 'expense'),
    (new.id, 'Transport', 'expense'),
    (new.id, 'Bills', 'expense'),
    (new.id, 'Shopping', 'expense'),
    (new.id, 'Other', 'expense'),
    (new.id, 'Salary', 'income'),
    (new.id, 'Gift', 'income'),
    (new.id, 'Side hustle', 'income'),
    (new.id, 'Other', 'income')
  on conflict (user_id, kind, name) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_seed_categories on auth.users;
create trigger on_auth_user_seed_categories
  after insert on auth.users
  for each row execute function public.seed_money_categories();
