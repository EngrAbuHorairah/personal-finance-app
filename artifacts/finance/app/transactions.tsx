import { Feather } from "@expo/vector-icons";
import { Stack } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { EmptyState } from "@/components/EmptyState";
import { SegmentedControl } from "@/components/SegmentedControl";
import { TransactionItem } from "@/components/TransactionItem";
import { useData } from "@/contexts/DataContext";
import { useSettings } from "@/contexts/SettingsContext";
import { useColors } from "@/hooks/useColors";
import { dayKey, formatDayHeading } from "@/lib/format";
import type { TxType } from "@/lib/types";

type Filter = "all" | TxType;

export default function TransactionsScreen() {
  const colors = useColors();
  const { transactions, categories, deleteTransaction } = useData();
  const { settings } = useSettings();
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions
      .filter((t) => filter === "all" || t.type === filter)
      .filter((t) => {
        if (!q) return true;
        const cat = categories.find((c) => c.id === t.categoryId);
        return (
          (cat?.name ?? "").toLowerCase().includes(q) ||
          (t.note ?? "").toLowerCase().includes(q)
        );
      })
      .sort(
        (a, b) =>
          new Date(b.date).getTime() - new Date(a.date).getTime(),
      );
  }, [transactions, filter, search, categories]);

  const grouped = useMemo(() => {
    const map = new Map<string, typeof filtered>();
    filtered.forEach((t) => {
      const k = dayKey(t.date);
      const arr = map.get(k) ?? [];
      arr.push(t);
      map.set(k, arr);
    });
    return Array.from(map.entries()).map(([day, txs]) => ({ day, txs }));
  }, [filtered]);

  const askDelete = (id: string) => {
    Alert.alert("Delete transaction?", undefined, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => deleteTransaction(id),
      },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Stack.Screen options={{ title: "Transactions" }} />
      <ScrollView
        contentContainerStyle={{ paddingBottom: 80 }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.headerWrap}>
          <View
            style={[
              styles.searchWrap,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderRadius: colors.radius,
              },
            ]}
          >
            <Feather name="search" size={16} color={colors.mutedForeground} />
            <TextInput
              placeholder="Search note or category"
              placeholderTextColor={colors.mutedForeground}
              value={search}
              onChangeText={setSearch}
              style={[styles.searchInput, { color: colors.foreground }]}
            />
            {search ? (
              <Pressable onPress={() => setSearch("")} hitSlop={6}>
                <Feather name="x" size={14} color={colors.mutedForeground} />
              </Pressable>
            ) : null}
          </View>
          <View style={{ marginTop: 12 }}>
            <SegmentedControl<Filter>
              options={[
                { label: "All", value: "all" },
                { label: "Income", value: "income" },
                { label: "Expense", value: "expense" },
              ]}
              value={filter}
              onChange={setFilter}
            />
          </View>
        </View>

        {grouped.length === 0 ? (
          <EmptyState
            icon="search"
            title="No transactions"
            description="Add transactions or change your filter."
          />
        ) : (
          grouped.map(({ day, txs }) => (
            <View key={day} style={styles.dayGroup}>
              <Text
                style={[styles.dayHeading, { color: colors.mutedForeground }]}
              >
                {formatDayHeading(day)}
              </Text>
              <View style={{ gap: 8 }}>
                {txs.map((t) => (
                  <TransactionItem
                    key={t.id}
                    transaction={t}
                    category={categories.find((c) => c.id === t.categoryId)}
                    currencySymbol={settings.currencySymbol}
                    onDelete={() => askDelete(t.id)}
                  />
                ))}
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  headerWrap: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
  },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  dayGroup: {
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  dayHeading: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginBottom: 8,
  },
});
