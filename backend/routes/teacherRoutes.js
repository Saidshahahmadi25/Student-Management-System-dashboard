// routes/teacherRoutes.js — mounted at /api/teachers. Admin only.

const express = require("express");
const { getTeachers } = require("../controllers/teacherController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", protect, authorize("admin"), getTeachers);

module.exports = router;
