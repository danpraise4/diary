import { redirect } from "next/navigation";
import { todayISO } from "@/lib/dates";

export default function HomePage() {
  redirect(`/day/${todayISO()}`);
}
