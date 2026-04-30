import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CategoryIcon } from "@/components/CategoryIcon";
import { Numpad } from "@/components/Numpad";
import { PrimaryButton } from "@/components/PrimaryButton";
import { SegmentedControl } from "@/components/SegmentedControl";
import { useData } from "@/contexts/DataContext";
import { useSettings } from "@/contexts/SettingsContext";
import { useColors } from "@/hooks/useColors";
import { suggestCategory } from "@/lib/categories";
import { addMonths, formatAmount } from "@/lib/format";
import type { Recurrence, TxType } from "@/lib/types";

export default function AddScreen() {
  const colors = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { categories, addTransaction } = useData();
  const { settings } = useSettings();

  const [type, setType] = useState<TxType>("expense");
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [recurrence, setRecurrence] = useState<Recurrence>("none");

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type],
  );

  const suggested = useMemo(() => suggestCategory(note, type), [note, type]);

  useEffect(() => {
    setCategoryId((current) => {
      if (current && filteredCategories.some((c) => c.id === current)) {
        return current;
      }
      return filteredCategories[0]?.id ?? null;
    });
  }, [filteredCategories]);

  const handleNumpad = (k: string) => {
    setAmount((prev) => {
      if (k === ".") {
        if (prev.includes(".")) return prev;
        if (prev === "") return "0.";
        return prev + ".";
      }
      const next = prev + k;
      if (next.length > 12) return prev;
      return next.replace(/^0(\d)/, "$1");
    });
  };

  const handleBack = () => {
    setAmount((p) => p.slice(0, -1));
  };

  const acceptSuggestion = () => {
    if (suggested) {
      setCategoryId(suggested);
      if (Platform.OS !== "web") Haptics.selectionAsync().catch(() => {});
    }
  };

  const reset = () => {
    setAmount("");
    setNote("");
    setRecurrence("none");
  };

  const onSave = () => {
    const numAmount = parseFloat(amount);
    if (!numAmount || numAmount <= 0) {
      Alert.alert("Enter an amount", "Amount must be greater than zero.");
      return;
    }
    if (!categoryId) {
      Alert.alert("Pick a category");
      return;
    }
    const date = new Date().toISOString();
    let nextRunAt: string | undefined;
    if (recurrence === "monthly") {
      nextRunAt = addMonths(new Date(), 1).toISOString();
    } else if (recurrence === "weekly") {
      const d = new Date();
      d.setDate(d.getDate() + 7);
      nextRunAt = d.toISOString();
    }
    addTransaction({
      type,
      amount: numAmount,
      categoryId,
      note: note.trim(),
      date,
      recurrence,
      nextRunAt,
    });
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Success,
      ).catch(() => {});
    }
    reset();
    router.push("/");
  };

  const suggestedCategory = suggested
    ? categories.find((c) => c.id === suggested)
    : null;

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
          Add transaction
        </Text>
      </View>
      <KeyboardAwareScrollView
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        bottomOffset={20}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.body}>
          <SegmentedControl<TxType>
            options={[
              { label: "Expense", value: "expense" },
              { label: "Income", value: "income" },
            ]}
            value={type}
            onChange={setType}
          />

          <View style={styles.amountWrap}>
            <Text style={[styles.amountSym, { color: colors.mutedForeground }]}>
              {settings.currencySymbol}
            </Text>
            <Text
              style={[
                styles.amountText,
                {
                  color:
                    amount === "" ? colors.mutedForeground : colors.foreground,
                },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {amount === "" ? "0" : amount}
            </Text>
          </View>

          <Numpad onPress={handleNumpad} onBackspace={handleBack} />

          <View style={styles.section}>
            <View style={styles.labelRow}>
              <Text style={[styles.label, { color: colors.foreground }]}>
                Category
              </Text>
              {suggestedCategory && suggestedCategory.id !== categoryId ? (
                <Pressable
                  onPress={acceptSuggestion}
                  style={({ pressed }) => [
                    styles.suggestPill,
                    {
                      backgroundColor: colors.primary + "1f",
                      borderColor: colors.primary,
                      opacity: pressed ? 0.7 : 1,
                    },
                  ]}
                >
                  <Feather
                    name="zap"
                    size={11}
                    color={colors.primary}
                  />
                  <Text
                    style={[styles.suggestText, { color: colors.primary }]}
                  >
                    {suggestedCategory.name}
                  </Text>
                </Pressable>
              ) : null}
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.catScroll}
            >
              {filteredCategories.map((cat) => {
                const active = cat.id === categoryId;
                return (
                  <Pressable
                    key={cat.id}
                    onPress={() => {
                      if (Platform.OS !== "web")
                        Haptics.selectionAsync().catch(() => {});
                      setCategoryId(cat.id);
                    }}
                    style={({ pressed }) => [
                      styles.catChip,
                      {
                        backgroundColor: active
                          ? cat.color + "22"
                          : colors.card,
                        borderColor: active ? cat.color : colors.border,
                        borderRadius: colors.radius,
                        opacity: pressed ? 0.7 : 1,
                      },
                    ]}
                  >
                    <CategoryIcon
                      icon={cat.icon}
                      color={cat.color}
                      size={32}
                    />
                    <Text
                      style={[
                        styles.catChipText,
                        {
                          color: active ? cat.color : colors.foreground,
                        },
                      ]}
                    >
                      {cat.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.foreground }]}>
              Note
            </Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="What was it for?"
              placeholderTextColor={colors.mutedForeground}
              style={[
                styles.input,
                {
                  backgroundColor: colors.card,
                  color: colors.foreground,
                  borderColor: colors.border,
                  borderRadius: colors.radius,
                },
              ]}
            />
          </View>

          <View style={styles.section}>
            <Text style={[styles.label, { color: colors.foreground }]}>
              Repeat
            </Text>
            <SegmentedControl<Recurrence>
              options={[
                { label: "None", value: "none" },
                { label: "Weekly", value: "weekly" },
                { label: "Monthly", value: "monthly" },
              ]}
              value={recurrence}
              onChange={setRecurrence}
            />
          </View>

          <View style={styles.summaryRow}>
            <Text style={[styles.summaryText, { color: colors.mutedForeground }]}>
              Amount
            </Text>
            <Text style={[styles.summaryAmount, { color: colors.foreground }]}>
              {formatAmount(parseFloat(amount) || 0, settings.currencySymbol)}
            </Text>
          </View>

          <PrimaryButton
            label={type === "expense" ? "Add expense" : "Add income"}
            onPress={onSave}
            disabled={!amount || parseFloat(amount) <= 0}
          />
        </View>
      </KeyboardAwareScrollView>
    </View>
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
  body: {
    paddingHorizontal: 20,
    paddingTop: 8,
    gap: 18,
  },
  amountWrap: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "center",
    paddingVertical: 8,
    gap: 4,
  },
  amountSym: {
    fontSize: 28,
    fontFamily: "Inter_500Medium",
    paddingBottom: 8,
  },
  amountText: {
    fontSize: 56,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    letterSpacing: -2,
  },
  section: {
    gap: 10,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  label: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
    letterSpacing: 0.2,
  },
  suggestPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  suggestText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
  },
  catScroll: {
    gap: 10,
    paddingRight: 12,
  },
  catChip: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    paddingHorizontal: 14,
    gap: 6,
    borderWidth: 1,
    minWidth: 88,
  },
  catChipText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
    textAlign: "center",
  },
  input: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  summaryText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  summaryAmount: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    fontWeight: "700",
  },
});
