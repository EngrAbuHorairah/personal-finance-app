import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CategoryIcon } from "@/components/CategoryIcon";
import { EmptyState } from "@/components/EmptyState";
import { MiniCalculator } from "@/components/MiniCalculator";
import { TransactionItem } from "@/components/TransactionItem";
import { useData } from "@/contexts/DataContext";
import { useSettings } from "@/contexts/SettingsContext";
import { useColors } from "@/hooks/useColors";
import {
  addMonths,
  endOfMonth,
  formatAmount,
  formatAmountCompact,
  formatMonth,
  isInMonth,
  startOfMonth,
} from "@/lib/format";

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { transactions, categories, loans, budgets } = useData();
  const { settings } = useSettings();
  const [monthOffset, setMonthOffset] = useState(0);
  const [calcVisible, setCalcVisible] = useState(false);

  const month = useMemo(() => {
    const d = new Date();
    return startOfMonth(addMonths(d, monthOffset));
  }, [monthOffset]);

  const monthEnd = useMemo(() => endOfMonth(month), [month]);

  const monthTx = useMemo(
    () => transactions.filter((t) => isInMonth(t.date, month)),
    [transactions, month],
  );

  const totalIncome = useMemo(
    () =>
      monthTx
        .filter((t) => t.type === "income")
        .reduce((s, t) => s + t.amount, 0),
    [monthTx],
  );

  const totalExpense = useMemo(
    () =>
      monthTx
        .filter((t) => t.type === "expense")
        .reduce((s, t) => s + t.amount, 0),
    [monthTx],
  );

  const net = totalIncome - totalExpense;

  const categoryTotals = useMemo(() => {
    const map = new Map<string, number>();
    monthTx
      .filter((t) => t.type === "expense")
      .forEach((t) => {
        map.set(t.categoryId, (map.get(t.categoryId) ?? 0) + t.amount);
      });
    return Array.from(map.entries())
      .map(([catId, total]) => ({
        category: categories.find((c) => c.id === catId),
        total,
      }))
      .filter((x) => x.category)
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
  }, [monthTx, categories]);

  const recent = useMemo(
    () =>
      [...transactions]
        .sort(
          (a, b) =>
            new Date(b.date).getTime() - new Date(a.date).getTime(),
        )
        .slice(0, 5),
    [transactions],
  );

  const loansSummary = useMemo(() => {
    let toReceive = 0;
    let toPay = 0;
    loans.forEach((l) => {
      const paid = l.payments.reduce((s, p) => s + p.amount, 0);
      const outstanding = Math.max(0, l.principal - paid);
      if (l.type === "given") toReceive += outstanding;
      else toPay += outstanding;
    });
    return { toReceive, toPay };
  }, [loans]);

  const isCurrent = monthOffset === 0;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 8,
          paddingBottom: 120,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Greeting + month switcher */}
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.greeting, { color: colors.mutedForeground }]}>
              Welcome back
            </Text>
            <Text style={[styles.appTitle, { color: colors.foreground }]}>
              Personal Finance
            </Text>
          </View>
          <View
            style={[
              styles.monthSwitcher,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderRadius: colors.radius,
              },
            ]}
          >
            <Pressable
              onPress={() => setMonthOffset((m) => m - 1)}
              hitSlop={8}
              style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}
            >
              <Feather
                name="chevron-left"
                size={18}
                color={colors.foreground}
              />
            </Pressable>
            <Text
              style={[styles.monthLabel, { color: colors.foreground }]}
            >
              {formatMonth(month)}
            </Text>
            <Pressable
              onPress={() => setMonthOffset((m) => m + 1)}
              hitSlop={8}
              disabled={isCurrent}
              style={({ pressed }) => ({
                opacity: isCurrent ? 0.3 : pressed ? 0.5 : 1,
              })}
            >
              <Feather
                name="chevron-right"
                size={18}
                color={colors.foreground}
              />
            </Pressable>
          </View>
        </View>

        {/* Hero balance card */}
        <View style={styles.section}>
          <LinearGradient
            colors={[colors.primary, colors.primary + "cc"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              styles.heroCard,
              { borderRadius: colors.radius * 1.25 },
            ]}
          >
            <Text
              style={[
                styles.heroLabel,
                { color: colors.primaryForeground + "cc" },
              ]}
            >
              Net balance · {formatMonth(monthEnd)}
            </Text>
            <Text
              style={[styles.heroAmount, { color: colors.primaryForeground }]}
            >
              {formatAmount(net, settings.currencySymbol)}
            </Text>
            <View style={styles.heroPills}>
              <View style={styles.pill}>
                <Feather
                  name="arrow-down-left"
                  size={14}
                  color={colors.primaryForeground}
                />
                <View>
                  <Text
                    style={[
                      styles.pillLabel,
                      { color: colors.primaryForeground + "cc" },
                    ]}
                  >
                    Income
                  </Text>
                  <Text
                    style={[
                      styles.pillAmount,
                      { color: colors.primaryForeground },
                    ]}
                  >
                    {formatAmountCompact(totalIncome, settings.currencySymbol)}
                  </Text>
                </View>
              </View>
              <View
                style={[styles.pillDivider, { backgroundColor: colors.primaryForeground + "33" }]}
              />
              <View style={styles.pill}>
                <Feather
                  name="arrow-up-right"
                  size={14}
                  color={colors.primaryForeground}
                />
                <View>
                  <Text
                    style={[
                      styles.pillLabel,
                      { color: colors.primaryForeground + "cc" },
                    ]}
                  >
                    Expense
                  </Text>
                  <Text
                    style={[
                      styles.pillAmount,
                      { color: colors.primaryForeground },
                    ]}
                  >
                    {formatAmountCompact(totalExpense, settings.currencySymbol)}
                  </Text>
                </View>
              </View>
            </View>
          </LinearGradient>
        </View>

        {/* Loan summary */}
        {loans.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.tilesRow}>
              <Pressable
                onPress={() => router.push("/loans")}
                style={({ pressed }) => [
                  styles.tile,
                  {
                    backgroundColor: colors.card,
                    borderRadius: colors.radius,
                    borderColor: colors.border,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <View
                  style={[
                    styles.tileIcon,
                    { backgroundColor: colors.success + "22" },
                  ]}
                >
                  <Feather
                    name="arrow-down-circle"
                    size={18}
                    color={colors.success}
                  />
                </View>
                <Text
                  style={[
                    styles.tileLabel,
                    { color: colors.mutedForeground },
                  ]}
                >
                  To receive
                </Text>
                <Text style={[styles.tileValue, { color: colors.foreground }]}>
                  {formatAmountCompact(
                    loansSummary.toReceive,
                    settings.currencySymbol,
                  )}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => router.push("/loans")}
                style={({ pressed }) => [
                  styles.tile,
                  {
                    backgroundColor: colors.card,
                    borderRadius: colors.radius,
                    borderColor: colors.border,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <View
                  style={[
                    styles.tileIcon,
                    { backgroundColor: colors.warning + "22" },
                  ]}
                >
                  <Feather
                    name="arrow-up-circle"
                    size={18}
                    color={colors.warning}
                  />
                </View>
                <Text
                  style={[
                    styles.tileLabel,
                    { color: colors.mutedForeground },
                  ]}
                >
                  To pay
                </Text>
                <Text style={[styles.tileValue, { color: colors.foreground }]}>
                  {formatAmountCompact(
                    loansSummary.toPay,
                    settings.currencySymbol,
                  )}
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {/* Top categories */}
        {categoryTotals.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
                Top spending
              </Text>
              <Pressable onPress={() => router.push("/insights")}>
                <Text style={[styles.linkText, { color: colors.primary }]}>
                  Insights
                </Text>
              </Pressable>
            </View>
            <View style={styles.categoryList}>
              {categoryTotals.map(({ category, total }) => {
                if (!category) return null;
                const budget = budgets.find(
                  (b) => b.categoryId === category.id,
                );
                const pct = budget
                  ? Math.min(100, (total / budget.monthlyLimit) * 100)
                  : null;
                const overBudget = pct !== null && pct >= 100;
                return (
                  <View
                    key={category.id}
                    style={[
                      styles.catRow,
                      {
                        backgroundColor: colors.card,
                        borderRadius: colors.radius,
                      },
                    ]}
                  >
                    <CategoryIcon
                      icon={category.icon}
                      color={category.color}
                      size={40}
                    />
                    <View style={styles.catBody}>
                      <View style={styles.catTopRow}>
                        <Text
                          style={[
                            styles.catName,
                            { color: colors.foreground },
                          ]}
                        >
                          {category.name}
                        </Text>
                        <Text
                          style={[
                            styles.catAmount,
                            { color: colors.foreground },
                          ]}
                        >
                          {formatAmount(total, settings.currencySymbol)}
                        </Text>
                      </View>
                      {pct !== null ? (
                        <View
                          style={[
                            styles.progressTrack,
                            { backgroundColor: colors.muted },
                          ]}
                        >
                          <View
                            style={[
                              styles.progressFill,
                              {
                                width: `${pct}%`,
                                backgroundColor: overBudget
                                  ? colors.destructive
                                  : category.color,
                              },
                            ]}
                          />
                        </View>
                      ) : null}
                      {pct !== null ? (
                        <Text
                          style={[
                            styles.budgetText,
                            {
                              color: overBudget
                                ? colors.destructive
                                : colors.mutedForeground,
                            },
                          ]}
                        >
                          {Math.round(pct)}% of{" "}
                          {formatAmount(
                            budget!.monthlyLimit,
                            settings.currencySymbol,
                          )}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        ) : null}

        {/* Recent activity */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
              Recent activity
            </Text>
            {transactions.length > 0 ? (
              <Pressable onPress={() => router.push("/transactions")}>
                <Text style={[styles.linkText, { color: colors.primary }]}>
                  See all
                </Text>
              </Pressable>
            ) : null}
          </View>
          {recent.length === 0 ? (
            <EmptyState
              icon="inbox"
              title="No transactions yet"
              description="Tap the + button below to add your first expense or income."
            />
          ) : (
            <View style={{ gap: 8 }}>
              {recent.map((t) => (
                <TransactionItem
                  key={t.id}
                  transaction={t}
                  category={categories.find((c) => c.id === t.categoryId)}
                  currencySymbol={settings.currencySymbol}
                />
              ))}
            </View>
          )}
        </View>

        {/* Quick links */}
        <View style={styles.section}>
          <View style={styles.quickRow}>
            <Pressable
              onPress={() => router.push("/budgets")}
              style={({ pressed }) => [
                styles.quickTile,
                {
                  backgroundColor: colors.card,
                  borderRadius: colors.radius,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Feather name="target" size={18} color={colors.primary} />
              <Text style={[styles.quickText, { color: colors.foreground }]}>
                Budgets
              </Text>
            </Pressable>
            <Pressable
              onPress={() => router.push("/insights")}
              style={({ pressed }) => [
                styles.quickTile,
                {
                  backgroundColor: colors.card,
                  borderRadius: colors.radius,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Feather name="bar-chart-2" size={18} color={colors.primary} />
              <Text style={[styles.quickText, { color: colors.foreground }]}>
                Insights
              </Text>
            </Pressable>
            <Pressable
              onPress={() => router.push("/transactions")}
              style={({ pressed }) => [
                styles.quickTile,
                {
                  backgroundColor: colors.card,
                  borderRadius: colors.radius,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Feather name="list" size={18} color={colors.primary} />
              <Text style={[styles.quickText, { color: colors.foreground }]}>
                History
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      {/* Floating mini calculator FAB */}
      <Pressable
        onPress={() => setCalcVisible((v) => !v)}
        style={({ pressed }) => [
          styles.fab,
          {
            backgroundColor: colors.foreground,
            opacity: pressed ? 0.85 : 1,
            transform: [{ scale: pressed ? 0.95 : 1 }],
          },
        ]}
      >
        <Feather
          name={calcVisible ? "x" : "hash"}
          size={20}
          color={colors.background}
        />
      </Pressable>
      <MiniCalculator
        visible={calcVisible}
        onClose={() => setCalcVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
  },
  greeting: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    marginBottom: 2,
  },
  appTitle: {
    fontSize: 22,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  monthSwitcher: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
  },
  monthLabel: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
  },
  section: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 8,
  },
  heroCard: {
    padding: 20,
    overflow: "hidden",
  },
  heroLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    letterSpacing: 0.4,
  },
  heroAmount: {
    fontSize: 38,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    marginTop: 6,
    letterSpacing: -1,
  },
  heroPills: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 18,
    gap: 16,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  pillDivider: {
    width: 1,
    height: 32,
  },
  pillLabel: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
  },
  pillAmount: {
    fontSize: 16,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    marginTop: 1,
  },
  tilesRow: {
    flexDirection: "row",
    gap: 12,
  },
  tile: {
    flex: 1,
    padding: 14,
    borderWidth: 1,
    gap: 6,
  },
  tileIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  tileLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  tileValue: {
    fontSize: 18,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
  },
  linkText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
  },
  categoryList: {
    gap: 8,
  },
  catRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 12,
  },
  catBody: {
    flex: 1,
    gap: 6,
  },
  catTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  catName: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
  },
  catAmount: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 3,
  },
  budgetText: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
  },
  quickRow: {
    flexDirection: "row",
    gap: 10,
  },
  quickTile: {
    flex: 1,
    paddingVertical: 16,
    alignItems: "center",
    gap: 6,
  },
  quickText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
  },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 20,
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
    zIndex: 50,
  },
});
