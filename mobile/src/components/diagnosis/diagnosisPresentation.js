const percent = new Intl.NumberFormat("vi-VN", {
  style: "percent",
  maximumFractionDigits: 2,
});

const minTreatmentConfidence = 0.6;
export const treatmentConfidenceNotice =
  "Cần độ tin cậy từ 60% để tạo phác đồ và lịch điều trị. Hãy chụp lại lá bệnh rõ hơn.";

export const needsHigherConfidence = (candidate) =>
  Boolean(candidate?.disease_id) &&
  (!Number.isFinite(candidate.confidence) || candidate.confidence < minTreatmentConfidence ||
    candidate.confidence > 1);

export const formatConfidence = (value) => {
  if (!Number.isFinite(value)) return "";
  const label = percent.format(value);
  // Tránh hiển thị 60% cho điểm ngay dưới ngưỡng sau khi làm tròn.
  return value < minTreatmentConfidence && label === percent.format(minTreatmentConfidence)
    ? `<${label}`
    : label;
};

export const formatPrediction = (prediction) => [
  prediction.title,
  formatConfidence(prediction.confidence),
].filter(Boolean).join(" · ");

export const selectionLabel = (kind) =>
  kind === "treatment" ? "Đã chọn để điều trị" : "Đã chọn để chăm sóc";

export const historyTopPrediction = (record) => {
  if (record.top_prediction) return record.top_prediction;
  const plant = record.plant_name || "Thông tin cây không còn khả dụng";
  const disease = record.is_healthy
    ? "Chưa phát hiện bệnh"
    : record.disease_name || "Thông tin bệnh không còn khả dụng";
  return {
    title: record.result_kind === "plant" ? plant : `${plant} · ${disease}`,
    confidence: record.confidence,
  };
};
