
import mongoose from "mongoose";

const teacherSchema = new mongoose.Schema({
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
  specialization: String,
  department: String,

  status: {
    type: String,
    default: "active"
  }

}, {
  timestamps: true
});

export default mongoose.models.Teacher ||
  mongoose.model("Teacher", teacherSchema);
