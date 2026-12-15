import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius, spacing, typography } from "../../theme";
import TreatmentInstructionLine from "./TreatmentInstructionLine";

export default function TreatmentStageCard({
  stage,
  initiallyExpanded = false,
}) {
  const [expanded, setExpanded] = useState(initiallyExpanded);
  return (
    <View style={styles.card}>
      <Pressable
        style={styles.header}
        onPress={() => setExpanded((value) => !value)}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`Giai đoạn ${stage.order}: ${stage.title}`}
      >
        <View style={styles.number}>
          <Text style={styles.numberText}>{stage.order}</Text>
        </View>
        <View style={styles.heading}>
          <Text style={styles.title}>{stage.title}</Text>
          <Text style={styles.days}>
            Ngày {stage.start_day} · {stage.time || "08:00"}
          </Text>
        </View>
        <Ionicons
          name={expanded ? "chevron-up" : "chevron-down"}
          size={20}
          color={colors.textSecondary}
        />
      </Pressable>
      {expanded && (
        <View style={styles.content}>
          <View style={styles.instructions}>
            {stage.instructions.flatMap((instruction) => instruction.split(/\r?\n/u))
              .map((line) => line.trim()).filter(Boolean).map((line, index) => (
                <TreatmentInstructionLine key={index} line={line} />
              ))}
          </View>
          {!!stage.dosage_note && (
            <Text style={styles.dosage}>
              Hóa chất / liều lượng: {stage.dosage_note}
            </Text>
          )}
          {!!stage.important_note && (
            <Text style={styles.note}>Lưu ý: {stage.important_note}</Text>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    overflow: "hidden"
  },
  header: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.lg,
    gap: spacing.md
  },
  number: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.lightMint
  },
  numberText: {
    ...typography.label,
    color: colors.primary
  },
  heading: {
    flex: 1,
    minWidth: 0
  },
  title: {
    ...typography.label,
    color: colors.textPrimary
  },
  days: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2
  },
  content: {
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    padding: spacing.lg,
    gap: spacing.md
  },
  instructions: { gap: spacing.xs },
  note: {
    ...typography.caption,
    color: colors.statusWarning,
    backgroundColor: colors.warmPeachBg,
    borderRadius: radius.sm,
    padding: spacing.md
  },
  dosage: {
    ...typography.label,
    color: colors.primaryLight,
    backgroundColor: colors.lightMint,
    borderRadius: radius.sm,
    padding: spacing.md
  }
});
