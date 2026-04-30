import { useSettings } from "@/contexts/SettingsContext";

/**
 * Returns the active palette derived from the user's theme mode and accent color.
 * Components must always read colors via this hook — never hardcode hex values.
 */
export function useColors() {
  const { palette } = useSettings();
  return { ...palette, radius: 16 };
}
