
import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../api";
import "./TeacherWorkspace.css";

const emptyCourse = {
  title: "",
  code: "",
  description: "",
  className: "",
  credits: "",
  duration: ""
};

const emptyGrade = {
  studentId: "",
  score: "",
  semester: "S1",
  comments: ""
};

const emptyAttendance = {
  studentId: "",
  date: new Date().toISOString().slice(0, 10),
  status: "absent",
  reason: ""
};

export default function TeacherWorkspace() {
  const [tab, setTab] = useState("courses");

  const [courses, setCourses] = useState([]);
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [grades, setGrades] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [statistics, setStatistics] = useState({
    courses: 0,
    classes: 0,
    students: 0,
    grades: 0,
    absences: 0
  });

  const [selectedClass, setSelectedClass] = useState("");
  const [selectedCourse, setSelectedCourse] = useState("");

  const [courseForm, setCourseForm] = useState(emptyCourse);
  const [gradeForm, setGradeForm] = useState(emptyGrade);
  const [attendanceForm, setAttendanceForm] = useState(emptyAttendance);

  const [editingCourseId, setEditingCourseId] = useState(null);
  const [editingAttendanceId, setEditingAttendanceId] = useState(null);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");

  const selectedCourseObject = useMemo(
    () => courses.find(course => course._id === selectedCourse),
    [courses, selectedCourse]
  );

  const classCourses = useMemo(
    () => courses.filter(course => course.className === selectedClass),
    [courses, selectedClass]
  );

  const filteredStudents = useMemo(() => {
    const value = search.toLowerCase().trim();

    if (!value) return students;

    return students.filter(student =>
      `${student.firstName} ${student.lastName} ${student.email || ""}`
        .toLowerCase()
        .includes(value)
    );
  }, [students, search]);

  const notify = (text) => {
    setMessage(text);
    setError("");
  };

  const showError = (err) => {
    setError(
      err.response?.data?.message ||
      err.message ||
      "Une erreur est survenue."
    );
    setMessage("");
  };

  // ======================================
  // CHARGER LE TABLEAU DE BORD
  // ======================================

  const loadOverview = useCallback(async () => {
    try {
      const response = await api.get("/teacher-workspace/overview");
      const data = response.data.data;

      setCourses(data.courses || []);
      setClasses(data.classes || []);
      setStatistics(data.statistics || {});

      setSelectedClass(current => {
        if (current && data.classes?.includes(current)) return current;
        return data.classes?.[0] || "";
      });

      setSelectedCourse(current => {
        if (current && data.courses?.some(c => c._id === current)) {
          return current;
        }
        return data.courses?.[0]?._id || "";
      });
    } catch (err) {
      showError(err);
    }
  }, []);

  // ======================================
  // CHARGER LES ETUDIANTS D'UNE CLASSE
  // ======================================

  const loadStudents = useCallback(async () => {
    if (!selectedClass) {
      setStudents([]);
      return;
    }

    try {
      const response = await api.get(
        `/teacher-workspace/classes/${encodeURIComponent(selectedClass)}/students`
      );

      setStudents(response.data.data || []);
    } catch (err) {
      showError(err);
      setStudents([]);
    }
  }, [selectedClass]);

  // ======================================
  // CHARGER LES NOTES
  // ======================================

  const loadGrades = useCallback(async () => {
    if (!selectedCourse) {
      setGrades([]);
      return;
    }

    try {
      const response = await api.get(
        `/teacher-workspace/courses/${selectedCourse}/grades`
      );

      setGrades(response.data.data || []);
    } catch (err) {
      showError(err);
      setGrades([]);
    }
  }, [selectedCourse]);

  // ======================================
  // CHARGER LES PRESENCES
  // ======================================

  const loadAttendance = useCallback(async () => {
    if (!selectedCourse) {
      setAttendance([]);
      return;
    }

    try {
      const response = await api.get(
        "/teacher-workspace/attendance",
        { params: { courseId: selectedCourse } }
      );

      setAttendance(response.data.data || []);
    } catch (err) {
      showError(err);
      setAttendance([]);
    }
  }, [selectedCourse]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  useEffect(() => {
    if (
      selectedCourseObject &&
      selectedCourseObject.className !== selectedClass
    ) {
      setSelectedClass(selectedCourseObject.className);
    }
  }, [selectedCourseObject, selectedClass]);

  useEffect(() => {
    loadGrades();
    loadAttendance();
  }, [loadGrades, loadAttendance]);

  // ======================================
  // SELECTIONNER UN COURS
  // ======================================

  const handleCourseSelection = (courseId) => {
    setSelectedCourse(courseId);

    const course = courses.find(item => item._id === courseId);

    if (course) {
      setSelectedClass(course.className);
    }

    setGradeForm(emptyGrade);
    setAttendanceForm(emptyAttendance);
    setEditingAttendanceId(null);
  };

  // ======================================
  // AJOUTER / MODIFIER UN COURS
  // ======================================

  const saveCourse = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const payload = {
        ...courseForm,
        credits: Number(courseForm.credits) || 0
      };

      if (editingCourseId) {
        await api.put(
          `/teacher-workspace/courses/${editingCourseId}`,
          payload
        );
        notify("Cours modifié avec succès.");
      } else {
        await api.post("/teacher-workspace/courses", payload);
        notify("Cours ajouté avec succès.");
      }

      setCourseForm(emptyCourse);
      setEditingCourseId(null);
      await loadOverview();
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  };

  const editCourse = (course) => {
    setCourseForm({
      title: course.title || "",
      code: course.code || "",
      description: course.description || "",
      className: course.className || "",
      credits: course.credits ?? "",
      duration: course.duration || ""
    });

    setEditingCourseId(course._id);
    setTab("courses");

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelCourseEdit = () => {
    setCourseForm(emptyCourse);
    setEditingCourseId(null);
  };

  // ======================================
  // IMPORTER DES COURS CSV
  // ======================================

  const importCourses = async (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".csv")) {
      setError("Choisis un fichier CSV.");
      e.target.value = "";
      return;
    }

    setLoading(true);
    setMessage("");
    setError("");

    try {
      const csv = await file.text();

      const response = await api.post(
        "/teacher-workspace/courses/import",
        { csv }
      );

      const imported = response.data.imported || 0;
      const errors = response.data.errors || [];

      setMessage(`${imported} cours importé(s).`);

      if (errors.length) {
        setError(
          errors.map(item =>
            `Ligne ${item.line} : ${item.message}`
          ).join(" | ")
        );
      }

      await loadOverview();
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
      e.target.value = "";
    }
  };

  // ======================================
  // AJOUTER / MODIFIER UNE NOTE
  // ======================================

  const saveGrade = async (e) => {
    e.preventDefault();

    if (!selectedCourse) {
      setError("Sélectionne d'abord un cours.");
      return;
    }

    setLoading(true);

    try {
      await api.post("/teacher-workspace/grades", {
        courseId: selectedCourse,
        studentId: gradeForm.studentId,
        score: gradeForm.score,
        semester: gradeForm.semester,
        comments: gradeForm.comments
      });

      notify("Note enregistrée avec succès.");
      setGradeForm(emptyGrade);

      await Promise.all([loadGrades(), loadOverview()]);
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  };

  const editGrade = (grade) => {
    setGradeForm({
      studentId: grade.student?._id || "",
      score: String(grade.score ?? ""),
      semester: grade.semester || "S1",
      comments: grade.comments || ""
    });

    setTab("grades");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // ======================================
  // AJOUTER / MODIFIER UNE PRESENCE
  // ======================================

  const saveAttendance = async (e) => {
    e.preventDefault();

    if (!selectedCourse) {
      setError("Sélectionne d'abord un cours.");
      return;
    }

    setLoading(true);

    const payload = {
      courseId: selectedCourse,
      studentId: attendanceForm.studentId,
      date: attendanceForm.date,
      status: attendanceForm.status,
      reason: attendanceForm.reason
    };

    try {
      if (editingAttendanceId) {
        await api.put(
          `/teacher-workspace/attendance/${editingAttendanceId}`,
          payload
        );
        notify("Présence ou absence modifiée.");
      } else {
        await api.post("/teacher-workspace/attendance", payload);
        notify("Présence ou absence enregistrée.");
      }

      setAttendanceForm(emptyAttendance);
      setEditingAttendanceId(null);

      await Promise.all([loadAttendance(), loadOverview()]);
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  };

  const editAttendance = (record) => {
    setAttendanceForm({
      studentId: record.student?._id || "",
      date: record.date
        ? new Date(record.date).toISOString().slice(0, 10)
        : "",
      status: record.status || "absent",
      reason: record.reason || ""
    });

    setEditingAttendanceId(record._id);
    setTab("attendance");

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelAttendanceEdit = () => {
    setAttendanceForm(emptyAttendance);
    setEditingAttendanceId(null);
  };

  const statusLabel = (status) => {
    if (status === "absent") return "Absent";
    if (status === "late") return "En retard";
    return "Présent";
  };

  return (
    <div className="teacher-workspace">
      <header className="teacher-header">
        <div>
          <h1>Espace Enseignant</h1>
          <p>Gestion des cours, classes, notes et présences</p>
        </div>

        <button
          type="button"
          className="teacher-refresh"
          onClick={() => {
            loadOverview();
            loadStudents();
            loadGrades();
            loadAttendance();
          }}
        >
          Actualiser
        </button>
      </header>

      {message && <div className="teacher-success">{message}</div>}
      {error && <div className="teacher-error">{error}</div>}

      <section className="teacher-stats">
        <div className="teacher-stat">
          <span>Mes cours</span>
          <strong>{statistics.courses || 0}</strong>
        </div>

        <div className="teacher-stat">
          <span>Mes classes</span>
          <strong>{statistics.classes || 0}</strong>
        </div>

        <div className="teacher-stat">
          <span>Étudiants</span>
          <strong>{statistics.students || 0}</strong>
        </div>

        <div className="teacher-stat">
          <span>Notes</span>
          <strong>{statistics.grades || 0}</strong>
        </div>

        <div className="teacher-stat">
          <span>Absences</span>
          <strong>{statistics.absences || 0}</strong>
        </div>
      </section>

      <nav className="teacher-tabs">
        {[
          ["courses", "Mes cours"],
          ["students", "Mes étudiants"],
          ["grades", "Notes"],
          ["attendance", "Présences / Absences"]
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={tab === key ? "active" : ""}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </nav>

      {/* ================================= */}
      {/* COURS */}
      {/* ================================= */}

      {tab === "courses" && (
        <section className="teacher-panel">
          <h2>
            {editingCourseId ? "Modifier un cours" : "Ajouter un cours"}
          </h2>

          <form onSubmit={saveCourse} className="teacher-form">
            <label>
              Nom du cours
              <input
                required
                value={courseForm.title}
                onChange={e => setCourseForm({
                  ...courseForm,
                  title: e.target.value
                })}
                placeholder="Exemple : Mathématiques"
              />
            </label>

            <label>
              Code du cours
              <input
                required
                value={courseForm.code}
                onChange={e => setCourseForm({
                  ...courseForm,
                  code: e.target.value
                })}
                placeholder="Exemple : MATH101"
              />
            </label>

            <label>
              Classe
              <input
                required
                value={courseForm.className}
                onChange={e => setCourseForm({
                  ...courseForm,
                  className: e.target.value
                })}
                placeholder="Exemple : GPIP2"
              />
            </label>

            <label>
              Crédits
              <input
                type="number"
                min="0"
                value={courseForm.credits}
                onChange={e => setCourseForm({
                  ...courseForm,
                  credits: e.target.value
                })}
              />
            </label>

            <label>
              Durée
              <input
                value={courseForm.duration}
                onChange={e => setCourseForm({
                  ...courseForm,
                  duration: e.target.value
                })}
                placeholder="Exemple : 30 heures"
              />
            </label>

            <label className="teacher-full">
              Description
              <textarea
                value={courseForm.description}
                onChange={e => setCourseForm({
                  ...courseForm,
                  description: e.target.value
                })}
                placeholder="Description du cours"
              />
            </label>

            <div className="teacher-form-actions teacher-full">
              <button
                type="submit"
                className="teacher-primary"
                disabled={loading}
              >
                {loading
                  ? "Enregistrement..."
                  : editingCourseId
                    ? "Modifier le cours"
                    : "Ajouter le cours"}
              </button>

              {editingCourseId && (
                <button
                  type="button"
                  className="teacher-secondary"
                  onClick={cancelCourseEdit}
                >
                  Annuler
                </button>
              )}
            </div>
          </form>

          <div className="teacher-import">
            <div>
              <h3>Importer des cours</h3>
              <p>Importer plusieurs cours depuis un fichier CSV.</p>
              <a
                href={`data:text/csv;charset=utf-8,${encodeURIComponent(
                  "title,code,className,description,credits,duration\nMathématiques,MATH101,GPIP2,Cours de mathématiques,4,30\nInformatique,INFO101,GPIP2,Introduction informatique,3,24"
                )}`}
                download="modele-cours.csv"
              >
                Télécharger un modèle CSV
              </a>
            </div>

            <label className="teacher-file-button">
              Choisir un fichier CSV
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={importCourses}
                hidden
              />
            </label>
          </div>

          <h2>Liste de mes cours</h2>

          <div className="teacher-table-wrap">
            <table className="teacher-table">
              <thead>
                <tr>
                  <th>Cours</th>
                  <th>Code</th>
                  <th>Classe</th>
                  <th>Crédits</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {courses.map(course => (
                  <tr key={course._id}>
                    <td>{course.title}</td>
                    <td>{course.code}</td>
                    <td>{course.className}</td>
                    <td>{course.credits ?? "-"}</td>
                    <td>
                      <button
                        type="button"
                        onClick={() => editCourse(course)}
                      >
                        Modifier
                      </button>

                      <button
                        type="button"
                        className="teacher-view-button"
                        onClick={() => {
                          handleCourseSelection(course._id);
                          setTab("grades");
                        }}
                      >
                        Voir les notes
                      </button>
                    </td>
                  </tr>
                ))}

                {courses.length === 0 && (
                  <tr>
                    <td colSpan="5">Aucun cours enregistré.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ================================= */}
      {/* ETUDIANTS */}
      {/* ================================= */}

      {tab === "students" && (
        <section className="teacher-panel">
          <h2>Étudiants de mes classes</h2>

          <label className="teacher-filter">
            Choisir une classe
            <select
              value={selectedClass}
              onChange={e => setSelectedClass(e.target.value)}
            >
              <option value="">Choisir une classe</option>
              {classes.map(className => (
                <option key={className} value={className}>
                  {className}
                </option>
              ))}
            </select>
          </label>

          <input
            className="teacher-search"
            placeholder="Rechercher un étudiant..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

          <div className="teacher-table-wrap">
            <table className="teacher-table">
              <thead>
                <tr>
                  <th>Nom</th>
                  <th>Prénom</th>
                  <th>Email</th>
                  <th>Classe</th>
                </tr>
              </thead>

              <tbody>
                {filteredStudents.map(student => (
                  <tr key={student._id}>
                    <td>{student.lastName}</td>
                    <td>{student.firstName}</td>
                    <td>{student.email || "-"}</td>
                    <td>{student.level}</td>
                  </tr>
                ))}

                {filteredStudents.length === 0 && (
                  <tr>
                    <td colSpan="4">
                      Aucun étudiant trouvé dans cette classe.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ================================= */}
      {/* NOTES */}
      {/* ================================= */}

      {tab === "grades" && (
        <section className="teacher-panel">
          <h2>Notes des étudiants</h2>

          <label className="teacher-filter">
            Choisir un cours
            <select
              value={selectedCourse}
              onChange={e => handleCourseSelection(e.target.value)}
            >
              <option value="">Choisir un cours</option>
              {courses.map(course => (
                <option key={course._id} value={course._id}>
                  {course.title} — {course.className}
                </option>
              ))}
            </select>
          </label>

          <h3>Ajouter ou modifier une note</h3>

          <form onSubmit={saveGrade} className="teacher-form">
            <label>
              Étudiant
              <select
                required
                value={gradeForm.studentId}
                onChange={e => setGradeForm({
                  ...gradeForm,
                  studentId: e.target.value
                })}
              >
                <option value="">Choisir un étudiant</option>
                {students.map(student => (
                  <option key={student._id} value={student._id}>
                    {student.firstName} {student.lastName}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Note sur 20
              <input
                type="number"
                min="0"
                max="20"
                step="0.25"
                required
                value={gradeForm.score}
                onChange={e => setGradeForm({
                  ...gradeForm,
                  score: e.target.value
                })}
              />
            </label>

            <label>
              Semestre
              <input
                value={gradeForm.semester}
                onChange={e => setGradeForm({
                  ...gradeForm,
                  semester: e.target.value
                })}
                placeholder="S1"
              />
            </label>

            <label>
              Commentaire
              <input
                value={gradeForm.comments}
                onChange={e => setGradeForm({
                  ...gradeForm,
                  comments: e.target.value
                })}
                placeholder="Commentaire"
              />
            </label>

            <div className="teacher-form-actions teacher-full">
              <button
                type="submit"
                className="teacher-primary"
                disabled={loading}
              >
                {loading ? "Enregistrement..." : "Enregistrer la note"}
              </button>

              <button
                type="button"
                className="teacher-secondary"
                onClick={() => setGradeForm(emptyGrade)}
              >
                Réinitialiser
              </button>
            </div>
          </form>

          <h3>
            Notes enregistrées
            {selectedCourseObject
              ? ` — ${selectedCourseObject.title}`
              : ""}
          </h3>

          <div className="teacher-table-wrap">
            <table className="teacher-table">
              <thead>
                <tr>
                  <th>Étudiant</th>
                  <th>Classe</th>
                  <th>Note</th>
                  <th>Semestre</th>
                  <th>Commentaire</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {grades.map(grade => (
                  <tr key={grade._id}>
                    <td>
                      {grade.student?.firstName} {grade.student?.lastName}
                    </td>
                    <td>{grade.student?.level || "-"}</td>
                    <td>{grade.score}/20</td>
                    <td>{grade.semester || "-"}</td>
                    <td>{grade.comments || "-"}</td>
                    <td>
                      <button
                        type="button"
                        onClick={() => editGrade(grade)}
                      >
                        Modifier
                      </button>
                    </td>
                  </tr>
                ))}

                {grades.length === 0 && (
                  <tr>
                    <td colSpan="6">
                      Aucune note enregistrée pour ce cours.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ================================= */}
      {/* PRESENCES ET ABSENCES */}
      {/* ================================= */}

      {tab === "attendance" && (
        <section className="teacher-panel">
          <h2>Gestion des présences et absences</h2>

          <label className="teacher-filter">
            Choisir un cours
            <select
              value={selectedCourse}
              onChange={e => handleCourseSelection(e.target.value)}
            >
              <option value="">Choisir un cours</option>
              {courses.map(course => (
                <option key={course._id} value={course._id}>
                  {course.title} — {course.className}
                </option>
              ))}
            </select>
          </label>

          <h3>
            {editingAttendanceId
              ? "Modifier un enregistrement"
              : "Ajouter une présence ou une absence"}
          </h3>

          <form onSubmit={saveAttendance} className="teacher-form">
            <label>
              Étudiant
              <select
                required
                value={attendanceForm.studentId}
                onChange={e => setAttendanceForm({
                  ...attendanceForm,
                  studentId: e.target.value
                })}
              >
                <option value="">Choisir un étudiant</option>
                {students.map(student => (
                  <option key={student._id} value={student._id}>
                    {student.firstName} {student.lastName}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Date
              <input
                type="date"
                required
                value={attendanceForm.date}
                onChange={e => setAttendanceForm({
                  ...attendanceForm,
                  date: e.target.value
                })}
              />
            </label>

            <label>
              Statut
              <select
                value={attendanceForm.status}
                onChange={e => setAttendanceForm({
                  ...attendanceForm,
                  status: e.target.value
                })}
              >
                <option value="absent">Absent</option>
                <option value="late">En retard</option>
                <option value="present">Présent</option>
              </select>
            </label>

            <label>
              Motif / commentaire
              <input
                value={attendanceForm.reason}
                onChange={e => setAttendanceForm({
                  ...attendanceForm,
                  reason: e.target.value
                })}
                placeholder="Motif ou commentaire"
              />
            </label>

            <div className="teacher-form-actions teacher-full">
              <button
                type="submit"
                className="teacher-primary"
                disabled={loading}
              >
                {loading
                  ? "Enregistrement..."
                  : editingAttendanceId
                    ? "Modifier l'enregistrement"
                    : "Enregistrer"}
              </button>

              {editingAttendanceId && (
                <button
                  type="button"
                  className="teacher-secondary"
                  onClick={cancelAttendanceEdit}
                >
                  Annuler
                </button>
              )}
            </div>
          </form>

          <h3>Historique des présences et absences</h3>

          <div className="teacher-table-wrap">
            <table className="teacher-table">
              <thead>
                <tr>
                  <th>Étudiant</th>
                  <th>Cours</th>
                  <th>Date</th>
                  <th>Statut</th>
                  <th>Motif</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {attendance.map(record => (
                  <tr key={record._id}>
                    <td>
                      {record.student?.firstName} {record.student?.lastName}
                    </td>
                    <td>{record.course?.title || "-"}</td>
                    <td>
                      {new Date(record.date).toLocaleDateString("fr-FR")}
                    </td>
                    <td>
                      <span className={`attendance-status ${record.status}`}>
                        {statusLabel(record.status)}
                      </span>
                    </td>
                    <td>{record.reason || "-"}</td>
                    <td>
                      <button
                        type="button"
                        onClick={() => editAttendance(record)}
                      >
                        Modifier
                      </button>
                    </td>
                  </tr>
                ))}

                {attendance.length === 0 && (
                  <tr>
                    <td colSpan="6">
                      Aucun enregistrement pour ce cours.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
