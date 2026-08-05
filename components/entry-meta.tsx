import { formatDateTime } from "@/lib/dates";

export function EntryMeta({
  createdAt,
  completedAt,
  extra,
}: {
  createdAt?: string | null;
  completedAt?: string | null;
  extra?: React.ReactNode;
}) {
  const created = formatDateTime(createdAt);
  const completed = formatDateTime(completedAt);

  return (
    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[0.7rem] text-muted">
      {created && <span>{created}</span>}
      {completed && <span>· Done {completed}</span>}
      {extra}
    </div>
  );
}
