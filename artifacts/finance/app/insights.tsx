import { Stack } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from "react-native-svg";

import { CategoryIcon } from "@/components/CategoryIcon";
import { EmptyState } from "@/components/EmptyState";
import { SegmentedControl } from "@/components/SegmentedControl";
import { useData } from "@/contexts/DataContext";
import { useSettings } from "@/contexts/SettingsContext";
import { useColors } from "@/hooks/useColors";
import {
  addMonths,
  formatAmount,
  formatAmountCompact,
  formatMonth,
  isInMonth,
  startOfMonth,
} from "@/lib/format";

type Range = "3m" | "6m" | "12m";

export default function InsightsScreen() {
  const colors = useColors();
  const { transactions, categories } = useData();
  const { settings } = useSettings();
  const [range, setRange] = useState<Range>("6m");

  const months = range === "3m" ? 3 : range === "6m" ? 6 : 12;

  const monthBuckets = useMemo(() => {
    const today = startOfMonth(new Date());
    return Array.from({ length: months }).map((_, i) => {
      const m = addMonths(today, -(months - 1 - i));
      const txs = transactions.filter((t) => isInMonth(t.date, m));
      const income = txs
        .filter((t) => t.type === "income")
        .reduce((s, t) => s + t.amount, 0);
      const expense = txs
        .filter((t) => t.type === "expense")
        .reduce((s, t) => s + t.amount, 0);
      return { month: m, income, expense };
    });
  }, [transactions, months]);

  const currentMonth = monthBuckets[monthBuckets.length - 1];
  const totalIncome = monthBuckets.reduce((s, m) => s + m.income, 0);
  const totalExpense = monthBuckets.reduce((s, m) => s + m.expense, 0);
  const avgExpense = totalExpense / months;

  const categoryBreakdown = useMemo(() => {
    const earliest = monthBuckets[0]?.month ?? new Date();
    const map = new Map<string, number>();
    transactions
      .filter(
        (t) =>
          t.type === "expense" &&
          new Date(t.date) >= earliest,
      )
      .forEach((t) => {
        map.set(t.categoryId, (map.get(t.categoryId) ?? 0) + t.amount);
      });
    const total = Array.from(map.values()).reduce((s, v) => s + v, 0);
    return {
      total,
      items: Array.from(map.entries())
        .map(([catId, amount]) => ({
          category: categories.find((c) => c.id === catId),
          amount,
        }))
        .filter((x) => x.category)
        .sort((a, b) => b.amount - a.amount),
    };
  }, [transactions, monthBuckets, categories]);

  if (transactions.length === 0) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <Stack.Screen options={{ title: "Insights" }} />
        <EmptyState
          icon="bar-chart-2"
          title="Nothing to chart yet"
          description="Add a few transactions and come back to see your trends."
        />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Stack.Screen options={{ title: "Insights" }} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 80 }}>
        <View style={{ marginBottom: 20 }}>
          <SegmentedControl<Range>
            options={[
              { label: "3 mo", value: "3m" },
              { label: "6 mo", value: "6m" },
              { label: "12 mo", value: "12m" },
            ]}
            value={range}
            onChange={setRange}
          />
        </View>

        {/* Summary tiles */}
        <View style={styles.tileRow}>
          <SummaryTile
            label="Avg. spend / mo"
            value={formatAmountCompact(avgExpense, settings.currencySymbol)}
            tone="warning"
          />
          <SummaryTile
            label="Total income"
            value={formatAmountCompact(totalIncome, settings.currencySymbol)}
            tone="success"
          />
        </View>

        {/* Bar chart */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderRadius: colors.radius },
          ]}
        >
          <Text style={[styles.cardTitle, { color: colors.foreground }]}>
            Income vs Expense
          </Text>
          <Text style={[styles.cardSubtitle, { color: colors.mutedForeground }]}>
            Last {months} months
          </Text>
          <BarChart data={monthBuckets} currencySymbol={settings.currencySymbol} />
          <View style={styles.legendRow}>
            <Legend color={colors.success} label="Income" />
            <Legend color={colors.primary} label="Expense" />
          </View>
        </View>

        {/* Pie / categories */}
        {categoryBreakdown.items.length > 0 ? (
          <View
            style={[
              styles.card,
              { backgroundColor: colors.card, borderRadius: colors.radius },
            ]}
          >
            <Text style={[styles.cardTitle, { color: colors.foreground }]}>
              Where it went
            </Text>
            <Text style={[styles.cardSubtitle, { color: colors.mutedForeground }]}>
              {formatAmount(categoryBreakdown.total, settings.currencySymbol)} spent
            </Text>
            <View style={styles.donutWrap}>
              <Donut
                items={categoryBreakdown.items.slice(0, 6).map((item) => ({
                  value: item.amount,
                  color: item.category!.color,
                }))}
                total={categoryBreakdown.total}
                centerLabel={
                  currentMonth
                    ? formatAmountCompact(
                        currentMonth.expense,
                        settings.currencySymbol,
                      )
                    : ""
                }
                centerSubLabel={formatMonth(currentMonth?.month ?? new Date())}
                colors={colors}
              />
              <View style={styles.donutLegend}>
                {categoryBreakdown.items.slice(0, 6).map(({ category, amount }) => {
                  if (!category) return null;
                  const pct = (amount / categoryBreakdown.total) * 100;
                  return (
                    <View key={category.id} style={styles.legendItem}>
                      <View
                        style={[
                          styles.legendDot,
                          { backgroundColor: category.color },
                        ]}
                      />
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.legendLabel,
                            { color: colors.foreground },
                          ]}
                        >
                          {category.name}
                        </Text>
                        <Text
                          style={[
                            styles.legendSub,
                            { color: colors.mutedForeground },
                          ]}
                        >
                          {pct.toFixed(0)}%
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          </View>
        ) : null}

        {/* Top categories list */}
        {categoryBreakdown.items.length > 0 ? (
          <View
            style={[
              styles.card,
              { backgroundColor: colors.card, borderRadius: colors.radius },
            ]}
          >
            <Text style={[styles.cardTitle, { color: colors.foreground }]}>
              Top categories
            </Text>
            <View style={{ gap: 10, marginTop: 10 }}>
              {categoryBreakdown.items.slice(0, 8).map(({ category, amount }) => {
                if (!category) return null;
                const pct = (amount / categoryBreakdown.total) * 100;
                return (
                  <View key={category.id} style={styles.catRow}>
                    <CategoryIcon
                      icon={category.icon}
                      color={category.color}
                      size={32}
                    />
                    <View style={{ flex: 1 }}>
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
                          {formatAmount(amount, settings.currencySymbol)}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.catTrack,
                          { backgroundColor: colors.muted },
                        ]}
                      >
                        <View
                          style={[
                            styles.catFill,
                            {
                              width: `${pct}%`,
                              backgroundColor: category.color,
                            },
                          ]}
                        />
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

function SummaryTile({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "success" | "warning";
}) {
  const colors = useColors();
  const accent = tone === "success" ? colors.success : colors.warning;
  return (
    <View
      style={[
        styles.summaryTile,
        {
          backgroundColor: accent + "1a",
          borderRadius: colors.radius,
        },
      ]}
    >
      <Text style={[styles.summaryLabel, { color: accent }]}>{label}</Text>
      <Text style={[styles.summaryValue, { color: colors.foreground }]}>
        {value}
      </Text>
    </View>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  const colors = useColors();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <View
        style={{
          width: 10,
          height: 10,
          borderRadius: 5,
          backgroundColor: color,
        }}
      />
      <Text
        style={{
          fontSize: 12,
          fontFamily: "Inter_500Medium",
          color: colors.mutedForeground,
        }}
      >
        {label}
      </Text>
    </View>
  );
}

function BarChart({
  data,
  currencySymbol,
}: {
  data: { month: Date; income: number; expense: number }[];
  currencySymbol: string;
}) {
  const colors = useColors();
  const width = 320;
  const height = 180;
  const padLeft = 0;
  const padRight = 0;
  const padBottom = 28;
  const padTop = 8;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;
  const max = Math.max(
    1,
    ...data.flatMap((d) => [d.income, d.expense]),
  );
  const groupWidth = innerW / data.length;
  const barWidth = Math.max(4, Math.min(14, groupWidth / 3));
  const gap = 2;

  return (
    <View style={{ marginTop: 16 }}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        {/* gridlines */}
        {[0.25, 0.5, 0.75, 1].map((p) => (
          <Line
            key={p}
            x1={padLeft}
            x2={width - padRight}
            y1={padTop + innerH * (1 - p)}
            y2={padTop + innerH * (1 - p)}
            stroke={colors.border}
            strokeWidth={0.5}
          />
        ))}
        {data.map((d, i) => {
          const cx = padLeft + i * groupWidth + groupWidth / 2;
          const incomeH = (d.income / max) * innerH;
          const expenseH = (d.expense / max) * innerH;
          return (
            <G key={i}>
              <Rect
                x={cx - barWidth - gap / 2}
                y={padTop + innerH - incomeH}
                width={barWidth}
                height={incomeH}
                rx={2}
                fill={colors.success}
              />
              <Rect
                x={cx + gap / 2}
                y={padTop + innerH - expenseH}
                width={barWidth}
                height={expenseH}
                rx={2}
                fill={colors.primary}
              />
              <SvgText
                x={cx}
                y={height - 8}
                fill={colors.mutedForeground}
                fontSize={9}
                textAnchor="middle"
                fontFamily="Inter_500Medium"
              >
                {formatMonth(d.month).slice(0, 3)}
              </SvgText>
            </G>
          );
        })}
      </Svg>
      <Text
        style={{
          fontSize: 10,
          fontFamily: "Inter_500Medium",
          color: colors.mutedForeground,
          marginTop: 4,
          textAlign: "right",
        }}
      >
        max {formatAmountCompact(max, currencySymbol)}
      </Text>
    </View>
  );
}

function Donut({
  items,
  total,
  centerLabel,
  centerSubLabel,
  colors,
}: {
  items: { value: number; color: string }[];
  total: number;
  centerLabel: string;
  centerSubLabel: string;
  colors: ReturnType<typeof useColors>;
}) {
  const size = 160;
  const radius = 60;
  const strokeWidth = 18;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Circle
          cx={cx}
          cy={cy}
          r={radius}
          stroke={colors.muted}
          strokeWidth={strokeWidth}
          fill="none"
        />
        {items.map((it, i) => {
          const pct = it.value / Math.max(1, total);
          const len = pct * circumference;
          const dasharray = `${len} ${circumference - len}`;
          const dashoffset = -offset;
          offset += len;
          return (
            <Circle
              key={i}
              cx={cx}
              cy={cy}
              r={radius}
              stroke={it.color}
              strokeWidth={strokeWidth}
              fill="none"
              strokeDasharray={dasharray}
              strokeDashoffset={dashoffset}
              transform={`rotate(-90 ${cx} ${cy})`}
              strokeLinecap="butt"
            />
          );
        })}
        <SvgText
          x={cx}
          y={cy + 2}
          fill={colors.foreground}
          fontSize={18}
          fontWeight="700"
          fontFamily="Inter_700Bold"
          textAnchor="middle"
        >
          {centerLabel}
        </SvgText>
        <SvgText
          x={cx}
          y={cy + 20}
          fill={colors.mutedForeground}
          fontSize={10}
          fontFamily="Inter_500Medium"
          textAnchor="middle"
        >
          {centerSubLabel}
        </SvgText>
      </Svg>
    </View>
  );
}

void Path;

const styles = StyleSheet.create({
  tileRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  summaryTile: {
    flex: 1,
    padding: 14,
    gap: 4,
  },
  summaryLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  summaryValue: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    fontWeight: "700",
  },
  card: {
    padding: 16,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    fontWeight: "700",
  },
  cardSubtitle: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  legendRow: {
    flexDirection: "row",
    gap: 14,
    marginTop: 8,
  },
  donutWrap: {
    flexDirection: "row",
    gap: 12,
    marginTop: 14,
    alignItems: "center",
  },
  donutLegend: {
    flex: 1,
    gap: 8,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendLabel: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
  },
  legendSub: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  catRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  catTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  catName: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
  },
  catAmount: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
  },
  catTrack: {
    height: 5,
    borderRadius: 3,
    overflow: "hidden",
  },
  catFill: {
    height: "100%",
  },
});
