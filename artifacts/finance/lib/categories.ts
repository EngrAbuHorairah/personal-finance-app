import type { Category } from "./types";

export const DEFAULT_CATEGORIES: Category[] = [
  // Expense
  { id: "cat_food", name: "Food & Dining", icon: "coffee", color: "#f97316", type: "expense" },
  { id: "cat_groceries", name: "Groceries", icon: "shopping-cart", color: "#10b981", type: "expense" },
  { id: "cat_transport", name: "Transport", icon: "navigation", color: "#3b82f6", type: "expense" },
  { id: "cat_shopping", name: "Shopping", icon: "shopping-bag", color: "#ec4899", type: "expense" },
  { id: "cat_bills", name: "Bills", icon: "file-text", color: "#a855f7", type: "expense" },
  { id: "cat_rent", name: "Rent", icon: "home", color: "#0ea5e9", type: "expense" },
  { id: "cat_entertainment", name: "Entertainment", icon: "music", color: "#f43f5e", type: "expense" },
  { id: "cat_health", name: "Health", icon: "heart", color: "#ef4444", type: "expense" },
  { id: "cat_education", name: "Education", icon: "book", color: "#6366f1", type: "expense" },
  { id: "cat_travel", name: "Travel", icon: "map", color: "#14b8a6", type: "expense" },
  { id: "cat_loan_payment", name: "Loan Payment", icon: "trending-down", color: "#64748b", type: "expense" },
  { id: "cat_other_exp", name: "Other", icon: "more-horizontal", color: "#737373", type: "expense" },

  // Income
  { id: "cat_salary", name: "Salary", icon: "briefcase", color: "#059669", type: "income" },
  { id: "cat_freelance", name: "Freelance", icon: "edit-3", color: "#0891b2", type: "income" },
  { id: "cat_investment", name: "Investment", icon: "trending-up", color: "#7c3aed", type: "income" },
  { id: "cat_gift", name: "Gift", icon: "gift", color: "#db2777", type: "income" },
  { id: "cat_loan_received", name: "Loan Received", icon: "arrow-down-circle", color: "#475569", type: "income" },
  { id: "cat_other_inc", name: "Other", icon: "plus-circle", color: "#737373", type: "income" },
];

const KEYWORD_MAP: Record<string, string> = {
  uber: "cat_transport",
  ola: "cat_transport",
  taxi: "cat_transport",
  cab: "cat_transport",
  metro: "cat_transport",
  bus: "cat_transport",
  fuel: "cat_transport",
  petrol: "cat_transport",
  diesel: "cat_transport",
  gas: "cat_transport",
  parking: "cat_transport",

  swiggy: "cat_food",
  zomato: "cat_food",
  dinner: "cat_food",
  lunch: "cat_food",
  breakfast: "cat_food",
  restaurant: "cat_food",
  cafe: "cat_food",
  coffee: "cat_food",
  starbucks: "cat_food",
  pizza: "cat_food",
  burger: "cat_food",

  grocery: "cat_groceries",
  groceries: "cat_groceries",
  bigbasket: "cat_groceries",
  blinkit: "cat_groceries",
  zepto: "cat_groceries",
  vegetables: "cat_groceries",
  supermarket: "cat_groceries",

  amazon: "cat_shopping",
  flipkart: "cat_shopping",
  myntra: "cat_shopping",
  shopping: "cat_shopping",
  clothes: "cat_shopping",

  rent: "cat_rent",
  landlord: "cat_rent",

  electricity: "cat_bills",
  water: "cat_bills",
  internet: "cat_bills",
  wifi: "cat_bills",
  phone: "cat_bills",
  recharge: "cat_bills",
  bill: "cat_bills",
  subscription: "cat_bills",

  netflix: "cat_entertainment",
  prime: "cat_entertainment",
  spotify: "cat_entertainment",
  hotstar: "cat_entertainment",
  movie: "cat_entertainment",
  cinema: "cat_entertainment",
  game: "cat_entertainment",

  hospital: "cat_health",
  doctor: "cat_health",
  pharmacy: "cat_health",
  medicine: "cat_health",
  clinic: "cat_health",

  course: "cat_education",
  book: "cat_education",
  school: "cat_education",
  college: "cat_education",
  tuition: "cat_education",

  flight: "cat_travel",
  hotel: "cat_travel",
  travel: "cat_travel",
  trip: "cat_travel",
  airbnb: "cat_travel",

  emi: "cat_loan_payment",
  loan: "cat_loan_payment",

  salary: "cat_salary",
  payroll: "cat_salary",
  paycheck: "cat_salary",
  wages: "cat_salary",

  freelance: "cat_freelance",
  client: "cat_freelance",
  project: "cat_freelance",
  consulting: "cat_freelance",

  dividend: "cat_investment",
  interest: "cat_investment",
  stock: "cat_investment",
  mutual: "cat_investment",
  fund: "cat_investment",

  gift: "cat_gift",
  bonus: "cat_gift",
};

export function suggestCategory(
  note: string,
  type: "income" | "expense",
): string | null {
  if (!note) return null;
  const lower = note.toLowerCase();
  for (const [keyword, catId] of Object.entries(KEYWORD_MAP)) {
    if (lower.includes(keyword)) {
      const cat = DEFAULT_CATEGORIES.find((c) => c.id === catId);
      if (cat && cat.type === type) return catId;
    }
  }
  return null;
}
