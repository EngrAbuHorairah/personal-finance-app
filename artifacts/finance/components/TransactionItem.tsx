import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { CategoryIcon } from "@/components/CategoryIcon";
import { useColors } from "@/hooks/useColors";
import { formatAmount } from "@/lib/format";
import type { Category, Transaction } from "@/lib/types";

interface Props {
  transaction: Transaction;
  category: Category | undefined;
  currencySymbol: string;
  onLongPress?: () => void;
  onDelete?: () => void;
}

export function TransactionItem({
  transaction,
  category,
  currencySymbol,
  onLongPress,
  onDelete,
}: Props) {
  const colors = useColors();
  const isIncome = transaction.type === "income";
  const amountColor = isIncome ? colors.success : colors.foreground;
  const sign = isIncome ? "+" : "−";

  const handleLongPress = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    }
    onLongPress?.();
  };

  return (
    <Pressable
      onLongPress={handleLongPress}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: colors.card,
          borderRadius: colors.radius,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <CategoryIcon
        icon={category?.icon ?? "circle"}
        color={category?.color ?? colors.mutedForeground}
        size={44}
      />
      <View style={styles.middle}>
        <Text
          numberOfLines={1}
          style={[styles.name, { color: colors.foreground }]}
        >
          {category?.name ?? "Uncategorized"}
        </Text>
        {transaction.note ? (
          <Text
            numberOfLines={1}
            style={[styles.note, { color: colors.mutedForeground }]}
          >
            {transaction.note}
          </Text>
        ) : null}
        {transaction.recurrence !== "none" ? (
          <View style={styles.recurringRow}>
            <Feather name="repeat" size={11} color={colors.mutedForeground} />
            <Text
              style={[styles.recurringText, { color: colors.mutedForeground }]}
            >
              {transaction.recurrence === "monthly" ? "Monthly" : "Weekly"}
            </Text>
          </View>
        ) : null}
      </View>
      <View style={styles.right}>
        <Text style={[styles.amount, { color: amountColor }]}>
          {sign}
          {formatAmount(transaction.amount, currencySymbol)}
        </Text>
        {onDelete ? (
          <Pressable
            onPress={onDelete}
            hitSlop={8}
            style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
          >
            <Feather name="trash-2" size={16} color={colors.mutedForeground} />
          </Pressable>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 12,
  },
  middle: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 15,
    fontWeight: "600",
    fontFamily: "Inter_600SemiBold",
  },
  note: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  recurringRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  recurringText: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
  },
  right: {
    alignItems: "flex-end",
    gap: 8,
  },
  amount: {
    fontSize: 15,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
  },
});
