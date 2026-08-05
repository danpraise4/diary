"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { format } from "date-fns";
import {
  activityLevel,
  buildContributionRange,
  monthLabelsForRange,
} from "@/lib/activity";
import { todayISO } from "@/lib/dates";

type Props = {
  counts: Record<string, number>;
};

const LEVEL_CLASS = [
  "bg-[#161b22]",
  "bg-[#3d3420]",
  "bg-[#6b5630]",
  "bg-[#a8843e]",
  "bg-[#d4a85c]",
] as const;

const WEEKDAYS = ["", "Mon", "", "Wed", "", "Fri", ""];
const CELL = 11;
const GAP = 3;

export function ActivityGraph({ counts }: Props) {
  // Full year of tiny cells, spread edge-to-edge like GitHub
  const days = buildContributionRange(new Date(), 53);
  const today = todayISO();
  const weeks: Date[][] = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }
  const monthByCol = new Map(
    monthLabelsForRange(days).map((m) => [m.col, m.label]),
  );
  const scrollerRef = useRef<HTMLDivElement>(null);

  const activeInRange = days.filter(
    (d) => (counts[format(d, "yyyy-MM-dd")] ?? 0) > 0,
  ).length;
  const totalInRange = days.reduce(
    (sum, d) => sum + (counts[format(d, "yyyy-MM-dd")] ?? 0),
    0,
  );

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollLeft = el.scrollWidth;
  }, []);

  return (
    <div className="sheet p-3 sm:p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-[0.8125rem] font-medium text-ink">
            {totalInRange} contributions in the last year
          </h2>
          <p className="mt-0.5 text-[0.7rem] text-muted">
            {activeInRange} active days · click a square
          </p>
        </div>
        <Link
          href={`/day/${today}`}
          className="btn-primary min-h-8! px-3! text-[0.75rem]!"
        >
          Today
        </Link>
      </div>

      <div ref={scrollerRef} className="w-full overflow-x-auto">
        <div className="min-w-[720px] w-full">
          <div className="mb-1 flex">
            <div className="w-7 shrink-0" />
            <div className="flex min-w-0 flex-1 justify-between">
              {weeks.map((_, wi) => (
                <span
                  key={wi}
                  className="shrink-0 text-[9px] leading-none text-muted"
                  style={{ width: CELL }}
                >
                  {monthByCol.get(wi) ?? ""}
                </span>
              ))}
            </div>
          </div>

          <div className="flex w-full">
            <div
              className="flex w-7 shrink-0 flex-col"
              style={{ gap: GAP }}
            >
              {WEEKDAYS.map((label, i) => (
                <div
                  key={i}
                  className="flex items-center text-[9px] leading-none text-muted"
                  style={{ height: CELL }}
                >
                  {label}
                </div>
              ))}
            </div>

            <div className="flex min-w-0 flex-1 justify-between">
              {weeks.map((week, wi) => (
                <div
                  key={wi}
                  className="flex shrink-0 flex-col"
                  style={{ gap: GAP, width: CELL }}
                >
                  {week.map((day) => {
                    const iso = format(day, "yyyy-MM-dd");
                    const count = counts[iso] ?? 0;
                    const level = activityLevel(count);
                    const isToday = iso === today;
                    const label = `${format(day, "MMM d, yyyy")}: ${
                      count ? `${count} entries` : "No entries"
                    }`;
                    return (
                      <Link
                        key={iso}
                        href={`/day/${iso}`}
                        title={label}
                        aria-label={label}
                        className={`rounded-xs ${LEVEL_CLASS[level]} ${
                          isToday ? "outline outline-1 outline-muted" : ""
                        }`}
                        style={{ width: CELL, height: CELL }}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-2 flex items-center justify-end gap-1 text-[9px] text-muted">
            <span>Less</span>
            {LEVEL_CLASS.map((cls, i) => (
              <span
                key={i}
                className={`inline-block rounded-xs ${cls}`}
                style={{ width: CELL, height: CELL }}
              />
            ))}
            <span>More</span>
          </div>
        </div>
      </div>
    </div>
  );
}
