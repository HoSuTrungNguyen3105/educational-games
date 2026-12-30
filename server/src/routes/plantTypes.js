import { Router } from "express";
import { authenticate, requireRoles } from "../middleware/auth.js";
import { sendSuccess, sendError } from "../utils/response.js";
import { respondWithRange } from "../utils/response.js";
import * as plantTypeService from "../services/gardenService.js";
import { parseBulkIds, runBulkDelete, bulkResultPayload } from "../utils/bulkDelete.js";

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const types = await plantTypeService.getAllPlantTypes();
    // ?from=&to=: data là mảng types đã cắt (không có thì giữ shape { types }).
    if (respondWithRange(req, res, types)) return;
    sendSuccess(res, { types });
  } catch (e) { next(e); }
});

router.post("/", authenticate, requireRoles("admin"), async (req, res, next) => {
  try {
    const { id, name, icon, stages, growthTime, harvestCoin, seedPrice, rarity, palette, spinChancePercent } = req.body || {};
    if (!id || !name) return sendError(res, "Thiếu id hoặc name", 400);
    const result = await plantTypeService.createPlantType({
      id, name, icon: icon || name, stages: stages || 3,
      growthTime: growthTime || 300000, harvestCoin: harvestCoin || 10,
      seedPrice: seedPrice ?? 5, rarity: rarity || "common", spinChancePercent: spinChancePercent ?? 0,
      palette: palette || { stem: "#5B8C3A", leaf: "#7CB342", leafDark: "#4C7A2A", accent: "#F4B93E", accentLight: "#FFE08A", accentDark: "#C97F17" },
    });
    sendSuccess(res, result);
  } catch (e) { sendError(res, e.message, 400); }
});

// Admin set tỉ lệ % vòng quay hạt giống từng cây (tổng đúng 100) — TRƯỚC "/:id".
router.put("/spin-chances", authenticate, requireRoles("admin"), async (req, res) => {
  try {
    const types = await plantTypeService.updateSpinChances(req.body?.chances);
    sendSuccess(res, { types });
  } catch (e) { sendError(res, e.message, 400); }
});

router.put("/:id", authenticate, requireRoles("admin"), async (req, res, next) => {
  try {
    const result = await plantTypeService.updatePlantType(req.params.id, req.body);
    sendSuccess(res, result);
  } catch (e) { sendError(res, e.message, 400); }
});

// Xóa HÀNG LOẠT loại cây — TRƯỚC "/:id". Body: { ids: [] }.
router.delete("/bulk", authenticate, requireRoles("admin"), async (req, res, next) => {
  const parsed = parseBulkIds(req.body);
  if (parsed.error) return sendError(res, parsed.error, 400);
  const result = await runBulkDelete(parsed.ids, (id) => plantTypeService.deletePlantType(id));
  sendSuccess(res, bulkResultPayload(result), "Đã xử lý xóa hàng loạt");
});

router.delete("/:id", authenticate, requireRoles("admin"), async (req, res, next) => {
  try {
    await plantTypeService.deletePlantType(req.params.id);
    sendSuccess(res, { success: true });
  } catch (e) { sendError(res, e.message, 400); }
});

export default router;
