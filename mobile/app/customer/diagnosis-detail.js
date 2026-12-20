import ScreenHeader from "../../src/components/common/ScreenHeader";
import { ScrollView, StyleSheet, View } from "react-native";
import { ActivityIndicator, Button, Chip, Text } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import useDiagnosisHistoryDetail from "../../src/hooks/useDiagnosisHistoryDetail";
import DiagnosisHistoryPhoto from "../../src/components/diagnosis/DiagnosisHistoryPhoto";
import ListError from "../../src/components/common/ListError";
import ActionNoticeDialog from "../../src/components/common/ActionNoticeDialog";
import useActionNotice from "../../src/hooks/useActionNotice";
import useAddScannedPlant from "../../src/hooks/useAddScannedPlant";
import { useFinanceSummary } from "../../src/hooks/useFinance";
import { colors, radius, spacing } from "../../src/theme";
import { componentStyles } from "../../src/theme/componentStyles";
import {
  formatPrediction, historyTopPrediction, needsHigherConfidence, selectionLabel,
  planConfidenceNotice,
} from "../../src/components/diagnosis/diagnosisPresentation";

export default function DiagnosisDetailScreen() {
  const params = useLocalSearchParams(),
    router = useRouter();
  const id = typeof params.diagnosisId === "string" ? params.diagnosisId : "";
  const detail = useDiagnosisHistoryDetail(id);
  const finance = useFinanceSummary(detail.enabled);
  const vip = Boolean(finance?.isproaccount && Date.parse(finance.vip_expires_at) > Date.now());
  const notice = useActionNotice();
  const addPlant = useAddScannedPlant({ vip, showLimit: notice.showLimit, contextKey: id });
  if (!detail.enabled) return null;
  const record = detail.data;
  const isPlant = record?.result_kind === "plant";
  const predictions = record?.predictions?.length ? record.predictions : record ? [{
    ...historyTopPrediction(record),
    rank: 1,
    plant_id: record.plant_id,
    disease_id: record.disease_id,
    treatment_available: Boolean(record.disease_id),
  }] : [];

  function openPlan(prediction) {
    if (!vip) return notice.showLimit({ code: "VIP_REQUIRED" });
    const params = { diagnosisId: id, rank: String(prediction.rank), plantId: prediction.plant_id };
    if (prediction.disease_id) {
      router.push({ pathname: "/customer/treatments/preview", params: { ...params, diseaseId: prediction.disease_id } });
    } else {
      router.push({ pathname: "/customer/care-generate", params });
    }
  }
  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader
        title={isPlant ? "Chi tiết nhận diện cây" : "Chi tiết chẩn đoán bệnh"}
        onBack={() =>
          router.canGoBack()
            ? router.back()
            : router.replace("/customer/diagnosis-history")
        }
      />
      <ActionNoticeDialog {...notice.dialogProps} />
      {detail.loading ? (
        <View style={styles.center}>
          <ActivityIndicator />
          <Text>Đang tải chẩn đoán...</Text>
        </View>
      ) : detail.error ? (
        <View style={styles.center}>
          <ListError message={detail.error} onRetry={detail.retry} />
        </View>
      ) : (
        record && (
          <ScrollView contentContainerStyle={styles.content}>
            <Chip
              icon={isPlant ? "leaf-outline" : "stethoscope"}
              style={styles.kind}
            >
              {isPlant ? "Nhận diện cây" : "Chẩn đoán bệnh"}
            </Chip>
            <DiagnosisHistoryPhoto
              diagnosisId={record._id}
              hasImage={record.has_image}
              large
            />
            <Text style={styles.secondary}>
              {record.created_at
                ? new Date(record.created_at).toLocaleString("vi-VN")
                : "Chưa có thời gian"}
            </Text>
            <Text variant="titleLarge" accessibilityRole="header">
              Gợi ý AI tại thời điểm quét
            </Text>
            {predictions.map((prediction) => (
              <View key={prediction.rank} style={styles.prediction}>
                <Text variant="titleMedium">Hạng {prediction.rank} · {formatPrediction(prediction)}</Text>
                {(record.selections ?? []).filter(({ rank }) => rank === prediction.rank)
                  .map((selection) => (
                    <Text key={selection.kind} style={styles.selection}>{selectionLabel(selection.kind)}</Text>
                  ))}
                {prediction.plant_id && (
                  <Button style={componentStyles.buttonShape} mode="outlined" icon="plus"
                    disabled={addPlant.adding} onPress={() => addPlant.add(prediction.plant_id)}>
                    Thêm vào vườn
                  </Button>
                )}
                {needsHigherConfidence(prediction) ? (
                  <Text style={styles.secondary}>{planConfidenceNotice(prediction)}</Text>
                ) : prediction.plant_id && (!prediction.disease_id || prediction.treatment_available) && (
                  <Button style={componentStyles.buttonShape} mode="outlined"
                    icon={vip ? "calendar-plus" : "lock-outline"} disabled={addPlant.adding}
                    onPress={() => openPlan(prediction)}>
                    {prediction.disease_id ? "Tạo phác đồ điều trị" : "Tạo lịch chăm sóc"}
                  </Button>
                )}
              </View>
            ))}
            {!!addPlant.error && <Text accessibilityRole="alert">{addPlant.error}</Text>}
            {vip && (
              <Button style={componentStyles.buttonShape} mode="outlined" icon="message-text-outline"
                onPress={() => router.push({ pathname: "/customer/feedback/new", params: { diagnosisId: id } })}>
                Đóng góp ý kiến
              </Button>
            )}
          </ScrollView>
        )
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
    padding: 20,
    gap: spacing.lg,
  },
  kind: {
    alignSelf: "flex-start",
    backgroundColor: colors.lightMint,
  },
  secondary: {
    color: colors.textSecondary,
  },
  prediction: {
    backgroundColor: colors.white,
    borderRadius: radius.card,
    padding: spacing.md,
    gap: spacing.xs,
  },
  selection: { color: colors.primary, fontWeight: "600" },
  center: {
    flex: 1,
    padding: spacing.xl,
    gap: spacing.md,
    alignItems: "center",
    justifyContent: "center",
  },
});
