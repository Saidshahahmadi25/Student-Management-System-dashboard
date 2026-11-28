// controllers/submissionController.js
// Students submit work; teachers (for their own assignments) and admins review it.

const Submission = require("../models/Submission");
const Assignment = require("../models/Assignment");
const User = require("../models/User");
const { searchRegex, getPagination, sendPaginated, requireValidId, isValidId } = require("../utils/query");

const ASSIGNMENT_FIELDS = "title subject description dueDate totalMarks createdBy";

const isHttpUrl = (value) => /^https?:\/\/\S+$/i.test(value);

// POST /api/submissions   (student)
// Submitting again before the teacher reviews it replaces the earlier answer.
const createSubmission = async (req, res) => {
  const { assignment: assignmentId, content = "", fileUrl = "" } = req.body || {};

  requireValidId(res, assignmentId, "assignment id");
  if (!content.trim() && !fileUrl.trim()) {
    res.status(400);
    throw new Error("Write an answer or add a file link before submitting");
  }
  if (fileUrl.trim() && !isHttpUrl(fileUrl.trim())) {
    res.status(400);
    throw new Error("File link must start with http:// or https://");
  }

  const assignment = await Assignment.findOne({ _id: assignmentId, students: req.user._id });
  if (!assignment) {
    res.status(404);
    throw new Error("Assignment not found or not assigned to you");
  }

  let submission = await Submission.findOne({ assignment: assignment._id, student: req.user._id });
  if (submission && submission.status === "reviewed") {
    res.status(409);
    throw new Error("This submission has already been reviewed and can't be changed");
  }

  const isUpdate = Boolean(submission);
  if (!submission) submission = new Submission({ assignment: assignment._id, student: req.user._id });

  submission.content = content;
  submission.fileUrl = fileUrl;
  submission.submittedAt = new Date();
  submission.isLate = submission.submittedAt > assignment.dueDate;
  await submission.save();

  await submission.populate("assignment", ASSIGNMENT_FIELDS);
  res.status(isUpdate ? 200 : 201).json({ success: true, data: submission });
};

// GET /api/submissions/me?status=&search=&page=&limit=   (student)
const getMySubmissions = async (req, res) => {
  const { status, search } = req.query;
  const filter = { student: req.user._id };
  if (status) filter.status = status;

  const regex = searchRegex(search);
  if (regex) {
    filter.assignment = { $in: await Assignment.find({ title: regex }).distinct("_id") };
  }

  const paging = getPagination(req.query);
  const [submissions, total] = await Promise.all([
    Submission.find(filter)
      .populate({ path: "assignment", select: ASSIGNMENT_FIELDS, populate: { path: "createdBy", select: "name" } })
      .populate("reviewedBy", "name")
      .sort({ submittedAt: -1 })
      .skip(paging.skip)
      .limit(paging.limit),
    Submission.countDocuments(filter),
  ]);

  sendPaginated(res, submissions, total, paging);
};

// GET /api/submissions?status=&assignment=&search=&late=&page=&limit=   (admin, teacher)
const getSubmissions = async (req, res) => {
  const { status, assignment, search, late } = req.query;
  const filter = {};

  // Teachers only see submissions for assignments they own
  if (req.user.role === "teacher") {
    const mine = await Assignment.find({ createdBy: req.user._id }).distinct("_id");
    filter.assignment = { $in: mine };
  }
  if (assignment && isValidId(assignment)) {
    filter.assignment = filter.assignment
      ? { $in: filter.assignment.$in.filter((id) => id.equals(assignment)) }
      : assignment;
  }
  if (status) filter.status = status;
  if (late === "true") filter.isLate = true;

  const regex = searchRegex(search);
  if (regex) {
    const studentIds = await User.find({ role: "student", $or: [{ name: regex }, { email: regex }] }).distinct("_id");
    filter.student = { $in: studentIds };
  }

  const paging = getPagination(req.query);
  const [submissions, total] = await Promise.all([
    Submission.find(filter)
      .populate("student", "name email avatar")
      .populate("assignment", ASSIGNMENT_FIELDS)
      .populate("reviewedBy", "name")
      .sort({ status: 1, submittedAt: -1 }) // pending first
      .skip(paging.skip)
      .limit(paging.limit),
    Submission.countDocuments(filter),
  ]);

  sendPaginated(res, submissions, total, paging);
};

// Loads one submission and checks the user may see it
const loadSubmission = async (req, res) => {
  requireValidId(res, req.params.id);
  const submission = await Submission.findById(req.params.id)
    .populate("student", "name email avatar")
    .populate("assignment", ASSIGNMENT_FIELDS)
    .populate("reviewedBy", "name");

  const { user } = req;
  const allowed =
    submission &&
    submission.assignment &&
    submission.student &&
    (user.role === "admin" ||
      (user.role === "student" && submission.student._id.equals(user._id)) ||
      (user.role === "teacher" && submission.assignment.createdBy.equals(user._id)));

  if (!allowed) {
    res.status(404);
    throw new Error("Submission not found");
  }
  return submission;
};

// GET /api/submissions/:id
const getSubmission = async (req, res) => {
  const submission = await loadSubmission(req, res);
  res.json({ success: true, data: submission });
};

// PUT /api/submissions/:id/review   (owner teacher, admin)  body: { grade, feedback }
const reviewSubmission = async (req, res) => {
  const submission = await loadSubmission(req, res);
  const { grade, feedback = "" } = req.body || {};
  const max = submission.assignment.totalMarks;
  const value = Number(grade);

  if (grade === undefined || grade === "" || Number.isNaN(value) || value < 0 || value > max) {
    res.status(400);
    throw new Error(`Grade must be a number between 0 and ${max}`);
  }

  submission.grade = value;
  submission.feedback = feedback;
  submission.status = "reviewed";
  submission.reviewedAt = new Date();
  submission.reviewedBy = req.user._id;
  await submission.save();
  await submission.populate("reviewedBy", "name");

  res.json({ success: true, data: submission });
};

module.exports = { createSubmission, getMySubmissions, getSubmissions, getSubmission, reviewSubmission };
