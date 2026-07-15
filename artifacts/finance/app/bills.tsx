import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useMemo, useState } from "react";
import {
  Alert,
  Modal,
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
import { SegmentedControl } from "@/components/SegmentedControl";
import { EmptyState } from "@/components/EmptyState";
import { useData } from "@/contexts/DataContext";
import { useSettings } from "@/contexts/SettingsContext";
import { useColors } from "@/hooks/useColors";
import { formatAmount } from "@/lib/format";
import type { Bill, BillFrequency } from "@/lib/types";

const FREQ_LABELS: Record<BillFrequency, string> = {
  weekly: "Weekly",
  monthly: "Monthly",
  quarterly: "Quarterly",
  yearly: "Yearly",
};

function daysUntilDue(dueDay: number, frequency: BillFrequency, lastPaidDate: string | null): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayDate = today.getDate();
  const thisMonth = today.getMonth();
  const thisYear = today.getFullYear();

  if (frequency === "weekly") {
    if (lastPaidDate) {
      const next = new Date(lastPaidDate);
      next.setDate(next.getDate() + 7);
      next.setHours(0, 0, 0, 0);
      return Math.ceil((next.getTime() - today.getTime()) / 86400000);
    }
    return 7;
  }

  if (frequency === "monthly") {
    let candidate = new Date(thisYear, thisMonth, dueDay);
    candidate.setHours(0, 0, 0, 0);
    if (candidate < today) {
      candidate = new Date(thisYear, thisMonth + 1, dueDay);
      candidate.setHours(0, 0, 0, 0);
    }
    return Math.ceil((candidate.getTime() - today.getTime()) / 86400000);
  }

  if (frequency === "quarterly") {
    for (let i = 0; i < 5; i++) {
      const candidate = new Date(thisYear, thisMonth + i, dueDay);
      candidate.setHours(0, 0, 0, 0);
      if (candidate >= today && (i % 3 === 0)) {
        return Math.ceil((candidate.getTime() - today.getTime()) / 86400000);
      }
    }
    return 90;
  }

  const thisYearCandidate = new Date(thisYear, dueDay - 1, 1);
  if (thisYearCandidate >= today) {
    return Math.ceil((thisYearCandidate.getTime() - today.getTime()) / 86400000);
  }
  const nextYearCandidate = new Date(thisYear + 1, dueDay - 1, 1);
  return Math.ceil((nextYearCandidate.getTime() - today.getTime()) / 86400000);
}

export default function BillsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { bills, addBill, updateBill, deleteBill, markBillPaid } = useData();
  const { settings } = useSettings();
  const sym = settings.currencySymbol;

  const [modalVisible, setModalVisible] = useState(false);
  const [editingBill, setEditingBill] = useState<Bill | null>(null);

  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDay, setDueDay] = useState("1");
  const [frequency, setFrequency] = useState<BillFrequency>("monthly");
  const [notes, setNotes] = useState("");

  const activeBills = useMemo(
    () => bills.filter((b) => b.isActive).sort((a, b) => daysUntilDue(a.dueDay, a.frequency, a.lastPaidDate) - daysUntilDue(b.dueDay, b.frequency, b.lastPaidDate)),
    [bills],
  );
  const inactiveBills = useMemo(() => bills.filter((b) => !b.isActive), [bills]);

  const totalMonthly = useMemo(() => {
    return activeBills.reduce((sum, b) => {
      if (b.frequency === "weekly") return sum + b.amount * 4.33;
      if (b.frequency === "monthly") return sum + b.amount;
      if (b.frequency === "quarterly") return sum + b.amount / 3;
      return sum + b.amount / 12;
    }, 0);
  }, [activeBills]);

  const openAdd = () => {
    setEditingBill(null);
    setName("");
    setAmount("");
    setDueDay("1");
    setFrequency("monthly");
    setNotes("");
    setModalVisible(true);
  };

  const openEdit = (bill: Bill) => {
    setEditingBill(bill);
    setName(bill.name);
    setAmount(String(bill.amount));
    setDueDay(String(bill.dueDay));
    setFrequency(bill.frequency);
    setNotes(bill.notes);
    setModalVisible(true);
  };

  const onSave = () => {
    if (!name.trim()) { Alert.alert("Enter a bill name"); return; }
    const amt = parseFloat(amount) || 0;
    if (!amt) { Alert.alert("Enter bill amount"); return; }
    const day = Math.max(1, Math.min(31, parseInt(dueDay) || 1));
    if (editingBill) {
      updateBill(editingBill.id, { name: name.trim(), amount: amt, dueDay: day, frequency, notes });
    } else {
      addBill({ name: name.trim(), amount: amt, dueDay: day, frequency, categoryId: "misc", isActive: true, lastPaidDate: null, notes });
    }
    setModalVisible(false);
  };

  const onDelete = (bill: Bill) => {
    Alert.alert("Delete bill?", `Delete "${bill.name}"?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteBill(bill.id) },
    ]);
  };

  const onMarkPaid = (bill: Bill) => {
    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    markBillPaid(bill.id);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
        showsVerticalScrollIndicator={false}
      >
        {activeBills.length > 0 ? (
          <View style={[styles.summaryCard, { backgroundColor: colors.primary + "15", margin: 16, borderRadius: colors.radius }]}>
            <View style={styles.summaryRow}>
              <View style={[styles.summaryIcon, { backgroundColor: colors.primary + "22" }]}>
                <Feather name="repeat" size={16} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Monthly bill commitment</Text>
                <Text style={[styles.summaryValue, { color: colors.primary }]}>{formatAmount(Math.round(totalMonthly), sym)}/mo</Text>
              </View>
              <Text style={[styles.billCount, { color: colors.mutedForeground }]}>{activeBills.length} bills</Text>
            </View>
          </View>
        ) : null}

        {activeBills.length > 0 ? (
          <SectionHeader title="Active bills" />
        ) : null}

        {activeBills.length === 0 && inactiveBills.length === 0 ? (
          <EmptyState
            icon="file-text"
            title="No bills yet"
            description="Track rent, subscriptions, utilities and never miss a due date."
            actionLabel="Add a bill"
            onAction={openAdd}
          />
        ) : (
          activeBills.map((bill) => (
            <BillCard
              key={bill.id}
              bill={bill}
              sym={sym}
              onEdit={() => openEdit(bill)}
              onDelete={() => onDelete(bill)}
              onMarkPaid={() => onMarkPaid(bill)}
              onToggleActive={() => updateBill(bill.id, { isActive: !bill.isActive })}
            />
          ))
        )}

        {inactiveBills.length > 0 ? (
          <>
            <SectionHeader title="Paused bills" />
            {inactiveBills.map((bill) => (
              <BillCard
                key={bill.id}
                bill={bill}
                sym={sym}
                onEdit={() => openEdit(bill)}
                onDelete={() => onDelete(bill)}
                onMarkPaid={() => onMarkPaid(bill)}
                onToggleActive={() => updateBill(bill.id, { isActive: !bill.isActive })}
                muted
              />
            ))}
          </>
        ) : null}
      </ScrollView>

      <Pressable
        onPress={openAdd}
        style={({ pressed }) => [
          styles.fab,
          {
            backgroundColor: colors.primary,
            opacity: pressed ? 0.85 : 1,
            bottom: insets.bottom + 16,
          },
        ]}
      >
        <Feather name="plus" size={22} color={colors.primaryForeground} />
      </Pressable>

      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.card, borderRadius: colors.radius * 1.5 }]}>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>{editingBill ? "Edit bill" : "Add bill"}</Text>

            <LabeledInput label="Bill name" value={name} onChange={setName} placeholder="e.g. Netflix, Rent, Electricity" />
            <LabeledInput label={`Amount (${sym})`} value={amount} onChange={setAmount} placeholder="0" keyboardType="decimal-pad" />

            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Frequency</Text>
            <SegmentedControl<BillFrequency>
              options={[
                { label: "Weekly", value: "weekly" },
                { label: "Monthly", value: "monthly" },
                { label: "Quarterly", value: "quarterly" },
                { label: "Yearly", value: "yearly" },
              ]}
              value={frequency}
              onChange={setFrequency}
            />

            {frequency !== "weekly" ? (
              <LabeledInput
                label={frequency === "yearly" ? "Due month (1-12)" : "Due day (1-31)"}
                value={dueDay}
                onChange={setDueDay}
                placeholder="1"
                keyboardType="number-pad"
              />
            ) : null}

            <LabeledInput label="Notes" value={notes} onChange={setNotes} placeholder="Optional" />

            <View style={styles.modalBtns}>
              <PrimaryButton label="Cancel" variant="ghost" onPress={() => setModalVisible(false)} />
              <PrimaryButton label={editingBill ? "Update" : "Add"} onPress={onSave} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function SectionHeader({ title }: { title: string }) {
  const colors = useColors();
  return (
    <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>{title.toUpperCase()}</Text>
  );
}

function BillCard({
  bill,
  sym,
  onEdit,
  onDelete,
  onMarkPaid,
  onToggleActive,
  muted,
}: {
  bill: Bill;
  sym: string;
  onEdit: () => void;
  onDelete: () => void;
  onMarkPaid: () => void;
  onToggleActive: () => void;
  muted?: boolean;
}) {
  const colors = useColors();
  const days = daysUntilDue(bill.dueDay, bill.frequency, bill.lastPaidDate);
  const urgent = days <= 3 && bill.isActive;
  const dueSoon = days <= 7 && bill.isActive;

  const dueColor = urgent ? colors.destructive : dueSoon ? colors.warning : colors.mutedForeground;
  const dueText = days === 0 ? "Due today" : days < 0 ? "Overdue" : days === 1 ? "Due tomorrow" : `Due in ${days} days`;

  return (
    <Pressable
      onPress={onEdit}
      style={({ pressed }) => [
        styles.billCard,
        {
          backgroundColor: colors.card,
          borderRadius: colors.radius,
          borderColor: urgent ? colors.destructive + "44" : colors.border,
          opacity: muted ? 0.6 : pressed ? 0.88 : 1,
          marginHorizontal: 16,
          marginBottom: 8,
        },
      ]}
    >
      <View style={[styles.billIconWrap, { backgroundColor: dueSoon ? dueColor + "18" : colors.muted }]}>
        <Feather name="file-text" size={18} color={dueSoon ? dueColor : colors.mutedForeground} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.billName, { color: colors.foreground }]}>{bill.name}</Text>
        <View style={styles.billMeta}>
          <Text style={[styles.billFreq, { color: colors.mutedForeground }]}>{FREQ_LABELS[bill.frequency]}</Text>
          {bill.isActive ? (
            <Text style={[styles.billDue, { color: dueColor }]}>{dueText}</Text>
          ) : (
            <Text style={[styles.billFreq, { color: colors.mutedForeground }]}>Paused</Text>
          )}
        </View>
      </View>
      <View style={styles.billRight}>
        <Text style={[styles.billAmount, { color: colors.foreground }]}>{formatAmount(bill.amount, sym)}</Text>
        <View style={styles.billActions}>
          {bill.isActive ? (
            <Pressable
              onPress={onMarkPaid}
              hitSlop={8}
              style={({ pressed }) => [styles.actionBtn, { backgroundColor: colors.success + "18", opacity: pressed ? 0.7 : 1 }]}
            >
              <Feather name="check" size={14} color={colors.success} />
            </Pressable>
          ) : null}
          <Pressable
            onPress={onToggleActive}
            hitSlop={8}
            style={({ pressed }) => [styles.actionBtn, { backgroundColor: colors.muted, opacity: pressed ? 0.7 : 1 }]}
          >
            <Feather name={bill.isActive ? "pause" : "play"} size={14} color={colors.mutedForeground} />
          </Pressable>
          <Pressable
            onPress={onDelete}
            hitSlop={8}
            style={({ pressed }) => [styles.actionBtn, { backgroundColor: colors.destructive + "18", opacity: pressed ? 0.7 : 1 }]}
          >
            <Feather name="trash-2" size={14} color={colors.destructive} />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

function LabeledInput({
  label,
  value,
  onChange,
  placeholder,
  keyboardType,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  keyboardType?: "default" | "decimal-pad" | "number-pad";
}) {
  const colors = useColors();
  return (
    <View style={{ gap: 6 }}>
      <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.mutedForeground}
        keyboardType={keyboardType ?? "default"}
        style={[styles.fieldInput, { backgroundColor: colors.muted, color: colors.foreground, borderRadius: 10 }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  summaryCard: {
    padding: 14,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  summaryIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  summaryValue: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    fontWeight: "700",
  },
  billCount: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
    letterSpacing: 0.8,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  billCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  billIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  billName: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
  },
  billMeta: {
    flexDirection: "row",
    gap: 8,
    marginTop: 2,
  },
  billFreq: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  billDue: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
  },
  billRight: {
    alignItems: "flex-end",
    gap: 6,
  },
  billAmount: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    fontWeight: "700",
  },
  billActions: {
    flexDirection: "row",
    gap: 6,
  },
  actionBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  fab: {
    position: "absolute",
    right: 20,
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "#0008",
    justifyContent: "flex-end",
  },
  modalCard: {
    padding: 24,
    gap: 14,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    fontWeight: "700",
    marginBottom: 4,
  },
  fieldLabel: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
    letterSpacing: 0.4,
  },
  fieldInput: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: "Inter_500Medium",
  },
  modalBtns: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
});
