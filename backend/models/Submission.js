// models/Submission.js
// A student's answer to one assignment. A teacher reviews it and gives a grade.
// Each student can have at most ONE submission per assignment.

const mongoose = require("mongoose");

const submissionSchema = new mongoose.Schema(
  {
    assignment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Assignment",
      required: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    content: { type: String, trim: true, default: "" }, // written answer
    fileUrl: { type: String, trim: true, default: "" }, // link to a file (Drive, GitHub…)
    status: {
      type: String,
      enum: ["pending", "reviewed"],
      default: "pending",
    },
    grade: { type: Number, min: [0, "Grade cannot be negative"], default: null },
    feedback: { type: String, trim: true, default: "" },
    isLate: { type: Boolean, default: false },
    submittedAt: { type: Date, default: Date.now },
    reviewedAt: { type: Date },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

submissionSchema.index({ assignment: 1, student: 1 }, { unique: true });
submissionSchema.index({ submittedAt: -1 });

module.exports = mongoose.model("Submission", submissionSchema);
