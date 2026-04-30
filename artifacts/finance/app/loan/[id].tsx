import { Feather } from "@expo/vector-icons";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { EmptyState } from "@/components/EmptyState";
import { PrimaryButton } from "@/components/PrimaryButton";
import { useData } from "@/contexts/DataContext";
import { useSettings } from "@/contexts/SettingsContext";
import { useColors } from "@/hooks/useColors";
import { buildAmortization, calculateEMI } from "@/lib/calculations";
import { formatAmount, formatAmountCompact, formatDate } from "@/lib/format";

export default function LoanDetailScreen() {
  const colors = useColors();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { loans, addLoanPayment, deleteLoanPayment, deleteLoan } = useData();
  const { settings } = useSettings();
  const loan = loans.find((l) => l.id === id);
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentNote, setPaymentNote] = useState("");

  const totals = useMemo(() => {
    if (!loan)
      return { paid: 0, outstanding: 0, pct: 0, emi: null as null | number };
    const paid = loan.payments.reduce((s, p) => s + p.amount, 0);
    const outstanding = Math.max(0, loan.principal - paid);
    const pct = Math.min(100, (paid / loan.principal) * 100);
    const emiInfo =
      loan.tenureMonths > 0
        ? calculateEMI(loan.principal, loan.interestRate, loan.tenureMonths)
        : null;
    return { paid, outstanding, pct, emi: emiInfo?.emi ?? null };
  }, [loan]);

  const schedule = useMemo(() => {
    if (!loan || loan.tenureMonths === 0) return [];
    return buildAmortization(
      loan.principal,
      loan.interestRate,
      loan.tenureMonths,
    );
  }, [loan]);

  if (!loan) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <Stack.Screen options={{ title: "Loan" }} />
        <EmptyState
          icon="alert-circle"
          title="Loan not found"
          description="It may have been deleted."
          actionLabel="Back"
          onAction={() => router.back()}
        />
      </View>
    );
  }

  const isGiven = loan.type === "given";
  const accent = isGiven ? colors.success : colors.warning;

  const onAddPayment = () => {
    setPaymentAmount(totals.emi ? totals.emi.toFixed(0) : "");
    setPaymentNote("");
    setPaymentModalVisible(true);
  };

  const submitPayment = () => {
    const amt = parseFloat(paymentAmount);
    if (!amt || amt <= 0) {
      Alert.alert("Enter a valid amount");
      return;
    }
    addLoanPayment(loan.id, {
      amount: amt,
      date: new Date().toISOString(),
      note: paymentNote.trim(),
    });
    setPaymentModalVisible(false);
  };

  const askDeletePayment = (paymentId: string) => {
    Alert.alert("Remove payment?", undefined, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => deleteLoanPayment(loan.id, paymentId),
      },
    ]);
  };

  const askDeleteLoan = () => {
    Alert.alert("Delete loan?", "This will remove the loan and its payments.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          deleteLoan(loan.id);
          router.back();
        },
      },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Stack.Screen
        options={{
          title: loan.counterparty,
          headerRight: () => (
            <Pressable onPress={askDeleteLoan} hitSlop={8}>
              <Feather name="trash-2" size={20} color={colors.destructive} />
            </Pressable>
          ),
        }}
      />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 80 }}>
        <View
          style={[
            styles.heroCard,
            {
              backgroundColor: accent + "1a",
              borderRadius: colors.radius,
            },
          ]}
        >
          <Text style={[styles.heroLabel, { color: accent }]}>
            {isGiven ? "Money to receive" : "Money to pay"}
          </Text>
          <Text style={[styles.heroAmount, { color: colors.foreground }]}>
            {formatAmount(totals.outstanding, settings.currencySymbol)}
          </Text>
          <View
            style={[styles.progressTrack, { backgroundColor: colors.muted }]}
          >
            <View
              style={[
                styles.progressFill,
                { width: `${totals.pct}%`, backgroundColor: accent },
              ]}
            />
          </View>
          <Text style={[styles.heroSub, { color: colors.mutedForeground }]}>
            {Math.round(totals.pct)}% paid · {formatAmountCompact(
              totals.paid,
              settings.currencySymbol,
            )}{" "}
            of {formatAmountCompact(loan.principal, settings.currencySymbol)}
          </Text>
        </View>

        <View style={styles.metaRow}>
          <Meta label="Principal" value={formatAmount(loan.principal, settings.currencySymbol)} />
          <Meta label="Rate" value={`${loan.interestRate}%`} />
          <Meta
            label="Tenure"
            value={loan.tenureMonths > 0 ? `${loan.tenureMonths} mo` : "—"}
          />
        </View>

        {totals.emi !== null ? (
          <View style={styles.emiRow}>
            <Meta
              label="Monthly EMI"
              value={formatAmount(totals.emi, settings.currencySymbol)}
              accent
            />
            <Meta
              label="Started"
              value={formatDate(loan.startDate)}
            />
          </View>
        ) : null}

        {loan.note ? (
          <View
            style={[
              styles.noteCard,
              {
                backgroundColor: colors.card,
                borderRadius: colors.radius,
              },
            ]}
          >
            <Feather name="message-circle" size={14} color={colors.mutedForeground} />
            <Text
              style={[styles.noteText, { color: colors.mutedForeground }]}
            >
              {loan.note}
            </Text>
          </View>
        ) : null}

        <View style={{ marginTop: 16 }}>
          <PrimaryButton label="Record payment" onPress={onAddPayment} />
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Payments
          </Text>
          {loan.payments.length === 0 ? (
            <Text
              style={[styles.emptyText, { color: colors.mutedForeground }]}
            >
              No payments yet.
            </Text>
          ) : (
            <View style={{ gap: 8 }}>
              {[...loan.payments]
                .sort(
                  (a, b) =>
                    new Date(b.date).getTime() -
                    new Date(a.date).getTime(),
                )
                .map((p) => (
                  <View
                    key={p.id}
                    style={[
                      styles.paymentRow,
                      {
                        backgroundColor: colors.card,
                        borderRadius: colors.radius,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.payIcon,
                        { backgroundColor: colors.success + "22" },
                      ]}
                    >
                      <Feather
                        name="check"
                        size={16}
                        color={colors.success}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.payAmount,
                          { color: colors.foreground },
                        ]}
                      >
                        {formatAmount(p.amount, settings.currencySymbol)}
                      </Text>
                      <Text
                        style={[
                          styles.payDate,
                          { color: colors.mutedForeground },
                        ]}
                      >
                        {formatDate(p.date)}
                        {p.note ? ` · ${p.note}` : ""}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => askDeletePayment(p.id)}
                      hitSlop={8}
                    >
                      <Feather
                        name="x"
                        size={16}
                        color={colors.mutedForeground}
                      />
                    </Pressable>
                  </View>
                ))}
            </View>
          )}
        </View>

        {schedule.length > 0 ? (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
              Amortization
            </Text>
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
                style={[
                  styles.tableHeader,
                  { borderBottomColor: colors.border },
                ]}
              >
                <Text
                  style={[styles.thMonth, { color: colors.mutedForeground }]}
                >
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
              {schedule.slice(0, 60).map((r) => (
                <View
                  key={r.month}
                  style={[
                    styles.tableRow,
                    { borderBottomColor: colors.border },
                  ]}
                >
                  <Text
                    style={[styles.tdMonth, { color: colors.mutedForeground }]}
                  >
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
          </View>
        ) : null}
      </ScrollView>

      <Modal
        visible={paymentModalVisible}
        animationType="fade"
        transparent
        onRequestClose={() => setPaymentModalVisible(false)}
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
              Record payment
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
                  styles.modalInputAffix,
                  { color: colors.mutedForeground },
                ]}
              >
                {settings.currencySymbol}
              </Text>
              <TextInput
                value={paymentAmount}
                onChangeText={(t) =>
                  setPaymentAmount(t.replace(/[^0-9.]/g, ""))
                }
                keyboardType="decimal-pad"
                placeholder="0"
                placeholderTextColor={colors.mutedForeground}
                style={[styles.modalInput, { color: colors.foreground }]}
              />
            </View>
            <TextInput
              value={paymentNote}
              onChangeText={setPaymentNote}
              placeholder="Note (optional)"
              placeholderTextColor={colors.mutedForeground}
              style={[
                styles.modalNoteInput,
                {
                  backgroundColor: colors.muted,
                  color: colors.foreground,
                  borderRadius: 12,
                },
              ]}
            />
            <View style={styles.modalBtns}>
              <PrimaryButton
                label="Cancel"
                variant="ghost"
                onPress={() => setPaymentModalVisible(false)}
              />
              <PrimaryButton label="Save" onPress={submitPayment} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function Meta({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  const colors = useColors();
  return (
    <View style={{ flex: 1 }}>
      <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>
        {label}
      </Text>
      <Text
        style={[
          styles.metaValue,
          { color: accent ? colors.primary : colors.foreground },
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    padding: 18,
    gap: 8,
  },
  heroLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  heroAmount: {
    fontSize: 30,
    fontFamily: "Inter_700Bold",
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
    marginTop: 8,
  },
  progressFill: {
    height: "100%",
    borderRadius: 3,
  },
  heroSub: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  metaRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 14,
  },
  emiRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 14,
  },
  metaLabel: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  metaValue: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    fontWeight: "700",
    marginTop: 2,
  },
  noteCard: {
    flexDirection: "row",
    gap: 8,
    padding: 12,
    marginTop: 14,
    alignItems: "flex-start",
  },
  noteText: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
  section: {
    marginTop: 22,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    fontWeight: "700",
  },
  emptyText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    paddingVertical: 8,
  },
  paymentRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    gap: 12,
  },
  payIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  payAmount: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
  },
  payDate: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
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
    textAlign: "right",
    textTransform: "uppercase",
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
  modalInputWrap: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
  },
  modalInputAffix: {
    fontSize: 16,
    fontFamily: "Inter_500Medium",
  },
  modalInput: {
    flex: 1,
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
  },
  modalNoteInput: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  modalBtns: {
    flexDirection: "row",
    gap: 10,
  },
});
