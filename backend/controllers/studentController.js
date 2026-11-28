// controllers/studentController.js
// Student lists. Admin sees every student; a teacher sees only their own students.
// Each student row also gets real progress numbers (assigned, submitted, average score).

const User = require("../models/User");
const Assignment = require("../models/Assignment");
const Submission = require("../models/Submission");
const { searchRegex, getPagination, sendPaginated, isValidId } = require("../utils/query");

// Adds assigned / submitted / reviewed / avgScore to a list of students
const addProgress = async (students) => {
  const ids = students.map((s) => s._id);

  const [assigned, submitted] = await Promise.all([
    Assignment.aggregate([
      { $match: { students: { $in: ids } } },
      { $unwind: "$students" },
      { $match: { students: { $in: ids } } },
      { $group: { _id: "$students", count: { $sum: 1 } } },
    ]),
    Submission.aggregate([
      { $match: { student: { $in: ids } } },
      { $lookup: { from: "assignments", localField: "assignment", foreignField: "_id", as: "a" } },
      { $unwind: "$a" },
      {
        $group: {
          _id: "$student",
          submitted: { $sum: 1 },
          reviewed: { $sum: { $cond: [{ $eq: ["$status", "reviewed"] }, 1, 0] } },
          avgScore: {
            $avg: {
              $cond: [
                { $eq: ["$status", "reviewed"] },
                { $multiply: [{ $divide: ["$grade", "$a.totalMarks"] }, 100] },
                null,
              ],
            },
          },
        },
      },
    ]),
  ]);

  const assignedMap = Object.fromEntries(assigned.map((a) => [String(a._id), a.count]));
  const subMap = Object.fromEntries(submitted.map((s) => [String(s._id), s]));

  return students.map((student) => {
    const s = subMap[String(student._id)] || {};
    return {
      ...student.toJSON(),
      progress: {
        assigned: assignedMap[String(student._id)] || 0,
        submitted: s.submitted || 0,
        reviewed: s.reviewed || 0,
        avgScore: s.avgScore == null ? null : Math.round(s.avgScore),
      },
    };
  });
};

// GET /api/students?search=&status=&teacher=&page=&limit=
const getStudents = async (req, res) => {
  const { search, status, teacher } = req.query;
  const filter = { role: "student" };

  if (req.user.role === "teacher") {
    filter.teacher = req.user._id; // teachers only ever see their own students
  } else if (teacher === "none") {
    filter.teacher = null;
  } else if (teacher && isValidId(teacher)) {
    filter.teacher = teacher;
  }

  if (status) filter.status = status;
  const regex = searchRegex(search);
  if (regex) filter.$or = [{ name: regex }, { email: regex }];

  const paging = getPagination(req.query);
  const [students, total] = await Promise.all([
    User.find(filter)
      .populate("teacher", "name email")
      .sort({ name: 1 })
      .skip(paging.skip)
      .limit(paging.limit),
    User.countDocuments(filter),
  ]);

  sendPaginated(res, await addProgress(students), total, paging);
};

module.exports = { getStudents };
