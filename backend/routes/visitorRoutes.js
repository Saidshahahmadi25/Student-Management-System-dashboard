// routes/visitorRoutes.js — mounted at /api/visitors. Admin only.
// Note: /stats, /daily and /export must come before /:id, otherwise
// Express would treat the word "stats" as a visitor id.

const express = require("express");
const {
  getVisitors,
  exportVisitors,
  getVisitorStats,
  getVisitorDaily,
  createVisitor,
  updateVisitor,
  checkOutVisitor,
  deleteVisitor,
} = require("../controllers/visitorController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect, authorize("admin"));

router.route("/").get(getVisitors).post(createVisitor);
router.get("/stats", getVisitorStats);
router.get("/daily", getVisitorDaily);
router.get("/export", exportVisitors);
router.route("/:id").put(updateVisitor).delete(deleteVisitor);
router.patch("/:id/checkout", checkOutVisitor);

module.exports = router;
