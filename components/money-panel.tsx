"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { EntryMeta } from "@/components/entry-meta";
import { createClient } from "@/lib/supabase/client";
import { formatCurrency } from "@/lib/dates";
import type { MoneyCategory, MoneyEntry, MoneyKind } from "@/lib/types";
import {
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_CATEGORIES,
} from "@/lib/types";

type Props = {
  date: string;
  userId: string;
  initial: MoneyEntry[];
  initialCategories: MoneyCategory[];
  onChange?: (entries: MoneyEntry[]) => void;
};

export function MoneyPanel({
  date,
  userId,
  initial,
  initialCategories,
  onChange,
}: Props) {
  const router = useRouter();
  const [entries, setEntries] = useState(initial);
  const [categories, setCategories] = useState(initialCategories);
  const [kind, setKind] = useState<MoneyKind>("expense");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [category, setCategory] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [showManage, setShowManage] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    onChange?.(entries);
  }, [entries, onChange]);

  const kindCategories = useMemo(
    () => categories.filter((c) => c.kind === kind).sort((a, b) => a.name.localeCompare(b.name)),
    [categories, kind],
  );

  useEffect(() => {
    if (kindCategories.length === 0) {
      setCategory("");
      return;
    }
    if (!kindCategories.some((c) => c.name === category)) {
      setCategory(kindCategories[0].name);
    }
  }, [kind, kindCategories, category]);

  useEffect(() => {
    if (categories.length > 0) return;
    let cancelled = false;
    (async () => {
      const supabase = createClient();
      const rows = [
        ...DEFAULT_EXPENSE_CATEGORIES.map((name) => ({
          user_id: userId,
          name,
          kind: "expense" as const,
        })),
        ...DEFAULT_INCOME_CATEGORIES.map((name) => ({
          user_id: userId,
          name,
          kind: "income" as const,
        })),
      ];
      const { data, error: seedError } = await supabase
        .from("money_categories")
        .upsert(rows, { onConflict: "user_id,kind,name" })
        .select();
      if (cancelled || seedError || !data) return;
      setCategories(data as MoneyCategory[]);
    })();
    return () => {
      cancelled = true;
    };
  }, [categories.length, userId]);

  const incomeTotal = useMemo(
    () =>
      entries
        .filter((e) => e.type === "income")
        .reduce((sum, e) => sum + Number(e.amount), 0),
    [entries],
  );
  const expenseTotal = useMemo(
    () =>
      entries
        .filter((e) => e.type !== "income")
        .reduce((sum, e) => sum + Number(e.amount), 0),
    [entries],
  );
  const net = incomeTotal - expenseTotal;

  async function addEntry(e: FormEvent) {
    e.preventDefault();
    const value = Number(amount);
    if (!Number.isFinite(value) || value < 0) {
      setError("Enter a valid amount.");
      return;
    }
    if (!category.trim()) {
      setError("Pick or create a category first.");
      return;
    }
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { data, error: insertError } = await supabase
      .from("expenses")
      .insert({
        user_id: userId,
        entry_date: date,
        amount: value,
        note: note.trim(),
        category: category.trim(),
        type: kind,
      })
      .select()
      .single();
    setBusy(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }
    setEntries((prev) => [data as MoneyEntry, ...prev]);
    setAmount("");
    setNote("");
    router.refresh();
  }

  async function addCategory(e: FormEvent) {
    e.preventDefault();
    const name = newCategory.trim();
    if (!name) return;
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { data, error: insertError } = await supabase
      .from("money_categories")
      .insert({ user_id: userId, name, kind })
      .select()
      .single();
    setBusy(false);
    if (insertError) {
      setError(
        insertError.code === "23505"
          ? "That category already exists."
          : insertError.message,
      );
      return;
    }
    setCategories((prev) => [...prev, data as MoneyCategory]);
    setCategory(name);
    setNewCategory("");
  }

  async function removeCategory(id: string) {
    if (!confirm("Delete this category?")) return;
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { error: deleteError } = await supabase
      .from("money_categories")
      .delete()
      .eq("id", id);
    setBusy(false);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    setCategories((prev) => prev.filter((c) => c.id !== id));
  }

  async function remove(id: string) {
    if (!confirm("Delete this entry?")) return;
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { error: deleteError } = await supabase
      .from("expenses")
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
      <p className="mb-3 text-[0.75rem] text-muted">
        <span className="text-income">In {formatCurrency(incomeTotal)}</span>
        <span className="mx-1.5">·</span>
        <span className="text-expense">Out {formatCurrency(expenseTotal)}</span>
        <span className="mx-1.5">·</span>
        <span className={net >= 0 ? "text-income" : "text-expense"}>
          Net {formatCurrency(net)}
        </span>
        <span className="mx-1.5">·</span>
        NGN
      </p>

      <div className="mb-3 flex gap-3 text-[0.8125rem]">
        {(["expense", "income"] as MoneyKind[]).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setKind(item)}
            className={`capitalize transition-colors ${
              kind === item
                ? "font-medium text-ink"
                : "text-muted hover:text-ink"
            }`}
          >
            {item}
            {kind === item && (
              <span className="mt-0.5 block h-[2px] rounded-full bg-accent" />
            )}
          </button>
        ))}
      </div>

      <form onSubmit={addEntry} className="space-y-2">
        <div className="grid gap-2 sm:grid-cols-[7rem_1fr_8rem]">
          <input
            type="number"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="₦0.00"
            className="field"
            required
            aria-label="Amount"
          />
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Note…"
            className="field"
            aria-label="Note"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="field"
            required
            aria-label="Category"
          >
            {kindCategories.length === 0 && (
              <option value="">Category</option>
            )}
            {kindCategories.map((item) => (
              <option key={item.id} value={item.name}>
                {item.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowManage((v) => !v)}
            className="btn-text"
          >
            {showManage ? "Done" : "Edit categories"}
          </button>
          <button type="submit" disabled={busy || !category} className="btn-primary">
            Add {kind}
          </button>
        </div>
      </form>

      {showManage && (
        <div className="mt-3 rounded-md border border-line p-3">
          <form onSubmit={addCategory} className="flex gap-2">
            <input
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              placeholder={`New ${kind} category`}
              className="field"
            />
            <button
              type="submit"
              disabled={busy || !newCategory.trim()}
              className="btn-primary shrink-0"
            >
              Add
            </button>
          </form>
          <ul className="mt-2 divide-y divide-line">
            {kindCategories.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 py-2"
              >
                <span className="text-[0.8125rem] text-ink">{item.name}</span>
                <button
                  type="button"
                  onClick={() => removeCategory(item.id)}
                  className="btn-text"
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {error && <p className="mt-2 text-[0.8125rem] text-red-400">{error}</p>}

      <ul className="mt-4 divide-y divide-line">
        {entries.map((entry) => {
          const isIncome = entry.type === "income";
          return (
            <li
              key={entry.id}
              className="group flex items-start justify-between gap-3 py-3 first:pt-0"
            >
              <div className="min-w-0">
                <p className="text-[0.9rem] text-ink">
                  <span
                    className={`font-semibold ${
                      isIncome ? "text-income" : "text-expense"
                    }`}
                  >
                    {isIncome ? "+" : "−"}
                    {formatCurrency(Number(entry.amount))}
                  </span>
                  <span className="ml-2 text-muted">
                    {entry.category}
                    {entry.note ? ` · ${entry.note}` : ""}
                  </span>
                </p>
                <EntryMeta createdAt={entry.created_at} />
              </div>
              <button
                type="button"
                onClick={() => remove(entry.id)}
                className="btn-text shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
              >
                Delete
              </button>
            </li>
          );
        })}
        {entries.length === 0 && (
          <li className="py-6 text-center text-[0.8125rem] text-muted">
            No money for this day.
          </li>
        )}
      </ul>
    </div>
  );
}
