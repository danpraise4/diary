import Link from "next/link";
import { format } from "date-fns";
import {
  activityLevel,
  buildContributionRange,
  monthLabelsForRange,
} from "@/lib/activity";
import { todayISO } from "@/lib/dates";

type Props = {
  counts: Map<string, number>;
};

const LEVEL_CLASS = [
  "bg-[#161616]",
  "bg-[#3d3420]",
  "bg-[#6b5630]",
  "bg-[#a8843e]",
  "bg-[#d4a85c]",
] as const;

const WEEKDAYS = ["", "Mon", "", "Wed", "", "Fri", ""];

export function ActivityGraph({ counts }: Props) {
  const days = buildContributionRange();
  const today = todayISO();
  const weeks: Date[][] = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }
  const months = monthLabelsForRange(days);
  const activeDays = [...counts.values()].filter((n) => n > 0).length;
  const total = [...counts.values()].reduce((a, b) => a + b, 0);

  return (
    <div className="sheet p-3 sm:p-5">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-display text-[0.95rem] text-ink">Your year</h2>
          <p className="mt-0.5 text-[0.75rem] text-muted">
            {total} entries · {activeDays} days · tap a square
          </p>
        </div>
        <Link href={`/day/${today}`} className="btn-primary shrink-0">
          Open today
        </Link>
      </div>

      <div className="-mx-1 overflow-x-auto overscroll-x-contain px-1 pb-1">
        <div className="inline-block min-w-max">
          <div className="relative mb-1 ml-7 h-4">
            {months.map((m) => (
              <span
                key={`${m.label}-${m.col}`}
                className="absolute top-0 text-[0.65rem] text-muted"
                style={{ left: `calc(${m.col} * (12px + 3px))` }}
              >
                {m.label}
              </span>
            ))}
          </div>

          <div className="flex gap-[3px]">
            <div className="flex w-7 flex-col gap-[3px]">
              {WEEKDAYS.map((label, i) => (
                <div
                  key={i}
                  className="flex h-3 items-center text-[0.6rem] leading-none text-muted sm:h-[11px]"
                >
                  {label}
                </div>
              ))}
            </div>

            <div className="flex gap-[3px]">
              {weeks.map((week, wi) => (
                <div key={wi} className="flex flex-col gap-[3px]">
                  {week.map((day) => {
                    const iso = format(day, "yyyy-MM-dd");
                    const count = counts.get(iso) ?? 0;
                    const level = activityLevel(count);
                    const isToday = iso === today;
                    const label = `${format(day, "MMM d, yyyy")}: ${
                      count ? `${count} entries` : "No entries — open to write"
                    }`;
                    return (
                      <Link
                        key={iso}
                        href={`/day/${iso}`}
                        title={label}
                        aria-label={label}
                        className={`block h-3 w-3 rounded-[2px] transition-transform active:scale-125 sm:h-[11px] sm:w-[11px] ${LEVEL_CLASS[level]} ${
                          isToday
                            ? "outline outline-1 outline-offset-1 outline-ink/80"
                            : ""
                        }`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-3 flex items-center justify-end gap-1.5 text-[0.65rem] text-muted">
            <span>Less</span>
            {LEVEL_CLASS.map((cls, i) => (
              <span
                key={i}
                className={`inline-block h-3 w-3 rounded-[2px] sm:h-[11px] sm:w-[11px] ${cls}`}
              />
            ))}
            <span>More</span>
          </div>
        </div>
      </div>
    </div>
  );
}
