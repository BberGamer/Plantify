const service = require("../services/finance.service");
const { success } = require("../utils/api-response");
const action = (work) => async (req, res, next) => {
  try {
    res.set("Cache-Control", "no-store");
    success(res, "Thành công.", await work(req));
  } catch (error) {
    next(error);
  }
};
const { notifyChanged } = require("../services/notification.service");
const financeChange = (work) => action(async (req) => {
  const result = await work(req);
  notifyChanged("update:finance:admin");
  if (result?.user_id) notifyChanged(`update:finance:customer:${result.user_id}`);
  return result;
});

module.exports = {
  summary: action((r) => service.summary(r.user.id)),
  topup: financeChange((r) => service.createTopup(r.user.id, r.body)),
  purchase: financeChange((r) => service.purchase(r.user.id, r.body)),
  orders: action((r) => service.list("orders", r.user.id, r.query)),
  transactions: action((r) => service.list("transactions", r.user.id, r.query)),
  order: action((r) => service.orderDetail(r.user.id, r.params.id)),
  adminPlans: action(() => service.listPlans()),
  updatePlan: financeChange(async (r) => {
    const result = await service.updatePlan(r.params.code, r.body);
    notifyChanged("update:finance:catalog");
    return result;
  }),
  adminOrders: action((r) => service.list("orders", null, r.query)),
  adminTransactions: action((r) => service.list("transactions", null, r.query)),
  adminEvents: action((r) => service.list("events", null, r.query)),
  review: financeChange((r) => service.review(r.user.id, r.params.id, r.body)),
  adjust: financeChange((r) => service.adjust(r.user.id, r.body)),
  webhook: action((r) =>
    service.webhook(
      require("../integrations/sepay.service").verify(r.body, r.headers),
    ),
  ),
};
