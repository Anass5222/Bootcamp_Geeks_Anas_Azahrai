import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import {
  User,
  Student,
  Teacher
} from "../models/index.js";

import { requireAuth } from "../middleware/auth.js";

const router = express.Router();

// ========================================
// GENERATE JWT
// ========================================

function generateToken(user) {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET missing in .env");
  }

  return jwt.sign(
    { id: user._id },
    secret,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "1d"
    }
  );
}

// ========================================
// FORMAT USER
// ========================================

function formatUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role
  };
}

// ========================================
// REGISTER
// POST /api/auth/register
// No automatic login
// ========================================

router.post("/register", async (req, res) => {
  let createdUser = null;

  try {
    const {
      name,
      firstName,
      lastName,
      email,
      password
    } = req.body || {};

    const role = String(
      req.body?.role || req.body?.accountType || ""
    ).trim().toLowerCase();

    const normalizedEmail = String(email || "")
      .trim()
      .toLowerCase();

    const fullName = String(
      name || `${firstName || ""} ${lastName || ""}`
    ).trim();

    const parts = fullName.split(/\s+/).filter(Boolean);

    const finalFirstName = String(
      firstName || parts[0] || ""
    ).trim();

    const finalLastName = String(
      lastName || parts.slice(1).join(" ")
    ).trim();

    if (
      !finalFirstName ||
      !finalLastName ||
      !normalizedEmail ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Prénom, nom, email et mot de passe obligatoires."
      });
    }

    if (!["student", "teacher"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Choisissez Student ou Teacher."
      });
    }

    if (String(password).length < 8) {
      return res.status(400).json({
        success: false,
        message: "Le mot de passe doit contenir au moins 8 caractères."
      });
    }

    // Check duplicates
    const [existingUser, existingStudent, existingTeacher] =
      await Promise.all([
        User.findOne({ email: normalizedEmail }),
        Student.findOne({ email: normalizedEmail }),
        Teacher.findOne({ email: normalizedEmail })
      ]);

    if (existingUser || existingStudent || existingTeacher) {
      return res.status(409).json({
        success: false,
        message: "Cette adresse email existe déjà. Connectez-vous."
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(
      String(password),
      12
    );

    // Create User
    createdUser = await User.create({
      name: fullName,
      email: normalizedEmail,
      password: hashedPassword,
      role,
      isActive: true
    });

    // Create corresponding profile
    try {
      if (role === "student") {
        await Student.create({
          userId: createdUser._id,
          firstName: finalFirstName,
          lastName: finalLastName,
          email: normalizedEmail,
          status: "active"
        });
      }

      if (role === "teacher") {
        await Teacher.create({
          userId: createdUser._id,
          firstName: finalFirstName,
          lastName: finalLastName,
          email: normalizedEmail,
          status: "active"
        });
      }
    } catch (profileError) {
      await User.findByIdAndDelete(createdUser._id);
      createdUser = null;
      throw profileError;
    }

    // No JWT here: user must log in separately
    return res.status(201).json({
      success: true,
      message: "Compte créé avec succès. Vous pouvez maintenant vous connecter.",
      user: formatUser(createdUser)
    });

  } catch (error) {
    console.error("REGISTER ERROR:", error);

    if (createdUser) {
      await User.findByIdAndDelete(createdUser._id)
        .catch(() => {});
    }

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Cette adresse email existe déjà."
      });
    }

    return res.status(500).json({
      success: false,
      message: "Erreur lors de la création du compte.",
      error: error.message
    });
  }
});

// ========================================
// LOGIN
// POST /api/auth/login
// ========================================

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email et mot de passe obligatoires."
      });
    }

    const normalizedEmail = String(email)
      .trim()
      .toLowerCase();

    // Explicitly retrieve password (User schema uses select:false)
    const user = await User.findOne({
      email: normalizedEmail
    }).select("+password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Email ou mot de passe incorrect."
      });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        success: false,
        message: "Ce compte est désactivé."
      });
    }

    if (!user.password) {
      return res.status(500).json({
        success: false,
        message: "Mot de passe introuvable pour ce compte."
      });
    }

    const passwordIsValid = await bcrypt.compare(
      String(password),
      user.password
    );

    if (!passwordIsValid) {
      return res.status(401).json({
        success: false,
        message: "Email ou mot de passe incorrect."
      });
    }

    const token = generateToken(user);

    return res.status(200).json({
      success: true,
      message: "Connexion réussie.",
      token,
      user: formatUser(user)
    });

  } catch (error) {
    console.error("LOGIN ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Erreur lors de la connexion.",
      error: error.message
    });
  }
});

// ========================================
// CURRENT USER
// GET /api/auth/me
// ========================================

router.get("/me", requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Utilisateur introuvable."
      });
    }

    return res.status(200).json({
      success: true,
      user: formatUser(user)
    });

  } catch (error) {
    console.error("ME ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ========================================
// DEFAULT EXPORT
// Required by server.js
// ========================================

export default router;
