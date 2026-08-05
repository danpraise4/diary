import {
  eachDayOfInterval,
  endOfWeek,
  format,
  startOfWeek,
  subDays,
} from "date-fns";

export type DayActivity = {
  date: string;
  count: number;
};

/**
 * Contribution range ending this week (Sun start).
 * Default 18 weeks (~4 months) so the grid fits phones without horizontal scroll.
 */
export function buildContributionRange(
  end: Date = new Date(),
  weeksBack = 18,
) {
  const rangeEnd = endOfWeek(end, { weekStartsOn: 0 });
  const rangeStart = startOfWeek(subDays(rangeEnd, (weeksBack - 1) * 7), {
    weekStartsOn: 0,
  });
  return eachDayOfInterval({ start: rangeStart, end: rangeEnd });
}

export function activityLevel(count: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0;
  if (count === 1) return 1;
  if (count <= 3) return 2;
  if (count <= 6) return 3;
  return 4;
}

/** Normalize Postgres date / timestamptz to yyyy-MM-dd for grid keys. */
export function normalizeEntryDate(value: string | null | undefined) {
  if (!value) return null;
  // Already yyyy-MM-dd
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  // ISO / timestamptz → take calendar date in local-safe way from leading date
  const leading = value.slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(leading)) return leading;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return format(parsed, "yyyy-MM-dd");
}

export function toActivityMap(
  dates: { entry_date: string }[][],
): Map<string, number> {
  const map = new Map<string, number>();
  for (const rows of dates) {
    for (const row of rows) {
      const key = normalizeEntryDate(row.entry_date);
      if (!key) continue;
      map.set(key, (map.get(key) ?? 0) + 1);
    }
  }
  return map;
}

export function monthLabelsForRange(days: Date[]) {
  const labels: { label: string; col: number }[] = [];
  let lastMonth = -1;
  days.forEach((day, index) => {
    if (index % 7 !== 0) return;
    const col = index / 7;
    const month = day.getMonth();
    if (month !== lastMonth) {
      labels.push({ label: format(day, "MMM"), col });
      lastMonth = month;
    }
  });
  return labels;
}
