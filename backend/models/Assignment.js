// models/Assignment.js
// A piece of work a teacher (or admin) sets for a group of students.

const mongoose = require("mongoose");

const assignmentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      maxlength: 120,
    },
    description: { type: String, trim: true, default: "" },
    subject: { type: String, trim: true, default: "General" },
    dueDate: {
      type: Date,
      required: [true, "Due date is required"],
    },
    totalMarks: {
      type: Number,
      default: 100,
      min: [1, "Total marks must be at least 1"],
    },
    // The teacher who owns this assignment (an admin can also own one)
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // Students who must complete it
    students: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

assignmentSchema.index({ createdBy: 1 });
assignmentSchema.index({ students: 1 });

module.exports = mongoose.model("Assignment", assignmentSchema);
