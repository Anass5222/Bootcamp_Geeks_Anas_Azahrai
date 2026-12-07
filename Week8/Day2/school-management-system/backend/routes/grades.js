
import express from "express";
import { Grade } from "../models/index.js";

const router = express.Router();

// GET /api/grades
router.get("/", async (req, res) => {
  try {
    const grades = await Grade.find().sort({ createdAt: -1 });
    res.json({ success: true, data: grades });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Erreur lors du chargement des notes",
      error: error.message
    });
  }
});

// GET /api/grades/:id
router.get("/:id", async (req, res) => {
  try {
    const grade = await Grade.findById(req.params.id);

    if (!grade) {
      return res.status(404).json({
        success: false,
        message: "Note introuvable"
      });
    }

    res.json({ success: true, data: grade });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// POST /api/grades
router.post("/", async (req, res) => {
  try {
    const grade = await Grade.create(req.body);
    res.status(201).json({ success: true, data: grade });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// PUT /api/grades/:id
router.put("/:id", async (req, res) => {
  try {
    const grade = await Grade.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!grade) {
      return res.status(404).json({
        success: false,
        message: "Note introuvable"
      });
    }

    res.json({ success: true, data: grade });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// DELETE /api/grades/:id
router.delete("/:id", async (req, res) => {
  try {
    const grade = await Grade.findByIdAndDelete(req.params.id);

    if (!grade) {
      return res.status(404).json({
        success: false,
        message: "Note introuvable"
      });
    }

    res.json({ success: true, message: "Note supprimée" });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

export default router;


