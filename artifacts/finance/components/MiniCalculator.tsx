import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Animated,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useColors } from "@/hooks/useColors";
import { evaluateExpression } from "@/lib/calculations";

interface Props {
  visible: boolean;
  onClose: () => void;
}

export function MiniCalculator({ visible, onClose }: Props) {
  const colors = useColors();
  const [expr, setExpr] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const pan = React.useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;

  const panResponder = React.useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 4 || Math.abs(g.dy) > 4,
      onPanResponderGrant: () => {
        pan.extractOffset();
      },
      onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], {
        useNativeDriver: false,
      }),
      onPanResponderRelease: () => {
        pan.flattenOffset();
      },
    }),
  ).current;

  if (!visible) return null;

  const tap = (k: string) => {
    if (Platform.OS !== "web") Haptics.selectionAsync().catch(() => {});
    if (k === "C") {
      setExpr("");
      setResult(null);
      return;
    }
    if (k === "=") {
      try {
        const r = evaluateExpression(expr);
        setResult(String(r));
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
  }: {
    label?: string;
    val: string;
    accent?: boolean;
    icon?: keyof typeof Feather.glyphMap;
  }) => (
    <Pressable
      onPress={() => tap(val)}
      style={({ pressed }) => [
        styles.btn,
        {
          backgroundColor: accent ? colors.primary : colors.muted,
          opacity: pressed ? 0.7 : 1,
          borderRadius: 10,
        },
      ]}
    >
      {icon ? (
        <Feather
          name={icon}
          size={14}
          color={accent ? colors.primaryForeground : colors.foreground}
        />
      ) : (
        <Text
          style={[
            styles.btnText,
            {
              color: accent ? colors.primaryForeground : colors.foreground,
            },
          ]}
        >
          {label ?? val}
        </Text>
      )}
    </Pressable>
  );

  return (
    <Animated.View
      {...panResponder.panHandlers}
      style={[
        styles.container,
        {
          backgroundColor: colors.cardElevated,
          borderColor: colors.border,
          borderRadius: colors.radius,
          transform: pan.getTranslateTransform(),
        },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.handleRow}>
          <View style={[styles.handle, { backgroundColor: colors.border }]} />
        </View>
        <Pressable onPress={onClose} hitSlop={8}>
          <Feather name="x" size={16} color={colors.mutedForeground} />
        </Pressable>
      </View>
      <View
        style={[
          styles.display,
          {
            backgroundColor: colors.background,
            borderRadius: 10,
          },
        ]}
      >
        <Text
          numberOfLines={1}
          style={[styles.exprText, { color: colors.mutedForeground }]}
        >
          {expr || "0"}
        </Text>
        {result !== null ? (
          <Text style={[styles.resultText, { color: colors.foreground }]}>
            = {result}
          </Text>
        ) : null}
      </View>
      <View style={styles.grid}>
        <View style={styles.row}>
          <Btn label="C" val="C" />
          <Btn label="(" val="(" />
          <Btn label=")" val=")" />
          <Btn label="÷" val="/" accent />
        </View>
        <View style={styles.row}>
          <Btn val="7" />
          <Btn val="8" />
          <Btn val="9" />
          <Btn label="×" val="*" accent />
        </View>
        <View style={styles.row}>
          <Btn val="4" />
          <Btn val="5" />
          <Btn val="6" />
          <Btn label="−" val="-" accent />
        </View>
        <View style={styles.row}>
          <Btn val="1" />
          <Btn val="2" />
          <Btn val="3" />
          <Btn label="+" val="+" accent />
        </View>
        <View style={styles.row}>
          <Btn val="0" />
          <Btn val="." />
          <Btn val="back" icon="delete" />
          <Btn label="=" val="=" accent />
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    bottom: 96,
    right: 16,
    width: 240,
    padding: 12,
    borderWidth: 1,
    gap: 10,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
    zIndex: 100,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  handleRow: {
    flex: 1,
    alignItems: "center",
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  display: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    minHeight: 56,
    justifyContent: "center",
    gap: 2,
  },
  exprText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    textAlign: "right",
  },
  resultText: {
    fontSize: 22,
    fontWeight: "700",
    fontFamily: "Inter_700Bold",
    textAlign: "right",
  },
  grid: {
    gap: 6,
  },
  row: {
    flexDirection: "row",
    gap: 6,
  },
  btn: {
    flex: 1,
    aspectRatio: 1.4,
    alignItems: "center",
    justifyContent: "center",
  },
  btnText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
  },
});
