
import express from "express";
import { Notification } from "../models/index.js";

const router = express.Router();

// GET /api/notifications
router.get("/", async (req, res) => {
  try {
    // À adapter au champ de destinataire de ton modèle.
    const filter = req.user?._id
      ? { user: req.user._id }
      : {};

    const notifications = await Notification.find(filter)
      .sort({ createdAt: -1 });

    res.json({ success: true, data: notifications });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Erreur lors du chargement des notifications",
      error: error.message
    });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification introuvable"
      });
    }

    res.json({ success: true, data: notification });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const notification = await Notification.create(req.body);

    res.status(201).json({
      success: true,
      data: notification
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

router.patch("/:id/read", async (req, res) => {
  try {
    const notification = await Notification.findByIdAndUpdate(
      req.params.id,
      { read: true },
      { new: true, runValidators: true }
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification introuvable"
      });
    }

    res.json({ success: true, data: notification });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const notification = await Notification.findByIdAndDelete(req.params.id);

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification introuvable"
      });
    }

    res.json({
      success: true,
      message: "Notification supprimée"
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

export default router;

