"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { EntryMeta } from "@/components/entry-meta";
import { createClient } from "@/lib/supabase/client";
import type { Entry } from "@/lib/types";

type Props = {
  date: string;
  userId: string;
  initial: Entry[];
  onChange?: (entries: Entry[]) => void;
};

export function ThoughtsPanel({ date, userId, initial, onChange }: Props) {
  const router = useRouter();
  const [entries, setEntries] = useState(initial);
  const [content, setContent] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    onChange?.(entries);
  }, [entries, onChange]);

  async function addThought(e: FormEvent) {
    e.preventDefault();
    if (!content.trim()) return;
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { data, error: insertError } = await supabase
      .from("entries")
      .insert({
        user_id: userId,
        entry_date: date,
        content: content.trim(),
      })
      .select()
      .single();
    setBusy(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }
    setEntries((prev) => [data as Entry, ...prev]);
    setContent("");
    router.refresh();
  }

  async function saveEdit(id: string) {
    if (!draft.trim()) return;
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { data, error: updateError } = await supabase
      .from("entries")
      .update({ content: draft.trim() })
      .eq("id", id)
      .select()
      .single();
    setBusy(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setEntries((prev) =>
      prev.map((item) => (item.id === id ? (data as Entry) : item)),
    );
    setEditingId(null);
  }

  async function remove(id: string) {
    if (!confirm("Delete this note?")) return;
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { error: deleteError } = await supabase
      .from("entries")
      .delete()
      .eq("id", id);
    setBusy(false);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    setEntries((prev) => prev.filter((item) => item.id !== id));
  }

  return (
    <div>
      <form onSubmit={addThought} className="space-y-2">
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={4}
          placeholder="Write a note…"
          className="field resize-none"
          autoFocus
        />
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={busy || !content.trim()}
            className="btn-primary"
          >
            Save note
          </button>
        </div>
      </form>

      {error && <p className="mt-2 text-[0.8125rem] text-red-400">{error}</p>}

      <div className="mt-4 divide-y divide-line">
        {entries.map((entry) => (
          <article key={entry.id} className="group py-3 first:pt-0">
            {editingId === entry.id ? (
              <div className="space-y-2">
                <textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  rows={3}
                  className="field resize-y"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => setEditingId(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={busy}
                    onClick={() => saveEdit(entry.id)}
                  >
                    Save
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="whitespace-pre-wrap text-[0.9rem] leading-relaxed text-ink">
                    {entry.content}
                  </p>
                  <EntryMeta createdAt={entry.created_at} />
                </div>
                <div className="flex shrink-0 gap-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
                  <button
                    type="button"
                    className="btn-text"
                    onClick={() => {
                      setEditingId(entry.id);
                      setDraft(entry.content);
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn-text"
                    onClick={() => remove(entry.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            )}
          </article>
        ))}
        {entries.length === 0 && (
          <p className="py-6 text-center text-[0.8125rem] text-muted">
            No notes for this day.
          </p>
        )}
      </div>
    </div>
  );
}
