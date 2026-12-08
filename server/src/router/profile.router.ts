import { Router } from "express";
import { requireAuth } from "../middleware/requireAuth.js";
import * as profileController from "../controllers/profile.controller.js";

const router = Router();

router.use(requireAuth);
router.get("/me", profileController.getOwnProfile);
router.patch("/me", profileController.updateOwnProfile);
router.post("/me/contacts", profileController.addOwnContact);
router.patch("/me/contacts/:contactId", profileController.updateOwnContact);
router.delete("/me/contacts/:contactId", profileController.removeOwnContact);
router.get("/", profileController.searchProfiles);
router.post("/staff", profileController.createStaffProfile);
router.patch("/staff/:id", profileController.updateStaffProfile);
router.get("/:id", profileController.getProfile);
router.post("/:id/students", profileController.linkStudent);
router.delete("/:id/students/:studentId", profileController.unlinkStudent);
router.post("/:id/deactivate", profileController.deactivateProfile);

export default router;
