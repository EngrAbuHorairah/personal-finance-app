export type TxType = "expense" | "income";

export type Recurrence = "none" | "weekly" | "monthly";

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  type: TxType;
}

export interface Transaction {
  id: string;
  type: TxType;
  amount: number;
  categoryId: string;
  note: string;
  date: string;
  recurrence: Recurrence;
  recurringSourceId?: string;
  nextRunAt?: string;
}

export interface LoanPayment {
  id: string;
  date: string;
  amount: number;
  note: string;
}

export type LoanType = "given" | "taken";

export interface Loan {
  id: string;
  type: LoanType;
  counterparty: string;
  principal: number;
  interestRate: number;
  tenureMonths: number;
  startDate: string;
  payments: LoanPayment[];
  note?: string;
}

export interface Budget {
  categoryId: string;
  monthlyLimit: number;
}

export type ThemeMode = "system" | "light" | "dark" | "amoled";

export interface AppSettings {
  themeMode: ThemeMode;
  accentColor: string;
  currencySymbol: string;
  appLockEnabled: boolean;
  pinHash: string | null;
  biometricEnabled: boolean;
  lastBackupAt: string | null;
}

export interface BackupBundle {
  version: 1;
  exportedAt: string;
  transactions: Transaction[];
  categories: Category[];
  loans: Loan[];
  budgets: Budget[];
  settings: Pick<AppSettings, "themeMode" | "accentColor" | "currencySymbol">;
}
