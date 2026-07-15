import { Feather } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import * as Sharing from "expo-sharing";
import React, { useState } from "react";
import {
  Alert,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PrimaryButton } from "@/components/PrimaryButton";
import { SegmentedControl } from "@/components/SegmentedControl";
import { useData } from "@/contexts/DataContext";
import { useSecurity } from "@/contexts/SecurityContext";
import { useSettings } from "@/contexts/SettingsContext";
import { useColors } from "@/hooks/useColors";
import { ACCENT_SWATCHES } from "@/constants/colors";
import { formatDate } from "@/lib/format";
import type { BackupBundle, ThemeMode } from "@/lib/types";

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { settings, setThemeMode, setAccentColor, setCurrencySymbol, setLastBackupAt, setBiometricEnabled, setAppLockEnabled } =
    useSettings();
  const { exportBundle, importBundle, resetAll } = useData();
  const { hasBiometricHardware, setupPin, removePin } = useSecurity();

  const [pinModalVisible, setPinModalVisible] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinConfirm, setPinConfirm] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);

  const onExport = async () => {
    try {
      const bundle = exportBundle();
      const filename = `personal-finance-backup-${new Date()
        .toISOString()
        .slice(0, 10)}.json`;
      const json = JSON.stringify(bundle, null, 2);
      if (Platform.OS === "web") {
        const blob = new Blob([json], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
      } else {
        const fileUri = FileSystem.cacheDirectory + filename;
        await FileSystem.writeAsStringAsync(fileUri, json);
        const canShare = await Sharing.isAvailableAsync();
        if (canShare) {
          await Sharing.shareAsync(fileUri, {
            mimeType: "application/json",
            dialogTitle: "Export Personal Finance backup",
          });
        }
      }
      setLastBackupAt(new Date().toISOString());
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        ).catch(() => {});
      }
    } catch (err) {
      Alert.alert("Export failed", String(err));
    }
  };

  const onImport = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "application/json",
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      const file = result.assets[0];
      if (!file) return;
      const json =
        Platform.OS === "web"
          ? await (await fetch(file.uri)).text()
          : await FileSystem.readAsStringAsync(file.uri);
      const bundle: BackupBundle = JSON.parse(json);
      if (
        !bundle ||
        typeof bundle !== "object" ||
        !Array.isArray(bundle.transactions)
      ) {
        throw new Error("Invalid backup file");
      }
      Alert.alert(
        "Restore backup?",
        "This will replace all current data with the backup contents.",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Restore",
            style: "destructive",
            onPress: () => {
              importBundle(bundle);
              Alert.alert("Restored", "Your data has been restored.");
            },
          },
        ],
      );
    } catch (err) {
      Alert.alert("Import failed", String(err));
    }
  };

  const onResetAll = () => {
    Alert.alert(
      "Erase all data?",
      "This permanently deletes all transactions, loans, budgets, and categories. This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Erase",
          style: "destructive",
          onPress: () => {
            resetAll();
            Alert.alert("Done", "All data was erased.");
          },
        },
      ],
    );
  };

  const openPinModal = () => {
    setPinInput("");
    setPinConfirm("");
    setPinError(null);
    setPinModalVisible(true);
  };

  const savePin = async () => {
    if (pinInput.length !== 4 || !/^\d{4}$/.test(pinInput)) {
      setPinError("PIN must be 4 digits");
      return;
    }
    if (pinInput !== pinConfirm) {
      setPinError("PINs don't match");
      return;
    }
    await setupPin(pinInput);
    setAppLockEnabled(true);
    setPinModalVisible(false);
    Alert.alert("App lock enabled");
  };

  const disableLock = () => {
    Alert.alert("Disable app lock?", undefined, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Disable",
        style: "destructive",
        onPress: async () => {
          await removePin();
          setAppLockEnabled(false);
          setBiometricEnabled(false);
        },
      },
    ]);
  };

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.background,
        paddingTop: insets.top,
      }}
    >
      <View style={styles.headerRow}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          Settings
        </Text>
      </View>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Theme */}
        <Section title="Appearance">
          <Row label="Theme">
            <View style={{ flex: 1, marginLeft: 12 }}>
              <SegmentedControl<ThemeMode>
                options={[
                  { label: "Auto", value: "system" },
                  { label: "Light", value: "light" },
                  { label: "Dark", value: "dark" },
                  { label: "AMOLED", value: "amoled" },
                ]}
                value={settings.themeMode}
                onChange={setThemeMode}
              />
            </View>
          </Row>
          <Row label="Accent">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 10, paddingLeft: 12 }}
            >
              {ACCENT_SWATCHES.map((s) => {
                const active = s.color === settings.accentColor;
                return (
                  <Pressable
                    key={s.id}
                    onPress={() => {
                      if (Platform.OS !== "web")
                        Haptics.selectionAsync().catch(() => {});
                      setAccentColor(s.color);
                    }}
                    style={({ pressed }) => [
                      styles.swatch,
                      {
                        backgroundColor: s.color,
                        borderColor: active ? colors.foreground : "transparent",
                        opacity: pressed ? 0.7 : 1,
                      },
                    ]}
                  >
                    {active ? (
                      <Feather name="check" size={16} color="#fff" />
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </Row>
        </Section>

        {/* Currency */}
        <Section title="Money">
          <Row label="Currency symbol">
            <View
              style={[
                styles.currencyInputWrap,
                { backgroundColor: colors.muted, borderRadius: 12 },
              ]}
            >
              <TextInput
                value={settings.currencySymbol}
                onChangeText={(t) => setCurrencySymbol(t.slice(0, 3) || "₹")}
                style={[styles.currencyInput, { color: colors.foreground }]}
                maxLength={3}
              />
            </View>
          </Row>
          <NavRow
            icon="briefcase"
            label="Salary profile"
            description="Gross, deductions, take-home & payday"
            onPress={() => router.push("/salary")}
          />
          <NavRow
            icon="repeat"
            label="Bills & subscriptions"
            description="Track rent, utilities, subscriptions"
            onPress={() => router.push("/bills")}
          />
          <NavRow
            icon="target"
            label="Budgets"
            description="Set monthly limits per category"
            onPress={() => router.push("/budgets")}
          />
          <NavRow
            icon="bar-chart-2"
            label="Insights"
            description="See trends and category breakdowns"
            onPress={() => router.push("/insights")}
          />
        </Section>

        {/* Security */}
        <Section title="Security">
          <Row label="App lock (PIN)">
            <Switch
              value={settings.appLockEnabled && !!settings.pinHash}
              onValueChange={(v) => {
                if (v) openPinModal();
                else disableLock();
              }}
              trackColor={{ false: colors.muted, true: colors.primary + "88" }}
              thumbColor={
                settings.appLockEnabled ? colors.primary : colors.card
              }
            />
          </Row>
          {settings.appLockEnabled && hasBiometricHardware ? (
            <Row label="Biometric unlock">
              <Switch
                value={settings.biometricEnabled}
                onValueChange={setBiometricEnabled}
                trackColor={{
                  false: colors.muted,
                  true: colors.primary + "88",
                }}
                thumbColor={
                  settings.biometricEnabled ? colors.primary : colors.card
                }
              />
            </Row>
          ) : null}
          {settings.appLockEnabled && settings.pinHash ? (
            <NavRow
              icon="key"
              label="Change PIN"
              onPress={openPinModal}
            />
          ) : null}
        </Section>

        {/* Data */}
        <Section title="Data">
          <NavRow
            icon="download"
            label="Export backup (JSON)"
            description={
              settings.lastBackupAt
                ? `Last: ${formatDate(settings.lastBackupAt)}`
                : "Save a copy you can restore later"
            }
            onPress={onExport}
          />
          <NavRow
            icon="upload"
            label="Restore backup"
            description="Replace data from a JSON file"
            onPress={onImport}
          />
          <NavRow
            icon="trash-2"
            label="Erase all data"
            description="Delete everything and start over"
            destructive
            onPress={onResetAll}
          />
        </Section>

        <Section title="About">
          <Row label="Personal Finance">
            <Text style={[styles.metaValue, { color: colors.mutedForeground }]}>
              v1.0.0
            </Text>
          </Row>
          <NavRow
            icon="globe"
            label="Source / Privacy"
            description="100% local · No accounts · No tracking"
            onPress={() =>
              Linking.openURL("https://reactnative.dev").catch(() => {})
            }
          />
        </Section>
      </ScrollView>

      <Modal
        visible={pinModalVisible}
        animationType="fade"
        transparent
        onRequestClose={() => setPinModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: colors.card,
                borderRadius: colors.radius,
              },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>
              {settings.pinHash ? "Change PIN" : "Set PIN"}
            </Text>
            <Text
              style={[styles.modalDesc, { color: colors.mutedForeground }]}
            >
              Enter a 4-digit code to lock the app.
            </Text>
            <TextInput
              value={pinInput}
              onChangeText={(t) => setPinInput(t.replace(/\D/g, "").slice(0, 4))}
              placeholder="New PIN"
              placeholderTextColor={colors.mutedForeground}
              keyboardType="number-pad"
              secureTextEntry
              style={[
                styles.pinInput,
                {
                  backgroundColor: colors.muted,
                  color: colors.foreground,
                  borderRadius: 12,
                },
              ]}
            />
            <TextInput
              value={pinConfirm}
              onChangeText={(t) =>
                setPinConfirm(t.replace(/\D/g, "").slice(0, 4))
              }
              placeholder="Confirm PIN"
              placeholderTextColor={colors.mutedForeground}
              keyboardType="number-pad"
              secureTextEntry
              style={[
                styles.pinInput,
                {
                  backgroundColor: colors.muted,
                  color: colors.foreground,
                  borderRadius: 12,
                },
              ]}
            />
            {pinError ? (
              <Text style={[styles.pinError, { color: colors.destructive }]}>
                {pinError}
              </Text>
            ) : null}
            <View style={styles.modalBtnRow}>
              <PrimaryButton
                label="Cancel"
                variant="ghost"
                onPress={() => setPinModalVisible(false)}
              />
              <PrimaryButton label="Save" onPress={savePin} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const colors = useColors();
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
        {title.toUpperCase()}
      </Text>
      <View
        style={[
          styles.sectionBody,
          {
            backgroundColor: colors.card,
            borderRadius: colors.radius,
          },
        ]}
      >
        {children}
      </View>
    </View>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  const colors = useColors();
  return (
    <View style={[styles.row, { borderBottomColor: colors.border }]}>
      <Text style={[styles.rowLabel, { color: colors.foreground }]}>
        {label}
      </Text>
      <View style={styles.rowRight}>{children}</View>
    </View>
  );
}

function NavRow({
  icon,
  label,
  description,
  onPress,
  destructive,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  description?: string;
  onPress: () => void;
  destructive?: boolean;
}) {
  const colors = useColors();
  const iconColor = destructive ? colors.destructive : colors.primary;
  const labelColor = destructive ? colors.destructive : colors.foreground;
  return (
    <Pressable
      onPress={() => {
        if (Platform.OS !== "web") Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      style={({ pressed }) => [
        styles.row,
        {
          borderBottomColor: colors.border,
          opacity: pressed ? 0.7 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.navIcon,
          { backgroundColor: iconColor + "1f" },
        ]}
      >
        <Feather name={icon} size={16} color={iconColor} />
      </View>
      <View style={styles.navTextWrap}>
        <Text style={[styles.rowLabel, { color: labelColor }]}>{label}</Text>
        {description ? (
          <Text style={[styles.rowDesc, { color: colors.mutedForeground }]}>
            {description}
          </Text>
        ) : null}
      </View>
      <Feather
        name="chevron-right"
        size={18}
        color={colors.mutedForeground}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  section: {
    paddingHorizontal: 20,
    paddingTop: 18,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
    letterSpacing: 0.8,
    paddingLeft: 6,
  },
  sectionBody: {
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  rowLabel: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
    fontWeight: "500",
    flexShrink: 1,
  },
  rowRight: {
    flex: 1,
    alignItems: "flex-end",
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  rowDesc: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  navIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  navTextWrap: {
    flex: 1,
  },
  metaValue: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  swatch: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 3,
    alignItems: "center",
    justifyContent: "center",
  },
  currencyInputWrap: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    minWidth: 56,
  },
  currencyInput: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
    textAlign: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "#0008",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  modalCard: {
    width: "100%",
    maxWidth: 360,
    padding: 22,
    gap: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  modalDesc: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  pinInput: {
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
    letterSpacing: 4,
    textAlign: "center",
  },
  pinError: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    textAlign: "center",
  },
  modalBtnRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
});
