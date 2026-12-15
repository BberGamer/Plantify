export const statusLabels = {
  pending: "Chờ xử lý",
  accepted: "Đã tiếp nhận",
  rejected: "Từ chối",
};
export const typeLabels = {
  diagnosis_feedback: "Chẩn đoán",
  proactive_feedback: "Đóng góp trước đây",
  finance_feedback: "Ví tiền, gói VIP",
};
export const feedbackTime = (value) =>
  new Date(value).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
