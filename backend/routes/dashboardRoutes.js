// routes/dashboardRoutes.js — mounted at /api/dashboard. Any logged-in role;
// the controller returns numbers scoped to that role.

const express = require("express");
const { getStats, getTrends, getActivity } = require("../controllers/dashboardController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);
router.get("/stats", getStats);
router.get("/trends", getTrends);
router.get("/activity", getActivity);

module.exports = router;
