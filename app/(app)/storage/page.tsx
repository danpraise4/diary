import { redirect } from "next/navigation";
import { StorageWorkspace } from "@/components/storage-workspace";
import { createClient } from "@/lib/supabase/server";
import type { VaultItem } from "@/lib/types";

export default async function StoragePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data } = await supabase
    .from("vault_items")
    .select("*")
    .order("created_at", { ascending: false });

  const rows = (data ?? []) as VaultItem[];

  const documents = await Promise.all(
    rows
      .filter((item) => item.kind === "document" && item.storage_path)
      .map(async (item) => {
        const { data: signed } = await supabase.storage
          .from("vault")
          .createSignedUrl(item.storage_path!, 60 * 60);
        return { ...item, signed_url: signed?.signedUrl ?? null };
      }),
  );

  const documentIds = new Set(documents.map((d) => d.id));
  const documentsMerged = [
    ...documents,
    ...rows.filter((r) => r.kind === "document" && !documentIds.has(r.id)),
  ];

  return (
    <StorageWorkspace
      userId={user.id}
      passwords={rows.filter((r) => r.kind === "password")}
      documents={documentsMerged}
      notes={rows.filter((r) => r.kind === "note")}
    />
  );
}
