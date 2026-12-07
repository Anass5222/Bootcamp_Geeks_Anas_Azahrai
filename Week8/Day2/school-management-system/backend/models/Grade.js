import mongoose from "mongoose";

const gradeSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
  score: { type: Number, required: true, min: 0, max: 20 },
  semester: String,
  comments: String
}, { timestamps: true });

gradeSchema.index({ student: 1, course: 1 }, { unique: true });

export default mongoose.models.Grade || mongoose.model("Grade", gradeSchema);
