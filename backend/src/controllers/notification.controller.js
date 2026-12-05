const service = require("../services/notification.service");
const devices = require("../services/notificationDevice.service");
const { success } = require("../utils/api-response");

const handle = (action) => async (req, res, next) => {
  try {
    return success(res, "Thao tác thông báo thành công.", await action(req));
  } catch (error) {
    next(error);
  }
};

const User = require("../models/user.model");

function events(req, res, key = req.user.id, extraKey) {
  res.set({
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    "X-Accel-Buffering": "no",
  });
  const write = (frame) => {
    if (!res.write(frame)) res.end();
  };
  const changed = () => write("data: changed\n\n");
  const unsubscribe = service.subscribe(key, changed);
  const unsubscribeExtra = extraKey ? service.subscribe(extraKey, changed) : null;
  const heartbeat = setInterval(() => write(": heartbeat\n\n"), 15000);
  const expiration = setTimeout(
    () => res.end(),
    Math.max(0, req.user.exp * 1000 - Date.now()),
  );
  res.once("close", () => {
    unsubscribe();
    unsubscribeExtra?.();
    clearInterval(heartbeat);
    clearTimeout(expiration);
  });
  res.flushHeaders();
  changed();
}

module.exports = {
  list: handle((req) => service.list(req.user.id, req.query)),
  unreadCount: handle((req) => service.unreadCount(req.user.id)),
  // Express supplies next as its third argument for the original route.
  events: (req, res) => events(req, res),
  updates: async (req, res, next) => {
    try {
      const user = await User.findById(req.user.id).select("role status").lean();
      const topic = req.query.topic;
      if (!user?.status || !["finance", "feedback"].includes(topic) ||
          (topic === "finance" && !["admin", "customer"].includes(user.role)) ||
          (topic === "feedback" && !["admin", "manager", "customer"].includes(user.role))) {
        res.sendStatus(403);
        return;
      }
      events(req, res, user.role === "customer"
        ? `update:${topic}:customer:${req.user.id}`
        : `update:${topic}:${user.role}`,
        topic === "finance" && user.role === "customer" ? "update:finance:catalog" : undefined);
    } catch (error) {
      next(error);
    }
  },
  detail: handle((req) => service.detail(req.user.id, req.params.id)),
  markRead: handle((req) => service.markRead(req.user.id, req.params.id)),
  markAllRead: handle((req) => service.markAllRead(req.user.id)),
  preferences: handle((req) => service.preferences(req.user.id)),
  updatePreferences: handle((req) =>
    service.updatePreferences(req.user.id, req.body),
  ),
  registerDevice: handle((req) =>
    devices.register(req.user.id, req.params.installationId, req.body),
  ),
  revokeDevice: handle((req) =>
    devices.revoke(req.params.installationId, req.body),
  ),
};
