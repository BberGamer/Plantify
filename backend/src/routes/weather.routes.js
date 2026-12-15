const router = require("express").Router();
const { authenticate } = require("../middlewares/auth.middleware");
const authorizeCustomer = require("../middlewares/garden.middleware");
const { success } = require("../utils/api-response");
const weather = require("../integrations/openweather.service");

router.get("/current", authenticate, authorizeCustomer, async (req, res, next) => {
  try {
    success(res, "Lấy thời tiết hiện tại thành công.", await weather.current(req.query.city));
  } catch (error) {
    next(error);
  }
});

module.exports = router;
