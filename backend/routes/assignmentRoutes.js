// routes/assignmentRoutes.js — mounted at /api/assignments.
// Everyone logged in can read (each role sees only its own scope);
// only admins and teachers can create, edit or delete.

const express = require("express");
const {
  getAssignments,
  getSubjects,
  getAssignment,
  createAssignment,
  updateAssignment,
  deleteAssignment,
} = require("../controllers/assignmentController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();
const staff = authorize("admin", "teacher");

router.use(protect);

router.route("/").get(getAssignments).post(staff, createAssignment);
router.get("/subjects", getSubjects);
router.route("/:id").get(getAssignment).put(staff, updateAssignment).delete(staff, deleteAssignment);

module.exports = router;
