import { format, isValid, parse, addDays, subDays } from "date-fns";

export function todayISO() {
  return format(new Date(), "yyyy-MM-dd");
}

export function parseDateParam(date: string) {
  const parsed = parse(date, "yyyy-MM-dd", new Date());
  return isValid(parsed) ? parsed : null;
}

export function formatDisplayDate(date: string) {
  const parsed = parseDateParam(date);
  if (!parsed) return date;
  return format(parsed, "EEE, MMM d, yyyy");
}

export function shiftDate(date: string, days: number) {
  const parsed = parseDateParam(date);
  if (!parsed) return date;
  const next = days >= 0 ? addDays(parsed, days) : subDays(parsed, Math.abs(days));
  return format(next, "yyyy-MM-dd");
}

export function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 2,
  }).format(amount);
}

export function formatDateTime(value: string | null | undefined) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return format(date, "MMM d · h:mm a");
}

export function formatTimeOnly(value: string | null | undefined) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return format(date, "h:mm a");
}
