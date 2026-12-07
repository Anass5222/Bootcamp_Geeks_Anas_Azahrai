
import bcrypt from "bcryptjs";
import { Student, User } from "../models/index.js";

const normalizeEmail = (email) =>
  String(email || "").trim().toLowerCase();

const fullName = (firstName, lastName) =>
  `${firstName} ${lastName}`.trim();

function handleError(res, error) {
  console.error("Student controller:", error);

  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "Cet email existe déjà."
    });
  }

  return res.status(400).json({
    success: false,
    message: error.message
  });
}

// GET /api/students
export async function getStudents(req, res) {
  try {
    const students = await Student.find()
      .populate("userId", "name email role isActive")
      .populate("courses", "title name code")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: students
    });
  } catch (error) {
    handleError(res, error);
  }
}

// GET /api/students/:id
export async function getStudentById(req, res) {
  try {
    const student = await Student.findById(req.params.id)
      .populate("userId", "name email role isActive")
      .populate("courses", "title name code");

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Étudiant introuvable."
      });
    }

    res.json({ success: true, data: student });
  } catch (error) {
    handleError(res, error);
  }
}

// POST /api/students
export async function createStudent(req, res) {
  let createdUser = null;

  try {
    const {
      firstName,
      lastName,
      email,
      password,
      phone,
      level,
      courses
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

    const existingStudent = await Student.findOne({
      email: normalizedEmail
    });

    if (existingUser || existingStudent) {
      return res.status(409).json({
        success: false,
        message: "Un compte utilise déjà cet email."
      });
    }

    createdUser = await User.create({
      name: fullName(firstName, lastName),
      email: normalizedEmail,
      password: await bcrypt.hash(password, 12),
      role: "student",
      isActive: true
    });

    try {
      const student = await Student.create({
        userId: createdUser._id,
        firstName,
        lastName,
        email: normalizedEmail,
        phone,
        level,
        courses: Array.isArray(courses) ? courses : [],
        status: "active"
      });

      res.status(201).json({
        success: true,
        message: "Compte étudiant créé avec succès.",
        data: student
      });
    } catch (error) {
      await User.findByIdAndDelete(createdUser._id);
      throw error;
    }

  } catch (error) {
    handleError(res, error);
  }
}

// PUT /api/students/:id
export async function updateStudent(req, res) {
  try {
    const student = await Student.findById(req.params.id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Étudiant introuvable."
      });
    }

    const {
      firstName,
      lastName,
      email,
      password,
      phone,
      level,
      courses,
      status
    } = req.body;

    const newEmail = email
      ? normalizeEmail(email)
      : student.email;

    const linkedUser = student.userId
      ? await User.findById(student.userId)
      : await User.findOne({
          email: student.email,
          role: "student"
        });

    if (newEmail !== student.email) {
      const duplicateStudent = await Student.findOne({
        email: newEmail,
        _id: { $ne: student._id }
      });

      const duplicateUser = await User.findOne({
        email: newEmail,
        _id: { $ne: linkedUser?._id }
      });

      if (duplicateStudent || duplicateUser) {
        return res.status(409).json({
          success: false,
          message: "Cet email est déjà utilisé."
        });
      }
    }

    if (firstName !== undefined) student.firstName = firstName;
    if (lastName !== undefined) student.lastName = lastName;

    student.email = newEmail;

    if (phone !== undefined) student.phone = phone;
    if (level !== undefined) student.level = level;

    if (Array.isArray(courses)) {
      student.courses = courses;
    }

    if (status !== undefined) {
      student.status = status;
    }

    await student.save();

    if (linkedUser) {
      linkedUser.email = newEmail;
      linkedUser.name = fullName(
        student.firstName,
        student.lastName
      );

      if (password) {
        if (String(password).length < 8) {
          return res.status(400).json({
            success: false,
            message: "Le mot de passe doit contenir au moins 8 caractères."
          });
        }

        linkedUser.password = await bcrypt.hash(password, 12);
      }

      if (student.status === "inactive") {
        linkedUser.isActive = false;
      } else if (student.status === "active") {
        linkedUser.isActive = true;
      }

      await linkedUser.save();

      if (!student.userId) {
        student.userId = linkedUser._id;
        await student.save();
      }
    }

    res.json({
      success: true,
      message: "Étudiant modifié avec succès.",
      data: student
    });

  } catch (error) {
    handleError(res, error);
  }
}

// DELETE /api/students/:id
// Suppression logique pour conserver l'historique.
export async function deleteStudent(req, res) {
  try {
    const student = await Student.findById(req.params.id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Étudiant introuvable."
      });
    }

    student.status = "inactive";
    await student.save();

    const user = student.userId
      ? await User.findById(student.userId)
      : await User.findOne({
          email: student.email,
          role: "student"
        });

    if (user) {
      user.isActive = false;
      await user.save();
    }

    res.json({
      success: true,
      message: "Compte étudiant désactivé avec succès."
    });

  } catch (error) {
    handleError(res, error);
  }
}
