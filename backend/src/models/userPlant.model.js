const mongoose = require("mongoose");

const userPlantSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    plant_id: { type: mongoose.Schema.Types.ObjectId, ref: "Plant", default: null },
    plant_nickname: { type: String, required: true, trim: true, maxlength: 150 },
    plant_nickname_key: { type: String, select: false },
    custom_species_name: { type: String, trim: true, default: "", maxlength: 200 },
    category_id: { type: mongoose.Schema.Types.ObjectId, ref: "PlantCategory", default: null },
    species_snapshot: {
      common_name: { type: String, default: "" },
      category_name: { type: String, default: "" },
      plant_image_url: { type: String, default: "" },
    },
    placement_location: { type: String, trim: true, default: "", maxlength: 200 },
    pot_type_size: { type: String, trim: true, default: "", maxlength: 200 },
    plant_image_url: {
      type: String, default: "", maxlength: 2048,
      validate: (value) => !value || /^https?:\/\/\S+$/i.test(value),
    },
    health_status: { type: String, enum: ["healthy", "treatment"], default: "healthy" },
    is_under_treatment: { type: Boolean, default: false },
    archived_at: { type: Date, default: null },
    free_slot: { type: Number, min: 0, max: 2, validate: Number.isInteger },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } },
);

userPlantSchema.index({ user_id: 1, archived_at: 1, created_at: -1, _id: -1 });
userPlantSchema.index({ user_id: 1, free_slot: 1 }, { unique: true,
  partialFilterExpression: { free_slot: { $type: "number" }, archived_at: null } });
userPlantSchema.index({ user_id: 1, plant_nickname_key: 1 }, { unique: true,
  partialFilterExpression: { plant_nickname_key: { $type: "string" }, archived_at: null } });
module.exports = mongoose.model("UserPlant", userPlantSchema, "user_plants");
