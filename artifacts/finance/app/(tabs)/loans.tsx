import { Feather } from "@expo/vector-icons";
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

import { EmptyState } from "@/components/EmptyState";
import { SegmentedControl } from "@/components/SegmentedControl";
import { useData } from "@/contexts/DataContext";
import { useSettings } from "@/contexts/SettingsContext";
import { useColors } from "@/hooks/useColors";
import { calculateEMI } from "@/lib/calculations";
import { formatAmount, formatAmountCompact } from "@/lib/format";
import type { LoanType } from "@/lib/types";

export default function LoansScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { loans } = useData();
  const { settings } = useSettings();
  const [filter, setFilter] = useState<LoanType | "all">("all");

  const filtered = useMemo(
    () => (filter === "all" ? loans : loans.filter((l) => l.type === filter)),
    [loans, filter],
  );

  const totals = useMemo(() => {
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
          Loans
        </Text>
        <Pressable
          onPress={() => router.push("/loan/new")}
          style={({ pressed }) => [
            styles.addBtn,
            {
              backgroundColor: colors.primary,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Feather name="plus" size={18} color={colors.primaryForeground} />
          <Text
            style={[
              styles.addBtnText,
              { color: colors.primaryForeground },
            ]}
          >
            New
          </Text>
        </Pressable>
      </View>

      <View style={styles.summaryRow}>
        <View
          style={[
            styles.summaryTile,
            {
              backgroundColor: colors.success + "1a",
              borderRadius: colors.radius,
            },
          ]}
        >
          <Text style={[styles.summaryLabel, { color: colors.success }]}>
            To receive
          </Text>
          <Text style={[styles.summaryValue, { color: colors.foreground }]}>
            {formatAmountCompact(totals.toReceive, settings.currencySymbol)}
          </Text>
        </View>
        <View
          style={[
            styles.summaryTile,
            {
              backgroundColor: colors.warning + "1a",
              borderRadius: colors.radius,
            },
          ]}
        >
          <Text style={[styles.summaryLabel, { color: colors.warning }]}>
            To pay
          </Text>
          <Text style={[styles.summaryValue, { color: colors.foreground }]}>
            {formatAmountCompact(totals.toPay, settings.currencySymbol)}
          </Text>
        </View>
      </View>

      <View style={styles.filterRow}>
        <SegmentedControl<LoanType | "all">
          options={[
            { label: "All", value: "all" },
            { label: "Given", value: "given" },
            { label: "Taken", value: "taken" },
          ]}
          value={filter}
          onChange={setFilter}
        />
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: 120,
          gap: 12,
        }}
        showsVerticalScrollIndicator={false}
      >
        {filtered.length === 0 ? (
          <EmptyState
            icon="layers"
            title="No loans yet"
            description="Track money you've lent or borrowed. Add EMI schedules and record payments."
            actionLabel="Add a loan"
            onAction={() => router.push("/loan/new")}
          />
        ) : (
          filtered.map((loan) => {
            const paid = loan.payments.reduce((s, p) => s + p.amount, 0);
            const outstanding = Math.max(0, loan.principal - paid);
            const pct = Math.min(100, (paid / loan.principal) * 100);
            const isGiven = loan.type === "given";
            const accent = isGiven ? colors.success : colors.warning;
            const emiInfo =
              loan.tenureMonths > 0
                ? calculateEMI(
                    loan.principal,
                    loan.interestRate,
                    loan.tenureMonths,
                  )
                : null;

            return (
              <Pressable
                key={loan.id}
                onPress={() => router.push(`/loan/${loan.id}` as never)}
                style={({ pressed }) => [
                  styles.loanCard,
                  {
                    backgroundColor: colors.card,
                    borderRadius: colors.radius,
                    borderColor: colors.border,
                    opacity: pressed ? 0.9 : 1,
                  },
                ]}
              >
                <View style={styles.loanTopRow}>
                  <View style={{ flex: 1 }}>
                    <View style={styles.loanTagRow}>
                      <View
                        style={[
                          styles.loanTag,
                          { backgroundColor: accent + "22" },
                        ]}
                      >
                        <Feather
                          name={isGiven ? "arrow-up-right" : "arrow-down-left"}
                          size={11}
                          color={accent}
                        />
                        <Text
                          style={[styles.loanTagText, { color: accent }]}
                        >
                          {isGiven ? "Given" : "Taken"}
                        </Text>
                      </View>
                    </View>
                    <Text
                      style={[styles.loanName, { color: colors.foreground }]}
                    >
                      {loan.counterparty}
                    </Text>
                    {loan.note ? (
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.loanNote,
                          { color: colors.mutedForeground },
                        ]}
                      >
                        {loan.note}
                      </Text>
                    ) : null}
                  </View>
                  <Feather
                    name="chevron-right"
                    size={20}
                    color={colors.mutedForeground}
                  />
                </View>
                <View style={styles.loanFigures}>
                  <View>
                    <Text
                      style={[
                        styles.figureLabel,
                        { color: colors.mutedForeground },
                      ]}
                    >
                      Outstanding
                    </Text>
                    <Text
                      style={[styles.figureValue, { color: colors.foreground }]}
                    >
                      {formatAmount(outstanding, settings.currencySymbol)}
                    </Text>
                  </View>
                  <View style={{ alignItems: "flex-end" }}>
                    <Text
                      style={[
                        styles.figureLabel,
                        { color: colors.mutedForeground },
                      ]}
                    >
                      {emiInfo ? "EMI" : "Principal"}
                    </Text>
                    <Text
                      style={[styles.figureValue, { color: colors.foreground }]}
                    >
                      {formatAmount(
                        emiInfo ? emiInfo.emi : loan.principal,
                        settings.currencySymbol,
                      )}
                    </Text>
                  </View>
                </View>
                <View
                  style={[
                    styles.progressTrack,
                    { backgroundColor: colors.muted },
                  ]}
                >
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${pct}%`, backgroundColor: accent },
                    ]}
                  />
                </View>
                <Text
                  style={[styles.progressText, { color: colors.mutedForeground }]}
                >
                  {Math.round(pct)}% paid ·{" "}
                  {formatAmountCompact(paid, settings.currencySymbol)} of{" "}
                  {formatAmountCompact(loan.principal, settings.currencySymbol)}
                </Text>
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  addBtnText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
  },
  summaryRow: {
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 8,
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
  filterRow: {
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  loanCard: {
    padding: 16,
    gap: 12,
    borderWidth: 1,
  },
  loanTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  loanTagRow: {
    flexDirection: "row",
    marginBottom: 6,
  },
  loanTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  loanTagText: {
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  loanName: {
    fontSize: 17,
    fontFamily: "Inter_700Bold",
    fontWeight: "700",
  },
  loanNote: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  loanFigures: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  figureLabel: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  figureValue: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    fontWeight: "700",
    marginTop: 2,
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
  progressText: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
  },
});
