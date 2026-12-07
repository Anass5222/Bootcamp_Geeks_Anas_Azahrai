import { Grade } from "../models/index.js";

export const getGrades = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Number(req.query.limit) || 6);

    const [grades, total] = await Promise.all([
      Grade.find()
        .populate("student")
        .populate("course")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Grade.countDocuments()
    ]);

    res.json({
      grades,
      total,
      page,
      pages: Math.ceil(total / limit)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getGradeById = async (req, res) => {
  try {
    const grade = await Grade.findById(req.params.id)
      .populate("student")
      .populate("course");

    if (!grade) {
      return res.status(404).json({ message: "Note introuvable." });
    }

    res.json(grade);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createGrade = async (req, res) => {
  try {
    const grade = await Grade.create(req.body);
    const populatedGrade = await grade.populate(["student", "course"]);

    res.status(201).json(populatedGrade);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const updateGrade = async (req, res) => {
  try {
    const grade = await Grade.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    )
      .populate("student")
      .populate("course");

    if (!grade) {
      return res.status(404).json({ message: "Note introuvable." });
    }

    res.json(grade);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteGrade = async (req, res) => {
  try {
    const grade = await Grade.findByIdAndDelete(req.params.id);

    if (!grade) {
      return res.status(404).json({ message: "Note introuvable." });
    }

    res.json({ message: "Note supprimée avec succès." });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
