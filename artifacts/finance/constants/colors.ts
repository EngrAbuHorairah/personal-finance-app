import type { ThemeMode } from "@/lib/types";

export interface Palette {
  background: string;
  foreground: string;
  card: string;
  cardElevated: string;
  cardForeground: string;
  primary: string;
  primaryForeground: string;
  secondary: string;
  secondaryForeground: string;
  muted: string;
  mutedForeground: string;
  accent: string;
  accentForeground: string;
  destructive: string;
  destructiveForeground: string;
  success: string;
  warning: string;
  border: string;
  input: string;
  // Legacy
  text: string;
  tint: string;
}

export const ACCENT_SWATCHES = [
  { id: "emerald", color: "#10b981" },
  { id: "indigo", color: "#6366f1" },
  { id: "violet", color: "#8b5cf6" },
  { id: "rose", color: "#f43f5e" },
  { id: "amber", color: "#f59e0b" },
  { id: "sky", color: "#0ea5e9" },
  { id: "slate", color: "#64748b" },
  { id: "crimson", color: "#dc2626" },
] as const;

const lightBase: Omit<Palette, "primary" | "tint" | "accent"> = {
  background: "#fafaf9",
  foreground: "#0a0a0a",
  card: "#ffffff",
  cardElevated: "#ffffff",
  cardForeground: "#0a0a0a",
  primaryForeground: "#ffffff",
  secondary: "#f1f5f9",
  secondaryForeground: "#1e293b",
  muted: "#f1f5f9",
  mutedForeground: "#64748b",
  accentForeground: "#ffffff",
  destructive: "#ef4444",
  destructiveForeground: "#ffffff",
  success: "#10b981",
  warning: "#f59e0b",
  border: "#e2e8f0",
  input: "#e2e8f0",
  text: "#0a0a0a",
};

const darkBase: Omit<Palette, "primary" | "tint" | "accent"> = {
  background: "#0b0d10",
  foreground: "#fafafa",
  card: "#15181d",
  cardElevated: "#1c2026",
  cardForeground: "#fafafa",
  primaryForeground: "#0a0a0a",
  secondary: "#1c2026",
  secondaryForeground: "#e2e8f0",
  muted: "#1c2026",
  mutedForeground: "#94a3b8",
  accentForeground: "#0a0a0a",
  destructive: "#f87171",
  destructiveForeground: "#0a0a0a",
  success: "#34d399",
  warning: "#fbbf24",
  border: "#262b33",
  input: "#262b33",
  text: "#fafafa",
};

const amoledBase: Omit<Palette, "primary" | "tint" | "accent"> = {
  background: "#000000",
  foreground: "#fafafa",
  card: "#0a0a0a",
  cardElevated: "#141414",
  cardForeground: "#fafafa",
  primaryForeground: "#000000",
  secondary: "#0f0f0f",
  secondaryForeground: "#e2e8f0",
  muted: "#0f0f0f",
  mutedForeground: "#94a3b8",
  accentForeground: "#000000",
  destructive: "#f87171",
  destructiveForeground: "#000000",
  success: "#34d399",
  warning: "#fbbf24",
  border: "#1a1a1a",
  input: "#1a1a1a",
  text: "#fafafa",
};

export function getPalette(
  mode: Exclude<ThemeMode, "system">,
  accent: string,
): Palette {
  const base = mode === "light" ? lightBase : mode === "amoled" ? amoledBase : darkBase;
  return {
    ...base,
    primary: accent,
    accent,
    tint: accent,
  };
}

const colors = {
  light: getPalette("light", "#10b981"),
  dark: getPalette("dark", "#10b981"),
  radius: 16,
};

export default colors;
