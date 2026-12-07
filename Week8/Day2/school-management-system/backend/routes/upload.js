import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { Course } from '../models/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

const uploadDirectory = path.resolve('uploads');

if (!fs.existsSync(uploadDirectory)) {
  fs.mkdirSync(uploadDirectory, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, callback) => {
    callback(null, uploadDirectory);
  },
  filename: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    callback(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 3 * 1024 * 1024
  },
  fileFilter: (req, file, callback) => {
    if (!file.mimetype.startsWith('image/')) {
      return callback(new Error('Seules les images sont autorisées.'));
    }

    callback(null, true);
  }
});

router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  upload.single('image'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      return res.status(400).json({
        message: 'Aucune image reçue.'
      });
    }

    const imageUrl = `/uploads/${req.file.filename}`;

    if (req.body.courseId) {
      const course = await Course.findByIdAndUpdate(
        req.body.courseId,
        { image: imageUrl },
        { new: true, runValidators: true }
      );

      if (!course) {
        return res.status(404).json({
          message: 'Cours introuvable.'
        });
      }
    }

    res.status(201).json({
      image: imageUrl
    });
  })
);

export default router;