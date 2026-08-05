import { notFound, redirect } from "next/navigation";
import { DayWorkspace } from "@/components/day-workspace";
import { formatDisplayDate, parseDateParam } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import type {
  Entry,
  MediaLog,
  MoneyCategory,
  MoneyEntry,
  Todo,
} from "@/lib/types";

type Props = {
  params: Promise<{ date: string }>;
};

export default async function DayPage({ params }: Props) {
  const { date } = await params;
  if (!parseDateParam(date)) {
    notFound();
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [entriesRes, todosRes, moneyRes, categoriesRes, mediaRes] =
    await Promise.all([
      supabase
        .from("entries")
        .select("*")
        .eq("entry_date", date)
        .order("created_at", { ascending: false }),
      supabase
        .from("todos")
        .select("*")
        .eq("entry_date", date)
        .order("position", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase
        .from("expenses")
        .select("*")
        .eq("entry_date", date)
        .order("created_at", { ascending: false }),
      supabase
        .from("money_categories")
        .select("*")
        .order("name", { ascending: true }),
      supabase
        .from("media_logs")
        .select("*")
        .eq("entry_date", date)
        .order("created_at", { ascending: false }),
    ]);

  const mediaRows = (mediaRes.data ?? []) as MediaLog[];
  const mediaWithUrls = await Promise.all(
    mediaRows.map(async (item) => {
      const { data } = await supabase.storage
        .from("media")
        .createSignedUrl(item.storage_path, 60 * 60);
      return { ...item, signed_url: data?.signedUrl ?? null };
    }),
  );

  const money: MoneyEntry[] = ((moneyRes.data ?? []) as MoneyEntry[]).map(
    (row) => ({
      ...row,
      type: row.type === "income" ? "income" : "expense",
    }),
  );

  return (
    <DayWorkspace
      date={date}
      label={formatDisplayDate(date)}
      userId={user.id}
      entries={(entriesRes.data ?? []) as Entry[]}
      todos={(todosRes.data ?? []) as Todo[]}
      money={money}
      categories={(categoriesRes.data ?? []) as MoneyCategory[]}
      media={mediaWithUrls}
    />
  );
}
