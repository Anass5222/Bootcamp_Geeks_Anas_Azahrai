
import express from "express";
import { protect, authorize } from "../middleware/auth.js";

import {
  getStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent
} from "../controllers/studentAdminController.js";

const router = express.Router();

router.use(protect);

// Seul l'administrateur gère les comptes étudiants.
router.get("/", authorize("admin"), getStudents);
router.get("/:id", authorize("admin"), getStudentById);
router.post("/", authorize("admin"), createStudent);
router.put("/:id", authorize("admin"), updateStudent);
router.delete("/:id", authorize("admin"), deleteStudent);

export default router;
