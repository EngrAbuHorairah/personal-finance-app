import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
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
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PrimaryButton } from "@/components/PrimaryButton";
import { useData } from "@/contexts/DataContext";
import { useSettings } from "@/contexts/SettingsContext";
import { useColors } from "@/hooks/useColors";
import { formatAmount } from "@/lib/format";
import type { SalaryProfile } from "@/lib/types";

export default function SalaryScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { salary, setSalary } = useData();
  const { settings } = useSettings();
  const sym = settings.currencySymbol;

  const [gross, setGross] = useState(String(salary?.grossSalary ?? ""));
  const [pf, setPf] = useState(String(salary?.pf ?? ""));
  const [tds, setTds] = useState(String(salary?.tds ?? ""));
  const [esi, setEsi] = useState(String(salary?.esi ?? ""));
  const [other, setOther] = useState(String(salary?.otherDeductions ?? ""));
  const [payday, setPayday] = useState(String(salary?.paydayDate ?? "1"));
  const [notes, setNotes] = useState(salary?.notes ?? "");

  const grossAmt = parseFloat(gross) || 0;
  const pfAmt = parseFloat(pf) || 0;
  const tdsAmt = parseFloat(tds) || 0;
  const esiAmt = parseFloat(esi) || 0;
  const otherAmt = parseFloat(other) || 0;
  const takeHome = Math.max(0, grossAmt - pfAmt - tdsAmt - esiAmt - otherAmt);
  const totalDeductions = pfAmt + tdsAmt + esiAmt + otherAmt;

  const onSave = () => {
    if (!grossAmt) {
      Alert.alert("Enter gross salary", "Gross salary cannot be zero.");
      return;
    }
    const pd = Math.max(1, Math.min(31, parseInt(payday) || 1));
    const profile: SalaryProfile = {
      grossSalary: grossAmt,
      pf: pfAmt,
      tds: tdsAmt,
      esi: esiAmt,
      otherDeductions: otherAmt,
      paydayDate: pd,
      notes,
    };
    setSalary(profile);
    Alert.alert("Saved", "Salary profile updated.", [
      { text: "OK", onPress: () => router.back() },
    ]);
  };

  const onClear = () => {
    Alert.alert("Remove salary profile?", "This will hide salary info from the dashboard.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => {
          setSalary(null);
          router.back();
        },
      },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{
          padding: 20,
          paddingBottom: insets.bottom + 120,
          gap: 20,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.card, { backgroundColor: colors.card, borderRadius: colors.radius, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.mutedForeground }]}>GROSS & DEDUCTIONS</Text>
          <SalaryInput label={`Gross Salary (${sym})`} value={gross} onChange={setGross} placeholder="e.g. 50000" />
          <Divider />
          <SalaryInput label={`PF / EPF (${sym})`} value={pf} onChange={setPf} placeholder="e.g. 1800" />
          <Divider />
          <SalaryInput label={`TDS / Income Tax (${sym})`} value={tds} onChange={setTds} placeholder="e.g. 2000" />
          <Divider />
          <SalaryInput label={`ESI (${sym})`} value={esi} onChange={setEsi} placeholder="e.g. 300" />
          <Divider />
          <SalaryInput label={`Other deductions (${sym})`} value={other} onChange={setOther} placeholder="e.g. 500" />
        </View>

        {grossAmt > 0 ? (
          <View style={[styles.summaryCard, { backgroundColor: colors.primary + "18", borderRadius: colors.radius }]}>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Gross salary</Text>
              <Text style={[styles.summaryValue, { color: colors.foreground }]}>{formatAmount(grossAmt, sym)}</Text>
            </View>
            {totalDeductions > 0 ? (
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Total deductions</Text>
                <Text style={[styles.summaryValue, { color: colors.destructive }]}>−{formatAmount(totalDeductions, sym)}</Text>
              </View>
            ) : null}
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <View style={styles.summaryRow}>
              <Text style={[styles.takeHomeLabel, { color: colors.primary }]}>Take-home pay</Text>
              <Text style={[styles.takeHomeValue, { color: colors.primary }]}>{formatAmount(takeHome, sym)}</Text>
            </View>
            {grossAmt > 0 ? (
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Daily budget</Text>
                <Text style={[styles.summaryValue, { color: colors.foreground }]}>{formatAmount(Math.round(takeHome / 30), sym)}/day</Text>
              </View>
            ) : null}
          </View>
        ) : null}

        <View style={[styles.card, { backgroundColor: colors.card, borderRadius: colors.radius, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.mutedForeground }]}>SALARY DATE</Text>
          <View style={styles.paydayRow}>
            <Text style={[styles.paydayLabel, { color: colors.foreground }]}>Credited on day</Text>
            <View style={[styles.paydayInputWrap, { backgroundColor: colors.muted, borderRadius: 10 }]}>
              <TextInput
                value={payday}
                onChangeText={(t) => setPayday(t.replace(/\D/g, "").slice(0, 2))}
                keyboardType={Platform.OS === "web" ? "default" : "number-pad"}
                style={[styles.paydayInput, { color: colors.foreground }]}
                maxLength={2}
              />
            </View>
            <Text style={[styles.paydayLabel, { color: colors.mutedForeground }]}>of each month</Text>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderRadius: colors.radius, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.mutedForeground }]}>NOTES</Text>
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="e.g. Company name, CTC, PF account..."
            placeholderTextColor={colors.mutedForeground}
            multiline
            numberOfLines={3}
            style={[styles.notesInput, { color: colors.foreground }]}
          />
        </View>

        <PrimaryButton label="Save salary profile" onPress={onSave} />
        {salary ? (
          <PrimaryButton label="Remove salary profile" variant="ghost" onPress={onClear} />
        ) : null}
      </ScrollView>
    </View>
  );
}

function Divider() {
  const colors = useColors();
  return <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />;
}

function SalaryInput({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const colors = useColors();
  return (
    <View style={styles.inputRow}>
      <Text style={[styles.inputLabel, { color: colors.foreground }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={(t) => onChange(t.replace(/[^0-9.]/g, ""))}
        keyboardType="decimal-pad"
        placeholder={placeholder}
        placeholderTextColor={colors.mutedForeground}
        style={[styles.inlineInput, { color: colors.foreground }]}
        textAlign="right"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  cardTitle: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
    letterSpacing: 0.8,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  inputLabel: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_500Medium",
  },
  inlineInput: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
    minWidth: 100,
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 16,
  },
  summaryCard: {
    padding: 18,
    gap: 10,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summaryLabel: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  summaryValue: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  takeHomeLabel: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    fontWeight: "700",
  },
  takeHomeValue: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    fontWeight: "700",
  },
  paydayRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  paydayLabel: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
  },
  paydayInputWrap: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    minWidth: 52,
    alignItems: "center",
  },
  paydayInput: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    fontWeight: "700",
    textAlign: "center",
  },
  notesInput: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    minHeight: 72,
    textAlignVertical: "top",
  },
});
