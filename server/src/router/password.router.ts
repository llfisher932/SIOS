import express from "express";
import { forgotPassword, resetPassword, setPassword } from "../controllers/password.controller.js";
import { requireSession } from "../middleware/requireAuth.js";
const passwordRouter = express.Router();

passwordRouter.post("/forgot", forgotPassword);
passwordRouter.post("/reset", resetPassword);
passwordRouter.post("/set", requireSession, setPassword);

export default passwordRouter;
