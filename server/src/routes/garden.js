import { Router } from "express";
import { authenticate } from "../middleware/auth.js";
import { sendSuccess, sendError } from "../utils/response.js";
import * as gardenService from "../services/gardenService.js";
import { record as audit, AUDIT } from "../services/auditService.js";

const router = Router();

router.get("/", authenticate, async (req, res, next) => {
  try {
    const garden = await gardenService.getGarden(req.user.sub);
    sendSuccess(res, garden);
  } catch (e) { next(e); }
});

// Chọn hạt trực tiếp đã bỏ: trồng cây qua vòng quay may mắn.
router.post("/plant", authenticate, async (req, res) => {
  sendError(res, "Chọn hạt trực tiếp đã bỏ — hãy quay vòng quay hạt giống nhé", 410);
});

router.post("/spin-plant", authenticate, async (req, res) => {
  try {
    const { slotIndex, requestId } = req.body || {};
    if (slotIndex === undefined) return sendError(res, "Thiếu slotIndex", 400);
    const result = await gardenService.spinPlantTree(req.user.sub, Number(slotIndex), requestId);
    sendSuccess(res, result);
  } catch (e) { sendError(res, e.message, 400); }
});

router.post("/harvest", authenticate, async (req, res, next) => {
  try {
    const { slotIndex } = req.body || {};
    if (slotIndex === undefined) return sendError(res, "Thiếu slotIndex", 400);
    const result = await gardenService.harvestTree(req.user.sub, Number(slotIndex));
    sendSuccess(res, result);
  } catch (e) { sendError(res, e.message, 400); }
});

router.get("/water", authenticate, async (req, res, next) => {
  try {
    const result = await gardenService.getWater(req.user.sub);
    sendSuccess(res, result);
  } catch (e) { next(e); }
});

router.post("/water/sync", authenticate, async (req, res, next) => {
  try {
    const { waterDrops } = req.body || {};
    const result = await gardenService.syncWater(req.user.sub, Number(waterDrops) || 0);
    sendSuccess(res, result);
  } catch (e) { sendError(res, e.message, 400); }
});

router.post("/water", authenticate, async (req, res, next) => {
  try {
    const { slotIndex } = req.body || {};
    if (slotIndex === undefined) return sendError(res, "Thiếu slotIndex", 400);
    const result = await gardenService.waterTree(req.user.sub, Number(slotIndex));
    sendSuccess(res, result);
  } catch (e) { sendError(res, e.message, 400); }
});

router.post("/remove", authenticate, async (req, res, next) => {
  try {
    const { slotIndex } = req.body || {};
    if (slotIndex === undefined) return sendError(res, "Thiếu slotIndex", 400);
    const result = await gardenService.removeTree(req.user.sub, Number(slotIndex));
    sendSuccess(res, result);
  } catch (e) { sendError(res, e.message, 400); }
});

router.get("/inventory", authenticate, async (req, res, next) => {
  try {
    const result = await gardenService.getInventory(req.user.sub);
    sendSuccess(res, result);
  } catch (e) { next(e); }
});

router.post("/buy-item", authenticate, async (req, res, next) => {
  try {
    const { itemId } = req.body || {};
    if (!itemId) return sendError(res, "Thiếu itemId", 400);
    const result = await gardenService.buyGardenItem(req.user.sub, itemId);
    sendSuccess(res, result);
  } catch (e) { sendError(res, e.message, 400); }
});

router.post("/use-item", authenticate, async (req, res, next) => {
  try {
    const { itemId, slotIndex } = req.body || {};
    if (!itemId) return sendError(res, "Thiếu itemId", 400);
    const result = await gardenService.useGardenItem(req.user.sub, itemId, slotIndex===undefined||slotIndex===null?undefined:Number(slotIndex));
    sendSuccess(res, result);
  } catch (e) { sendError(res, e.message, 400); }
});

router.get("/catalog", authenticate, async (req,res,next)=>{
  try{
    const catalog = await gardenService.getInventoryCatalog();
    // Danh sách đã xoá chỉ admin cần (khôi phục) — không lộ cho học sinh.
    const deletedItems = req.user.role === "admin" ? await gardenService.getDeletedInventoryItems() : [];
    sendSuccess(res,{catalog, deletedItems});
  }catch(e){next(e);}
});
const catalogAdminOnly = (req,res) => {
  if (req.user.role === "admin") return true;
  sendError(res,"Chỉ quản trị viên mới sửa catalog Kho đồ",403);
  return false;
};
router.post("/catalog", authenticate, async (req,res,next)=>{
  if (!catalogAdminOnly(req,res)) return;
  try{
    const item = await gardenService.createInventoryCatalogItem(req.body||{});
    audit({ req, action: AUDIT.INVENTORY_CATALOG_CREATE, target: `inventory:${item.id}`, message: `Thêm vật phẩm Kho đồ "${item.name}" (${item.price} xu)` }).catch(()=>{});
    sendSuccess(res,{item});
  }catch(e){sendError(res,e.message,400);}
});
router.put("/catalog/:itemId", authenticate, async (req,res,next)=>{
  if (!catalogAdminOnly(req,res)) return;
  try{
    const item = await gardenService.updateInventoryCatalogItem(req.params.itemId, req.body||{});
    const restored = req.body?.deleted === false;
    audit({ req, action: restored ? AUDIT.INVENTORY_CATALOG_RESTORE : AUDIT.INVENTORY_CATALOG_UPDATE, target: `inventory:${item.id}`, message: `${restored ? "Khôi phục" : "Sửa"} vật phẩm Kho đồ "${item.name}"` }).catch(()=>{});
    sendSuccess(res,{item});
  }catch(e){sendError(res,e.message,400);}
});
router.delete("/catalog/:itemId", authenticate, async (req,res,next)=>{
  if (!catalogAdminOnly(req,res)) return;
  try{
    const result = await gardenService.deleteInventoryCatalogItem(req.params.itemId);
    audit({ req, action: AUDIT.INVENTORY_CATALOG_DELETE, target: `inventory:${result.id}`, message: `Xoá vật phẩm Kho đồ "${result.name}" khỏi cửa hàng` }).catch(()=>{});
    sendSuccess(res,result);
  }catch(e){sendError(res,e.message,400);}
});
router.post("/consume-bonus-spin", authenticate, async (req,res,next)=>{ try{ sendSuccess(res, await gardenService.consumeBonusSpin(req.user.sub)); }catch(e){sendError(res,e.message,400);} });
export default router;
