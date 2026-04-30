import { Stack, useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Alert,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import { PrimaryButton } from "@/components/PrimaryButton";
import { SegmentedControl } from "@/components/SegmentedControl";
import { useData } from "@/contexts/DataContext";
import { useSettings } from "@/contexts/SettingsContext";
import { useColors } from "@/hooks/useColors";
import { calculateEMI } from "@/lib/calculations";
import { formatAmount } from "@/lib/format";
import type { LoanType } from "@/lib/types";

export default function NewLoanScreen() {
  const colors = useColors();
  const router = useRouter();
  const { addLoan } = useData();
  const { settings } = useSettings();

  const [type, setType] = useState<LoanType>("taken");
  const [counterparty, setCounterparty] = useState("");
  const [principal, setPrincipal] = useState("");
  const [interestRate, setInterestRate] = useState("");
  const [tenure, setTenure] = useState("");
  const [note, setNote] = useState("");

  const emi = useMemo(() => {
    const p = parseFloat(principal) || 0;
    const r = parseFloat(interestRate) || 0;
    const t = parseInt(tenure) || 0;
    if (p === 0 || t === 0) return null;
    return calculateEMI(p, r, t);
  }, [principal, interestRate, tenure]);

  const onSave = () => {
    const p = parseFloat(principal);
    const r = parseFloat(interestRate || "0");
    const t = parseInt(tenure || "0");
    if (!counterparty.trim()) {
      Alert.alert("Add a name", "Who is this loan with?");
      return;
    }
    if (!p || p <= 0) {
      Alert.alert("Add an amount", "Principal must be greater than zero.");
      return;
    }
    addLoan({
      type,
      counterparty: counterparty.trim(),
      principal: p,
      interestRate: r,
      tenureMonths: t,
      startDate: new Date().toISOString(),
      note: note.trim(),
    } as Parameters<typeof addLoan>[0]);
    router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Stack.Screen options={{ title: "New loan" }} />
      <KeyboardAwareScrollView
        contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 80 }}
        bottomOffset={20}
        keyboardShouldPersistTaps="handled"
      >
        <Field label="Loan type">
          <SegmentedControl<LoanType>
            options={[
              { label: "Taken (I borrowed)", value: "taken" },
              { label: "Given (I lent)", value: "given" },
            ]}
            value={type}
            onChange={setType}
          />
        </Field>

        <Field label={type === "taken" ? "Lender" : "Borrower"}>
          <Input
            value={counterparty}
            onChangeText={setCounterparty}
            placeholder="e.g. HDFC Bank, Rohit"
          />
        </Field>

        <Field label="Principal amount">
          <Input
            value={principal}
            onChangeText={(t) => setPrincipal(t.replace(/[^0-9.]/g, ""))}
            keyboardType="decimal-pad"
            prefix={settings.currencySymbol}
          />
        </Field>

        <Field label="Annual interest rate">
          <Input
            value={interestRate}
            onChangeText={(t) => setInterestRate(t.replace(/[^0-9.]/g, ""))}
            keyboardType="decimal-pad"
            suffix="%"
            placeholder="0 for no interest"
          />
        </Field>

        <Field label="Tenure">
          <Input
            value={tenure}
            onChangeText={(t) => setTenure(t.replace(/[^0-9]/g, ""))}
            keyboardType="number-pad"
            suffix="months"
            placeholder="0 for no schedule"
          />
        </Field>

        <Field label="Note (optional)">
          <Input
            value={note}
            onChangeText={setNote}
            placeholder="Anything to remember"
          />
        </Field>

        {emi ? (
          <View
            style={[
              styles.previewCard,
              {
                backgroundColor: colors.primary + "1a",
                borderRadius: colors.radius,
              },
            ]}
          >
            <Text style={[styles.previewLabel, { color: colors.primary }]}>
              Estimated monthly EMI
            </Text>
            <Text
              style={[styles.previewAmount, { color: colors.foreground }]}
            >
              {formatAmount(emi.emi, settings.currencySymbol)}
            </Text>
            <Text
              style={[styles.previewSub, { color: colors.mutedForeground }]}
            >
              Total payable {formatAmount(emi.totalPayable, settings.currencySymbol)} ·{" "}
              Interest {formatAmount(emi.totalInterest, settings.currencySymbol)}
            </Text>
          </View>
        ) : null}

        <PrimaryButton label="Save loan" onPress={onSave} />
      </KeyboardAwareScrollView>
    </View>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  const colors = useColors();
  return (
    <View style={{ gap: 8 }}>
      <Text style={[styles.label, { color: colors.foreground }]}>{label}</Text>
      {children}
    </View>
  );
}

function Input({
  prefix,
  suffix,
  ...props
}: React.ComponentProps<typeof TextInput> & {
  prefix?: string;
  suffix?: string;
}) {
  const colors = useColors();
  return (
    <View
      style={[
        styles.inputWrap,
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
        placeholderTextColor={colors.mutedForeground}
        {...props}
        style={[styles.input, { color: colors.foreground }]}
      />
      {suffix ? (
        <Text style={[styles.affix, { color: colors.mutedForeground }]}>
          {suffix}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    gap: 6,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_500Medium",
  },
  affix: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  previewCard: {
    padding: 16,
    gap: 4,
  },
  previewLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  previewAmount: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    fontWeight: "700",
  },
  previewSub: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
});
