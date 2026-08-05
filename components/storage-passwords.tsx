"use client";

import { FormEvent, useState } from "react";
import { EntryMeta } from "@/components/entry-meta";
import { createClient } from "@/lib/supabase/client";
import type { VaultItem } from "@/lib/types";

type Props = {
  userId: string;
  initial: VaultItem[];
};

export function StoragePasswords({ userId, initial }: Props) {
  const [items, setItems] = useState(initial);
  const [title, setTitle] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [url, setUrl] = useState("");
  const [body, setBody] = useState("");
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function addItem(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || !password.trim()) {
      setError("Title and password are required.");
      return;
    }
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { data, error: insertError } = await supabase
      .from("vault_items")
      .insert({
        user_id: userId,
        kind: "password",
        title: title.trim(),
        username: username.trim() || null,
        password: password,
        url: url.trim() || null,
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
    setUsername("");
    setPassword("");
    setUrl("");
    setBody("");
  }

  async function remove(id: string) {
    if (!confirm("Delete this password?")) return;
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

  async function copyText(value: string) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      setError("Could not copy.");
    }
  }

  return (
    <div>
      <form onSubmit={addItem} className="space-y-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title (e.g. Gmail)"
          className="field"
          required
        />
        <div className="grid gap-2 sm:grid-cols-2">
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Username / email"
            className="field"
            autoComplete="off"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="field"
            autoComplete="new-password"
            required
          />
        </div>
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="URL (optional)"
          className="field"
        />
        <input
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Notes (optional)"
          className="field"
        />
        <div className="flex justify-end">
          <button type="submit" disabled={busy} className="btn-primary">
            Save password
          </button>
        </div>
      </form>

      {error && <p className="mt-2 text-[0.8125rem] text-red-400">{error}</p>}

      <ul className="mt-4 divide-y divide-line">
        {items.map((item) => {
          const show = !!revealed[item.id];
          return (
            <li key={item.id} className="group py-3 first:pt-0">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[0.9rem] font-medium text-ink">{item.title}</p>
                  {item.username && (
                    <p className="mt-0.5 text-[0.8125rem] text-muted">
                      {item.username}
                    </p>
                  )}
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <code className="rounded bg-black/40 px-1.5 py-0.5 text-[0.8125rem] text-ink">
                      {show ? item.password : "••••••••"}
                    </code>
                    <button
                      type="button"
                      className="btn-text"
                      onClick={() =>
                        setRevealed((prev) => ({
                          ...prev,
                          [item.id]: !prev[item.id],
                        }))
                      }
                    >
                      {show ? "Hide" : "Show"}
                    </button>
                    {item.password && (
                      <button
                        type="button"
                        className="btn-text"
                        onClick={() => copyText(item.password!)}
                      >
                        Copy
                      </button>
                    )}
                  </div>
                  {item.url && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 block truncate text-[0.75rem] text-accent hover:underline"
                    >
                      {item.url}
                    </a>
                  )}
                  {item.body && (
                    <p className="mt-1 text-[0.75rem] text-muted">{item.body}</p>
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
              </div>
            </li>
          );
        })}
        {items.length === 0 && (
          <li className="py-6 text-center text-[0.8125rem] text-muted">
            No passwords saved.
          </li>
        )}
      </ul>
    </div>
  );
}
