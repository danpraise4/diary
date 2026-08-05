"use client";

import { FormEvent, useState } from "react";
import { EntryMeta } from "@/components/entry-meta";
import { createClient } from "@/lib/supabase/client";
import type { VaultItem } from "@/lib/types";

type Props = {
  userId: string;
  initial: VaultItem[];
};

export function StorageNotes({ userId, initial }: Props) {
  const [items, setItems] = useState(initial);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function addItem(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError("Add a title.");
      return;
    }
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { data, error: insertError } = await supabase
      .from("vault_items")
      .insert({
        user_id: userId,
        kind: "note",
        title: title.trim(),
        body: body.trim() || null,
      })
      .select()
      .single();
    setBusy(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }
    setItems((prev) => [data as VaultItem, ...prev]);
    setTitle("");
    setBody("");
  }

  async function remove(id: string) {
    if (!confirm("Delete this note?")) return;
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { error: deleteError } = await supabase
      .from("vault_items")
      .delete()
      .eq("id", id);
    setBusy(false);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    setItems((prev) => prev.filter((item) => item.id !== id));
  }

  return (
    <div>
      <form onSubmit={addItem} className="space-y-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title"
          className="field"
          required
        />
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Anything else to keep…"
          rows={4}
          className="field resize-y"
        />
        <div className="flex justify-end">
          <button type="submit" disabled={busy} className="btn-primary">
            Save
          </button>
        </div>
      </form>

      {error && <p className="mt-2 text-[0.8125rem] text-red-400">{error}</p>}

      <ul className="mt-4 divide-y divide-line">
        {items.map((item) => (
          <li
            key={item.id}
            className="group flex items-start justify-between gap-3 py-3 first:pt-0"
          >
            <div className="min-w-0">
              <p className="text-[0.9rem] font-medium text-ink">{item.title}</p>
              {item.body && (
                <p className="mt-1 whitespace-pre-wrap text-[0.875rem] text-muted">
                  {item.body}
                </p>
              )}
              <EntryMeta createdAt={item.created_at} />
            </div>
            <button
              type="button"
              className="btn-text shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
              onClick={() => remove(item.id)}
            >
              Delete
            </button>
          </li>
        ))}
        {items.length === 0 && (
          <li className="py-6 text-center text-[0.8125rem] text-muted">
            No notes saved.
          </li>
        )}
      </ul>
    </div>
  );
}
