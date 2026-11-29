const mongoose = require("mongoose");

const schema = new mongoose.Schema({
  _id: String,
  name: { type: String, required: true },
  price: { type: Number, required: true },
  days: { type: Number, required: true },
  revision: { type: Number, required: true },
}, { timestamps: true });

module.exports = mongoose.model("VipPlan", schema, "vip_plans");
