import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import React, { useEffect } from "react";
import { View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AppLockGate } from "@/components/AppLockGate";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { DataProvider, useData } from "@/contexts/DataContext";
import { SecurityProvider } from "@/contexts/SecurityContext";
import { SettingsProvider, useSettings } from "@/contexts/SettingsContext";
import { useColors } from "@/hooks/useColors";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function RecurringRunner() {
  const { isReady, processRecurring } = useData();
  useEffect(() => {
    if (isReady) {
      processRecurring();
    }
  }, [isReady, processRecurring]);
  return null;
}

function ThemedRoot() {
  const colors = useColors();
  const { effectiveMode } = useSettings();
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style={effectiveMode === "light" ? "dark" : "light"} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
          headerTitleStyle: {
            fontFamily: "Inter_600SemiBold",
            fontWeight: "600",
          },
          contentStyle: { backgroundColor: colors.background },
          headerBackTitle: "Back",
          headerShadowVisible: false,
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="transactions"
          options={{ title: "Transactions" }}
        />
        <Stack.Screen
          name="loan/[id]"
          options={{ title: "Loan", headerBackTitle: "Loans" }}
        />
        <Stack.Screen name="loan/new" options={{ title: "New loan" }} />
        <Stack.Screen name="budgets" options={{ title: "Budgets" }} />
        <Stack.Screen name="insights" options={{ title: "Insights" }} />
        <Stack.Screen name="salary" options={{ title: "Salary Profile" }} />
        <Stack.Screen name="bills" options={{ title: "Bills & Subscriptions" }} />
      </Stack>
      <AppLockGate />
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <GestureHandlerRootView style={{ flex: 1 }}>
            <KeyboardProvider>
              <SettingsProvider>
                <DataProvider>
                  <SecurityProvider>
                    <RecurringRunner />
                    <ThemedRoot />
                  </SecurityProvider>
                </DataProvider>
              </SettingsProvider>
            </KeyboardProvider>
          </GestureHandlerRootView>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
