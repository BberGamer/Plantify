import { Linking, StyleSheet } from "react-native";
import { Text } from "react-native-paper";
import { colors, typography } from "../../theme";

export default function TreatmentInstructionLine({ line }) {
  const source = line.match(/^Nguồn thuốc: (https:\/\/www\.syngenta\.com\.vn\/[^\s]+)$/u)?.[1];
  if (source) {
    return (
      <Text accessibilityRole="link" style={styles.link} onPress={() => Linking.openURL(source).catch(() => {})}>
        Xem hướng dẫn trên trang sản phẩm
      </Text>
    );
  }
  const label = line.match(/^(Dụng cụ|Thuốc tham khảo):/u)?.[0];
  return (
    <Text style={styles.body}>
      {label ? <><Text style={styles.label}>{label}</Text>{line.slice(label.length)}</> : line}
    </Text>
  );
}

const styles = StyleSheet.create({
  body: { ...typography.body, color: colors.textSecondary },
  label: { ...typography.label, color: colors.textPrimary },
  link: { ...typography.body, color: colors.primary, textDecorationLine: "underline" },
});
