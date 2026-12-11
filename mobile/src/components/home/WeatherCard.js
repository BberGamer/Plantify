import { View, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Button, Text, TextInput } from "react-native-paper";
import { colors, radius, spacing, typography } from "../../theme";

export default function WeatherCard({ city, setCity, data, loading, error, search }) {
  const icon = ["Rain", "Drizzle", "Thunderstorm"].includes(data?.condition)
    ? "rainy-outline" : data?.condition === "Clear" ? "sunny-outline" : "partly-sunny-outline";
  return <View style={styles.card}>
    <Ionicons name={icon} size={26} color={colors.primary} />
    <View style={styles.copy}>
      <Text style={styles.title}>Thời tiết hiện tại</Text>
      {!!data && <>
        <Text style={styles.temperature}>{Math.round(data.temperature_c)}°C · {data.location}</Text>
        <Text style={styles.body}>{data.description} · Độ ẩm {data.humidity_pct}%</Text>
      </>}
      {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
      <TextInput
        mode="outlined"
        label="Tỉnh hoặc thành phố"
        placeholder="Ví dụ: Hà Nội"
        value={city}
        onChangeText={setCity}
        maxLength={100}
        editable={!loading}
        returnKeyType="search"
        onSubmitEditing={search}
      />
      <Button mode="outlined" onPress={search} loading={loading} disabled={loading || !city.trim()}>
        Xem thời tiết
      </Button>
    </View>
  </View>;
}
const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    padding: spacing.lg,
    marginTop: spacing.xxl,
    backgroundColor: colors.lightMint,
    borderRadius: radius.card
  },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xs
  },
  title: {
    ...typography.label,
    color: colors.textPrimary
  },
  body: {
    ...typography.body,
    color: colors.textSecondary
  },
  temperature: { ...typography.section, color: colors.primary },
  error: { ...typography.body, color: colors.statusError },
});
