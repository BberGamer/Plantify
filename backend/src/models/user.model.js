// models/user.model.js - Mongoose Schema cho User (Plantify Capstone)
const mongoose = require("mongoose");
const { FREE_SCAN_LIMIT } = require("../utils/vip");

// Schema nguoi dung
const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, "Họ tên là bắt buộc"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email là bắt buộc"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      default: "",
      trim: true,
    },
    password: {
      type: String,
      required: [
        function () {
          return !this.isGoogleAccount;
        },
        "Mật khẩu là bắt buộc",
      ],
    },
    role: {
      type: String,
      enum: ["customer", "admin", "manager"],
      default: "customer",
    },
    status: {
      type: Boolean,
      default: true,
    },
    notification_preferences: {
      treatment_reminders: { type: Boolean, default: true },
      treatment_reminders_enabled_at: Date,
    },
    isproaccount: { type: Boolean, default: false },
    free_scan_used: { type: Number, default: 0, min: 0, max: FREE_SCAN_LIMIT, validate: Number.isInteger, select: false },
    balance: { type: Number, default: 0, min: 0, max: Number.MAX_SAFE_INTEGER, validate: Number.isSafeInteger },
    vip_plan: { type: String, enum: ["VIP1", "VIP3", "VIP12", null], default: null },
    vip_expires_at: { type: Date, default: null },
    // Phan biet tai khoan dang ky qua Google va tai khoan email thuong
    isGoogleAccount: {
      type: Boolean,
      default: false,
    },
    googleSub: { type: String, trim: true },
    resetPasswordOTP: {
      type: String,
      default: null,
    },
    resetPasswordOTPExpires: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

userSchema.index({ googleSub: 1 }, { unique: true, partialFilterExpression: { googleSub: { $type: "string" } } });

// Virtual ho tro ca isAccountGoogle
userSchema.virtual("isAccountGoogle").get(function () {
  return this.isGoogleAccount;
});

module.exports = mongoose.model("User", userSchema, "Users");
