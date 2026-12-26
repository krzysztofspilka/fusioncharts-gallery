import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, useColorScheme, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { DARK, LIGHT } from "./look";
import { LAST_YEAR, SOLAR, YEARS } from "./solar";
import { SolarChart } from "./SolarChart";

export function App() {
  const look = useColorScheme() === "dark" ? DARK : LIGHT;
  const [year, setYear] = useState(LAST_YEAR);
  const total = Math.round(SOLAR.reduce((sum, { twh }) => sum + twh[YEARS.indexOf(year)], 0));

  /** A round button that moves one year, and rests at either end. */
  const step = (label: string, sign: string, to: number) => {
    const off = !YEARS.includes(to);
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={off} onPress={() => setYear(to)} style={[styles.step, { backgroundColor: look.accent, opacity: off ? 0.35 : 1 }]}>
        <Text style={styles.sign}>{sign}</Text>
      </Pressable>
    );
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={[styles.screen, { backgroundColor: look.background }]}>
        <StatusBar style="auto" />
        <ScrollView contentContainerStyle={styles.page}>
          <Text accessibilityRole="header" style={[styles.title, { color: look.text }]}>
            Solar electricity
          </Text>
          <View style={[styles.card, { backgroundColor: look.card, borderColor: look.border }]}>
            <View style={styles.row}>
              {step("The year before", "−", year - 1)}
              <View style={styles.middle}>
                <Text style={[styles.year, { color: look.text }]}>{year}</Text>
                <Text style={{ color: look.muted }}>{total.toLocaleString("en-US")} TWh</Text>
              </View>
              {step("The year after", "+", year + 1)}
            </View>
            <SolarChart year={year} look={look} />
          </View>
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  page: { width: "100%", maxWidth: 560, alignSelf: "center", padding: 16, gap: 16 },
  title: { fontSize: 24, fontWeight: "700" },
  card: { borderWidth: 1, borderRadius: 12, padding: 16, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  middle: { alignItems: "center" },
  year: { fontSize: 24, fontWeight: "600" },
  step: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  sign: { color: "#ffffff", fontSize: 22, fontWeight: "600" },
});
