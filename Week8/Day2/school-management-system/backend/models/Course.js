import mongoose from "mongoose";

const courseSchema = new mongoose.Schema({
  title: { type: String, required: true },
  code: { type: String, required: true, unique: true },
  description: String,
  className: {
  type: String,
  trim: true,
  default: ""
},
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher" },
  students: [{ type: mongoose.Schema.Types.ObjectId, ref: "Student" }],
  credits: { type: Number, default: 0 },
  duration: String,
  tags: [String],
  image: String,
  status: { type: String, default: "active" }
}, { timestamps: true });

export default mongoose.models.Course || mongoose.model("Course", courseSchema);
