import * as Crypto from "expo-crypto";
import * as LocalAuthentication from "expo-local-authentication";
import * as SecureStore from "expo-secure-store";
import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AppState, Platform } from "react-native";

import { useSettings } from "./SettingsContext";

const PIN_SECRET_KEY = "pf_pin_hash";
const LOCK_AFTER_MS = 30_000;

async function hashPin(pin: string): Promise<string> {
  return Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `pf:${pin}`,
  );
}

async function setStoredPinHash(hash: string | null): Promise<void> {
  if (Platform.OS === "web") return;
  if (hash === null) {
    await SecureStore.deleteItemAsync(PIN_SECRET_KEY);
  } else {
    await SecureStore.setItemAsync(PIN_SECRET_KEY, hash);
  }
}

async function getStoredPinHash(): Promise<string | null> {
  if (Platform.OS === "web") return null;
  return SecureStore.getItemAsync(PIN_SECRET_KEY);
}

interface SecurityContextValue {
  isLocked: boolean;
  hasBiometricHardware: boolean;
  unlock: () => void;
  lock: () => void;
  setupPin: (pin: string) => Promise<void>;
  removePin: () => Promise<void>;
  verifyPin: (pin: string) => Promise<boolean>;
  authenticateBiometric: () => Promise<boolean>;
}

const SecurityContext = createContext<SecurityContextValue | null>(null);

export function SecurityProvider({ children }: { children: ReactNode }) {
  const { settings, isReady, setPinHash } = useSettings();
  const [isLocked, setIsLocked] = useState(false);
  const [hasBiometricHardware, setHasBiometricHardware] = useState(false);
  const backgroundedAt = useRef<number | null>(null);
  const initialized = useRef(false);

  useEffect(() => {
    if (!isReady) return;
    if (initialized.current) return;
    initialized.current = true;
    if (settings.appLockEnabled && settings.pinHash) {
      setIsLocked(true);
    }
  }, [isReady, settings.appLockEnabled, settings.pinHash]);

  useEffect(() => {
    if (Platform.OS === "web") {
      setHasBiometricHardware(false);
      return;
    }
    LocalAuthentication.hasHardwareAsync()
      .then(async (hw) => {
        if (!hw) {
          setHasBiometricHardware(false);
          return;
        }
        const enrolled = await LocalAuthentication.isEnrolledAsync();
        setHasBiometricHardware(enrolled);
      })
      .catch(() => setHasBiometricHardware(false));
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (next) => {
      if (next === "background" || next === "inactive") {
        backgroundedAt.current = Date.now();
      } else if (next === "active") {
        if (
          settings.appLockEnabled &&
          settings.pinHash &&
          backgroundedAt.current !== null &&
          Date.now() - backgroundedAt.current >= LOCK_AFTER_MS
        ) {
          setIsLocked(true);
        }
        backgroundedAt.current = null;
      }
    });
    return () => sub.remove();
  }, [settings.appLockEnabled, settings.pinHash]);

  const unlock = useCallback(() => setIsLocked(false), []);
  const lock = useCallback(() => setIsLocked(true), []);

  const setupPin = useCallback(
    async (pin: string) => {
      const hash = await hashPin(pin);
      await setStoredPinHash(hash);
      setPinHash(hash);
    },
    [setPinHash],
  );

  const removePin = useCallback(async () => {
    await setStoredPinHash(null);
    setPinHash(null);
  }, [setPinHash]);

  const verifyPin = useCallback(
    async (pin: string) => {
      const hash = await hashPin(pin);
      const stored = settings.pinHash ?? (await getStoredPinHash());
      return !!stored && stored === hash;
    },
    [settings.pinHash],
  );

  const authenticateBiometric = useCallback(async () => {
    if (Platform.OS === "web") return false;
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: "Unlock Personal Finance",
        fallbackLabel: "Use PIN",
        disableDeviceFallback: false,
      });
      return result.success;
    } catch {
      return false;
    }
  }, []);

  const value: SecurityContextValue = useMemo(
    () => ({
      isLocked,
      hasBiometricHardware,
      unlock,
      lock,
      setupPin,
      removePin,
      verifyPin,
      authenticateBiometric,
    }),
    [
      authenticateBiometric,
      hasBiometricHardware,
      isLocked,
      lock,
      removePin,
      setupPin,
      unlock,
      verifyPin,
    ],
  );

  return (
    <SecurityContext.Provider value={value}>
      {children}
    </SecurityContext.Provider>
  );
}

export function useSecurity(): SecurityContextValue {
  const ctx = useContext(SecurityContext);
  if (!ctx) throw new Error("useSecurity must be used within SecurityProvider");
  return ctx;
}
