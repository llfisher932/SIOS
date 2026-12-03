import { Router } from "express";
import { requireAuth } from "../middleware/requireAuth.js";
import * as attendanceController from "../controllers/attendance.controller.js";

const router = Router();

router.use(requireAuth);
router.get("/", attendanceController.getRoster);
router.put("/", attendanceController.saveAttendance);

export default router;
