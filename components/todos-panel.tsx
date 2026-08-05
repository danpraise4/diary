"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { EntryMeta } from "@/components/entry-meta";
import { createClient } from "@/lib/supabase/client";
import type { Todo } from "@/lib/types";

type Props = {
  date: string;
  userId: string;
  initial: Todo[];
  onChange?: (todos: Todo[]) => void;
};

export function TodosPanel({ date, userId, initial, onChange }: Props) {
  const router = useRouter();
  const [todos, setTodos] = useState(initial);
  const [title, setTitle] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    onChange?.(todos);
  }, [todos, onChange]);

  async function addTodo(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { data, error: insertError } = await supabase
      .from("todos")
      .insert({
        user_id: userId,
        entry_date: date,
        title: title.trim(),
        position: todos.length,
        completed_at: null,
      })
      .select()
      .single();
    setBusy(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }
    setTodos((prev) => [...prev, data as Todo]);
    setTitle("");
    router.refresh();
  }

  async function toggle(todo: Todo) {
    const next = !todo.done;
    const completed_at = next ? new Date().toISOString() : null;
    setTodos((prev) =>
      prev.map((item) =>
        item.id === todo.id ? { ...item, done: next, completed_at } : item,
      ),
    );
    const supabase = createClient();
    const { data, error: updateError } = await supabase
      .from("todos")
      .update({ done: next, completed_at })
      .eq("id", todo.id)
      .select()
      .single();
    if (updateError) {
      setError(updateError.message);
      setTodos((prev) =>
        prev.map((item) =>
          item.id === todo.id
            ? { ...item, done: todo.done, completed_at: todo.completed_at }
            : item,
        ),
      );
      return;
    }
    if (data) {
      setTodos((prev) =>
        prev.map((item) => (item.id === todo.id ? (data as Todo) : item)),
      );
    }
  }

  async function saveEdit(id: string) {
    if (!draft.trim()) return;
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { data, error: updateError } = await supabase
      .from("todos")
      .update({ title: draft.trim() })
      .eq("id", id)
      .select()
      .single();
    setBusy(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setTodos((prev) =>
      prev.map((item) => (item.id === id ? (data as Todo) : item)),
    );
    setEditingId(null);
  }

  async function remove(id: string) {
    if (!confirm("Delete this task?")) return;
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { error: deleteError } = await supabase
      .from("todos")
      .delete()
      .eq("id", id);
    setBusy(false);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    setTodos((prev) => prev.filter((item) => item.id !== id));
  }

  return (
    <div>
      <form onSubmit={addTodo} className="flex gap-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add a task…"
          className="field"
          autoFocus
        />
        <button
          type="submit"
          disabled={busy || !title.trim()}
          className="btn-primary shrink-0"
        >
          Add
        </button>
      </form>

      {error && <p className="mt-2 text-[0.8125rem] text-red-400">{error}</p>}

      <ul className="mt-4 divide-y divide-line">
        {todos.map((todo) => (
          <li key={todo.id} className="group flex items-start gap-3 py-3 first:pt-0">
            <button
              type="button"
              onClick={() => toggle(todo)}
              className={`mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded border text-[0.65rem] ${
                todo.done
                  ? "border-accent bg-accent text-accent-foreground"
                  : "border-line bg-transparent"
              }`}
              aria-label={todo.done ? "Mark incomplete" : "Mark complete"}
            >
              {todo.done ? "✓" : ""}
            </button>
            <div className="min-w-0 flex-1">
              {editingId === todo.id ? (
                <div className="space-y-2">
                  <input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    className="field"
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
                      onClick={() => saveEdit(todo.id)}
                    >
                      Save
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p
                      className={`text-[0.9rem] ${
                        todo.done ? "text-muted line-through" : "text-ink"
                      }`}
                    >
                      {todo.title}
                    </p>
                    <EntryMeta
                      createdAt={todo.created_at}
                      completedAt={todo.done ? todo.completed_at : null}
                    />
                  </div>
                  <div className="flex shrink-0 gap-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
                    <button
                      type="button"
                      className="btn-text"
                      onClick={() => {
                        setEditingId(todo.id);
                        setDraft(todo.title);
                      }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn-text"
                      onClick={() => remove(todo.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          </li>
        ))}
        {todos.length === 0 && (
          <li className="py-6 text-center text-[0.8125rem] text-muted">
            No tasks for this day.
          </li>
        )}
      </ul>
    </div>
  );
}
