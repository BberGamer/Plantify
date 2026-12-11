import { componentStyles } from "../../../../src/theme/componentStyles";
import { useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { Button, Portal, Text } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { colors, radius, spacing, typography } from "../../../../src/theme";
import { useActiveTreatment } from "../../../../src/hooks/useTreatment";
import {
  TreatmentHeader,
  TreatmentProgress,
  TreatmentSafetyNotice,
  TreatmentStateView,
  TreatmentSummary,
  TreatmentTaskCard,
  TreatmentTaskEditDialog,
  TreatmentTimeline,
} from "../../../../src/components/treatments";

const date = (value) => new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(value));

export default function TreatmentListScreen() {
  const router = useRouter();
  const { treatmentId: routeTreatmentId } = useLocalSearchParams();
  const treatmentId =
    typeof routeTreatmentId === "string" ? routeTreatmentId : "";
  const treatment = useActiveTreatment(treatmentId);
  const [taskToEdit, setTaskToEdit] = useState(null);
  const data = treatment.data;

  async function completeTask(task, step) {
    treatment.clearMutationError();
    await treatment.completeTask(task._id, step);
  }

  async function saveTask(payload) {
    const saved = await treatment.editTask(taskToEdit._id, payload);
    if (saved) setTaskToEdit(null);
  }

  function beginEdit(task) {
    treatment.clearMutationError();
    setTaskToEdit(task);
  }

  const tasks = data?.task_progress || [];
  const active = data?.status === "in_progress";
  const currentTask = active && tasks.reduce((earliest, task) => {
    if (task.status !== "pending") return earliest;
    return !earliest || Date.parse(task.scheduled_date) < Date.parse(earliest.scheduled_date)
      ? task : earliest;
  }, null);
  const orderedTasks = currentTask ? [currentTask, ...tasks.filter((task) => task !== currentTask)] : tasks;
  const allTasksCompleted = tasks.length > 0 && tasks.every((task) => task.status === "completed");
  const currentStageOrder = allTasksCompleted ? Infinity : active ? data.current_stage_order : 0;

  return <SafeAreaView style={styles.screen} edges={["top", "left", "right"]}>
    <TreatmentHeader title="Phác đồ điều trị" onBack={() => router.back()} />
    {treatment.loading || treatment.error || !data ? (
      <TreatmentStateView loading={treatment.loading} error={treatment.error} empty={!treatment.loading && !treatment.error ? "Cây này chưa có đợt điều trị đang hoạt động." : ""} onRetry={treatment.retry} />
    ) : <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={treatment.refreshing} onRefresh={treatment.refresh} colors={[colors.primary]} />}
    >
      {!!treatment.successMessage && <View style={styles.success}><Text style={styles.successText} accessibilityRole="alert">{treatment.successMessage}</Text></View>}
      {!!treatment.mutationError && <Text style={styles.error} accessibilityRole="alert">{treatment.mutationError}</Text>}
      <TreatmentSummary
        plant={data.plant}
        disease={data.disease}
        status={data.status}
        style={styles.summary}
        imageStyle={styles.image}
      >
        <Text style={styles.dates}>{date(data.started_at)} – {date(data.estimated_end_at)}</Text>
      </TreatmentSummary>
      <TreatmentProgress currentDay={treatment.progress.currentDay} duration={treatment.progress.duration} completedTasks={treatment.progress.completedTasks} totalTasks={treatment.progress.totalTasks} />
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Công việc điều trị</Text>
        {orderedTasks.length ? orderedTasks.map((task) => (
          <TreatmentTaskCard
            key={task._id}
            task={task}
            current={task === currentTask}
            editable={active}
            busy={treatment.completingTaskId === task._id || treatment.editingTaskId === task._id}
            onComplete={completeTask}
            onEdit={beginEdit}
          />
        )) : <Text style={styles.empty}>Chưa có công việc điều trị.</Text>}
      </View>
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Các giai đoạn</Text>
        <TreatmentTimeline stages={data.stages} currentStageOrder={currentStageOrder} />
      </View>
      <TreatmentSafetyNotice>{data.protocol.safety_note}</TreatmentSafetyNotice>
      {!!data.protocol.reference_notice && (
        <Text style={styles.notice} accessibilityRole="alert">
          {data.protocol.reference_notice}
        </Text>
      )}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Lịch sử điều trị</Text>
        {data.history.map((item) => <View key={item._id} style={styles.history}>
          <Text style={styles.historyDate}>{date(item.occurred_at)}</Text>
          <Text style={styles.body}>{item.title}</Text>
        </View>)}
      </View>
      {data.status === "in_progress" && <Button style={componentStyles.buttonShape} mode="contained" icon="clipboard-check-outline" contentStyle={styles.completionButton} onPress={() => router.push({ pathname: "/customer/treatments/TreatmentList/complete", params: { treatmentId: data._id } })}>
        Đánh giá kết quả điều trị
      </Button>}
    </ScrollView>}
    <Portal>
      <TreatmentTaskEditDialog
        task={taskToEdit}
        busy={Boolean(treatment.editingTaskId)}
        serverError={treatment.mutationError}
        scheduleStart={data?.started_at}
        scheduleEnd={data?.estimated_end_at}
        onDismiss={() => !treatment.editingTaskId && setTaskToEdit(null)}
        onSave={saveTask}
      />
    </Portal>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background
  },
  scroll: {
    flex: 1
  },
  content: {
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
    padding: 20,
    paddingBottom: spacing.xxxl,
    gap: spacing.lg
  },
  success: {
    backgroundColor: colors.lightMint,
    borderRadius: radius.md,
    padding: spacing.md
  },
  successText: {
    ...typography.body,
    color: colors.primaryLight,
    textAlign: "center"
  },
  error: {
    ...typography.body,
    color: colors.statusError,
    textAlign: "center"
  },
  notice: {
    ...typography.body,
    color: colors.statusWarning,
    backgroundColor: colors.warmPeachBg,
    borderRadius: radius.md,
    padding: spacing.md
  },
  summary: {
    paddingBottom: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border
  },
  image: {
    width: 108,
    height: 108,
    borderRadius: radius.card
  },
  dates: {
    ...typography.caption,
    color: colors.textMuted
  },
  section: {
    gap: spacing.md
  },
  sectionTitle: {
    ...typography.section,
    color: colors.textPrimary
  },
  body: {
    ...typography.body,
    color: colors.textSecondary
  },
  empty: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: "center",
    padding: spacing.xl
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.card,
    padding: spacing.lg,
    gap: spacing.lg
  },
  history: {
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    paddingTop: spacing.md
  },
  historyDate: {
    ...typography.caption,
    color: colors.primaryLight,
    fontWeight: "700",
    marginBottom: spacing.xs
  },
  completionButton: {
    minHeight: 48
  }
});
