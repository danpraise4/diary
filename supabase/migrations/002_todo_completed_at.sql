-- Add completed_at for diary-style task timestamps
alter table public.todos
  add column if not exists completed_at timestamptz;

-- Backfill completed tasks with updated_at as best guess
update public.todos
set completed_at = coalesce(completed_at, updated_at)
where done = true and completed_at is null;
