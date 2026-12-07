
import mongoose from "mongoose";

const studentSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    unique: true,
    sparse: true
  },

  firstName: {
    type: String,
    required: true,
    trim: true
  },

  lastName: {
    type: String,
    required: true,
    trim: true
  },

  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },

  phone: String,
  level: String,

  status: {
    type: String,
    default: "active"
  },

  enrollmentDate: {
    type: Date,
    default: Date.now
  },

  courses: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "Course"
  }]

}, {
  timestamps: true
});

export default mongoose.models.Student ||
  mongoose.model("Student", studentSchema);

