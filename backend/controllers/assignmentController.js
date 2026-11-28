// controllers/assignmentController.js
// Who sees what:
//   admin   -> every assignment
//   teacher -> assignments they created
//   student -> assignments they were given

const Assignment = require("../models/Assignment");
const Submission = require("../models/Submission");
const User = require("../models/User");
const { searchRegex, getPagination, sendPaginated, requireValidId, isValidId } = require("../utils/query");

// The base filter for the logged-in user's role
const scopeFor = (user) => {
  if (user.role === "teacher") return { createdBy: user._id };
  if (user.role === "student") return { students: user._id };
  return {};
};

// Can this user see this assignment?
const canView = (assignment, user) => {
  if (user.role === "admin") return true;
  if (user.role === "teacher") return assignment.createdBy._id.equals(user._id);
  return assignment.students.some((s) => (s._id || s).equals(user._id));
};

// Can this user change or delete this assignment?
const canEdit = (assignment, user) =>
  user.role === "admin" || (user.role === "teacher" && assignment.createdBy._id.equals(user._id));

// Turns the list of student ids from the form into a checked list.
// - Teacher-owned: only that teacher's students are allowed. Empty list = all of them.
// - Admin-owned:   any student. Empty list = every active student.
const resolveStudents = async (res, owner, studentIds) => {
  const baseFilter = { role: "student" };
  if (owner.role === "teacher") baseFilter.teacher = owner._id;

  if (!Array.isArray(studentIds) || studentIds.length === 0) {
    return User.find({ ...baseFilter, status: "active" }).distinct("_id");
  }

  const unique = [...new Set(studentIds.map(String))];
  if (!unique.every(isValidId)) {
    res.status(400);
    throw new Error("Invalid student id in the list");
  }
  const found = await User.find({ ...baseFilter, _id: { $in: unique } }).distinct("_id");
  if (found.length !== unique.length) {
    res.status(400);
    throw new Error(
      owner.role === "teacher"
        ? "You can only assign work to students linked to this teacher"
        : "Some selected students do not exist"
    );
  }
  return found;
};

// GET /api/assignments?search=&subject=&status=&teacher=&page=&limit=
// status for staff:   upcoming | overdue
// status for student: pending | submitted | reviewed | overdue
const getAssignments = async (req, res) => {
  const { search, subject, status, teacher } = req.query;
  const user = req.user;
  const filter = { ...scopeFor(user) };
  const now = new Date();

  const regex = searchRegex(search);
  if (regex) filter.$or = [{ title: regex }, { subject: regex }];
  if (subject) filter.subject = subject;
  if (user.role === "admin" && teacher && isValidId(teacher)) filter.createdBy = teacher;

  // Student: my own submissions decide the status filter
  let mySubs = [];
  if (user.role === "student") {
    mySubs = await Submission.find({ student: user._id }).select("assignment status grade submittedAt isLate");
    const submittedIds = mySubs.map((s) => s.assignment);
    const reviewedIds = mySubs.filter((s) => s.status === "reviewed").map((s) => s.assignment);

    if (status === "submitted") filter._id = { $in: submittedIds };
    if (status === "reviewed") filter._id = { $in: reviewedIds };
    if (status === "pending") filter._id = { $nin: submittedIds };
    if (status === "overdue") {
      filter._id = { $nin: submittedIds };
      filter.dueDate = { $lt: now };
    }
  } else {
    if (status === "upcoming") filter.dueDate = { $gte: now };
    if (status === "overdue") filter.dueDate = { $lt: now };
  }

  const paging = getPagination(req.query);
  const sort = user.role === "student" ? { dueDate: 1 } : { createdAt: -1 };

  const [assignments, total] = await Promise.all([
    Assignment.find(filter)
      .populate("createdBy", "name email avatar")
      .sort(sort)
      .skip(paging.skip)
      .limit(paging.limit),
    Assignment.countDocuments(filter),
  ]);

  let data;
  if (user.role === "student") {
    const subMap = Object.fromEntries(mySubs.map((s) => [String(s.assignment), s]));
    data = assignments.map((a) => {
      const { students, ...rest } = a.toJSON(); // students don't need the full class list
      return { ...rest, studentCount: students.length, mySubmission: subMap[String(a._id)] || null };
    });
  } else {
    const counts = await Submission.aggregate([
      { $match: { assignment: { $in: assignments.map((a) => a._id) } } },
      {
        $group: {
          _id: "$assignment",
          submitted: { $sum: 1 },
          reviewed: { $sum: { $cond: [{ $eq: ["$status", "reviewed"] }, 1, 0] } },
        },
      },
    ]);
    const countMap = Object.fromEntries(counts.map((c) => [String(c._id), c]));
    data = assignments.map((a) => {
      const c = countMap[String(a._id)] || {};
      return {
        ...a.toJSON(),
        studentCount: a.students.length,
        submittedCount: c.submitted || 0,
        reviewedCount: c.reviewed || 0,
      };
    });
  }

  sendPaginated(res, data, total, paging);
};

// GET /api/assignments/subjects  -> list of subjects for the filter dropdown
const getSubjects = async (req, res) => {
  const subjects = await Assignment.find(scopeFor(req.user)).distinct("subject");
  res.json({ success: true, data: subjects.sort() });
};

// GET /api/assignments/:id
const getAssignment = async (req, res) => {
  requireValidId(res, req.params.id);
  const assignment = await Assignment.findById(req.params.id)
    .populate("createdBy", "name email avatar role")
    .populate("students", "name email avatar");

  if (!assignment || !canView(assignment, req.user)) {
    res.status(404);
    throw new Error("Assignment not found");
  }

  const data = assignment.toJSON();
  if (req.user.role === "student") {
    data.studentCount = data.students.length;
    delete data.students;
    data.mySubmission = await Submission.findOne({ assignment: assignment._id, student: req.user._id });
  }
  res.json({ success: true, data });
};

// POST /api/assignments   (admin, teacher)
// An admin may send "teacher" to create it on that teacher's behalf.
const createAssignment = async (req, res) => {
  const { title, description, subject, dueDate, totalMarks, students, teacher } = req.body || {};

  let owner = req.user;
  if (req.user.role === "admin" && teacher) {
    owner = isValidId(teacher) ? await User.findOne({ _id: teacher, role: "teacher" }) : null;
    if (!owner) {
      res.status(400);
      throw new Error("Selected teacher does not exist");
    }
  }

  const studentIds = await resolveStudents(res, owner, students);
  if (studentIds.length === 0) {
    res.status(400);
    throw new Error("There are no students to assign this to yet");
  }

  const assignment = await Assignment.create({
    title,
    description,
    subject,
    dueDate,
    totalMarks,
    createdBy: owner._id,
    students: studentIds,
  });
  await assignment.populate("createdBy", "name email avatar");

  res.status(201).json({ success: true, data: assignment });
};

// PUT /api/assignments/:id   (owner teacher, admin)
const updateAssignment = async (req, res) => {
  requireValidId(res, req.params.id);
  const assignment = await Assignment.findById(req.params.id).populate("createdBy", "name email avatar role");
  if (!assignment || !canView(assignment, req.user)) {
    res.status(404);
    throw new Error("Assignment not found");
  }
  if (!canEdit(assignment, req.user)) {
    res.status(403);
    throw new Error("Only the owner or an admin can edit this assignment");
  }

  const { title, description, subject, dueDate, totalMarks, students } = req.body || {};
  if (title !== undefined) assignment.title = title;
  if (description !== undefined) assignment.description = description;
  if (subject !== undefined) assignment.subject = subject;
  if (dueDate !== undefined) assignment.dueDate = dueDate;
  if (totalMarks !== undefined) assignment.totalMarks = totalMarks;
  if (students !== undefined) {
    assignment.students = await resolveStudents(res, assignment.createdBy, students);
  }

  await assignment.save();
  res.json({ success: true, data: assignment });
};

// DELETE /api/assignments/:id   (owner teacher, admin) — also removes its submissions
const deleteAssignment = async (req, res) => {
  requireValidId(res, req.params.id);
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment || !canView(assignment, req.user)) {
    res.status(404);
    throw new Error("Assignment not found");
  }
  if (!canEdit(assignment, req.user)) {
    res.status(403);
    throw new Error("Only the owner or an admin can delete this assignment");
  }

  await Submission.deleteMany({ assignment: assignment._id });
  await assignment.deleteOne();
  res.json({ success: true, message: "Assignment and its submissions deleted" });
};

module.exports = {
  getAssignments,
  getSubjects,
  getAssignment,
  createAssignment,
  updateAssignment,
  deleteAssignment,
  scopeFor,
};
