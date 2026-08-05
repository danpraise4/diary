import Link from "next/link";
import { format, parseISO } from "date-fns";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { normalizeEntryDate } from "@/lib/activity";
import { todayISO } from "@/lib/dates";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type DaySummary = {
  date: string;
  notes: number;
  tasks: number;
  money: number;
  media: number;
};

export default async function HistoryPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [notes, tasks, money, media] = await Promise.all([
    supabase.from("entries").select("entry_date"),
    supabase.from("todos").select("entry_date"),
    supabase.from("expenses").select("entry_date"),
    supabase.from("media_logs").select("entry_date"),
  ]);

  const map = new Map<string, DaySummary>();

  function bump(
    rows: { entry_date: string }[] | null,
    key: keyof Omit<DaySummary, "date">,
  ) {
    for (const row of rows ?? []) {
      const date = normalizeEntryDate(row.entry_date);
      if (!date) continue;
      const current = map.get(date) ?? {
        date,
        notes: 0,
        tasks: 0,
        money: 0,
        media: 0,
      };
      current[key] += 1;
      map.set(date, current);
    }
  }

  bump(notes.data, "notes");
  bump(tasks.data, "tasks");
  bump(money.data, "money");
  bump(media.data, "media");

  const days = [...map.values()].sort((a, b) => b.date.localeCompare(a.date));
  const today = todayISO();

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3 px-1">
        <h1 className="font-display text-[1.05rem] text-ink">History</h1>
        <Link href={`/day/${today}`} className="btn-primary">
          Today
        </Link>
      </div>

      {days.length === 0 ? (
        <div className="sheet px-4 py-8 text-center">
          <p className="text-[0.875rem] text-ink">No history yet</p>
          <p className="mt-1 text-[0.8125rem] text-muted">
            Save a note, task, or media and it shows up here.
          </p>
          <Link href={`/day/${today}`} className="btn-primary mt-4 inline-flex">
            Open today
          </Link>
        </div>
      ) : (
        <div className="sheet">
          <ul>
            {days.map((day) => {
              const parsed = parseISO(day.date);
              const title = format(parsed, "EEE, MMM d, yyyy");
              const isToday = day.date === today;
              const bits = [
                day.notes ? `${day.notes} notes` : null,
                day.tasks ? `${day.tasks} tasks` : null,
                day.money ? `${day.money} money` : null,
                day.media ? `${day.media} media` : null,
              ].filter(Boolean);

              return (
                <li key={day.date}>
                  <Link
                    href={`/day/${day.date}`}
                    className="list-row items-center justify-between px-3 hover:bg-white/[0.02]"
                  >
                    <div className="min-w-0">
                      <p className="text-[0.875rem] text-ink">
                        {title}
                        {isToday && (
                          <span className="ml-1.5 text-[0.75rem] text-muted">
                            Today
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-[0.75rem] text-muted">
                        {bits.join(" · ")}
                      </p>
                    </div>
                    <span className="text-muted" aria-hidden>
                      →
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
