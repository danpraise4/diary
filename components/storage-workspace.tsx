"use client";

import { useState } from "react";
import { StorageDocuments } from "@/components/storage-documents";
import { StorageNotes } from "@/components/storage-notes";
import { StoragePasswords } from "@/components/storage-passwords";
import type { VaultItem } from "@/lib/types";

type Tab = "password" | "document" | "note";

type Props = {
  userId: string;
  passwords: VaultItem[];
  documents: VaultItem[];
  notes: VaultItem[];
};

const TABS: { id: Tab; label: string }[] = [
  { id: "password", label: "Passwords" },
  { id: "document", label: "Documents" },
  { id: "note", label: "Other" },
];

export function StorageWorkspace({
  userId,
  passwords,
  documents,
  notes,
}: Props) {
  const [tab, setTab] = useState<Tab>("password");

  return (
    <div className="space-y-4">
      <div className="px-1">
        <h1 className="font-display text-[1.1rem] text-ink">Storage</h1>
        <p className="mt-0.5 text-[0.75rem] text-muted">
          Passwords, documents, and private notes.
        </p>
      </div>

      <div className="sheet">
        <nav className="flex border-b border-line" aria-label="Storage sections">
          {TABS.map((item) => {
            const active = tab === item.id;
            const count =
              item.id === "password"
                ? passwords.length
                : item.id === "document"
                  ? documents.length
                  : notes.length;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`relative min-w-0 flex-1 px-2 py-2.5 text-center transition-colors ${
                  active ? "text-ink" : "text-muted hover:text-ink"
                }`}
              >
                <span className="block text-[0.8125rem] font-medium">
                  {item.label}
                </span>
                <span className="mt-0.5 block text-[0.7rem] text-muted">
                  {count}
                </span>
                {active && (
                  <span className="absolute inset-x-3 bottom-0 h-[2px] rounded-full bg-accent" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 sm:p-5">
          {tab === "password" && (
            <StoragePasswords userId={userId} initial={passwords} />
          )}
          {tab === "document" && (
            <StorageDocuments userId={userId} initial={documents} />
          )}
          {tab === "note" && (
            <StorageNotes userId={userId} initial={notes} />
          )}
        </div>
      </div>
    </div>
  );
}
