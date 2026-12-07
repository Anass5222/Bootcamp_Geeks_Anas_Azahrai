
import express from "express";
import { protect, authorize } from "../middleware/auth.js";

import {
  getTeachers,
  getTeacherById,
  createTeacher,
  updateTeacher,
  deleteTeacher
} from "../controllers/teacherAdminController.js";

const router = express.Router();

router.use(protect);

// Seul l'administrateur gère les comptes enseignants.
router.get("/", authorize("admin"), getTeachers);
router.get("/:id", authorize("admin"), getTeacherById);
router.post("/", authorize("admin"), createTeacher);
router.put("/:id", authorize("admin"), updateTeacher);
router.delete("/:id", authorize("admin"), deleteTeacher);

export default router;


