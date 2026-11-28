// controllers/reportController.js
// GET /api/reports  (admin, teacher)
// Per-assignment results, subject averages, grade spread and top students.
// Teachers only get their own assignments; admins get everything (or ?teacher=<id>).

const mongoose = require("mongoose");
const Assignment = require("../models/Assignment");
const Submission = require("../models/Submission");
const { isValidId } = require("../utils/query");

const pct = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);

const getReport = async (req, res) => {
  const match = {};
  if (req.user.role === "teacher") match.createdBy = req.user._id;
  else if (req.query.teacher && isValidId(req.query.teacher)) {
    match.createdBy = new mongoose.Types.ObjectId(req.query.teacher); // aggregate needs a real ObjectId
  }

  // One row per assignment with its submission numbers
  const rows = await Assignment.aggregate([
    { $match: match },
    { $lookup: { from: "submissions", localField: "_id", foreignField: "assignment", as: "subs" } },
    { $lookup: { from: "users", localField: "createdBy", foreignField: "_id", as: "owner" } },
    {
      $project: {
        title: 1,
        subject: 1,
        dueDate: 1,
        totalMarks: 1,
        owner: { $arrayElemAt: ["$owner.name", 0] },
        assigned: { $size: "$students" },
        submitted: { $size: "$subs" },
        late: { $size: { $filter: { input: "$subs", cond: "$$this.isLate" } } },
        reviewedSubs: { $filter: { input: "$subs", cond: { $eq: ["$$this.status", "reviewed"] } } },
      },
    },
    {
      $project: {
        title: 1, subject: 1, dueDate: 1, totalMarks: 1, owner: 1, assigned: 1, submitted: 1, late: 1,
        reviewed: { $size: "$reviewedSubs" },
        avgGrade: { $avg: "$reviewedSubs.grade" },
      },
    },
    { $sort: { dueDate: -1 } },
  ]);

  const assignments = rows.map((r) => ({
    ...r,
    submissionRate: pct(r.submitted, r.assigned),
    avgScore: r.avgGrade == null ? null : Math.round((r.avgGrade / r.totalMarks) * 100),
  }));

  // Every reviewed submission in scope, as a percentage score
  const scores = await Submission.aggregate([
    { $match: { assignment: { $in: rows.map((r) => r._id) }, status: "reviewed" } },
    { $lookup: { from: "assignments", localField: "assignment", foreignField: "_id", as: "a" } },
    { $unwind: "$a" },
    { $project: { student: 1, score: { $multiply: [{ $divide: ["$grade", "$a.totalMarks"] }, 100] } } },
  ]);

  // Grade spread for the bar chart
  const buckets = [
    { label: "0–49", min: 0, max: 50 },
    { label: "50–59", min: 50, max: 60 },
    { label: "60–69", min: 60, max: 70 },
    { label: "70–79", min: 70, max: 80 },
    { label: "80–89", min: 80, max: 90 },
    { label: "90–100", min: 90, max: 101 },
  ];
  const gradeDistribution = buckets.map((b) => ({
    label: b.label,
    count: scores.filter((s) => s.score >= b.min && s.score < b.max).length,
  }));

  // Average score per subject
  const subjectMap = {};
  for (const a of assignments) {
    const s = (subjectMap[a.subject] ||= { subject: a.subject, assignments: 0, scoreSum: 0, scored: 0 });
    s.assignments += 1;
    if (a.avgScore != null) {
      s.scoreSum += a.avgScore;
      s.scored += 1;
    }
  }
  const subjects = Object.values(subjectMap).map((s) => ({
    subject: s.subject,
    assignments: s.assignments,
    avgScore: s.scored ? Math.round(s.scoreSum / s.scored) : null,
  }));

  // Top 5 students by average score
  const topStudents = await Submission.aggregate([
    { $match: { _id: { $in: scores.map((s) => s._id) } } },
    { $lookup: { from: "assignments", localField: "assignment", foreignField: "_id", as: "a" } },
    { $unwind: "$a" },
    {
      $group: {
        _id: "$student",
        avgScore: { $avg: { $multiply: [{ $divide: ["$grade", "$a.totalMarks"] }, 100] } },
        reviewed: { $sum: 1 },
      },
    },
    { $sort: { avgScore: -1 } },
    { $limit: 5 },
    { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "u" } },
    { $unwind: "$u" },
    { $project: { name: "$u.name", email: "$u.email", avatar: "$u.avatar", reviewed: 1, avgScore: { $round: ["$avgScore", 0] } } },
  ]);

  const totals = assignments.reduce(
    (t, a) => ({
      assigned: t.assigned + a.assigned,
      submitted: t.submitted + a.submitted,
      reviewed: t.reviewed + a.reviewed,
      late: t.late + a.late,
    }),
    { assigned: 0, submitted: 0, reviewed: 0, late: 0 }
  );

  res.json({
    success: true,
    data: {
      summary: {
        totalAssignments: assignments.length,
        submissionRate: pct(totals.submitted, totals.assigned),
        reviewRate: pct(totals.reviewed, totals.submitted),
        onTimeRate: totals.submitted ? pct(totals.submitted - totals.late, totals.submitted) : null,
        avgScore: scores.length ? Math.round(scores.reduce((s, x) => s + x.score, 0) / scores.length) : null,
        ...totals,
      },
      assignments,
      subjects,
      gradeDistribution,
      topStudents,
    },
  });
};

module.exports = { getReport };
