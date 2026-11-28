// controllers/userController.js
// User Management (admin only): list, create, edit, delete any account.

const User = require("../models/User");
const Assignment = require("../models/Assignment");
const Submission = require("../models/Submission");
const { searchRegex, getPagination, sendPaginated, requireValidId, isValidId } = require("../utils/query");

// Checks that an id belongs to an existing teacher (used when linking a student)
const checkTeacher = async (res, teacherId) => {
  if (!teacherId) return null;
  if (!isValidId(teacherId)) {
    res.status(400);
    throw new Error("Invalid teacher id");
  }
  const teacher = await User.findOne({ _id: teacherId, role: "teacher" });
  if (!teacher) {
    res.status(400);
    throw new Error("Selected teacher does not exist");
  }
  return teacher._id;
};

// GET /api/users?role=&status=&search=&page=&limit=
const getUsers = async (req, res) => {
  const { role, status, search } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (status) filter.status = status;
  const regex = searchRegex(search);
  if (regex) filter.$or = [{ name: regex }, { email: regex }];

  const paging = getPagination(req.query);
  const [users, total] = await Promise.all([
    User.find(filter)
      .populate("teacher", "name email")
      .sort({ createdAt: -1 })
      .skip(paging.skip)
      .limit(paging.limit),
    User.countDocuments(filter),
  ]);

  sendPaginated(res, users, total, paging);
};

// GET /api/users/:id
const getUser = async (req, res) => {
  requireValidId(res, req.params.id);
  const user = await User.findById(req.params.id).populate("teacher", "name email");
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }
  res.json({ success: true, data: user });
};

// POST /api/users
const createUser = async (req, res) => {
  const { name, email, password, role = "student", phone, status, teacher } = req.body || {};
  if (!name || !email || !password) {
    res.status(400);
    throw new Error("Name, email and password are required");
  }

  const teacherId = role === "student" ? await checkTeacher(res, teacher) : null;
  const user = await User.create({ name, email, password, role, phone, status, teacher: teacherId });
  await user.populate("teacher", "name email");

  res.status(201).json({ success: true, data: user });
};

// PUT /api/users/:id   (password is optional: only changed when sent)
const updateUser = async (req, res) => {
  requireValidId(res, req.params.id);
  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  const { name, email, password, role, phone, status, teacher } = req.body || {};
  const isSelf = user._id.equals(req.user._id);

  // An admin must not lock themselves out
  if (isSelf && ((role && role !== "admin") || status === "inactive")) {
    res.status(400);
    throw new Error("You cannot remove your own admin role or deactivate yourself");
  }

  const oldRole = user.role;
  if (name !== undefined) user.name = name;
  if (email !== undefined) user.email = email;
  if (phone !== undefined) user.phone = phone;
  if (status !== undefined) user.status = status;
  if (role !== undefined) user.role = role;
  if (password) user.password = password; // hashed by the model's pre-save hook

  if (user.role === "student") {
    if (teacher !== undefined) user.teacher = await checkTeacher(res, teacher);
  } else {
    user.teacher = null;
  }

  await user.save();

  // A teacher who is no longer a teacher can't keep students
  if (oldRole === "teacher" && user.role !== "teacher") {
    await User.updateMany({ teacher: user._id }, { teacher: null });
  }

  await user.populate("teacher", "name email");
  res.json({ success: true, data: user });
};

// DELETE /api/users/:id
const deleteUser = async (req, res) => {
  requireValidId(res, req.params.id);
  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }
  if (user._id.equals(req.user._id)) {
    res.status(400);
    throw new Error("You cannot delete your own account");
  }

  if (user.role === "teacher") {
    // Protect real work: a teacher who owns assignments should be deactivated instead
    const owned = await Assignment.countDocuments({ createdBy: user._id });
    if (owned > 0) {
      res.status(409);
      throw new Error(
        `This teacher owns ${owned} assignment(s). Delete those first, or set the teacher to inactive instead.`
      );
    }
    await User.updateMany({ teacher: user._id }, { teacher: null });
  }

  if (user.role === "student") {
    await Submission.deleteMany({ student: user._id });
    await Assignment.updateMany({ students: user._id }, { $pull: { students: user._id } });
  }

  await user.deleteOne();
  res.json({ success: true, message: "User deleted" });
};

module.exports = { getUsers, getUser, createUser, updateUser, deleteUser, checkTeacher };
