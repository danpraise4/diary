"use client";

import { useRouter } from "next/navigation";
import { shiftDate, todayISO } from "@/lib/dates";

type Props = {
  date: string;
  label: string;
};

export function DayPicker({ date, label }: Props) {
  const router = useRouter();
  const isToday = date === todayISO();

  function go(next: string) {
    router.push(`/day/${next}`);
  }

  return (
    <div className="flex items-center justify-between gap-3">
      <h1 className="font-display min-w-0 truncate text-[1.1rem] text-ink">
        {label}
        {isToday && (
          <span className="ml-2 text-[0.75rem] font-normal text-muted">
            Today
          </span>
        )}
      </h1>
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          className="btn-ghost !min-h-8 !px-2.5"
          onClick={() => go(shiftDate(date, -1))}
          aria-label="Previous day"
        >
          ←
        </button>
        <input
          type="date"
          value={date}
          onChange={(e) => e.target.value && go(e.target.value)}
          className="field !w-auto !min-h-8 !py-1.5 !text-[0.8125rem]"
          aria-label="Choose date"
        />
        <button
          type="button"
          className="btn-ghost !min-h-8 !px-2.5"
          onClick={() => go(shiftDate(date, 1))}
          aria-label="Next day"
        >
          →
        </button>
      </div>
    </div>
  );
}
