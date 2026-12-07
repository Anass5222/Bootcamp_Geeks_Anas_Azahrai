import { Review } from "../models/index.js";

export const getReviews = async (req, res) => {
  try {
    const reviews = await Review.find()
      .populate("student")
      .sort({ createdAt: -1 });

    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getReviewById = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id)
      .populate("student");

    if (!review) {
      return res.status(404).json({ message: "Avis introuvable." });
    }

    res.json(review);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createReview = async (req, res) => {
  try {
    const review = await Review.create({
      ...req.body,
      student: req.user.role === "student"
        ? req.user.id
        : req.body.student
    });

    await review.populate("student");

    res.status(201).json(review);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const updateReview = async (req, res) => {
  try {
    const review = await Review.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate("student");

    if (!review) {
      return res.status(404).json({ message: "Avis introuvable." });
    }

    res.json(review);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteReview = async (req, res) => {
  try {
    const review = await Review.findByIdAndDelete(req.params.id);

    if (!review) {
      return res.status(404).json({ message: "Avis introuvable." });
    }

    res.json({ message: "Avis supprimé avec succès." });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
