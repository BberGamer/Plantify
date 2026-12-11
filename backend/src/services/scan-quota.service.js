const { createHash } = require("node:crypto");
const User = require("../models/user.model");
const DiseaseDiagnosis = require("../models/diseaseDiagnosis.model");
const AppError = require("../utils/app-error");
const withTransactionResult = require("../utils/transaction-result");
const { FREE_SCAN_LIMIT, isVip, scanQuota } = require("../utils/vip");
const validate = require("../validators/common");

const fields = "isproaccount vip_expires_at +free_scan_used";
const customer = (userId) => ({ _id: userId, role: "customer", status: true });
const exhausted = () => new AppError(
  "FREE_SCAN_LIMIT_REACHED", 403,
  "Bạn đã dùng hết 5 lượt miễn phí. Hãy xem gói VIP để tiếp tục quét.",
);
const missingKey = () => validate.invalid("Idempotency-Key", "Lượt quét miễn phí cần mã yêu cầu.");

async function readCustomer(userId, session) {
  const user = await User.findOne(customer(userId)).select(fields).session(session || null).lean();
  if (!user) throw new AppError("FORBIDDEN", 403, "Tài khoản khách hàng không khả dụng.");
  return user;
}

async function replayScan(model, userId, request, quota, session) {
  if (!request) return null;
  const saved = await model.findOne({ user_id: userId, scan_request_key: request.key })
    .select("_id +scan_request_hash").session(session || null).lean();
  if (!saved) return null;
  if (saved.scan_request_hash !== request.hash)
    throw new AppError("IDEMPOTENCY_CONFLICT", 409, "Mã yêu cầu đã được dùng cho lần quét khác.");
  return {
    replayed: true,
    history_id: String(saved._id),
    message: "Kết quả lần quét đã được lưu trong lịch sử.",
    ...quota,
  };
}

async function beginScan(model, userId, photo, options) {
  const key = options.scanRequest.key;
  let request;
  if (key !== undefined) {
    if (typeof key !== "string" || !/^[A-Za-z0-9_-]{16,128}$/.test(key))
      validate.invalid("Idempotency-Key", "Mã yêu cầu quét không hợp lệ.");
    const context = JSON.stringify([Boolean(options.identification), options.userPlantId || null]);
    const hash = createHash("sha256").update(context).update(photo.buffer).digest("hex");
    request = { key, hash };
    await model.init();
  }
  const user = await readCustomer(userId);
  const quota = scanQuota(user);
  const replay = await replayScan(model, userId, request, quota);
  if (!replay && !isVip(user)) {
    if (quota.free_scan_remaining === 0) throw exhausted();
    if (!request) missingKey();
  }
  return { request, quota, replay };
}

async function saveScan(model, row, request, checkCancellation) {
  const userId = row.user_id;
  try {
    return await withTransactionResult(async (session) => {
      checkCancellation();
      let user = await readCustomer(userId, session);
      const replay = await replayScan(model, userId, request, scanQuota(user), session);
      if (replay) return { replay };
      if (!isVip(user)) {
        if (!request) missingKey();
        user = await User.findOneAndUpdate({
          ...customer(userId),
          $or: [{ free_scan_used: { $lt: FREE_SCAN_LIMIT } }, { free_scan_used: { $exists: false } }],
        }, { $inc: { free_scan_used: 1 } }, { new: true, session }).select(fields).lean();
        if (!user) throw exhausted();
      }
      const [saved] = await model.create([{
        ...row,
        ...(request ? { scan_request_key: request.key, scan_request_hash: request.hash } : {}),
      }], { session });
      checkCancellation();
      return { saved, quota: scanQuota(user) };
    });
  } catch (error) {
    if (error.code !== 11000 || !request || !error.keyPattern?.scan_request_key) throw error;
    const user = await readCustomer(userId);
    const replay = await replayScan(model, userId, request, scanQuota(user));
    if (!replay) throw error;
    return { replay };
  }
}

module.exports = { beginScan, saveScan };
