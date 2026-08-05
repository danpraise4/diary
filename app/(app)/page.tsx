import Link from "next/link";
import { format, parseISO } from "date-fns";
import { redirect } from "next/navigation";
import { ActivityGraph } from "@/components/activity-graph";
import { RefreshOnMount } from "@/components/refresh-on-mount";
import { toActivityMap } from "@/lib/activity";
import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/dates";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .maybeSingle();

  const name =
    profile?.display_name ||
    user.user_metadata?.display_name ||
    user.email?.split("@")[0] ||
    "You";

  const [notes, tasks, money, media] = await Promise.all([
    supabase.from("entries").select("entry_date"),
    supabase.from("todos").select("entry_date"),
    supabase.from("expenses").select("entry_date"),
    supabase.from("media_logs").select("entry_date"),
  ]);

  const counts = toActivityMap([
    notes.data ?? [],
    tasks.data ?? [],
    money.data ?? [],
    media.data ?? [],
  ]);

  const recent = [...counts.entries()]
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[0].localeCompare(a[0]))
    .slice(0, 8);

  const today = todayISO();

  return (
    <div className="space-y-4">
      <RefreshOnMount />
      <div className="px-1">
        <p className="text-[0.75rem] text-muted">Welcome back</p>
        <h1 className="font-display mt-0.5 text-[1.15rem] text-ink">{name}</h1>
        <p className="mt-1 text-[0.8125rem] text-muted">
          Your diary activity — tap any day to open or start writing.
        </p>
      </div>

      <ActivityGraph counts={Object.fromEntries(counts)} />

      <div className="sheet">
        <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
          <h2 className="text-[0.8125rem] font-medium text-ink">Recent days</h2>
          <Link href="/history" className="btn-text">
            Full history
          </Link>
        </div>
        {recent.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <p className="text-[0.875rem] text-ink">No posts yet</p>
            <p className="mt-1 text-[0.8125rem] text-muted">
              Click today on the grid, or open today below.
            </p>
            <Link href={`/day/${today}`} className="btn-primary mt-4 inline-flex">
              Start today
            </Link>
          </div>
        ) : (
          <ul>
            {recent.map(([date, count]) => {
              const title = format(parseISO(date), "EEE, MMM d, yyyy");
              return (
                <li key={date}>
                  <Link
                    href={`/day/${date}`}
                    className="list-row items-center justify-between px-4 hover:bg-white/[0.02]"
                  >
                    <div>
                      <p className="text-[0.875rem] text-ink">
                        {title}
                        {date === today && (
                          <span className="ml-1.5 text-[0.75rem] text-muted">
                            Today
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-[0.75rem] text-muted">
                        {count} entr{count === 1 ? "y" : "ies"}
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
        )}
      </div>
    </div>
  );
}
