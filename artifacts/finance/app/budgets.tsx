import { Feather } from "@expo/vector-icons";
import { Stack } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { CategoryIcon } from "@/components/CategoryIcon";
import { EmptyState } from "@/components/EmptyState";
import { PrimaryButton } from "@/components/PrimaryButton";
import { useData } from "@/contexts/DataContext";
import { useSettings } from "@/contexts/SettingsContext";
import { useColors } from "@/hooks/useColors";
import { formatAmount, isInMonth, startOfMonth } from "@/lib/format";

export default function BudgetsScreen() {
  const colors = useColors();
  const { categories, budgets, transactions, setBudget, removeBudget } =
    useData();
  const { settings } = useSettings();
  const [modalVisible, setModalVisible] = useState(false);
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const [limitInput, setLimitInput] = useState("");

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === "expense"),
    [categories],
  );

  const monthStart = useMemo(() => startOfMonth(new Date()), []);
  const monthSpend = useMemo(() => {
    const map = new Map<string, number>();
    transactions
      .filter((t) => t.type === "expense" && isInMonth(t.date, monthStart))
      .forEach((t) => {
        map.set(t.categoryId, (map.get(t.categoryId) ?? 0) + t.amount);
      });
    return map;
  }, [transactions, monthStart]);

  const openEditor = (categoryId: string) => {
    const existing = budgets.find((b) => b.categoryId === categoryId);
    setActiveCategoryId(categoryId);
    setLimitInput(existing ? String(existing.monthlyLimit) : "");
    setModalVisible(true);
  };

  const saveBudget = () => {
    if (!activeCategoryId) return;
    const limit = parseFloat(limitInput);
    if (limit > 0) {
      setBudget(activeCategoryId, limit);
    } else {
      removeBudget(activeCategoryId);
    }
    setModalVisible(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Stack.Screen options={{ title: "Budgets" }} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 80 }}>
        <Text style={[styles.intro, { color: colors.mutedForeground }]}>
          Set monthly limits for each spending category. We'll show a warning
          when you go over.
        </Text>
        {expenseCategories.length === 0 ? (
          <EmptyState
            icon="target"
            title="No categories"
            description="Add expense categories first."
          />
        ) : (
          <View style={{ gap: 10, marginTop: 12 }}>
            {expenseCategories.map((cat) => {
              const budget = budgets.find((b) => b.categoryId === cat.id);
              const spent = monthSpend.get(cat.id) ?? 0;
              const pct = budget
                ? Math.min(100, (spent / budget.monthlyLimit) * 100)
                : 0;
              const overBudget =
                budget && spent >= budget.monthlyLimit && budget.monthlyLimit > 0;
              return (
                <Pressable
                  key={cat.id}
                  onPress={() => openEditor(cat.id)}
                  style={({ pressed }) => [
                    styles.row,
                    {
                      backgroundColor: colors.card,
                      borderRadius: colors.radius,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <CategoryIcon
                    icon={cat.icon}
                    color={cat.color}
                    size={40}
                  />
                  <View style={styles.body}>
                    <View style={styles.topRow}>
                      <Text
                        style={[styles.name, { color: colors.foreground }]}
                      >
                        {cat.name}
                      </Text>
                      <Text
                        style={[
                          styles.amount,
                          {
                            color: overBudget
                              ? colors.destructive
                              : colors.foreground,
                          },
                        ]}
                      >
                        {budget
                          ? `${formatAmount(spent, settings.currencySymbol)} / ${formatAmount(budget.monthlyLimit, settings.currencySymbol)}`
                          : "Tap to set limit"}
                      </Text>
                    </View>
                    {budget ? (
                      <View
                        style={[
                          styles.track,
                          { backgroundColor: colors.muted },
                        ]}
                      >
                        <View
                          style={[
                            styles.fill,
                            {
                              width: `${pct}%`,
                              backgroundColor: overBudget
                                ? colors.destructive
                                : cat.color,
                            },
                          ]}
                        />
                      </View>
                    ) : null}
                    {overBudget ? (
                      <View style={styles.warnRow}>
                        <Feather
                          name="alert-triangle"
                          size={11}
                          color={colors.destructive}
                        />
                        <Text
                          style={[
                            styles.warnText,
                            { color: colors.destructive },
                          ]}
                        >
                          Over budget this month
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <Feather
                    name="chevron-right"
                    size={18}
                    color={colors.mutedForeground}
                  />
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      <Modal
        visible={modalVisible}
        animationType="fade"
        transparent
        onRequestClose={() => setModalVisible(false)}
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
              Monthly limit
            </Text>
            <Text
              style={[styles.modalDesc, { color: colors.mutedForeground }]}
            >
              Set 0 to remove this budget.
            </Text>
            <View
              style={[
                styles.modalInputWrap,
                {
                  backgroundColor: colors.muted,
                  borderRadius: 12,
                },
              ]}
            >
              <Text
                style={[
                  styles.modalAffix,
                  { color: colors.mutedForeground },
                ]}
              >
                {settings.currencySymbol}
              </Text>
              <TextInput
                value={limitInput}
                onChangeText={(t) => setLimitInput(t.replace(/[^0-9.]/g, ""))}
                keyboardType="decimal-pad"
                placeholder="0"
                placeholderTextColor={colors.mutedForeground}
                style={[styles.modalInput, { color: colors.foreground }]}
                autoFocus
              />
            </View>
            <View style={styles.modalBtns}>
              <PrimaryButton
                label="Cancel"
                variant="ghost"
                onPress={() => setModalVisible(false)}
              />
              <PrimaryButton label="Save" onPress={saveBudget} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  intro: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 12,
  },
  body: {
    flex: 1,
    gap: 6,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  name: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
  },
  amount: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
  },
  track: {
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
  },
  warnRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  warnText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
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
    fontFamily: "Inter_700Bold",
    fontWeight: "700",
  },
  modalDesc: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  modalInputWrap: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
  },
  modalAffix: {
    fontSize: 16,
    fontFamily: "Inter_500Medium",
  },
  modalInput: {
    flex: 1,
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
  },
  modalBtns: {
    flexDirection: "row",
    gap: 10,
  },
});
