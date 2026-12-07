import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: String,
  status: { type: String, default: "pending" }
}, { timestamps: true });

export default mongoose.models.Review || mongoose.model("Review", reviewSchema);
