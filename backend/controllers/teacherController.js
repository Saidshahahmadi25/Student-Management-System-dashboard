// controllers/teacherController.js
// Teacher list for admins, with how many students and assignments each teacher has.

const User = require("../models/User");
const Assignment = require("../models/Assignment");
const { searchRegex, getPagination, sendPaginated } = require("../utils/query");

// GET /api/teachers?search=&status=&page=&limit=
const getTeachers = async (req, res) => {
  const { search, status } = req.query;
  const filter = { role: "teacher" };
  if (status) filter.status = status;
  const regex = searchRegex(search);
  if (regex) filter.$or = [{ name: regex }, { email: regex }];

  const paging = getPagination(req.query);
  const [teachers, total] = await Promise.all([
    User.find(filter).sort({ name: 1 }).skip(paging.skip).limit(paging.limit),
    User.countDocuments(filter),
  ]);

  const ids = teachers.map((t) => t._id);
  const [studentCounts, assignmentCounts] = await Promise.all([
    User.aggregate([
      { $match: { role: "student", teacher: { $in: ids } } },
      { $group: { _id: "$teacher", count: { $sum: 1 } } },
    ]),
    Assignment.aggregate([
      { $match: { createdBy: { $in: ids } } },
      { $group: { _id: "$createdBy", count: { $sum: 1 } } },
    ]),
  ]);

  const toMap = (rows) => Object.fromEntries(rows.map((r) => [String(r._id), r.count]));
  const studentMap = toMap(studentCounts);
  const assignmentMap = toMap(assignmentCounts);

  const data = teachers.map((t) => ({
    ...t.toJSON(),
    studentCount: studentMap[String(t._id)] || 0,
    assignmentCount: assignmentMap[String(t._id)] || 0,
  }));

  sendPaginated(res, data, total, paging);
};

module.exports = { getTeachers };
