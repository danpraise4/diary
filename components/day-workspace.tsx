"use client";

import { useState } from "react";
import { DayPicker } from "@/components/day-picker";
import { MediaPanel } from "@/components/media-panel";
import { MoneyPanel } from "@/components/money-panel";
import { ThoughtsPanel } from "@/components/thoughts-panel";
import { TodosPanel } from "@/components/todos-panel";
import { formatCurrency } from "@/lib/dates";
import type {
  Entry,
  MediaLog,
  MoneyCategory,
  MoneyEntry,
  Todo,
} from "@/lib/types";

type Section = "notes" | "tasks" | "money" | "media";

type Props = {
  date: string;
  label: string;
  userId: string;
  entries: Entry[];
  todos: Todo[];
  money: MoneyEntry[];
  categories: MoneyCategory[];
  media: MediaLog[];
};

export function DayWorkspace({
  date,
  label,
  userId,
  entries,
  todos,
  money,
  categories,
  media,
}: Props) {
  const [section, setSection] = useState<Section>("notes");
  const [entriesState, setEntriesState] = useState(entries);
  const [todosState, setTodosState] = useState(todos);
  const [moneyState, setMoneyState] = useState(money);
  const [mediaState, setMediaState] = useState(media);

  const openTasks = todosState.filter((t) => !t.done).length;
  const income = moneyState
    .filter((m) => m.type === "income")
    .reduce((sum, m) => sum + Number(m.amount), 0);
  const expense = moneyState
    .filter((m) => m.type !== "income")
    .reduce((sum, m) => sum + Number(m.amount), 0);
  const net = income - expense;

  const tabs: {
    id: Section;
    label: string;
    count: string;
  }[] = [
    { id: "notes", label: "Notes", count: String(entriesState.length) },
    {
      id: "tasks",
      label: "Tasks",
      count: `${openTasks}/${todosState.length}`,
    },
    { id: "money", label: "Money", count: formatCurrency(net) },
    { id: "media", label: "Media", count: String(mediaState.length) },
  ];

  return (
    <div key={date} className="space-y-4">
      <DayPicker date={date} label={label} />

      <div className="sheet">
        <nav
          className="flex border-b border-line"
          aria-label="Day sections"
        >
          {tabs.map((tab) => {
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSection(tab.id)}
                className={`relative min-h-12 min-w-0 flex-1 px-1.5 py-2 text-center transition-colors sm:min-h-0 sm:px-2 sm:py-2.5 ${
                  active ? "text-ink" : "text-muted hover:text-ink"
                }`}
              >
                <span className="block text-[0.75rem] font-medium sm:text-[0.8125rem]">
                  {tab.label}
                </span>
                <span
                  className={`mt-0.5 block truncate text-[0.65rem] sm:text-[0.7rem] ${
                    tab.id === "money"
                      ? net >= 0
                        ? "text-income"
                        : "text-expense"
                      : "text-muted"
                  }`}
                >
                  {tab.count}
                </span>
                {active && (
                  <span className="absolute inset-x-3 bottom-0 h-[2px] rounded-full bg-accent" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 sm:p-5">
          {section === "notes" && (
            <ThoughtsPanel
              date={date}
              userId={userId}
              initial={entriesState}
              onChange={setEntriesState}
            />
          )}
          {section === "tasks" && (
            <TodosPanel
              date={date}
              userId={userId}
              initial={todosState}
              onChange={setTodosState}
            />
          )}
          {section === "money" && (
            <MoneyPanel
              date={date}
              userId={userId}
              initial={moneyState}
              initialCategories={categories}
              onChange={setMoneyState}
            />
          )}
          {section === "media" && (
            <MediaPanel
              date={date}
              userId={userId}
              initial={mediaState}
              onChange={setMediaState}
            />
          )}
        </div>
      </div>
    </div>
  );
}
