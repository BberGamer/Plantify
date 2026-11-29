const service = require("../services/feedback.service");
const validate = require("../validators/feedback.validator");
const { success } = require("../utils/api-response");
const AppError = require("../utils/app-error");
const archiver = require("archiver");
const { notifyChanged } = require("../services/notification.service");

const action = (handler) => async (req, res, next) => {
  try {
    await handler(req, res, next);
  } catch (error) {
    next(error);
  }
};

const requireVip = async (req, res, next) => {
  try {
    await service.assertVip(req.user.id);
    next();
  } catch (error) {
    next(error);
  }
};

const create = (finance = false) => action(async (req, res) => {
  const input = validate.create(req.body, req.get("Idempotency-Key"), finance);
  const result = await service.create(req.user.id, input, req.files);
  notifyChanged(`update:feedback:${finance ? "admin" : "manager"}`);
  notifyChanged(`update:feedback:customer:${req.user.id}`);
  return success(res, "Đã gửi đóng góp.", result, 201);
});

const list = (reviewer) =>
  action(async (req, res) =>
    success(
      res,
      "Đã tải danh sách đóng góp.",
      await service.list(
        validate.list(req.query, reviewer),
        reviewer ? null : req.user.id,
        reviewer,
      ),
    ),
  );

const detail = (reviewer) =>
  action(async (req, res) =>
    success(
      res,
      "Đã tải đóng góp.",
      await service.detail(req.params.id, reviewer ? null : req.user.id, reviewer),
    ),
  );

const review = (reviewer) => action(async (req, res) => {
  const result = await service.review(req.params.id, req.user.id, validate.review(req.body), reviewer);
  notifyChanged(`update:feedback:${reviewer}`);
  return success(res, "Đã lưu kết quả xử lý.", result);
});

function sendPrivateImage(res, next, data, missingImage) {
  res.set({
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  });
  if (Buffer.isBuffer(data)) return res.type("image/jpeg").send(data);
  res.sendFile(data, (error) => {
    if (error) next(error.code === "ENOENT" ? missingImage : error);
  });
}

const image = (reviewer) =>
  action(async (req, res, next) => {
    const data = await service.image(
      req.params.id,
      req.params.index,
      reviewer ? null : req.user.id,
      reviewer,
    );
    return sendPrivateImage(
      res,
      next,
      data,
      new AppError(
        "FEEDBACK_IMAGE_NOT_FOUND",
        404,
        "Ảnh đóng góp không còn khả dụng.",
      ),
    );
  });

const managerHistoryImage = action(async (req, res, next) => {
  const data = await service.managerHistoryImage(req.params.id);
  return sendPrivateImage(
    res,
    next,
    data,
    new AppError(
      "DIAGNOSIS_IMAGE_NOT_FOUND",
      404,
      "Ảnh của kết quả đã liên kết không còn khả dụng.",
    ),
  );
});

const exportImages = action(async (req, res) => {
  const data = await service.exportImages(validate.list(req.query, true));
  res.set({ "Content-Type": "application/zip", "Content-Disposition": 'attachment; filename="feedback-plantify.zip"', "Cache-Control": "private, no-store" });
  const archive = new archiver.ZipArchive({ zlib: { level: 5 } });
  archive.on("error", () => res.destroy());
  res.on("close", () => { if (!res.writableFinished) archive.abort(); });
  archive.pipe(res);
  for (const image of data.images) {
    archive.append(image.buffer, { name: `tat-ca-anh/${image.id}_anh-${image.index}.jpg` });
    archive.append(image.buffer, { name: `theo-ngay/${image.day}/${image.id}/anh-${image.index}.jpg` });
  }
  archive.append(data.csv, { name: "danh-sach.csv" });
  if (data.errors.length) archive.append(data.errors.join("\n"), { name: "loi-tai-anh.txt" });
  await archive.finalize();
});

module.exports = {
  requireVip,
  create,
  list,
  detail,
  review,
  image,
  managerHistoryImage,
  exportImages,
};
