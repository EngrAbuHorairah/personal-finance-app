import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useColorScheme } from "react-native";

import { getPalette, Palette } from "@/constants/colors";
import { readJson, StorageKeys, writeJson } from "@/lib/storage";
import type { AppSettings, ThemeMode } from "@/lib/types";

const DEFAULT_SETTINGS: AppSettings = {
  themeMode: "system",
  accentColor: "#10b981",
  currencySymbol: "₹",
  appLockEnabled: false,
  pinHash: null,
  biometricEnabled: false,
  lastBackupAt: null,
};

interface SettingsContextValue {
  settings: AppSettings;
  palette: Palette;
  effectiveMode: Exclude<ThemeMode, "system">;
  isReady: boolean;
  setThemeMode: (m: ThemeMode) => void;
  setAccentColor: (c: string) => void;
  setCurrencySymbol: (s: string) => void;
  setAppLockEnabled: (v: boolean) => void;
  setPinHash: (h: string | null) => void;
  setBiometricEnabled: (v: boolean) => void;
  setLastBackupAt: (s: string | null) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    readJson<AppSettings>(StorageKeys.settings, DEFAULT_SETTINGS).then((s) => {
      if (!mounted) return;
      setSettings({ ...DEFAULT_SETTINGS, ...s });
      setIsReady(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const persist = useCallback((next: AppSettings) => {
    setSettings(next);
    writeJson(StorageKeys.settings, next).catch(() => {});
  }, []);

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      persist({ ...settings, ...patch });
    },
    [persist, settings],
  );

  const effectiveMode: Exclude<ThemeMode, "system"> = useMemo(() => {
    if (settings.themeMode === "system") {
      return systemScheme === "dark" ? "dark" : "light";
    }
    return settings.themeMode;
  }, [settings.themeMode, systemScheme]);

  const palette = useMemo(
    () => getPalette(effectiveMode, settings.accentColor),
    [effectiveMode, settings.accentColor],
  );

  const value: SettingsContextValue = {
    settings,
    palette,
    effectiveMode,
    isReady,
    setThemeMode: (m) => updateSettings({ themeMode: m }),
    setAccentColor: (c) => updateSettings({ accentColor: c }),
    setCurrencySymbol: (s) => updateSettings({ currencySymbol: s }),
    setAppLockEnabled: (v) => updateSettings({ appLockEnabled: v }),
    setPinHash: (h) => updateSettings({ pinHash: h }),
    setBiometricEnabled: (v) => updateSettings({ biometricEnabled: v }),
    setLastBackupAt: (s) => updateSettings({ lastBackupAt: s }),
    updateSettings,
  };

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used within SettingsProvider");
  return ctx;
}
