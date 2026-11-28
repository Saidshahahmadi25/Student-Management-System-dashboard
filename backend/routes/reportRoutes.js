// routes/reportRoutes.js — mounted at /api/reports. Admin and teacher.

const express = require("express");
const { getReport } = require("../controllers/reportController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", protect, authorize("admin", "teacher"), getReport);

module.exports = router;
