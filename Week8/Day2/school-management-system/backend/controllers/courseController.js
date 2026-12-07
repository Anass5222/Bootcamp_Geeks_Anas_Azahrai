import { Course } from "../models/index.js";

export const getCourses = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Number(req.query.limit) || 6);
    const search = req.query.search || "";

    const filter = search
      ? {
          $or: [
            { title: { $regex: search, $options: "i" } },
            { code: { $regex: search, $options: "i" } },
            { description: { $regex: search, $options: "i" } }
          ]
        }
      : {};

    const [courses, total] = await Promise.all([
      Course.find(filter)
        .populate("teacher")
        .populate("students")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Course.countDocuments(filter)
    ]);

    res.json({
      courses,
      total,
      page,
      pages: Math.ceil(total / limit)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getCourseById = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate("teacher")
      .populate("students");

    if (!course) {
      return res.status(404).json({
        message: "Cours introuvable."
      });
    }

    res.json(course);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createCourse = async (req, res) => {
  try {
    const course = await Course.create(req.body);
    const populatedCourse = await course.populate(["teacher", "students"]);

    res.status(201).json(populatedCourse);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const updateCourse = async (req, res) => {
  try {
    const course = await Course.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    )
      .populate("teacher")
      .populate("students");

    if (!course) {
      return res.status(404).json({
        message: "Cours introuvable."
      });
    }

    res.json(course);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteCourse = async (req, res) => {
  try {
    const course = await Course.findByIdAndDelete(req.params.id);

    if (!course) {
      return res.status(404).json({
        message: "Cours introuvable."
      });
    }

    res.json({
      message: "Cours supprimé avec succès."
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
