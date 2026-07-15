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

function daysUntilPayday(paydayDate: number): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const thisMonth = today.getMonth();
  const thisYear = today.getFullYear();
  let candidate = new Date(thisYear, thisMonth, paydayDate);
  candidate.setHours(0, 0, 0, 0);
  if (candidate <= today) {
    candidate = new Date(thisYear, thisMonth + 1, paydayDate);
    candidate.setHours(0, 0, 0, 0);
  }
  return Math.ceil((candidate.getTime() - today.getTime()) / 86400000);
}

function billDaysUntilDue(dueDay: number, lastPaidDate: string | null): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const thisMonth = today.getMonth();
  const thisYear = today.getFullYear();
  let candidate = new Date(thisYear, thisMonth, dueDay);
  candidate.setHours(0, 0, 0, 0);
  if (candidate < today) {
    candidate = new Date(thisYear, thisMonth + 1, dueDay);
    candidate.setHours(0, 0, 0, 0);
  }
  return Math.ceil((candidate.getTime() - today.getTime()) / 86400000);
}

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { transactions, categories, loans, budgets, salary, bills } = useData();
  const { settings } = useSettings();
  const [monthOffset, setMonthOffset] = useState(0);
  const [calcVisible, setCalcVisible] = useState(false);
  const sym = settings.currencySymbol;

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
    () => monthTx.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0),
    [monthTx],
  );

  const totalExpense = useMemo(
    () => monthTx.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0),
    [monthTx],
  );

  const net = totalIncome - totalExpense;

  // Today's spending
  const todaySpend = useMemo(() => {
    const now = new Date();
    return transactions
      .filter((t) => {
        if (t.type !== "expense") return false;
        const d = new Date(t.date);
        return (
          d.getFullYear() === now.getFullYear() &&
          d.getMonth() === now.getMonth() &&
          d.getDate() === now.getDate()
        );
      })
      .reduce((s, t) => s + t.amount, 0);
  }, [transactions]);

  // Salary derived values
  const takeHome = salary
    ? Math.max(0, salary.grossSalary - salary.pf - salary.tds - salary.esi - salary.otherDeductions)
    : 0;
  const dailyBudget = takeHome > 0 ? Math.round(takeHome / 30) : 0;
  const paydayDays = salary ? daysUntilPayday(salary.paydayDate) : 0;
  const salarySpentPct = takeHome > 0 ? Math.min(100, (totalExpense / takeHome) * 100) : 0;

  // Upcoming bills (next 7 days)
  const upcomingBills = useMemo(() => {
    if (monthOffset !== 0) return [];
    return bills
      .filter((b) => b.isActive)
      .map((b) => ({ ...b, daysLeft: billDaysUntilDue(b.dueDay, b.lastPaidDate) }))
      .filter((b) => b.daysLeft <= 7)
      .sort((a, b) => a.daysLeft - b.daysLeft)
      .slice(0, 4);
  }, [bills, monthOffset]);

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
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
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
        contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 120 }}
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
          <View style={[styles.monthSwitcher, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
            <Pressable onPress={() => setMonthOffset((m) => m - 1)} hitSlop={8} style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}>
              <Feather name="chevron-left" size={18} color={colors.foreground} />
            </Pressable>
            <Text style={[styles.monthLabel, { color: colors.foreground }]}>{formatMonth(month)}</Text>
            <Pressable onPress={() => setMonthOffset((m) => m + 1)} hitSlop={8} disabled={isCurrent} style={({ pressed }) => ({ opacity: isCurrent ? 0.3 : pressed ? 0.5 : 1 })}>
              <Feather name="chevron-right" size={18} color={colors.foreground} />
            </Pressable>
          </View>
        </View>

        {/* Hero balance card */}
        <View style={styles.section}>
          <LinearGradient
            colors={[colors.primary, colors.primary + "cc"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.heroCard, { borderRadius: colors.radius * 1.25 }]}
          >
            <Text style={[styles.heroLabel, { color: colors.primaryForeground + "cc" }]}>
              Net balance · {formatMonth(monthEnd)}
            </Text>
            <Text style={[styles.heroAmount, { color: colors.primaryForeground }]}>
              {formatAmount(net, sym)}
            </Text>
            <View style={styles.heroPills}>
              <View style={styles.pill}>
                <Feather name="arrow-down-left" size={14} color={colors.primaryForeground} />
                <View>
                  <Text style={[styles.pillLabel, { color: colors.primaryForeground + "cc" }]}>Income</Text>
                  <Text style={[styles.pillAmount, { color: colors.primaryForeground }]}>{formatAmountCompact(totalIncome, sym)}</Text>
                </View>
              </View>
              <View style={[styles.pillDivider, { backgroundColor: colors.primaryForeground + "33" }]} />
              <View style={styles.pill}>
                <Feather name="arrow-up-right" size={14} color={colors.primaryForeground} />
                <View>
                  <Text style={[styles.pillLabel, { color: colors.primaryForeground + "cc" }]}>Expense</Text>
                  <Text style={[styles.pillAmount, { color: colors.primaryForeground }]}>{formatAmountCompact(totalExpense, sym)}</Text>
                </View>
              </View>
            </View>
          </LinearGradient>
        </View>

        {/* Salary widget */}
        {salary && isCurrent ? (
          <View style={styles.section}>
            <Pressable
              onPress={() => router.push("/salary")}
              style={({ pressed }) => [styles.salaryCard, { backgroundColor: colors.card, borderRadius: colors.radius, borderColor: colors.border, opacity: pressed ? 0.9 : 1 }]}
            >
              <View style={styles.salaryTop}>
                <View style={[styles.salaryIcon, { backgroundColor: colors.primary + "18" }]}>
                  <Feather name="briefcase" size={16} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.salaryLabel, { color: colors.mutedForeground }]}>Take-home this month</Text>
                  <Text style={[styles.salaryAmount, { color: colors.foreground }]}>{formatAmountCompact(takeHome, sym)}</Text>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={[styles.paydayCount, { color: paydayDays <= 3 ? colors.success : colors.mutedForeground }]}>
                    {paydayDays === 0 ? "Payday today!" : `Payday in ${paydayDays}d`}
                  </Text>
                  <Text style={[styles.salaryLabel, { color: colors.mutedForeground }]}>Daily: {formatAmountCompact(dailyBudget, sym)}</Text>
                </View>
              </View>
              {takeHome > 0 ? (
                <View style={{ gap: 4 }}>
                  <View style={[styles.progressTrack, { backgroundColor: colors.muted }]}>
                    <View style={[styles.progressFill, { width: `${salarySpentPct}%`, backgroundColor: salarySpentPct > 90 ? colors.destructive : salarySpentPct > 70 ? colors.warning : colors.primary }]} />
                  </View>
                  <Text style={[styles.spentText, { color: colors.mutedForeground }]}>
                    {formatAmountCompact(totalExpense, sym)} spent of {formatAmountCompact(takeHome, sym)} take-home ({Math.round(salarySpentPct)}%)
                  </Text>
                </View>
              ) : null}
            </Pressable>
          </View>
        ) : null}

        {/* Today's spending + daily budget */}
        {isCurrent && (dailyBudget > 0 || todaySpend > 0) ? (
          <View style={styles.section}>
            <View style={styles.tilesRow}>
              <Pressable
                onPress={() => router.push("/transactions")}
                style={({ pressed }) => [styles.tile, { backgroundColor: colors.card, borderRadius: colors.radius, borderColor: colors.border, opacity: pressed ? 0.85 : 1 }]}
              >
                <View style={[styles.tileIcon, { backgroundColor: colors.primary + "18" }]}>
                  <Feather name="sun" size={18} color={colors.primary} />
                </View>
                <Text style={[styles.tileLabel, { color: colors.mutedForeground }]}>Today's spend</Text>
                <Text style={[styles.tileValue, { color: todaySpend > dailyBudget && dailyBudget > 0 ? colors.destructive : colors.foreground }]}>
                  {formatAmountCompact(todaySpend, sym)}
                </Text>
                {dailyBudget > 0 ? (
                  <Text style={[styles.tileSub, { color: colors.mutedForeground }]}>of {formatAmountCompact(dailyBudget, sym)}/day</Text>
                ) : null}
              </Pressable>
              {loans.length > 0 ? (
                <>
                  <Pressable
                    onPress={() => router.push("/loans")}
                    style={({ pressed }) => [styles.tile, { backgroundColor: colors.card, borderRadius: colors.radius, borderColor: colors.border, opacity: pressed ? 0.85 : 1 }]}
                  >
                    <View style={[styles.tileIcon, { backgroundColor: colors.success + "22" }]}>
                      <Feather name="arrow-down-circle" size={18} color={colors.success} />
                    </View>
                    <Text style={[styles.tileLabel, { color: colors.mutedForeground }]}>To receive</Text>
                    <Text style={[styles.tileValue, { color: colors.foreground }]}>{formatAmountCompact(loansSummary.toReceive, sym)}</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => router.push("/loans")}
                    style={({ pressed }) => [styles.tile, { backgroundColor: colors.card, borderRadius: colors.radius, borderColor: colors.border, opacity: pressed ? 0.85 : 1 }]}
                  >
                    <View style={[styles.tileIcon, { backgroundColor: colors.warning + "22" }]}>
                      <Feather name="arrow-up-circle" size={18} color={colors.warning} />
                    </View>
                    <Text style={[styles.tileLabel, { color: colors.mutedForeground }]}>To pay</Text>
                    <Text style={[styles.tileValue, { color: colors.foreground }]}>{formatAmountCompact(loansSummary.toPay, sym)}</Text>
                  </Pressable>
                </>
              ) : null}
            </View>
          </View>
        ) : loans.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.tilesRow}>
              <Pressable onPress={() => router.push("/loans")} style={({ pressed }) => [styles.tile, { backgroundColor: colors.card, borderRadius: colors.radius, borderColor: colors.border, opacity: pressed ? 0.85 : 1 }]}>
                <View style={[styles.tileIcon, { backgroundColor: colors.success + "22" }]}>
                  <Feather name="arrow-down-circle" size={18} color={colors.success} />
                </View>
                <Text style={[styles.tileLabel, { color: colors.mutedForeground }]}>To receive</Text>
                <Text style={[styles.tileValue, { color: colors.foreground }]}>{formatAmountCompact(loansSummary.toReceive, sym)}</Text>
              </Pressable>
              <Pressable onPress={() => router.push("/loans")} style={({ pressed }) => [styles.tile, { backgroundColor: colors.card, borderRadius: colors.radius, borderColor: colors.border, opacity: pressed ? 0.85 : 1 }]}>
                <View style={[styles.tileIcon, { backgroundColor: colors.warning + "22" }]}>
                  <Feather name="arrow-up-circle" size={18} color={colors.warning} />
                </View>
                <Text style={[styles.tileLabel, { color: colors.mutedForeground }]}>To pay</Text>
                <Text style={[styles.tileValue, { color: colors.foreground }]}>{formatAmountCompact(loansSummary.toPay, sym)}</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {/* Upcoming bills */}
        {upcomingBills.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Upcoming bills</Text>
              <Pressable onPress={() => router.push("/bills")}>
                <Text style={[styles.linkText, { color: colors.primary }]}>All bills</Text>
              </Pressable>
            </View>
            <View style={{ gap: 8 }}>
              {upcomingBills.map((b) => {
                const urgent = b.daysLeft <= 3;
                const dueColor = urgent ? colors.destructive : colors.warning;
                const dueText = b.daysLeft === 0 ? "Today" : b.daysLeft === 1 ? "Tomorrow" : `${b.daysLeft}d`;
                return (
                  <View key={b.id} style={[styles.billRow, { backgroundColor: colors.card, borderRadius: colors.radius, borderColor: urgent ? colors.destructive + "44" : colors.border }]}>
                    <View style={[styles.billBadge, { backgroundColor: dueColor + "18" }]}>
                      <Feather name="file-text" size={14} color={dueColor} />
                    </View>
                    <Text style={[styles.billName, { color: colors.foreground }]} numberOfLines={1}>{b.name}</Text>
                    <Text style={[styles.billDueText, { color: dueColor }]}>{dueText}</Text>
                    <Text style={[styles.billAmount, { color: colors.foreground }]}>{formatAmountCompact(b.amount, sym)}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        ) : null}

        {/* Top categories */}
        {categoryTotals.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Top spending</Text>
              <Pressable onPress={() => router.push("/insights")}>
                <Text style={[styles.linkText, { color: colors.primary }]}>Insights</Text>
              </Pressable>
            </View>
            <View style={styles.categoryList}>
              {categoryTotals.map(({ category, total }) => {
                if (!category) return null;
                const budget = budgets.find((b) => b.categoryId === category.id);
                const pct = budget ? Math.min(100, (total / budget.monthlyLimit) * 100) : null;
                const overBudget = pct !== null && pct >= 100;
                return (
                  <View key={category.id} style={[styles.catRow, { backgroundColor: colors.card, borderRadius: colors.radius }]}>
                    <CategoryIcon icon={category.icon} color={category.color} size={40} />
                    <View style={styles.catBody}>
                      <View style={styles.catTopRow}>
                        <Text style={[styles.catName, { color: colors.foreground }]}>{category.name}</Text>
                        <Text style={[styles.catAmount, { color: colors.foreground }]}>{formatAmount(total, sym)}</Text>
                      </View>
                      {pct !== null ? (
                        <View style={[styles.progressTrack, { backgroundColor: colors.muted }]}>
                          <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: overBudget ? colors.destructive : category.color }]} />
                        </View>
                      ) : null}
                      {pct !== null ? (
                        <Text style={[styles.budgetText, { color: overBudget ? colors.destructive : colors.mutedForeground }]}>
                          {Math.round(pct)}% of {formatAmount(budget!.monthlyLimit, sym)}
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
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Recent activity</Text>
            {transactions.length > 0 ? (
              <Pressable onPress={() => router.push("/transactions")}>
                <Text style={[styles.linkText, { color: colors.primary }]}>See all</Text>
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
                  currencySymbol={sym}
                />
              ))}
            </View>
          )}
        </View>

        {/* Quick links */}
        <View style={styles.section}>
          <View style={styles.quickRow}>
            <Pressable onPress={() => router.push("/budgets")} style={({ pressed }) => [styles.quickTile, { backgroundColor: colors.card, borderRadius: colors.radius, opacity: pressed ? 0.85 : 1 }]}>
              <Feather name="target" size={18} color={colors.primary} />
              <Text style={[styles.quickText, { color: colors.foreground }]}>Budgets</Text>
            </Pressable>
            <Pressable onPress={() => router.push("/insights")} style={({ pressed }) => [styles.quickTile, { backgroundColor: colors.card, borderRadius: colors.radius, opacity: pressed ? 0.85 : 1 }]}>
              <Feather name="bar-chart-2" size={18} color={colors.primary} />
              <Text style={[styles.quickText, { color: colors.foreground }]}>Insights</Text>
            </Pressable>
            <Pressable onPress={() => router.push("/bills")} style={({ pressed }) => [styles.quickTile, { backgroundColor: colors.card, borderRadius: colors.radius, opacity: pressed ? 0.85 : 1 }]}>
              <Feather name="repeat" size={18} color={colors.primary} />
              <Text style={[styles.quickText, { color: colors.foreground }]}>Bills</Text>
            </Pressable>
            <Pressable onPress={() => router.push("/transactions")} style={({ pressed }) => [styles.quickTile, { backgroundColor: colors.card, borderRadius: colors.radius, opacity: pressed ? 0.85 : 1 }]}>
              <Feather name="list" size={18} color={colors.primary} />
              <Text style={[styles.quickText, { color: colors.foreground }]}>History</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      <Pressable
        onPress={() => setCalcVisible((v) => !v)}
        style={({ pressed }) => [styles.fab, { backgroundColor: colors.foreground, opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.95 : 1 }] }]}
      >
        <Feather name={calcVisible ? "x" : "hash"} size={20} color={colors.background} />
      </Pressable>
      <MiniCalculator visible={calcVisible} onClose={() => setCalcVisible(false)} />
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
  greeting: { fontSize: 13, fontFamily: "Inter_500Medium", marginBottom: 2 },
  appTitle: { fontSize: 22, fontWeight: "700", fontFamily: "Inter_700Bold" },
  monthSwitcher: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
  },
  monthLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  section: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 8 },
  heroCard: { padding: 20, overflow: "hidden" },
  heroLabel: { fontSize: 12, fontFamily: "Inter_500Medium", letterSpacing: 0.4 },
  heroAmount: { fontSize: 38, fontWeight: "700", fontFamily: "Inter_700Bold", marginTop: 6, letterSpacing: -1 },
  heroPills: { flexDirection: "row", alignItems: "center", marginTop: 18, gap: 16 },
  pill: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
  pillDivider: { width: 1, height: 32 },
  pillLabel: { fontSize: 11, fontFamily: "Inter_500Medium" },
  pillAmount: { fontSize: 16, fontWeight: "700", fontFamily: "Inter_700Bold", marginTop: 1 },
  // Salary widget
  salaryCard: {
    padding: 14,
    gap: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },
  salaryTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  salaryIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  salaryLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  salaryAmount: { fontSize: 18, fontFamily: "Inter_700Bold", fontWeight: "700" },
  paydayCount: { fontSize: 12, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  spentText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  progressTrack: { height: 6, borderRadius: 3, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 3 },
  // Tiles
  tilesRow: { flexDirection: "row", gap: 10 },
  tile: { flex: 1, padding: 12, borderWidth: 1, gap: 4 },
  tileIcon: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  tileLabel: { fontSize: 11, fontFamily: "Inter_500Medium" },
  tileValue: { fontSize: 16, fontWeight: "700", fontFamily: "Inter_700Bold" },
  tileSub: { fontSize: 10, fontFamily: "Inter_400Regular" },
  // Upcoming bills
  billRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    gap: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },
  billBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  billName: { flex: 1, fontSize: 14, fontFamily: "Inter_500Medium" },
  billDueText: { fontSize: 12, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  billAmount: { fontSize: 14, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  // Categories
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 },
  sectionTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  linkText: { fontSize: 13, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  categoryList: { gap: 8 },
  catRow: { flexDirection: "row", alignItems: "center", padding: 14, gap: 12 },
  catBody: { flex: 1, gap: 6 },
  catTopRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  catName: { fontSize: 14, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  catAmount: { fontSize: 14, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  budgetText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  // Quick links
  quickRow: { flexDirection: "row", gap: 8 },
  quickTile: { flex: 1, paddingVertical: 14, alignItems: "center", gap: 6 },
  quickText: { fontSize: 11, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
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
