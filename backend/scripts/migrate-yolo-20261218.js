// Sao chép liên kết đã duyệt sang checkpoint mới, không sửa lịch sử quét.
const path = require("node:path");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
require("dotenv").config({ path: path.join(__dirname, "../.env"), quiet: true });
const { loadModelMetadata } = require("../src/config/diagnosis");
const Mapping = require("../src/models/diagnosisMapping.model");
const Category = require("../src/models/plantCategory.model");
const Plant = require("../src/models/plant.model");
const Disease = require("../src/models/disease.model");

const previous = {
  model_run_id: "PlantWild_Curated_YOLO26m_20261126T014241861552Z_b565375e",
  checkpoint_sha256: "f76760c56310b5db464d5a292d775ad2ef6260d0a6edf9ae498df856236e9965",
};

async function migrate() {
  const meta = await loadModelMetadata();
  assert.equal(meta.run_id, "PlantWild_Curated_YOLO26m_20261218T045121304725Z_3a240a4c");
  assert.equal(meta.sha256, "11b9a2ad680a4661072229f403d05f2f7b9c71eaa43426045e8fc692c0c3828e");
  assert.deepEqual(meta.labels.slice(60), [
    { class_id: 60, class_name: "ginger dehydrated", is_healthy: false },
    { class_id: 61, class_name: "ginger leaf", is_healthy: true },
  ]);
  const current = { model_run_id: meta.run_id, checkpoint_sha256: meta.sha256 };
  await mongoose.connect(process.env.MONGO_URI, {
    dbName: process.env.DB_NAME || "plantify_db", autoIndex: false, autoCreate: false,
  });
  await mongoose.connection.transaction(async (session) => {
    const rows = await Mapping.find(current).session(session).sort("class_id").lean();
    const source = rows.length ? rows : await Mapping.find(previous).session(session).sort("class_id").lean();
    assert.equal(source.length, rows.length ? 62 : 60);
    const plants = await Plant.find({ is_published: true }).session(session).lean();
    const diseases = await Disease.find({ status: "active" }).session(session).lean();
    source.forEach((row, i) => {
      const label = meta.labels[i];
      assert.equal(row.class_id, i);
      assert.equal(row.class_name, label.class_name);
      assert.equal(row.is_healthy, label.is_healthy);
      assert.equal(row.status, "ready");
      const plant = plants.find(p => p._id.equals(row.plant_id));
      assert.ok(plant, label.class_name);
      if (label.is_healthy) assert.equal(row.disease_id, null);
      else {
        assert.ok(diseases.some(d => d._id.equals(row.disease_id)), label.class_name);
        assert.ok(plant.common_disease_ids.some(id => id.equals(row.disease_id)), label.class_name);
      }
    });
    if (rows.length) return;
    assert.ok(process.argv.includes("--apply"), "Dùng --apply để ghi 62 liên kết mới.");
    assert.ok(!await Plant.exists({ $or: [
      { scientific_name: /^Zingiber officinale/i }, { common_name: /^Gừng$/i },
    ] }).session(session), "Gừng đã có trong danh mục. Kiểm tra liên kết trước khi nhập.");
    const category = await Category.findOneAndUpdate(
      { category_name: "Cây gia vị" }, { $setOnInsert: { is_published: true } },
      { session, upsert: true, new: true },
    );
    assert.ok(category.is_published);
    const disease = await new Disease({
      catalog_key: "ginger_dehydrated", disease_name: "Mất nước ở gừng",
      pathogen_type: "physiological", typical_symptoms: "Lá gừng héo, có thể khô ở mép lá.",
    }).save({ session });
    const plant = await new Plant({
      category_id: category._id, common_name: "Gừng", scientific_name: "Zingiber officinale",
      botanical_family: "Zingiberaceae", common_disease_ids: [disease._id],
      care_requirements: {
        light: "Bóng râm một phần", water: "Tưới ít khi chưa nảy mầm, tưới đều khi cây phát triển.",
        soil: "Đất thoát nước tốt",
      },
    }).save({ session });
    await Mapping.insertMany(meta.labels.map(label => ({
      ...current, ...label, status: "ready",
      plant_id: source[label.class_id]?.plant_id ?? plant._id,
      disease_id: label.is_healthy ? null : source[label.class_id]?.disease_id ?? disease._id,
    })), { session });
    assert.equal(await Mapping.countDocuments(current).session(session), meta.classes);
  });
  console.log("Đã xác nhận 62 nhãn của", meta.run_id);
}

migrate().catch(error => {
  console.error(error.name, error.code, error.name === "AssertionError" ? error.message : "");
  process.exitCode = 1;
}).finally(() => mongoose.disconnect());
