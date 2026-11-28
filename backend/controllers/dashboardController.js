// controllers/dashboardController.js
// Everything the Overview pages show. All numbers come from the database.
//   GET /api/dashboard/stats     -> stat cards (different per role)
//   GET /api/dashboard/trends    -> submissions per day, this period vs previous period
//   GET /api/dashboard/activity  -> recent activity feed

const User = require("../models/User");
const Assignment = require("../models/Assignment");
const Submission = require("../models/Submission");

const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (n) => new Date(Date.now() - n * DAY);

// { value, recent } where "recent" = how many were added in the last 30 days
const stat = async (Model, filter, dateField = "createdAt") => {
  const [value, recent] = await Promise.all([
    Model.countDocuments(filter),
    Model.countDocuments({ ...filter, [dateField]: { $gte: daysAgo(30) } }),
  ]);
  return { value, recent };
};

// Submissions the logged-in user is allowed to count
const submissionScope = async (user) => {
  if (user.role === "teacher") {
    return { assignment: { $in: await Assignment.find({ createdBy: user._id }).distinct("_id") } };
  }
  if (user.role === "student") return { student: user._id };
  return {};
};

// GET /api/dashboard/stats
const getStats = async (req, res) => {
  const { user } = req;
  let stats;

  if (user.role === "admin") {
    const [totalStudents, totalTeachers, totalAssignments, totalSubmissions, pendingSubmissions, reviewedSubmissions] =
      await Promise.all([
        stat(User, { role: "student" }),
        stat(User, { role: "teacher" }),
        stat(Assignment, {}),
        stat(Submission, {}, "submittedAt"),
        stat(Submission, { status: "pending" }, "submittedAt"),
        stat(Submission, { status: "reviewed" }, "submittedAt"),
      ]);
    stats = { totalStudents, totalTeachers, totalAssignments, totalSubmissions, pendingSubmissions, reviewedSubmissions };
  }

  if (user.role === "teacher") {
    const scope = await submissionScope(user);
    const [assignedStudents, assignmentsCreated, pendingSubmissions, reviewedSubmissions] = await Promise.all([
      stat(User, { role: "student", teacher: user._id }),
      stat(Assignment, { createdBy: user._id }),
      stat(Submission, { ...scope, status: "pending" }, "submittedAt"),
      stat(Submission, { ...scope, status: "reviewed" }, "submittedAt"),
    ]);
    stats = { assignedStudents, assignmentsCreated, pendingSubmissions, reviewedSubmissions };
  }

  if (user.role === "student") {
    const mySubs = await Submission.find({ student: user._id }).populate("assignment", "totalMarks");
    const submittedIds = mySubs.map((s) => s.assignment?._id).filter(Boolean);
    const reviewed = mySubs.filter((s) => s.status === "reviewed" && s.assignment);
    const [available, overdue] = await Promise.all([
      stat(Assignment, { students: user._id }),
      Assignment.countDocuments({ students: user._id, _id: { $nin: submittedIds }, dueDate: { $lt: new Date() } }),
    ]);
    const avgScore = reviewed.length
      ? Math.round(reviewed.reduce((sum, s) => sum + (s.grade / s.assignment.totalMarks) * 100, 0) / reviewed.length)
      : null;

    stats = {
      availableAssignments: available,
      pendingAssignments: { value: Math.max(0, available.value - mySubs.length), overdue },
      submittedAssignments: { value: mySubs.length, awaitingReview: mySubs.length - reviewed.length },
      reviewedAssignments: { value: reviewed.length, avgScore },
    };
  }

  res.json({ success: true, role: user.role, stats });
};

// GET /api/dashboard/trends?range=7|30|90
const getTrends = async (req, res) => {
  const range = [7, 30, 90].includes(Number(req.query.range)) ? Number(req.query.range) : 30;
  const scope = await submissionScope(req.user);

  // Start of today (UTC) so each point is a whole day
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const currentStart = new Date(today.getTime() - (range - 1) * DAY);
  const previousStart = new Date(currentStart.getTime() - range * DAY);

  const rows = await Submission.aggregate([
    { $match: { ...scope, submittedAt: { $gte: previousStart } } },
    { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$submittedAt" } }, count: { $sum: 1 } } },
  ]);
  const byDay = Object.fromEntries(rows.map((r) => [r._id, r.count]));
  const key = (date) => date.toISOString().slice(0, 10);

  const points = [];
  for (let i = 0; i < range; i++) {
    const current = new Date(currentStart.getTime() + i * DAY);
    const previous = new Date(previousStart.getTime() + i * DAY);
    points.push({
      date: key(current),
      previousDate: key(previous),
      current: byDay[key(current)] || 0,
      previous: byDay[key(previous)] || 0,
    });
  }

  const currentTotal = points.reduce((s, p) => s + p.current, 0);
  const previousTotal = points.reduce((s, p) => s + p.previous, 0);
  const changePercent = previousTotal ? Math.round(((currentTotal - previousTotal) / previousTotal) * 100) : null;

  res.json({ success: true, range, points, currentTotal, previousTotal, changePercent });
};

// GET /api/dashboard/activity?limit=8
const getActivity = async (req, res) => {
  const { user } = req;
  const limit = Math.min(20, Number(req.query.limit) || 8);
  const scope = await submissionScope(user);

  const assignmentFilter =
    user.role === "teacher" ? { createdBy: user._id } : user.role === "student" ? { students: user._id } : {};

  const [submissions, reviews, assignments, users] = await Promise.all([
    Submission.find(scope)
      .sort({ submittedAt: -1 })
      .limit(limit)
      .populate("student", "name avatar")
      .populate("assignment", "title"),
    Submission.find({ ...scope, status: "reviewed" })
      .sort({ reviewedAt: -1 })
      .limit(limit)
      .populate("student", "name avatar")
      .populate("reviewedBy", "name avatar")
      .populate("assignment", "title totalMarks"),
    Assignment.find(assignmentFilter).sort({ createdAt: -1 }).limit(limit).populate("createdBy", "name avatar"),
    user.role === "admin" ? User.find().sort({ createdAt: -1 }).limit(limit) : [],
  ]);

  const items = [];
  const isStudent = user.role === "student";

  for (const s of submissions) {
    if (!s.student || !s.assignment) continue;
    items.push({
      id: `sub-${s._id}`,
      type: "submission",
      title: isStudent ? "You submitted an assignment" : `${s.student.name} submitted work`,
      description: `${s.assignment.title}${s.isLate ? " (late)" : ""}`,
      actor: s.student,
      date: s.submittedAt,
    });
  }
  for (const s of reviews) {
    if (!s.student || !s.assignment) continue;
    items.push({
      id: `rev-${s._id}`,
      type: "review",
      title: isStudent
        ? "Your submission was graded"
        : `${s.reviewedBy?.name || "A teacher"} reviewed ${s.student.name}'s work`,
      description: `${s.assignment.title}: ${s.grade}/${s.assignment.totalMarks}`,
      actor: s.reviewedBy || s.student,
      date: s.reviewedAt,
    });
  }
  for (const a of assignments) {
    items.push({
      id: `asg-${a._id}`,
      type: "assignment",
      title: isStudent ? "New assignment for you" : `${a.createdBy?.name || "Someone"} created an assignment`,
      description: `${a.title} · due ${a.dueDate.toISOString().slice(0, 10)}`,
      actor: a.createdBy,
      date: a.createdAt,
    });
  }
  for (const u of users) {
    items.push({
      id: `usr-${u._id}`,
      type: "user",
      title: `New ${u.role} account`,
      description: u.name,
      actor: u,
      date: u.createdAt,
    });
  }

  items.sort((a, b) => new Date(b.date) - new Date(a.date));
  res.json({ success: true, data: items.slice(0, limit) });
};

module.exports = { getStats, getTrends, getActivity };
