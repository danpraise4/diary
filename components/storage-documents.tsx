"use client";

import { useRef, useState } from "react";
import { EntryMeta } from "@/components/entry-meta";
import { createClient } from "@/lib/supabase/client";
import type { VaultItem } from "@/lib/types";

type Props = {
  userId: string;
  initial: VaultItem[];
};

export function StorageDocuments({ userId, initial }: Props) {
  const [items, setItems] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function onUpload(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const safeName = file.name.replace(/[^\w.\-]+/g, "_");
    const path = `${userId}/${crypto.randomUUID()}-${safeName}`;

    const { error: uploadError } = await supabase.storage
      .from("vault")
      .upload(path, file, { upsert: false });
    if (uploadError) {
      setBusy(false);
      setError(uploadError.message);
      return;
    }

    const { data, error: insertError } = await supabase
      .from("vault_items")
      .insert({
        user_id: userId,
        kind: "document",
        title: file.name,
        storage_path: path,
        body: file.type || null,
      })
      .select()
      .single();

    if (insertError) {
      await supabase.storage.from("vault").remove([path]);
      setBusy(false);
      setError(insertError.message);
      return;
    }

    const { data: signed } = await supabase.storage
      .from("vault")
      .createSignedUrl(path, 60 * 60);

    setItems((prev) => [
      { ...(data as VaultItem), signed_url: signed?.signedUrl ?? null },
      ...prev,
    ]);
    setBusy(false);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function remove(item: VaultItem) {
    if (!confirm("Delete this document?")) return;
    setBusy(true);
    setError(null);
    const supabase = createClient();
    if (item.storage_path) {
      await supabase.storage.from("vault").remove([item.storage_path]);
    }
    const { error: deleteError } = await supabase
      .from("vault_items")
      .delete()
      .eq("id", item.id);
    setBusy(false);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    setItems((prev) => prev.filter((row) => row.id !== item.id));
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="btn-primary"
          disabled={busy}
          onClick={() => fileRef.current?.click()}
        >
          Upload document
        </button>
        <input
          ref={fileRef}
          type="file"
          className="hidden"
          onChange={(e) => onUpload(e.target.files)}
        />
        <p className="text-[0.75rem] text-muted">PDF, docs, images, and more.</p>
      </div>

      {error && <p className="mt-2 text-[0.8125rem] text-red-400">{error}</p>}
      {busy && <p className="mt-2 text-[0.8125rem] text-muted">Working…</p>}

      <ul className="mt-4 divide-y divide-line">
        {items.map((item) => (
          <li
            key={item.id}
            className="group flex items-start justify-between gap-3 py-3 first:pt-0"
          >
            <div className="min-w-0">
              <p className="truncate text-[0.9rem] text-ink">{item.title}</p>
              {item.body && (
                <p className="mt-0.5 text-[0.75rem] text-muted">{item.body}</p>
              )}
              <div className="mt-1 flex flex-wrap gap-2">
                {item.signed_url ? (
                  <a
                    href={item.signed_url}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-text"
                  >
                    Open / download
                  </a>
                ) : (
                  <span className="text-[0.75rem] text-muted">
                    Link unavailable
                  </span>
                )}
              </div>
              <EntryMeta createdAt={item.created_at} />
            </div>
            <button
              type="button"
              className="btn-text shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
              onClick={() => remove(item)}
            >
              Delete
            </button>
          </li>
        ))}
        {items.length === 0 && (
          <li className="py-6 text-center text-[0.8125rem] text-muted">
            No documents saved.
          </li>
        )}
      </ul>
    </div>
  );
}
