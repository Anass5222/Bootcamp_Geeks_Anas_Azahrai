
import {
  Student,
  Teacher,
  Course,
  Grade,
  Notification,
  Review
} from "../models/index.js";

// DASHBOARD ADMIN
async function getAdminDashboard() {
  const [
    studentsCount,
    teachersCount,
    coursesCount,
    gradesCount,
    averageResult,
    studentsByLevel,
    coursesByEnrollment,
    recentCourses,
    recentStudents
  ] = await Promise.all([
    Student.countDocuments(),
    Teacher.countDocuments(),
    Course.countDocuments(),
    Grade.countDocuments(),

    Grade.aggregate([
      {
        $group: {
          _id: null,
          average: { $avg: "$score" }
        }
      }
    ]),

    Student.aggregate([
      {
        $group: {
          _id: "$level",
          total: { $sum: 1 }
        }
      },
      { $sort: { total: -1 } }
    ]),

    Course.aggregate([
      {
        $project: {
          title: 1,
          code: 1,
          studentsCount: {
            $size: { $ifNull: ["$students", []] }
          }
        }
      },
      { $sort: { studentsCount: -1 } },
      { $limit: 5 }
    ]),

    Course.find()
      .populate("teacher", "firstName lastName email")
      .sort({ createdAt: -1 })
      .limit(5),

    Student.find()
      .sort({ createdAt: -1 })
      .limit(5)
  ]);

  return {
    role: "admin",
    studentsCount,
    teachersCount,
    coursesCount,
    gradesCount,
    averageGrade: Number(
      (averageResult[0]?.average || 0).toFixed(2)
    ),
    studentsByLevel,
    coursesByEnrollment,
    recentCourses,
    recentStudents
  };
}

// DASHBOARD TEACHER
async function getTeacherDashboard(user) {
  const teacherProfile = await Teacher.findOne({
    email: user.email
  });

  if (!teacherProfile) {
    const error = new Error(
      "Aucun profil enseignant ne correspond à ce compte."
    );
    error.statusCode = 404;
    throw error;
  }

  const courses = await Course.find({
    teacher: teacherProfile._id
  })
    .populate("students", "firstName lastName email")
    .sort({ createdAt: -1 });

  const courseIds = courses.map(course => course._id);

  const studentIds = [
    ...new Set(
      courses.flatMap(course =>
        (course.students || []).map(student =>
          String(student._id)
        )
      )
    )
  ];

  const [
    gradesCount,
    averageResult,
    recentGrades,
    notifications
  ] = await Promise.all([
    Grade.countDocuments({
      course: { $in: courseIds }
    }),

    Grade.aggregate([
      {
        $match: {
          course: { $in: courseIds }
        }
      },
      {
        $group: {
          _id: null,
          average: { $avg: "$score" }
        }
      }
    ]),

    Grade.find({
      course: { $in: courseIds }
    })
      .populate("student", "firstName lastName email")
      .populate("course", "title code")
      .sort({ createdAt: -1 })
      .limit(5),

    Notification.find({
      user: user._id
    })
      .sort({ createdAt: -1 })
      .limit(5)
  ]);

  return {
    role: "teacher",
    teacher: {
      id: teacherProfile._id,
      firstName: teacherProfile.firstName,
      lastName: teacherProfile.lastName,
      email: teacherProfile.email,
      specialization: teacherProfile.specialization,
      department: teacherProfile.department
    },
    coursesCount: courses.length,
    studentsCount: studentIds.length,
    gradesCount,
    averageGrade: Number(
      (averageResult[0]?.average || 0).toFixed(2)
    ),
    courses,
    recentGrades,
    notifications
  };
}

// DASHBOARD STUDENT
async function getStudentDashboard(user) {
  const studentProfile = await Student.findOne({
    email: user.email
  }).populate("courses", "title code description credits");

  if (!studentProfile) {
    const error = new Error(
      "Aucun profil étudiant ne correspond à ce compte."
    );
    error.statusCode = 404;
    throw error;
  }

  // Récupérer les cours liés au profil étudiant.
  // On vérifie aussi Course.students pour tenir compte
  // des cours qui référencent directement leurs étudiants.
  const courses = await Course.find({
    $or: [
      { _id: { $in: studentProfile.courses.map(c => c._id) } },
      { students: studentProfile._id }
    ]
  })
    .populate("teacher", "firstName lastName email")
    .sort({ createdAt: -1 });

  const [
    grades,
    averageResult,
    notifications,
    reviewsCount,
    recentReviews
  ] = await Promise.all([
    Grade.find({
      student: studentProfile._id
    })
      .populate("course", "title code")
      .sort({ createdAt: -1 }),

    Grade.aggregate([
      {
        $match: {
          student: studentProfile._id
        }
      },
      {
        $group: {
          _id: null,
          average: { $avg: "$score" }
        }
      }
    ]),

    Notification.find({
      user: user._id
    })
      .sort({ createdAt: -1 })
      .limit(5),

    Review.countDocuments({
      student: studentProfile._id
    }),

    Review.find({
      student: studentProfile._id
    })
      .sort({ createdAt: -1 })
      .limit(5)
  ]);

  const unreadNotifications = await Notification.countDocuments({
    user: user._id,
    read: false
  });

  return {
    role: "student",
    student: {
      id: studentProfile._id,
      firstName: studentProfile.firstName,
      lastName: studentProfile.lastName,
      email: studentProfile.email,
      level: studentProfile.level,
      status: studentProfile.status
    },
    coursesCount: courses.length,
    gradesCount: grades.length,
    averageGrade: Number(
      (averageResult[0]?.average || 0).toFixed(2)
    ),
    reviewsCount,
    unreadNotifications,
    courses,
    grades,
    notifications,
    recentReviews
  };
}

// ROUTE PRINCIPALE : DÉTECTION DU RÔLE
export const getDashboard = async (req, res) => {
  try {
    let dashboard;

    switch (req.user.role) {
      case "admin":
        dashboard = await getAdminDashboard();
        break;

      case "teacher":
        dashboard = await getTeacherDashboard(req.user);
        break;

      case "student":
        dashboard = await getStudentDashboard(req.user);
        break;

      default:
        return res.status(403).json({
          success: false,
          message: "Rôle non autorisé."
        });
    }

    return res.status(200).json({
      success: true,
      data: dashboard
    });

  } catch (error) {
    console.error("Dashboard error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Erreur lors du chargement du dashboard."
    });
  }
};
