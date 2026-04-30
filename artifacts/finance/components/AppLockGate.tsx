import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect, useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useSecurity } from "@/contexts/SecurityContext";
import { useSettings } from "@/contexts/SettingsContext";
import { useColors } from "@/hooks/useColors";

export function AppLockGate() {
  const colors = useColors();
  const { settings } = useSettings();
  const {
    isLocked,
    unlock,
    verifyPin,
    authenticateBiometric,
    hasBiometricHardware,
  } = useSecurity();
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLocked) {
      setPin("");
      setError(null);
    }
  }, [isLocked]);

  useEffect(() => {
    if (isLocked && settings.biometricEnabled && hasBiometricHardware) {
      authenticateBiometric().then((ok) => {
        if (ok) unlock();
      });
    }
  }, [
    authenticateBiometric,
    hasBiometricHardware,
    isLocked,
    settings.biometricEnabled,
    unlock,
  ]);

  if (!isLocked) return null;

  const handleKey = async (key: string) => {
    if (Platform.OS !== "web") Haptics.selectionAsync().catch(() => {});
    if (key === "back") {
      setPin((p) => p.slice(0, -1));
      setError(null);
      return;
    }
    if (pin.length >= 4) return;
    const next = pin + key;
    setPin(next);
    setError(null);
    if (next.length === 4) {
      const ok = await verifyPin(next);
      if (ok) {
        if (Platform.OS !== "web") {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
            () => {},
          );
        }
        unlock();
      } else {
        if (Platform.OS !== "web") {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
            () => {},
          );
        }
        setError("Incorrect PIN");
        setTimeout(() => setPin(""), 400);
      }
    }
  };

  const Key = ({
    label,
    value,
    icon,
  }: {
    label?: string;
    value: string;
    icon?: keyof typeof Feather.glyphMap;
  }) => (
    <Pressable
      onPress={() => handleKey(value)}
      style={({ pressed }) => [
        styles.key,
        {
          backgroundColor: colors.card,
          opacity: pressed ? 0.6 : 1,
          transform: [{ scale: pressed ? 0.95 : 1 }],
        },
      ]}
    >
      {icon ? (
        <Feather name={icon} size={22} color={colors.foreground} />
      ) : (
        <Text style={[styles.keyLabel, { color: colors.foreground }]}>
          {label ?? value}
        </Text>
      )}
    </Pressable>
  );

  return (
    <View
      style={[
        styles.overlay,
        { backgroundColor: colors.background },
      ]}
    >
      <View style={styles.top}>
        <View
          style={[
            styles.iconWrap,
            { backgroundColor: colors.primary + "22" },
          ]}
        >
          <Feather name="lock" size={28} color={colors.primary} />
        </View>
        <Text style={[styles.title, { color: colors.foreground }]}>
          Enter PIN
        </Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          Personal Finance is locked
        </Text>
        <View style={styles.dotsRow}>
          {[0, 1, 2, 3].map((i) => (
            <View
              key={i}
              style={[
                styles.dot,
                {
                  backgroundColor:
                    i < pin.length ? colors.primary : colors.muted,
                  borderColor: colors.border,
                },
              ]}
            />
          ))}
        </View>
        {error ? (
          <Text style={[styles.error, { color: colors.destructive }]}>
            {error}
          </Text>
        ) : (
          <View style={{ height: 18 }} />
        )}
      </View>
      <View style={styles.padWrap}>
        <View style={styles.padRow}>
          <Key value="1" />
          <Key value="2" />
          <Key value="3" />
        </View>
        <View style={styles.padRow}>
          <Key value="4" />
          <Key value="5" />
          <Key value="6" />
        </View>
        <View style={styles.padRow}>
          <Key value="7" />
          <Key value="8" />
          <Key value="9" />
        </View>
        <View style={styles.padRow}>
          {settings.biometricEnabled && hasBiometricHardware ? (
            <Pressable
              onPress={() =>
                authenticateBiometric().then((ok) => ok && unlock())
              }
              style={({ pressed }) => [
                styles.key,
                {
                  backgroundColor: "transparent",
                  opacity: pressed ? 0.6 : 1,
                },
              ]}
            >
              <Feather name="unlock" size={22} color={colors.foreground} />
            </Pressable>
          ) : (
            <View style={styles.key} />
          )}
          <Key value="0" />
          <Key value="back" icon="delete" />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
    justifyContent: "space-between",
    paddingTop: 80,
    paddingBottom: 40,
    paddingHorizontal: 32,
  },
  top: {
    alignItems: "center",
    gap: 12,
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  subtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  dotsRow: {
    flexDirection: "row",
    gap: 16,
    marginTop: 24,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1,
  },
  error: {
    marginTop: 12,
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  padWrap: {
    gap: 12,
  },
  padRow: {
    flexDirection: "row",
    gap: 12,
    justifyContent: "center",
  },
  key: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  keyLabel: {
    fontSize: 28,
    fontWeight: "500",
    fontFamily: "Inter_500Medium",
  },
});
