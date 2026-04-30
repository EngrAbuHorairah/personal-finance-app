import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { useColors } from "@/hooks/useColors";

interface Props {
  onPress: (key: string) => void;
  onBackspace: () => void;
  showOperators?: boolean;
}

export function Numpad({ onPress, onBackspace, showOperators = false }: Props) {
  const colors = useColors();

  const handlePress = (key: string, isAction = false) => {
    if (Platform.OS !== "web") {
      Haptics.selectionAsync().catch(() => {});
    }
    if (key === "back") {
      onBackspace();
    } else {
      onPress(key);
    }
    void isAction;
  };

  const Key = ({
    label,
    value,
    accent,
    icon,
  }: {
    label?: string;
    value: string;
    accent?: boolean;
    icon?: keyof typeof Feather.glyphMap;
  }) => (
    <Pressable
      onPress={() => handlePress(value)}
      style={({ pressed }) => [
        styles.key,
        {
          backgroundColor: accent ? colors.primary + "1a" : colors.card,
          borderRadius: colors.radius,
          opacity: pressed ? 0.7 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
      ]}
    >
      {icon ? (
        <Feather
          name={icon}
          size={20}
          color={accent ? colors.primary : colors.foreground}
        />
      ) : (
        <Text
          style={[
            styles.keyLabel,
            {
              color: accent ? colors.primary : colors.foreground,
              fontWeight: accent ? "700" : "500",
              fontFamily: accent ? "Inter_700Bold" : "Inter_500Medium",
            },
          ]}
        >
          {label ?? value}
        </Text>
      )}
    </Pressable>
  );

  if (showOperators) {
    return (
      <View style={styles.grid}>
        <View style={styles.row}>
          <Key label="C" value="C" accent />
          <Key value="(" />
          <Key value=")" />
          <Key label="÷" value="/" accent />
        </View>
        <View style={styles.row}>
          <Key value="7" />
          <Key value="8" />
          <Key value="9" />
          <Key label="×" value="*" accent />
        </View>
        <View style={styles.row}>
          <Key value="4" />
          <Key value="5" />
          <Key value="6" />
          <Key label="−" value="-" accent />
        </View>
        <View style={styles.row}>
          <Key value="1" />
          <Key value="2" />
          <Key value="3" />
          <Key label="+" value="+" accent />
        </View>
        <View style={styles.row}>
          <Key value="0" />
          <Key value="." />
          <Key value="back" icon="delete" />
          <Key label="=" value="=" accent />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.grid}>
      <View style={styles.row}>
        <Key value="1" />
        <Key value="2" />
        <Key value="3" />
      </View>
      <View style={styles.row}>
        <Key value="4" />
        <Key value="5" />
        <Key value="6" />
      </View>
      <View style={styles.row}>
        <Key value="7" />
        <Key value="8" />
        <Key value="9" />
      </View>
      <View style={styles.row}>
        <Key value="." />
        <Key value="0" />
        <Key value="back" icon="delete" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    gap: 8,
  },
  row: {
    flexDirection: "row",
    gap: 8,
  },
  key: {
    flex: 1,
    aspectRatio: 1.6,
    alignItems: "center",
    justifyContent: "center",
  },
  keyLabel: {
    fontSize: 22,
  },
});
