// routes/submissionRoutes.js — mounted at /api/submissions.

const express = require("express");
const {
  createSubmission,
  getMySubmissions,
  getSubmissions,
  getSubmission,
  reviewSubmission,
} = require("../controllers/submissionController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();
const staff = authorize("admin", "teacher");

router.use(protect);

router.post("/", authorize("student"), createSubmission);
router.get("/me", authorize("student"), getMySubmissions);
router.get("/", staff, getSubmissions);
router.get("/:id", getSubmission); // access checked in the controller
router.put("/:id/review", staff, reviewSubmission);

module.exports = router;
