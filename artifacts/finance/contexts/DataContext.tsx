import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { DEFAULT_CATEGORIES } from "@/lib/categories";
import { id } from "@/lib/id";
import { addMonths } from "@/lib/format";
import { readJson, StorageKeys, writeJson } from "@/lib/storage";
import type {
  BackupBundle,
  Budget,
  Category,
  Loan,
  LoanPayment,
  Transaction,
} from "@/lib/types";

interface DataContextValue {
  isReady: boolean;
  transactions: Transaction[];
  categories: Category[];
  loans: Loan[];
  budgets: Budget[];

  addTransaction: (t: Omit<Transaction, "id">) => Transaction;
  updateTransaction: (id: string, patch: Partial<Transaction>) => void;
  deleteTransaction: (id: string) => void;

  addLoan: (l: Omit<Loan, "id" | "payments">) => Loan;
  updateLoan: (id: string, patch: Partial<Loan>) => void;
  deleteLoan: (id: string) => void;
  addLoanPayment: (loanId: string, p: Omit<LoanPayment, "id">) => void;
  deleteLoanPayment: (loanId: string, paymentId: string) => void;

  setBudget: (categoryId: string, monthlyLimit: number) => void;
  removeBudget: (categoryId: string) => void;
  getBudget: (categoryId: string) => Budget | undefined;

  addCategory: (c: Omit<Category, "id">) => Category;

  importBundle: (b: BackupBundle) => void;
  exportBundle: () => BackupBundle;
  resetAll: () => void;
  processRecurring: () => number;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      readJson<Transaction[]>(StorageKeys.transactions, []),
      readJson<Category[]>(StorageKeys.categories, DEFAULT_CATEGORIES),
      readJson<Loan[]>(StorageKeys.loans, []),
      readJson<Budget[]>(StorageKeys.budgets, []),
    ]).then(([txs, cats, lns, bgs]) => {
      if (!mounted) return;
      setTransactions(txs);
      setCategories(cats.length > 0 ? cats : DEFAULT_CATEGORIES);
      setLoans(lns);
      setBudgets(bgs);
      setIsReady(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const persistTx = useCallback((next: Transaction[]) => {
    setTransactions(next);
    writeJson(StorageKeys.transactions, next).catch(() => {});
  }, []);

  const persistLoans = useCallback((next: Loan[]) => {
    setLoans(next);
    writeJson(StorageKeys.loans, next).catch(() => {});
  }, []);

  const persistBudgets = useCallback((next: Budget[]) => {
    setBudgets(next);
    writeJson(StorageKeys.budgets, next).catch(() => {});
  }, []);

  const persistCats = useCallback((next: Category[]) => {
    setCategories(next);
    writeJson(StorageKeys.categories, next).catch(() => {});
  }, []);

  const addTransaction = useCallback(
    (t: Omit<Transaction, "id">) => {
      const tx: Transaction = { ...t, id: id() };
      persistTx([tx, ...transactions]);
      return tx;
    },
    [persistTx, transactions],
  );

  const updateTransaction = useCallback(
    (txId: string, patch: Partial<Transaction>) => {
      persistTx(
        transactions.map((t) => (t.id === txId ? { ...t, ...patch } : t)),
      );
    },
    [persistTx, transactions],
  );

  const deleteTransaction = useCallback(
    (txId: string) => {
      persistTx(transactions.filter((t) => t.id !== txId));
    },
    [persistTx, transactions],
  );

  const addLoan = useCallback(
    (l: Omit<Loan, "id" | "payments">) => {
      const loan: Loan = { ...l, id: id(), payments: [] };
      persistLoans([loan, ...loans]);
      return loan;
    },
    [loans, persistLoans],
  );

  const updateLoan = useCallback(
    (loanId: string, patch: Partial<Loan>) => {
      persistLoans(
        loans.map((l) => (l.id === loanId ? { ...l, ...patch } : l)),
      );
    },
    [loans, persistLoans],
  );

  const deleteLoan = useCallback(
    (loanId: string) => {
      persistLoans(loans.filter((l) => l.id !== loanId));
    },
    [loans, persistLoans],
  );

  const addLoanPayment = useCallback(
    (loanId: string, p: Omit<LoanPayment, "id">) => {
      const payment: LoanPayment = { ...p, id: id() };
      persistLoans(
        loans.map((l) =>
          l.id === loanId ? { ...l, payments: [payment, ...l.payments] } : l,
        ),
      );
    },
    [loans, persistLoans],
  );

  const deleteLoanPayment = useCallback(
    (loanId: string, paymentId: string) => {
      persistLoans(
        loans.map((l) =>
          l.id === loanId
            ? { ...l, payments: l.payments.filter((p) => p.id !== paymentId) }
            : l,
        ),
      );
    },
    [loans, persistLoans],
  );

  const setBudget = useCallback(
    (categoryId: string, monthlyLimit: number) => {
      const exists = budgets.find((b) => b.categoryId === categoryId);
      if (exists) {
        persistBudgets(
          budgets.map((b) =>
            b.categoryId === categoryId ? { ...b, monthlyLimit } : b,
          ),
        );
      } else {
        persistBudgets([...budgets, { categoryId, monthlyLimit }]);
      }
    },
    [budgets, persistBudgets],
  );

  const removeBudget = useCallback(
    (categoryId: string) => {
      persistBudgets(budgets.filter((b) => b.categoryId !== categoryId));
    },
    [budgets, persistBudgets],
  );

  const getBudget = useCallback(
    (categoryId: string) => budgets.find((b) => b.categoryId === categoryId),
    [budgets],
  );

  const addCategory = useCallback(
    (c: Omit<Category, "id">) => {
      const cat: Category = { ...c, id: id() };
      persistCats([...categories, cat]);
      return cat;
    },
    [categories, persistCats],
  );

  const importBundle = useCallback(
    (b: BackupBundle) => {
      persistTx(b.transactions);
      persistCats(b.categories.length > 0 ? b.categories : DEFAULT_CATEGORIES);
      persistLoans(b.loans);
      persistBudgets(b.budgets);
    },
    [persistBudgets, persistCats, persistLoans, persistTx],
  );

  const exportBundle = useCallback((): BackupBundle => {
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      transactions,
      categories,
      loans,
      budgets,
      settings: {
        themeMode: "system",
        accentColor: "#10b981",
        currencySymbol: "₹",
      },
    };
  }, [budgets, categories, loans, transactions]);

  const resetAll = useCallback(() => {
    persistTx([]);
    persistCats(DEFAULT_CATEGORIES);
    persistLoans([]);
    persistBudgets([]);
  }, [persistBudgets, persistCats, persistLoans, persistTx]);

  const processRecurring = useCallback((): number => {
    const now = new Date();
    let added = 0;
    const newTransactions: Transaction[] = [];
    const updated = transactions.map((t) => {
      if (t.recurrence === "none" || !t.nextRunAt) return t;
      let nextRun = new Date(t.nextRunAt);
      const incremented: Transaction = { ...t };
      while (nextRun <= now) {
        const child: Transaction = {
          id: id(),
          type: t.type,
          amount: t.amount,
          categoryId: t.categoryId,
          note: t.note,
          date: nextRun.toISOString(),
          recurrence: "none",
          recurringSourceId: t.id,
        };
        newTransactions.push(child);
        added++;
        if (t.recurrence === "monthly") {
          nextRun = addMonths(nextRun, 1);
        } else {
          const d = new Date(nextRun);
          d.setDate(d.getDate() + 7);
          nextRun = d;
        }
      }
      incremented.nextRunAt = nextRun.toISOString();
      return incremented;
    });
    if (added > 0) {
      persistTx([...newTransactions, ...updated]);
    }
    return added;
  }, [persistTx, transactions]);

  const value: DataContextValue = useMemo(
    () => ({
      isReady,
      transactions,
      categories,
      loans,
      budgets,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      addLoan,
      updateLoan,
      deleteLoan,
      addLoanPayment,
      deleteLoanPayment,
      setBudget,
      removeBudget,
      getBudget,
      addCategory,
      importBundle,
      exportBundle,
      resetAll,
      processRecurring,
    }),
    [
      addCategory,
      addLoan,
      addLoanPayment,
      addTransaction,
      budgets,
      categories,
      deleteLoan,
      deleteLoanPayment,
      deleteTransaction,
      exportBundle,
      getBudget,
      importBundle,
      isReady,
      loans,
      processRecurring,
      removeBudget,
      resetAll,
      setBudget,
      transactions,
      updateLoan,
      updateTransaction,
    ],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used within DataProvider");
  return ctx;
}
