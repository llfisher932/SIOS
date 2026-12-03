import { Router } from "express";
import { requireAuth } from "../middleware/requireAuth.js";
import * as studentController from "../controllers/student.controller.js";

const router = Router();

router.use(requireAuth);
router.get("/", studentController.searchStudents);
router.get("/:id", studentController.getStudent);
router.put("/:id", studentController.updateStudent);
router.delete("/:id", studentController.deleteStudent);

export default router;
