import AsyncStorage from "@react-native-async-storage/async-storage";

const PREFIX = "@pf:";

export const StorageKeys = {
  transactions: PREFIX + "transactions",
  categories: PREFIX + "categories",
  loans: PREFIX + "loans",
  budgets: PREFIX + "budgets",
  settings: PREFIX + "settings",
  salary: PREFIX + "salary",
  bills: PREFIX + "bills",
  lastForegroundAt: PREFIX + "lastForegroundAt",
} as const;

export async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function writeJson<T>(key: string, value: T): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

export async function clearAll(): Promise<void> {
  await AsyncStorage.multiRemove(Object.values(StorageKeys));
}
