
import express from "express";
import mongoose from "mongoose";

import {
  Teacher,
  Course,
  Student,
  Grade,
  Attendance
} from "../models/index.js";

import { protect, authorize } from "../middleware/auth.js";

const router = express.Router();

router.use(protect, authorize("teacher"));

const validId = (id) => mongoose.Types.ObjectId.isValid(id);

async function getTeacher(req) {
  return Teacher.findOne({
    userId: req.user._id,
    status: "active"
  });
}

async function ownedCourse(teacherId, courseId) {
  if (!validId(courseId)) return null;

  return Course.findOne({
    _id: courseId,
    teacher: teacherId
  });
}

function parseCSVLine(line) {
  const values = [];
  let value = "";
  let quoted = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"' && quoted && line[i + 1] === '"') {
      value += '"';
      i++;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      values.push(value.trim());
      value = "";
    } else {
      value += char;
    }
  }

  values.push(value.trim());
  return values;
}

// ==========================================
// TABLEAU DE BORD
// GET /api/teacher-workspace/overview
// ==========================================

router.get("/overview", async (req, res) => {
  try {
    const teacher = await getTeacher(req);

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: "Profil enseignant introuvable."
      });
    }

    const courses = await Course.find({
      teacher: teacher._id
    }).sort({ createdAt: -1 });

    const classes = [
      ...new Set(
        courses.map(course => course.className).filter(Boolean)
      )
    ];

    const students = classes.length
      ? await Student.find({
          level: { $in: classes },
          status: "active"
        }).sort({ lastName: 1, firstName: 1 })
      : [];

    const courseIds = courses.map(course => course._id);

    const [gradeCount, attendanceCount] = await Promise.all([
      Grade.countDocuments({ course: { $in: courseIds } }),
      Attendance.countDocuments({
        teacher: teacher._id,
        status: "absent"
      })
    ]);

    res.json({
      success: true,
      data: {
        teacher,
        courses,
        classes,
        students,
        statistics: {
          courses: courses.length,
          classes: classes.length,
          students: students.length,
          grades: gradeCount,
          absences: attendanceCount
        }
      }
    });
  } catch (error) {
    console.error("Teacher overview:", error);
    res.status(500).json({
      success: false,
      message: "Erreur de chargement du tableau de bord."
    });
  }
});

// ==========================================
// AJOUTER UN COURS
// POST /api/teacher-workspace/courses
// ==========================================

router.post("/courses", async (req, res) => {
  try {
    const teacher = await getTeacher(req);

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: "Profil enseignant introuvable."
      });
    }

    const {
      title,
      code,
      description,
      className,
      credits,
      duration
    } = req.body;

    if (!title?.trim() || !code?.trim() || !className?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Titre, code et classe sont obligatoires."
      });
    }

    const course = await Course.create({
      title: title.trim(),
      code: code.trim().toUpperCase(),
      description: description || "",
      className: className.trim(),
      credits: Number(credits) || 0,
      duration: duration || "",
      teacher: teacher._id,
      status: "active"
    });

    res.status(201).json({
      success: true,
      message: "Cours ajouté avec succès.",
      data: course
    });
  } catch (error) {
    res.status(error.code === 11000 ? 409 : 400).json({
      success: false,
      message: error.code === 11000
        ? "Ce code de cours existe déjà."
        : error.message
    });
  }
});

// ==========================================
// MODIFIER UN COURS
// PUT /api/teacher-workspace/courses/:id
// ==========================================

router.put("/courses/:id", async (req, res) => {
  try {
    const teacher = await getTeacher(req);

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: "Profil enseignant introuvable."
      });
    }

    const course = await ownedCourse(teacher._id, req.params.id);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Cours introuvable ou non autorisé."
      });
    }

    const fields = [
      "title",
      "code",
      "description",
      "className",
      "credits",
      "duration"
    ];

    for (const field of fields) {
      if (req.body[field] !== undefined) {
        course[field] = field === "code"
          ? String(req.body[field]).trim().toUpperCase()
          : req.body[field];
      }
    }

    await course.save();

    res.json({
      success: true,
      message: "Cours modifié avec succès.",
      data: course
    });
  } catch (error) {
    res.status(error.code === 11000 ? 409 : 400).json({
      success: false,
      message: error.code === 11000
        ? "Ce code de cours existe déjà."
        : error.message
    });
  }
});

// ==========================================
// IMPORTER DES COURS CSV
// POST /api/teacher-workspace/courses/import
// ==========================================

router.post("/courses/import", async (req, res) => {
  try {
    const teacher = await getTeacher(req);

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: "Profil enseignant introuvable."
      });
    }

    const csv = req.body.csv;

    if (typeof csv !== "string" || !csv.trim()) {
      return res.status(400).json({
        success: false,
        message: "Fichier CSV vide ou invalide."
      });
    }

    const lines = csv
      .replace(/^\uFEFF/, "")
      .split(/\r?\n/)
      .filter(line => line.trim());

    if (lines.length < 2) {
      return res.status(400).json({
        success: false,
        message: "Le fichier ne contient aucun cours."
      });
    }

    const headers = parseCSVLine(lines[0]).map(h =>
      h.replace(/^\uFEFF/, "").trim()
    );

    const required = ["title", "code", "className"];

    if (!required.every(field => headers.includes(field))) {
      return res.status(400).json({
        success: false,
        message: "Colonnes obligatoires : title,code,className."
      });
    }

    const imported = [];
    const errors = [];

    for (let i = 1; i < lines.length; i++) {
      const values = parseCSVLine(lines[i]);

      const row = Object.fromEntries(
        headers.map((header, index) => [
          header,
          values[index] ?? ""
        ])
      );

      const title = row.title?.trim();
      const code = row.code?.trim().toUpperCase();
      const className = row.className?.trim();

      if (!title || !code || !className) {
        errors.push({
          line: i + 1,
          message: "Titre, code ou classe manquant."
        });
        continue;
      }

      try {
        const exists = await Course.findOne({ code });

        if (exists) {
          errors.push({
            line: i + 1,
            message: `Le code ${code} existe déjà.`
          });
          continue;
        }

        const course = await Course.create({
          title,
          code,
          className,
          description: row.description || "",
          credits: Number(row.credits) || 0,
          duration: row.duration || "",
          teacher: teacher._id,
          status: "active"
        });

        imported.push(course);
      } catch (error) {
        errors.push({
          line: i + 1,
          message: error.message
        });
      }
    }

    res.status(201).json({
      success: true,
      message: `${imported.length} cours importé(s).`,
      imported: imported.length,
      errors
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ==========================================
// ETUDIANTS D'UNE CLASSE
// GET /api/teacher-workspace/classes/:className/students
// ==========================================

router.get("/classes/:className/students", async (req, res) => {
  try {
    const teacher = await getTeacher(req);

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: "Profil enseignant introuvable."
      });
    }

    const className = req.params.className;

    const hasClass = await Course.exists({
      teacher: teacher._id,
      className
    });

    if (!hasClass) {
      return res.status(403).json({
        success: false,
        message: "Cette classe ne vous est pas attribuée."
      });
    }

    const students = await Student.find({
      level: className,
      status: "active"
    }).sort({ lastName: 1, firstName: 1 });

    res.json({
      success: true,
      data: students
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ==========================================
// NOTES D'UN COURS
// GET /api/teacher-workspace/courses/:courseId/grades
// ==========================================

router.get("/courses/:courseId/grades", async (req, res) => {
  try {
    const teacher = await getTeacher(req);

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: "Profil enseignant introuvable."
      });
    }

    const course = await ownedCourse(teacher._id, req.params.courseId);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Cours introuvable ou non autorisé."
      });
    }

    const grades = await Grade.find({ course: course._id })
      .populate("student", "firstName lastName email level")
      .sort({ updatedAt: -1 });

    res.json({
      success: true,
      data: grades
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ==========================================
// AJOUTER OU MODIFIER UNE NOTE
// POST /api/teacher-workspace/grades
// ==========================================

router.post("/grades", async (req, res) => {
  try {
    const teacher = await getTeacher(req);

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: "Profil enseignant introuvable."
      });
    }

    const { courseId, studentId, score, semester, comments } = req.body;

    if (!validId(courseId) || !validId(studentId)) {
      return res.status(400).json({
        success: false,
        message: "Cours ou étudiant invalide."
      });
    }

    const numericScore = Number(score);

    if (
      score === "" ||
      score === undefined ||
      !Number.isFinite(numericScore) ||
      numericScore < 0 ||
      numericScore > 20
    ) {
      return res.status(400).json({
        success: false,
        message: "La note doit être comprise entre 0 et 20."
      });
    }

    const course = await ownedCourse(teacher._id, courseId);

    if (!course) {
      return res.status(403).json({
        success: false,
        message: "Cours non autorisé."
      });
    }

    const student = await Student.findOne({
      _id: studentId,
      level: course.className,
      status: "active"
    });

    if (!student) {
      return res.status(403).json({
        success: false,
        message: "Étudiant non autorisé pour cette classe."
      });
    }

    const grade = await Grade.findOneAndUpdate(
      {
        student: student._id,
        course: course._id
      },
      {
        $set: {
          score: numericScore,
          semester,
          comments
        }
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true
      }
    ).populate("student", "firstName lastName email level");

    res.json({
      success: true,
      message: "Note enregistrée avec succès.",
      data: grade
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// ==========================================
// AJOUTER UNE PRESENCE OU UNE ABSENCE
// POST /api/teacher-workspace/attendance
// ==========================================

router.post("/attendance", async (req, res) => {
  try {
    const teacher = await getTeacher(req);

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: "Profil enseignant introuvable."
      });
    }

    const { courseId, studentId, date, status, reason } = req.body;

    if (!validId(courseId) || !validId(studentId)) {
      return res.status(400).json({
        success: false,
        message: "Cours ou étudiant invalide."
      });
    }

    const course = await ownedCourse(teacher._id, courseId);

    if (!course) {
      return res.status(403).json({
        success: false,
        message: "Cours non autorisé."
      });
    }

    const student = await Student.findOne({
      _id: studentId,
      level: course.className,
      status: "active"
    });

    if (!student) {
      return res.status(403).json({
        success: false,
        message: "Étudiant non autorisé pour cette classe."
      });
    }

    if (!["absent", "late", "present"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Statut invalide."
      });
    }

    const attendanceDate = date ? new Date(date) : new Date();

    if (Number.isNaN(attendanceDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Date invalide."
      });
    }

    const attendance = await Attendance.create({
      student: student._id,
      course: course._id,
      teacher: teacher._id,
      date: attendanceDate,
      status,
      reason
    });

    res.status(201).json({
      success: true,
      message: "Enregistrement effectué.",
      data: attendance
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// ==========================================
// MODIFIER UNE PRESENCE OU UNE ABSENCE
// PUT /api/teacher-workspace/attendance/:id
// ==========================================

router.put("/attendance/:id", async (req, res) => {
  try {
    const teacher = await getTeacher(req);

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: "Profil enseignant introuvable."
      });
    }

    if (!validId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Identifiant invalide."
      });
    }

    const record = await Attendance.findOne({
      _id: req.params.id,
      teacher: teacher._id
    });

    if (!record) {
      return res.status(404).json({
        success: false,
        message: "Enregistrement introuvable."
      });
    }

    const course = await ownedCourse(
      teacher._id,
      req.body.courseId || record.course
    );

    if (!course) {
      return res.status(403).json({
        success: false,
        message: "Cours non autorisé."
      });
    }

    const student = await Student.findOne({
      _id: req.body.studentId || record.student,
      level: course.className,
      status: "active"
    });

    if (!student) {
      return res.status(403).json({
        success: false,
        message: "Étudiant non autorisé pour cette classe."
      });
    }

    const status = req.body.status || record.status;

    if (!["absent", "late", "present"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Statut invalide."
      });
    }

    const date = req.body.date
      ? new Date(req.body.date)
      : record.date;

    if (Number.isNaN(date.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Date invalide."
      });
    }

    record.course = course._id;
    record.student = student._id;
    record.date = date;
    record.status = status;
    record.reason = req.body.reason ?? record.reason;

    await record.save();

    res.json({
      success: true,
      message: "Enregistrement modifié.",
      data: record
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// ==========================================
// HISTORIQUE DES PRESENCES ET ABSENCES
// GET /api/teacher-workspace/attendance
// ==========================================

router.get("/attendance", async (req, res) => {
  try {
    const teacher = await getTeacher(req);

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: "Profil enseignant introuvable."
      });
    }

    const filter = {
      teacher: teacher._id
    };

    if (req.query.courseId) {
      if (!validId(req.query.courseId)) {
        return res.status(400).json({
          success: false,
          message: "Identifiant de cours invalide."
        });
      }

      const course = await ownedCourse(
        teacher._id,
        req.query.courseId
      );

      if (!course) {
        return res.status(403).json({
          success: false,
          message: "Cours non autorisé."
        });
      }

      filter.course = course._id;
    }

    const records = await Attendance.find(filter)
      .populate("student", "firstName lastName level")
      .populate("course", "title code className")
      .sort({ date: -1 });

    res.json({
      success: true,
      data: records
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

export default router;
