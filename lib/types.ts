export type MediaType = "image" | "video" | "audio";
export type MoneyKind = "expense" | "income";
export type VaultKind = "password" | "document" | "note";

export type VaultItem = {
  id: string;
  user_id: string;
  kind: VaultKind;
  title: string;
  username: string | null;
  password: string | null;
  url: string | null;
  body: string | null;
  storage_path: string | null;
  created_at: string;
  updated_at: string;
  signed_url?: string | null;
};

export type Entry = {
  id: string;
  user_id: string;
  entry_date: string;
  content: string;
  created_at: string;
  updated_at: string;
};

export type Todo = {
  id: string;
  user_id: string;
  entry_date: string;
  title: string;
  done: boolean;
  position: number;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type MoneyCategory = {
  id: string;
  user_id: string;
  name: string;
  kind: MoneyKind;
  created_at: string;
};

export type MoneyEntry = {
  id: string;
  user_id: string;
  entry_date: string;
  amount: number;
  note: string;
  category: string;
  type: MoneyKind;
  created_at: string;
  updated_at: string;
};

/** @deprecated use MoneyEntry */
export type Expense = MoneyEntry;

export type MediaLog = {
  id: string;
  user_id: string;
  entry_date: string;
  type: MediaType;
  storage_path: string;
  caption: string | null;
  created_at: string;
  updated_at: string;
  signed_url?: string | null;
};

export const DEFAULT_EXPENSE_CATEGORIES = [
  "Food",
  "Transport",
  "Bills",
  "Shopping",
  "Other",
] as const;

export const DEFAULT_INCOME_CATEGORIES = [
  "Salary",
  "Gift",
  "Side hustle",
  "Other",
] as const;
