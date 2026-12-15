const router = require("express").Router();
const { authenticate } = require("../middlewares/auth.middleware");
const authorizeActiveCustomer = require("../middlewares/garden.middleware");
const upload = require("../middlewares/feedback-upload.middleware");
const User = require("../models/user.model");
const AppError = require("../utils/app-error");
const controller = require("../controllers/feedback.controller");

const authorizeReviewer = (role) => async (req, res, next) => {
  try {
    if (typeof req.user?.id !== "string" || !/^[a-f\d]{24}$/i.test(req.user.id))
      throw new AppError("SESSION_INVALID", 401, "Phiên đăng nhập không hợp lệ.");
    if (!await User.exists({ _id: req.user.id, role, status: true }))
      throw new AppError("FORBIDDEN", 403, "Bạn không có quyền xử lý đóng góp này.");
    next();
  } catch (error) { next(error); }
};

router.use(authenticate);
router.use("/manager", authorizeReviewer("manager"));
router.get("/manager/export-images", controller.exportImages);
router.get("/manager/:id/history-image", controller.managerHistoryImage);
router.use("/admin", authorizeReviewer("admin"));
for (const role of ["manager", "admin"]) {
  router.get(`/${role}`, controller.list(role));
  router.get(`/${role}/:id`, controller.detail(role));
  router.get(`/${role}/:id/images/:index`, controller.image(role));
  router.patch(`/${role}/:id/review`, controller.review(role));
}

router.get("/", authorizeActiveCustomer, controller.list());
router.get("/:id/images/:index", authorizeActiveCustomer, controller.image());
router.get("/:id", authorizeActiveCustomer, controller.detail());
router.post("/", authorizeActiveCustomer, controller.requireVip, upload, controller.create());
router.post("/finance", authorizeActiveCustomer, upload, controller.create(true));

module.exports = router;
