// controllers/authController.js
// Register, login, and "who am I" for the logged-in user.

const User = require("../models/User");
const generateToken = require("../utils/generateToken");

// Sends the same response shape for register and login
const sendAuthResponse = (res, statusCode, user) => {
  res.status(statusCode).json({
    success: true,
    token: generateToken(user),
    user, // password is removed by the model's toJSON
  });
};

// POST /api/auth/register  (public)
// Public sign-up always creates a STUDENT account.
// Admins create teacher and admin accounts from User Management (Module 2).
const register = async (req, res) => {
  const { name, email, password } = req.body || {};

  if (!name || !email || !password) {
    res.status(400);
    throw new Error("Name, email and password are required");
  }

  const user = await User.create({ name, email, password, role: "student" });
  sendAuthResponse(res, 201, user);
};

// POST /api/auth/login  (public)
const login = async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    res.status(400);
    throw new Error("Email and password are required");
  }

  // The password is hidden by default, so ask for it here
  const user = await User.findOne({ email: email.toLowerCase().trim() }).select("+password");

  // Same message for "no user" and "wrong password" so attackers can't guess emails
  if (!user || !(await user.matchPassword(password))) {
    res.status(401);
    throw new Error("Invalid email or password");
  }

  if (user.status !== "active") {
    res.status(403);
    throw new Error("Your account is inactive. Contact an administrator.");
  }

  user.lastLogin = new Date();
  await user.save();

  sendAuthResponse(res, 200, user);
};

// GET /api/auth/me  (logged in)
// The frontend calls this on page load to restore the session from a saved token.
const getMe = async (req, res) => {
  const user = await User.findById(req.user._id).populate("teacher", "name email");
  res.json({ success: true, user });
};

// PUT /api/auth/me  (logged in) — update your own name, phone and avatar link
// Role, email and status can only be changed by an admin.
const updateMe = async (req, res) => {
  const { name, phone, avatar } = req.body || {};
  const user = req.user;
  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (avatar !== undefined) {
    if (avatar && !/^https?:\/\/\S+$/i.test(avatar)) {
      res.status(400);
      throw new Error("Avatar must be an image link starting with http:// or https://");
    }
    user.avatar = avatar;
  }
  await user.save();
  await user.populate("teacher", "name email");
  res.json({ success: true, user });
};

// PUT /api/auth/password  (logged in) — body: { currentPassword, newPassword }
const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword) {
    res.status(400);
    throw new Error("Current and new password are required");
  }

  const user = await User.findById(req.user._id).select("+password");
  if (!(await user.matchPassword(currentPassword))) {
    res.status(400);
    throw new Error("Current password is incorrect");
  }

  user.password = newPassword; // validated (min 6) and hashed by the model
  await user.save();
  res.json({ success: true, message: "Password updated" });
};

module.exports = { register, login, getMe, updateMe, changePassword };
