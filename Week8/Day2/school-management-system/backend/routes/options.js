
import express from "express";

import {
  Course,
  Student,
  Teacher
} from "../models/index.js";

import { protect } from "../middleware/auth.js";

const router = express.Router();

router.get("/", protect, async (req, res) => {
  try {
    let courses = [];
    let students = [];
    let teachers = [];

    // ADMIN
    if (req.user.role === "admin") {
      [courses, students, teachers] = await Promise.all([
        Course.find({ status: { $ne: "inactive" } })
          .select("_id title code teacher students"),

        Student.find({ status: "active" })
          .select("_id firstName lastName email"),

        Teacher.find({ status: "active" })
          .select("_id firstName lastName email")
      ]);
    }

    // TEACHER
    else if (req.user.role === "teacher") {
      const teacher = await Teacher.findOne({
        userId: req.user._id
      });

      if (!teacher) {
        return res.status(404).json({
          success: false,
          message: "Profil enseignant introuvable."
        });
      }

      courses = await Course.find({
        teacher: teacher._id,
        status: { $ne: "inactive" }
      }).select("_id title code teacher students");

      const studentIds = [
        ...new Set(
          courses.flatMap((course) =>
            (course.students || []).map((id) => String(id))
          )
        )
      ];

      students = await Student.find({
        _id: { $in: studentIds },
        status: "active"
      }).select("_id firstName lastName email");

      teachers = [teacher];
    }

    // STUDENT
    else if (req.user.role === "student") {
      const student = await Student.findOne({
        userId: req.user._id
      });

      if (!student) {
        return res.status(404).json({
          success: false,
          message: "Profil étudiant introuvable."
        });
      }

      courses = await Course.find({
        $or: [
          { students: student._id },
          { _id: { $in: student.courses || [] } }
        ],
        status: { $ne: "inactive" }
      }).select("_id title code teacher students");

      students = [student];

      const teacherIds = [
        ...new Set(
          courses
            .map((course) => course.teacher)
            .filter(Boolean)
            .map((id) => String(id))
        )
      ];

      teachers = await Teacher.find({
        _id: { $in: teacherIds }
      }).select("_id firstName lastName email");
    }

    else {
      return res.status(403).json({
        success: false,
        message: "Rôle non autorisé."
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        courses,
        students,
        teachers
      }
    });

  } catch (error) {
    console.error("Options API error:", error);

    return res.status(500).json({
      success: false,
      message: "Impossible de charger les options.",
      error: error.message
    });
  }
});

export default router;
