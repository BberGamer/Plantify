import { componentStyles } from "../../theme/componentStyles";
import { StyleSheet, View } from "react-native";
import { Button, Text } from "react-native-paper";
import { Ionicons } from "@expo/vector-icons";
import { colors, radius, spacing, typography } from "../../theme";

const META = {
  completed: ["checkmark-circle", colors.statusSuccess, "Đã hoàn thành"],
  pending: ["ellipse-outline", colors.primaryLight, "Cần thực hiện"],
  upcoming: ["time-outline", colors.textMuted, "Sắp tới"],
};
const STEP_LINE = /^Bước[ \t]+\d+:[ \t]*(\S.*)$/iu;

export default function TreatmentTaskCard({
  task,
  busy,
  editable,
  current,
  onComplete,
  onEdit,
}) {
  const [icon, color, label] = META[task.status] || META.upcoming;
  const lines = (task.instructions || "").split(/\r?\n/u).map((line) => line.trim()).filter(Boolean);
  const steps = lines.flatMap((line) => line.match(STEP_LINE)?.[1] ?? []);
  const stepCount = steps.length;
  const completedSteps = task.status === "completed" ? stepCount : (task.completed_step_count || 0);
  const nextStep = completedSteps + 1;
  let step = 0;
  return (
    <View style={[styles.card, current && styles.currentCard]}>
      <View style={styles.row}>
        <Ionicons name={icon} size={22} color={color} />
        <View style={styles.content}>
          <Text style={styles.title}>{task.title}</Text>
          <Text style={[styles.status, { color }]}>
            {current ? "Công việc hiện tại" : label} ·{" "}
            {new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }).format(
              new Date(task.scheduled_date),
            )}{" "}
            · {task.time || "08:00"}
          </Text>
          {lines.map((line, index) => {
            const match = line.match(STEP_LINE);
            if (!match) return <Text key={index} style={styles.body}>{line}</Text>;
            step += 1;
            const done = step <= completedSteps;
            const active = current && step === nextStep;
            return (
              <View key={index} style={[styles.step, active && styles.currentStep]}>
                <Text style={styles.stepLabel}>
                  Bước {step}{done ? " · Đã xong" : active ? " · Đang thực hiện" : ""}
                </Text>
                <Text style={styles.stepBody}>{match[1]}</Text>
              </View>
            );
          })}
          {!!task.dosage_note && (
            <Text style={styles.dosage}>Liều lượng: {task.dosage_note}</Text>
          )}
          {!!task.important_note && (
            <Text style={styles.important}>Lưu ý: {task.important_note}</Text>
          )}
        </View>
      </View>
      {editable && (
        <View style={styles.actions}>
          <Button style={componentStyles.buttonShape} contentStyle={componentStyles.button}
            mode="outlined"
            icon="pencil-outline"
            onPress={() => onEdit(task)}
            disabled={busy}
          >
            Chỉnh sửa
          </Button>
          {task.status === "pending" && (
            <Button style={componentStyles.buttonShape} contentStyle={componentStyles.button}
              mode={current ? "contained" : "outlined"}
              onPress={() => onComplete(task, stepCount ? {
                step: nextStep, instruction: steps[nextStep - 1],
              } : undefined)}
              loading={busy}
              disabled={busy}
            >
              {stepCount ? `Hoàn thành bước ${nextStep}` : "Đánh dấu đã hoàn thành"}
            </Button>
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
    padding: spacing.lg,
    gap: spacing.md
  },
  currentCard: {
    borderColor: colors.primaryLight,
    backgroundColor: colors.softMintBg,
  },
  step: {
    padding: spacing.sm,
    marginTop: spacing.xs,
    gap: spacing.xs,
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  currentStep: {
    backgroundColor: colors.lightMint,
    borderWidth: 1,
    borderColor: colors.primaryLight,
  },
  stepLabel: { ...typography.label, color: colors.primary },
  stepBody: { ...typography.body, color: colors.textPrimary },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md
  },
  content: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xs
  },
  title: {
    ...typography.label,
    color: colors.textPrimary
  },
  status: {
    ...typography.caption,
    fontWeight: "600"
  },
  body: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing.xs
  },
  dosage: {
    ...typography.label,
    color: colors.primaryLight,
    marginTop: spacing.xs
  },
  important: {
    ...typography.body,
    color: colors.statusError,
    marginTop: spacing.xs
  },
  actions: {
    gap: spacing.sm
  }
});
