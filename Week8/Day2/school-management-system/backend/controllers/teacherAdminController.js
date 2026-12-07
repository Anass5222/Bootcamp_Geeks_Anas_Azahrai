
import bcrypt from "bcryptjs";
import { Teacher, User } from "../models/index.js";

const normalizeEmail = (email) =>
  String(email || "").trim().toLowerCase();

const makeName = (firstName, lastName) =>
  `${firstName} ${lastName}`.trim();

function handleError(res, error) {
  console.error("Teacher controller error:", error);

  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "Cet email est déjà utilisé."
    });
  }

  return res.status(400).json({
    success: false,
    message: error.message
  });
}

// GET /api/teachers
export async function getTeachers(req, res) {
  try {
    const teachers = await Teacher.find()
      .populate("userId", "name email role isActive")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: teachers
    });
  } catch (error) {
    handleError(res, error);
  }
}

// GET /api/teachers/:id
export async function getTeacherById(req, res) {
  try {
    const teacher = await Teacher.findById(req.params.id)
      .populate("userId", "name email role isActive");

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: "Enseignant introuvable."
      });
    }

    res.json({
      success: true,
      data: teacher
    });
  } catch (error) {
    handleError(res, error);
  }
}

// POST /api/teachers
export async function createTeacher(req, res) {
  let createdUser;

  try {
    const {
      firstName,
      lastName,
      email,
      password,
      phone,
      specialization,
      department
    } = req.body;

    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Prénom, nom, email et mot de passe obligatoires."
      });
    }

    if (String(password).length < 8) {
      return res.status(400).json({
        success: false,
        message: "Le mot de passe doit contenir au moins 8 caractères."
      });
    }

    const normalizedEmail = normalizeEmail(email);

    const existingUser = await User.findOne({
      email: normalizedEmail
    });

    const existingTeacher = await Teacher.findOne({
      email: normalizedEmail
    });

    if (existingUser || existingTeacher) {
      return res.status(409).json({
        success: false,
        message: "Cet email est déjà utilisé."
      });
    }

    createdUser = await User.create({
      name: makeName(firstName, lastName),
      email: normalizedEmail,
      password: await bcrypt.hash(password, 12),
      role: "teacher",
      isActive: true
    });

    try {
      const teacher = await Teacher.create({
        userId: createdUser._id,
        firstName,
        lastName,
        email: normalizedEmail,
        phone,
        specialization,
        department,
        status: "active"
      });

      return res.status(201).json({
        success: true,
        message: "Enseignant créé avec succès.",
        data: teacher
      });
    } catch (error) {
      await User.findByIdAndDelete(createdUser._id);
      throw error;
    }

  } catch (error) {
    if (createdUser) {
      await User.findByIdAndDelete(createdUser._id).catch(() => {});
    }

    handleError(res, error);
  }
}

// PUT /api/teachers/:id
export async function updateTeacher(req, res) {
  try {
    const teacher = await Teacher.findById(req.params.id);

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: "Enseignant introuvable."
      });
    }

    const {
      firstName,
      lastName,
      email,
      password,
      phone,
      specialization,
      department,
      status
    } = req.body;

    if (password && String(password).length < 8) {
      return res.status(400).json({
        success: false,
        message: "Le mot de passe doit contenir au moins 8 caractères."
      });
    }

    const newEmail = email
      ? normalizeEmail(email)
      : teacher.email;

    const user = teacher.userId
      ? await User.findById(teacher.userId)
      : await User.findOne({
          email: teacher.email,
          role: "teacher"
        });

    const duplicateTeacher = await Teacher.findOne({
      email: newEmail,
      _id: { $ne: teacher._id }
    });

    const duplicateUser = await User.findOne({
      email: newEmail,
      ...(user ? { _id: { $ne: user._id } } : {})
    });

    if (duplicateTeacher || duplicateUser) {
      return res.status(409).json({
        success: false,
        message: "Cet email est déjà utilisé."
      });
    }

    if (firstName !== undefined) teacher.firstName = firstName;
    if (lastName !== undefined) teacher.lastName = lastName;
    if (phone !== undefined) teacher.phone = phone;
    if (specialization !== undefined) {
      teacher.specialization = specialization;
    }
    if (department !== undefined) teacher.department = department;
    if (status !== undefined) teacher.status = status;

    teacher.email = newEmail;

    await teacher.save();

    if (user) {
      user.name = makeName(teacher.firstName, teacher.lastName);
      user.email = newEmail;

      if (password) {
        user.password = await bcrypt.hash(password, 12);
      }

      if (teacher.status === "inactive") {
        user.isActive = false;
      } else if (teacher.status === "active") {
        user.isActive = true;
      }

      await user.save();

      if (!teacher.userId) {
        teacher.userId = user._id;
        await teacher.save();
      }
    }

    res.json({
      success: true,
      message: "Enseignant modifié avec succès.",
      data: teacher
    });

  } catch (error) {
    handleError(res, error);
  }
}

// DELETE /api/teachers/:id
// Désactivation pour conserver l'historique.
export async function deleteTeacher(req, res) {
  try {
    const teacher = await Teacher.findById(req.params.id);

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: "Enseignant introuvable."
      });
    }

    teacher.status = "inactive";
    await teacher.save();

    const user = teacher.userId
      ? await User.findById(teacher.userId)
      : await User.findOne({
          email: teacher.email,
          role: "teacher"
        });

    if (user) {
      user.isActive = false;
      await user.save();
    }

    res.json({
      success: true,
      message: "Compte enseignant désactivé."
    });

  } catch (error) {
    handleError(res, error);
  }
}
