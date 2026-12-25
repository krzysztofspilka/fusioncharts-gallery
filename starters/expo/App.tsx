import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, useColorScheme, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import SolarChart from "./SolarChart";
import { LAST_YEAR, SOLAR, solarIn, YEARS } from "./solar";

/** The same colors as tokens.css, for the native half of the screen. */
const LIGHT = { background: "#f7f8fb", text: "#14161d", muted: "#5a6175", card: "#ffffff", border: "#e6e9f0", accent: "#6d4bff" };
const DARK = { background: "#0b0c10", text: "#e8ebf2", muted: "#9098aa", card: "#14161d", border: "#262a36", accent: "#6d4bff" };

export function App() {
  const dark = useColorScheme() === "dark";
  const look = dark ? DARK : LIGHT;
  const [country, setCountry] = useState("Spain");
  const [year, setYear] = useState(LAST_YEAR);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={[styles.screen, { backgroundColor: look.background }]}>
        <StatusBar style="auto" />
        <ScrollView contentContainerStyle={styles.page}>
          <Text accessibilityRole="header" style={[styles.title, { color: look.text }]}>
            Solar electricity
          </Text>
          <View style={styles.countries}>
            {SOLAR.slice(0, 6).map(({ name }) => (
              <Pressable
                key={name}
                accessibilityRole="button"
                aria-selected={name === country}
                onPress={() => setCountry(name)}
                style={[styles.chip, { borderColor: name === country ? look.accent : look.border, backgroundColor: name === country ? look.accent : look.card }]}
              >
                <Text style={{ color: name === country ? "#ffffff" : look.text }}>{name}</Text>
              </Pressable>
            ))}
          </View>
          <View style={[styles.card, { backgroundColor: look.card, borderColor: look.border }]}>
            <Text style={{ color: look.muted }}>
              {country} in {year}
            </Text>
            <Text style={[styles.number, { color: look.text }]}>{solarIn(country).twh[YEARS.indexOf(year)]} TWh</Text>
            <SolarChart country={country} dark={dark} onYear={async (tapped) => setYear(tapped)} dom={{ scrollEnabled: false, style: { height: 360 } }} />
          </View>
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  page: { width: "100%", maxWidth: 896, alignSelf: "center", padding: 16, gap: 16 },
  title: { fontSize: 28, fontWeight: "700" },
  countries: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  card: { borderWidth: 1, borderRadius: 12, padding: 16, overflow: "hidden" },
  number: { fontSize: 24, fontWeight: "600", marginBottom: 8 },
});
