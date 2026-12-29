import { Router } from "express";
import { authenticate } from "../middleware/auth.js";
import { sendSuccess,sendError } from "../utils/response.js";
import { spinStatus,spin } from "../services/spinWheelService.js";
const router=Router();
router.get("/status",authenticate,async(req,res)=>{try{sendSuccess(res,await spinStatus(req.user.sub));}catch(e){sendError(res,e.message,e.status||400);}});
router.post("/",authenticate,async(req,res)=>{try{sendSuccess(res,await spin(req.user.sub));}catch(e){sendError(res,e.message,e.status||400);}});
export default router;
