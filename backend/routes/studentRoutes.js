// routes/studentRoutes.js — mounted at /api/students.
// Admin: all students. Teacher: only their own (filtered in the controller).

const express = require("express");
const { getStudents } = require("../controllers/studentController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", protect, authorize("admin", "teacher"), getStudents);

module.exports = router;
