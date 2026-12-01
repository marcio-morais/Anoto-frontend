export interface User {
  id: number;
  name: string;
}

export type CategoryType = "expense" | "income" | "transfer";

export interface Category {
  id: number;
  name: string;
  type: CategoryType;
  icon: string | null;
  color: string | null;
  hidden: boolean;
}

export type AccountKind = "checking" | "savings" | "credit" | "cash" | "other";

export interface Account {
  id: number;
  name: string;
  kind: AccountKind;
  ownerUserId: number | null;
  fromPluggy: boolean;
  connectionId?: string | null; // Pluggy connection; absent while the API is older than the web app
  connection?: string | null; // its name
  syncEnabled: boolean;
}

export interface Meta {
  users: User[];
  categories: Category[];
  accounts: Account[];
  chatEnabled?: boolean; // absent while the API is older than the web app
}

/** Entries behind an answer, offered as a download. */
export interface ChatFile {
  title: string;
  rows: { date: string; description: string; category: string; account: string | null; amount: number; installment: string | null }[];
}

export interface ChatReply {
  answer: string;
  queries: string[]; // what was consulted, in Portuguese
  files?: ChatFile[]; // absent while the API is older than the web app
}

export interface Tx {
  id: number;
  date: string;
  description: string;
  amount: number;
  categoryId: number | null;
  categoryName: string | null;
  categoryType: CategoryType | null;
  accountId: number | null;
  accountName: string | null;
  source: "manual" | "csv" | "ofx" | "pluggy";
  paidByUserId: number | null;
  paidByName: string | null;
  isShared: boolean;
  splitPercent: number;
  status: "pending" | "paid";
  dueDate: string | null;
  installment: string | null;
  notes: string | null;
  matchedTransactionId: number | null;
  hasManualMatch: boolean;
  nickname?: string | null; // absent while the API is older than the web app
  nicknameId?: number | null;
}

export interface Nickname {
  id: number;
  pattern: string;
  name: string;
}

export interface SummaryItem {
  id: number;
  date: string;
  description: string;
  amount: number;
  installment: string | null;
}

export interface CategoryLine {
  categoryId: number | null;
  category: string;
  total: number;
  count: number;
  items: SummaryItem[];
}

export interface Summary {
  month: string;
  income: number;
  expense: number;
  net: number;
  transfers: number;
  transfersIn?: number; // absent while the API is older than the web app
  transfersOut?: number;
  expenseByCategory: CategoryLine[];
  incomeByCategory: CategoryLine[];
  settlement: { sharedTotal: number; balances: { userId: number; name: string; net: number }[] };
}

export interface Suggestion {
  manual: { id: number; date: string; description: string; amount: number };
  candidates: { id: number; date: string; description: string; amount: number; source: string; dayDiff: number }[];
}

export interface PluggyItem {
  itemId: string;
  label: string;
  ownerUserId: number;
  ownerName: string;
  lastSyncedAt: string | null;
  lastSyncStatus: string | null;
}

export interface ItemSyncResult {
  itemId: string;
  label: string;
  ok: boolean;
  accounts: number;
  skippedAccounts: number;
  inserted: number;
  updated: number;
  error?: string;
}

export interface Rule {
  id: number;
  pattern: string;
  categoryId: number;
  categoryName: string;
}

export interface PluggyAccountInfo {
  id: string;
  name: string;
  type: string;
  subtype: string | null;
  kind: "checking" | "savings" | "credit" | "other";
  owner: string | null;
  last4: string | null;
}

export interface Snapshot {
  id: number;
  reason: "reset" | "restore";
  createdAt: string;
  transactions: number;
}

export interface DataCounts {
  transactions: number;
  accounts: number;
  categories: number;
  rules: number;
}

export interface DataPreview {
  current: DataCounts;
  incoming: DataCounts | null;
  exportedAt: string | null;
}
