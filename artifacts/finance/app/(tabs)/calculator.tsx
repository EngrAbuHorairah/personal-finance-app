import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useMemo, useState } from "react";
import {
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

import { SegmentedControl } from "@/components/SegmentedControl";
import { useSettings } from "@/contexts/SettingsContext";
import { useColors } from "@/hooks/useColors";
import {
  buildAmortization,
  calculateEMI,
  calculateSalaryBreakdown,
  calculateSavingsGoal,
  calculateSIP,
  evaluateExpression,
} from "@/lib/calculations";
import { formatAmount, formatAmountCompact } from "@/lib/format";

type Mode = "basic" | "emi" | "savings" | "salary" | "sip";

export default function CalculatorScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<Mode>("basic");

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
          Calculator
        </Text>
      </View>
      <View style={styles.tabsWrap}>
        <SegmentedControl<Mode>
          options={[
            { label: "Basic", value: "basic" },
            { label: "EMI", value: "emi" },
            { label: "Savings", value: "savings" },
            { label: "SIP", value: "sip" },
            { label: "Salary", value: "salary" },
          ]}
          value={mode}
          onChange={setMode}
        />
      </View>
      {mode === "basic" ? <BasicCalculator /> : null}
      {mode === "emi" ? <EmiCalculator /> : null}
      {mode === "savings" ? <SavingsCalculator /> : null}
      {mode === "sip" ? <SipCalculator /> : null}
      {mode === "salary" ? <SalaryCalculator /> : null}
    </View>
  );
}

function BasicCalculator() {
  const colors = useColors();
  const [expr, setExpr] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const [history, setHistory] = useState<{ expr: string; result: string }[]>(
    [],
  );

  const tap = (k: string) => {
    if (Platform.OS !== "web") Haptics.selectionAsync().catch(() => {});
    if (k === "C") {
      setExpr("");
      setResult(null);
      return;
    }
    if (k === "=") {
      if (!expr) return;
      try {
        const r = evaluateExpression(expr);
        const rStr = String(r);
        setResult(rStr);
        setHistory((h) => [{ expr, result: rStr }, ...h].slice(0, 6));
      } catch {
        setResult("Err");
      }
      return;
    }
    if (k === "back") {
      setExpr((s) => s.slice(0, -1));
      return;
    }
    setResult(null);
    setExpr((s) => s + k);
  };

  const Btn = ({
    label,
    val,
    accent,
    icon,
    wide,
  }: {
    label?: string;
    val: string;
    accent?: boolean;
    icon?: keyof typeof Feather.glyphMap;
    wide?: boolean;
  }) => (
    <Pressable
      onPress={() => tap(val)}
      style={({ pressed }) => [
        styles.calcKey,
        {
          backgroundColor: accent ? colors.primary : colors.card,
          borderRadius: colors.radius,
          opacity: pressed ? 0.7 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
          flex: wide ? 2.1 : 1,
        },
      ]}
    >
      {icon ? (
        <Feather
          name={icon}
          size={22}
          color={accent ? colors.primaryForeground : colors.foreground}
        />
      ) : (
        <Text
          style={[
            styles.calcKeyLabel,
            {
              color: accent ? colors.primaryForeground : colors.foreground,
              fontWeight: accent ? "700" : "500",
              fontFamily: accent ? "Inter_700Bold" : "Inter_500Medium",
            },
          ]}
        >
          {label ?? val}
        </Text>
      )}
    </Pressable>
  );

  return (
    <ScrollView
      contentContainerStyle={{ paddingBottom: 120 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.basicWrap}>
        <View
          style={[
            styles.display,
            {
              backgroundColor: colors.card,
              borderRadius: 20,
            },
          ]}
        >
          {history.length > 0 ? (
            <ScrollView
              style={{ maxHeight: 80 }}
              showsVerticalScrollIndicator={false}
            >
              {history.map((h, i) => (
                <Text
                  key={i}
                  style={[
                    styles.historyLine,
                    { color: colors.mutedForeground },
                  ]}
                >
                  {h.expr} = {h.result}
                </Text>
              ))}
            </ScrollView>
          ) : null}
          <Text
            style={[styles.exprText, { color: colors.mutedForeground }]}
            numberOfLines={1}
          >
            {expr || "0"}
          </Text>
          {result !== null ? (
            <Text
              style={[styles.resultText, { color: colors.foreground }]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              = {result}
            </Text>
          ) : null}
        </View>
        <View style={styles.calcGrid}>
          <View style={styles.calcRow}>
            <Btn label="C" val="C" />
            <Btn val="(" />
            <Btn val=")" />
            <Btn label="÷" val="/" accent />
          </View>
          <View style={styles.calcRow}>
            <Btn val="7" />
            <Btn val="8" />
            <Btn val="9" />
            <Btn label="×" val="*" accent />
          </View>
          <View style={styles.calcRow}>
            <Btn val="4" />
            <Btn val="5" />
            <Btn val="6" />
            <Btn label="−" val="-" accent />
          </View>
          <View style={styles.calcRow}>
            <Btn val="1" />
            <Btn val="2" />
            <Btn val="3" />
            <Btn label="+" val="+" accent />
          </View>
          <View style={styles.calcRow}>
            <Btn val="%" />
            <Btn val="0" />
            <Btn val="." />
            <Btn label="=" val="=" accent />
          </View>
          <View style={styles.calcRow}>
            <Btn val="back" icon="delete" wide />
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

function EmiCalculator() {
  const colors = useColors();
  const { settings } = useSettings();
  const [principal, setPrincipal] = useState("100000");
  const [rate, setRate] = useState("10");
  const [tenure, setTenure] = useState("12");
  const [showSchedule, setShowSchedule] = useState(false);

  const result = useMemo(
    () =>
      calculateEMI(
        parseFloat(principal) || 0,
        parseFloat(rate) || 0,
        parseInt(tenure) || 0,
      ),
    [principal, rate, tenure],
  );

  const schedule = useMemo(
    () =>
      buildAmortization(
        parseFloat(principal) || 0,
        parseFloat(rate) || 0,
        parseInt(tenure) || 0,
      ),
    [principal, rate, tenure],
  );

  return (
    <KeyboardAwareScrollView
      contentContainerStyle={{ padding: 20, paddingBottom: 120, gap: 16 }}
      bottomOffset={20}
      keyboardShouldPersistTaps="handled"
    >
      <CalcInput
        label="Loan amount"
        value={principal}
        onChange={setPrincipal}
        prefix={settings.currencySymbol}
      />
      <CalcInput
        label="Annual interest rate"
        value={rate}
        onChange={setRate}
        suffix="%"
      />
      <CalcInput
        label="Tenure (months)"
        value={tenure}
        onChange={setTenure}
        suffix="mo"
      />

      <View
        style={[
          styles.resultCard,
          {
            backgroundColor: colors.primary + "1a",
            borderRadius: colors.radius,
          },
        ]}
      >
        <Text style={[styles.resultLabel, { color: colors.primary }]}>
          Monthly EMI
        </Text>
        <Text style={[styles.resultValue, { color: colors.foreground }]}>
          {formatAmount(result.emi, settings.currencySymbol)}
        </Text>
        <View style={styles.resultRow}>
          <View style={{ flex: 1 }}>
            <Text
              style={[styles.smallLabel, { color: colors.mutedForeground }]}
            >
              Total interest
            </Text>
            <Text style={[styles.smallValue, { color: colors.foreground }]}>
              {formatAmountCompact(
                result.totalInterest,
                settings.currencySymbol,
              )}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text
              style={[styles.smallLabel, { color: colors.mutedForeground }]}
            >
              Total payable
            </Text>
            <Text style={[styles.smallValue, { color: colors.foreground }]}>
              {formatAmountCompact(
                result.totalPayable,
                settings.currencySymbol,
              )}
            </Text>
          </View>
        </View>
      </View>

      <Pressable
        onPress={() => setShowSchedule((s) => !s)}
        style={({ pressed }) => [
          styles.toggleRow,
          {
            backgroundColor: colors.card,
            borderRadius: colors.radius,
            opacity: pressed ? 0.85 : 1,
          },
        ]}
      >
        <Text style={[styles.toggleText, { color: colors.foreground }]}>
          {showSchedule ? "Hide" : "Show"} amortization schedule
        </Text>
        <Feather
          name={showSchedule ? "chevron-up" : "chevron-down"}
          size={18}
          color={colors.mutedForeground}
        />
      </Pressable>

      {showSchedule ? (
        <View
          style={[
            styles.tableCard,
            {
              backgroundColor: colors.card,
              borderRadius: colors.radius,
              borderColor: colors.border,
            },
          ]}
        >
          <View
            style={[styles.tableHeader, { borderBottomColor: colors.border }]}
          >
            <Text style={[styles.thMonth, { color: colors.mutedForeground }]}>
              #
            </Text>
            <Text style={[styles.th, { color: colors.mutedForeground }]}>
              Principal
            </Text>
            <Text style={[styles.th, { color: colors.mutedForeground }]}>
              Interest
            </Text>
            <Text style={[styles.th, { color: colors.mutedForeground }]}>
              Balance
            </Text>
          </View>
          {schedule.map((r) => (
            <View
              key={r.month}
              style={[styles.tableRow, { borderBottomColor: colors.border }]}
            >
              <Text style={[styles.tdMonth, { color: colors.mutedForeground }]}>
                {r.month}
              </Text>
              <Text style={[styles.td, { color: colors.foreground }]}>
                {formatAmountCompact(r.principal, settings.currencySymbol)}
              </Text>
              <Text style={[styles.td, { color: colors.foreground }]}>
                {formatAmountCompact(r.interest, settings.currencySymbol)}
              </Text>
              <Text style={[styles.td, { color: colors.foreground }]}>
                {formatAmountCompact(r.balance, settings.currencySymbol)}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </KeyboardAwareScrollView>
  );
}

function SavingsCalculator() {
  const colors = useColors();
  const { settings } = useSettings();
  const [goal, setGoal] = useState("100000");
  const [monthly, setMonthly] = useState("5000");
  const [returnRate, setReturnRate] = useState("8");

  const result = useMemo(
    () =>
      calculateSavingsGoal(
        parseFloat(goal) || 0,
        parseFloat(monthly) || 0,
        parseFloat(returnRate) || 0,
      ),
    [goal, monthly, returnRate],
  );

  const years = Math.floor(result.monthsToGoal / 12);
  const remainderMonths = result.monthsToGoal % 12;

  return (
    <KeyboardAwareScrollView
      contentContainerStyle={{ padding: 20, paddingBottom: 120, gap: 16 }}
      bottomOffset={20}
      keyboardShouldPersistTaps="handled"
    >
      <CalcInput
        label="Savings goal"
        value={goal}
        onChange={setGoal}
        prefix={settings.currencySymbol}
      />
      <CalcInput
        label="Monthly contribution"
        value={monthly}
        onChange={setMonthly}
        prefix={settings.currencySymbol}
      />
      <CalcInput
        label="Annual return"
        value={returnRate}
        onChange={setReturnRate}
        suffix="%"
      />

      <View
        style={[
          styles.resultCard,
          {
            backgroundColor: colors.primary + "1a",
            borderRadius: colors.radius,
          },
        ]}
      >
        <Text style={[styles.resultLabel, { color: colors.primary }]}>
          Time to reach goal
        </Text>
        <Text style={[styles.resultValue, { color: colors.foreground }]}>
          {result.monthsToGoal === 0
            ? "—"
            : years > 0
              ? `${years}y ${remainderMonths}m`
              : `${remainderMonths} months`}
        </Text>
        <View style={styles.resultRow}>
          <View style={{ flex: 1 }}>
            <Text
              style={[styles.smallLabel, { color: colors.mutedForeground }]}
            >
              You contribute
            </Text>
            <Text style={[styles.smallValue, { color: colors.foreground }]}>
              {formatAmountCompact(
                result.totalContributed,
                settings.currencySymbol,
              )}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text
              style={[styles.smallLabel, { color: colors.mutedForeground }]}
            >
              Interest earned
            </Text>
            <Text style={[styles.smallValue, { color: colors.success }]}>
              {formatAmountCompact(
                result.totalInterest,
                settings.currencySymbol,
              )}
            </Text>
          </View>
        </View>
      </View>
    </KeyboardAwareScrollView>
  );
}

function SalaryCalculator() {
  const colors = useColors();
  const { settings } = useSettings();
  const [salary, setSalary] = useState("50000");
  const [needs, setNeeds] = useState(50);
  const [wants, setWants] = useState(30);

  const savings = Math.max(0, 100 - needs - wants);

  const buckets = useMemo(
    () =>
      calculateSalaryBreakdown(parseFloat(salary) || 0, [
        { label: "Needs", percent: needs },
        { label: "Wants", percent: wants },
        { label: "Savings", percent: savings },
      ]),
    [salary, needs, wants, savings],
  );

  const adjust = (key: "needs" | "wants", delta: number) => {
    if (Platform.OS !== "web") Haptics.selectionAsync().catch(() => {});
    if (key === "needs") {
      setNeeds((n) => Math.max(0, Math.min(100, n + delta)));
    } else {
      setWants((w) => Math.max(0, Math.min(100, w + delta)));
    }
  };

  const bucketColors = [colors.primary, colors.warning, colors.success];

  return (
    <KeyboardAwareScrollView
      contentContainerStyle={{ padding: 20, paddingBottom: 120, gap: 16 }}
      bottomOffset={20}
      keyboardShouldPersistTaps="handled"
    >
      <CalcInput
        label="Monthly gross salary"
        value={salary}
        onChange={setSalary}
        prefix={settings.currencySymbol}
      />

      <View
        style={[
          styles.barCard,
          {
            backgroundColor: colors.card,
            borderRadius: colors.radius,
          },
        ]}
      >
        <View style={styles.stackedBar}>
          <View
            style={{
              flex: needs,
              backgroundColor: bucketColors[0],
            }}
          />
          <View
            style={{
              flex: wants,
              backgroundColor: bucketColors[1],
            }}
          />
          <View
            style={{
              flex: savings || 0.001,
              backgroundColor: bucketColors[2],
            }}
          />
        </View>
      </View>

      {buckets.map((b, i) => {
        const editable = b.label !== "Savings";
        const setKey = b.label === "Needs" ? "needs" : "wants";
        return (
          <View
            key={b.label}
            style={[
              styles.bucketRow,
              {
                backgroundColor: colors.card,
                borderRadius: colors.radius,
              },
            ]}
          >
            <View
              style={[
                styles.bucketDot,
                { backgroundColor: bucketColors[i] },
              ]}
            />
            <View style={{ flex: 1 }}>
              <Text style={[styles.bucketLabel, { color: colors.foreground }]}>
                {b.label}
              </Text>
              <Text
                style={[styles.bucketAmount, { color: colors.mutedForeground }]}
              >
                {formatAmount(b.amount, settings.currencySymbol)}
              </Text>
            </View>
            <View style={styles.percentRow}>
              {editable ? (
                <Pressable
                  onPress={() => adjust(setKey, -5)}
                  style={({ pressed }) => [
                    styles.percentBtn,
                    {
                      backgroundColor: colors.muted,
                      opacity: pressed ? 0.6 : 1,
                    },
                  ]}
                >
                  <Feather
                    name="minus"
                    size={14}
                    color={colors.foreground}
                  />
                </Pressable>
              ) : null}
              <Text
                style={[styles.percentText, { color: colors.foreground }]}
              >
                {b.percent}%
              </Text>
              {editable ? (
                <Pressable
                  onPress={() => adjust(setKey, 5)}
                  style={({ pressed }) => [
                    styles.percentBtn,
                    {
                      backgroundColor: colors.muted,
                      opacity: pressed ? 0.6 : 1,
                    },
                  ]}
                >
                  <Feather name="plus" size={14} color={colors.foreground} />
                </Pressable>
              ) : null}
            </View>
          </View>
        );
      })}

      <Text style={[styles.helperText, { color: colors.mutedForeground }]}>
        Tip: 50/30/20 is a common starting rule. Adjust to match your priorities.
      </Text>
    </KeyboardAwareScrollView>
  );
}

function SipCalculator() {
  const colors = useColors();
  const { settings } = useSettings();
  const [monthly, setMonthly] = useState("5000");
  const [rate, setRate] = useState("12");
  const [years, setYears] = useState("10");

  const result = useMemo(
    () =>
      calculateSIP(
        parseFloat(monthly) || 0,
        parseFloat(rate) || 0,
        parseFloat(years) || 0,
      ),
    [monthly, rate, years],
  );

  const wealthGained = result.maturityAmount > 0
    ? Math.round((result.totalReturns / result.totalInvested) * 100)
    : 0;

  return (
    <KeyboardAwareScrollView
      contentContainerStyle={{ padding: 20, paddingBottom: 120, gap: 16 }}
      bottomOffset={20}
      keyboardShouldPersistTaps="handled"
    >
      <CalcInput
        label="Monthly investment"
        value={monthly}
        onChange={setMonthly}
        prefix={settings.currencySymbol}
      />
      <CalcInput
        label="Expected annual return"
        value={rate}
        onChange={setRate}
        suffix="%"
      />
      <CalcInput
        label="Investment period"
        value={years}
        onChange={setYears}
        suffix="yrs"
      />

      <View
        style={[
          styles.resultCard,
          { backgroundColor: colors.primary + "1a", borderRadius: colors.radius },
        ]}
      >
        <Text style={[styles.resultLabel, { color: colors.primary }]}>
          Maturity amount
        </Text>
        <Text style={[styles.resultValue, { color: colors.foreground }]}>
          {formatAmountCompact(result.maturityAmount, settings.currencySymbol)}
        </Text>
        <View style={styles.resultRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.smallLabel, { color: colors.mutedForeground }]}>
              You invest
            </Text>
            <Text style={[styles.smallValue, { color: colors.foreground }]}>
              {formatAmountCompact(result.totalInvested, settings.currencySymbol)}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.smallLabel, { color: colors.mutedForeground }]}>
              Returns
            </Text>
            <Text style={[styles.smallValue, { color: colors.success }]}>
              +{formatAmountCompact(result.totalReturns, settings.currencySymbol)}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.smallLabel, { color: colors.mutedForeground }]}>
              Wealth gain
            </Text>
            <Text style={[styles.smallValue, { color: colors.success }]}>
              {wealthGained}%
            </Text>
          </View>
        </View>
      </View>

      {result.maturityAmount > 0 ? (
        <View
          style={[
            styles.barCard,
            { backgroundColor: colors.card, borderRadius: colors.radius },
          ]}
        >
          <View style={styles.stackedBar}>
            <View
              style={{
                flex: result.totalInvested,
                backgroundColor: colors.primary,
              }}
            />
            <View
              style={{
                flex: result.totalReturns || 0.001,
                backgroundColor: colors.success,
              }}
            />
          </View>
          <View style={[styles.sipLegend]}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.primary }]} />
              <Text style={[styles.legendText, { color: colors.mutedForeground }]}>Invested</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.success }]} />
              <Text style={[styles.legendText, { color: colors.mutedForeground }]}>Returns</Text>
            </View>
          </View>
        </View>
      ) : null}

      <Text style={[styles.helperText, { color: colors.mutedForeground }]}>
        Tip: Start early — even small monthly SIPs grow significantly over 10+ years due to compounding.
      </Text>
    </KeyboardAwareScrollView>
  );
}

function CalcInput({
  label,
  value,
  onChange,
  prefix,
  suffix,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  prefix?: string;
  suffix?: string;
}) {
  const colors = useColors();
  return (
    <View style={{ gap: 8 }}>
      <Text style={[styles.calcInputLabel, { color: colors.foreground }]}>
        {label}
      </Text>
      <View
        style={[
          styles.calcInputWrap,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
            borderRadius: colors.radius,
          },
        ]}
      >
        {prefix ? (
          <Text style={[styles.affix, { color: colors.mutedForeground }]}>
            {prefix}
          </Text>
        ) : null}
        <TextInput
          value={value}
          onChangeText={(t) => onChange(t.replace(/[^0-9.]/g, ""))}
          keyboardType="decimal-pad"
          style={[styles.calcInput, { color: colors.foreground }]}
        />
        {suffix ? (
          <Text style={[styles.affix, { color: colors.mutedForeground }]}>
            {suffix}
          </Text>
        ) : null}
      </View>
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
  tabsWrap: {
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  basicWrap: {
    paddingHorizontal: 20,
    gap: 16,
  },
  display: {
    minHeight: 140,
    padding: 18,
    justifyContent: "flex-end",
    gap: 4,
  },
  historyLine: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    textAlign: "right",
  },
  exprText: {
    fontSize: 18,
    fontFamily: "Inter_500Medium",
    textAlign: "right",
  },
  resultText: {
    fontSize: 36,
    fontFamily: "Inter_700Bold",
    fontWeight: "700",
    textAlign: "right",
    letterSpacing: -1,
  },
  calcGrid: {
    gap: 8,
  },
  calcRow: {
    flexDirection: "row",
    gap: 8,
  },
  calcKey: {
    aspectRatio: 1.6,
    alignItems: "center",
    justifyContent: "center",
  },
  calcKeyLabel: {
    fontSize: 22,
  },
  resultCard: {
    padding: 20,
    gap: 6,
  },
  resultLabel: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  resultValue: {
    fontSize: 32,
    fontFamily: "Inter_700Bold",
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  resultRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 12,
  },
  smallLabel: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
  },
  smallValue: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
    marginTop: 2,
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
  },
  toggleText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  tableCard: {
    borderWidth: 1,
    overflow: "hidden",
  },
  tableHeader: {
    flexDirection: "row",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
  },
  th: {
    flex: 1,
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
    letterSpacing: 0.3,
    textTransform: "uppercase",
    textAlign: "right",
  },
  thMonth: {
    width: 32,
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
    textTransform: "uppercase",
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  td: {
    flex: 1,
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    textAlign: "right",
  },
  tdMonth: {
    width: 32,
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  calcInputLabel: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
  },
  calcInputWrap: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    gap: 6,
  },
  calcInput: {
    flex: 1,
    fontSize: 16,
    fontFamily: "Inter_500Medium",
  },
  affix: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  barCard: {
    padding: 14,
  },
  stackedBar: {
    flexDirection: "row",
    height: 18,
    borderRadius: 9,
    overflow: "hidden",
  },
  bucketRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 12,
  },
  bucketDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  bucketLabel: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
  },
  bucketAmount: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    marginTop: 2,
  },
  percentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  percentBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  percentText: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
    fontWeight: "700",
    minWidth: 38,
    textAlign: "center",
  },
  helperText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    paddingHorizontal: 12,
  },
  sipLegend: {
    flexDirection: "row",
    gap: 20,
    marginTop: 10,
    paddingHorizontal: 4,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
});
