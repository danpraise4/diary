import Link from "next/link";
import { todayISO } from "@/lib/dates";

export default function DayNotFound() {
  return (
    <div className="py-20 text-center">
      <p className="font-display text-2xl text-ink">Invalid day</p>
      <p className="mt-2 text-sm text-muted">Use a date like 2026-08-05.</p>
      <Link href={`/day/${todayISO()}`} className="btn-primary mt-8 inline-flex">
        Go to today
      </Link>
    </div>
  );
}
