// controllers/visitorController.js
// The front-desk visitor register (admin only).
//
//   GET    /api/visitors            -> list, filtered by date range / search / purpose / status
//   GET    /api/visitors/export     -> same filters, every matching row (for CSV download)
//   GET    /api/visitors/stats      -> numbers for the stat cards + purpose and hour breakdowns
//   GET    /api/visitors/daily      -> visitors per day for the chart (this period vs previous)
//   POST   /api/visitors            -> add a visitor (check-in)
//   PUT    /api/visitors/:id        -> edit a visitor (fix mistakes, change times)
//   PATCH  /api/visitors/:id/checkout -> check a visitor out now
//   DELETE /api/visitors/:id        -> remove an entry
//
// About dates: "today" depends on where the school is, not where the server is.
// So the browser sends the exact start/end of the range it means (?from=&to=, ISO dates)
// plus its time zone (?tz=Asia/Karachi), which is used when grouping by day or hour.

const Visitor = require("../models/Visitor");
const User = require("../models/User");
const { PURPOSES } = require("../models/Visitor");
const { searchRegex, getPagination, sendPaginated, requireValidId, isValidId } = require("../utils/query");

const DAY = 24 * 60 * 60 * 1000;

// ---------- small helpers ----------

// Reads an ISO date from the query string. Returns null when missing, throws 400 when invalid.
const readDate = (res, value, label) => {
  if (value === undefined || value === "") return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    res.status(400);
    throw new Error(`Invalid ${label} date`);
  }
  return date;
};

// Reads ?from=&to= ; both are optional for lists, but "to" must be after "from"
const readRange = (res, query) => {
  const from = readDate(res, query.from, "from");
  const to = readDate(res, query.to, "to");
  if (from && to && to <= from) {
    res.status(400);
    throw new Error("The end of the date range must be after the start");
  }
  return { from, to };
};

// Only accept real time zone names, so they are safe to pass to MongoDB
const readTimeZone = (tz) => {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return tz;
  } catch {
    return "UTC";
  }
};

// "2026-11-29" for a moment in the given time zone
const dayKey = (date, tz) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);

// Moves a "YYYY-MM-DD" key by n days (pure calendar maths, no time zone involved)
const shiftKey = (key, n) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};

// Builds the MongoDB filter shared by the list and the export
const buildFilter = (res, query) => {
  const { search, purpose, status, before } = query;
  const { from, to } = readRange(res, query);
  const filter = {};

  if (from || to) {
    filter.checkIn = {};
    if (from) filter.checkIn.$gte = from;
    if (to) filter.checkIn.$lt = to;
  }
  if (purpose && PURPOSES.includes(purpose)) filter.purpose = purpose;

  if (status === "inside") filter.checkOut = null;
  if (status === "checked-out") filter.checkOut = { $ne: null };
  // "not checked out" = still marked inside but arrived before ?before= (usually the start of today)
  if (status === "not-checked-out") {
    filter.checkOut = null;
    const cutoff = readDate(res, before, "before") || new Date(Date.now() - DAY);
    filter.checkIn = { ...(filter.checkIn || {}), $lt: cutoff };
  }

  const regex = searchRegex(search);
  if (regex) filter.$or = [{ name: regex }, { phone: regex }, { idNumber: regex }, { hostName: regex }];

  return filter;
};

// Checks the "host" (person they came to meet) and returns the id + a display name
const resolveHost = async (res, host, hostName) => {
  if (!host) return { host: null, hostName: hostName ?? "" };
  if (!isValidId(host)) {
    res.status(400);
    throw new Error("Invalid person to meet");
  }
  const user = await User.findById(host).select("name");
  if (!user) {
    res.status(400);
    throw new Error("The selected person to meet does not exist");
  }
  return { host: user._id, hostName: user.name };
};

// Check-in time typed in the form can't be in the future (5 minutes grace for clock drift)
const checkNotFuture = (res, date, label) => {
  if (date && date.getTime() > Date.now() + 5 * 60 * 1000) {
    res.status(400);
    throw new Error(`${label} can't be in the future`);
  }
};

const findVisitor = async (res, id) => {
  requireValidId(res, id);
  const visitor = await Visitor.findById(id);
  if (!visitor) {
    res.status(404);
    throw new Error("Visitor not found");
  }
  return visitor;
};

const populateVisitor = (visitor) => visitor.populate([
  { path: "host", select: "name role avatar" },
  { path: "createdBy", select: "name" },
]);

// ---------- read ----------

// GET /api/visitors?from=&to=&search=&purpose=&status=&before=&page=&limit=
const getVisitors = async (req, res) => {
  const filter = buildFilter(res, req.query);
  const paging = getPagination(req.query);

  const [visitors, total] = await Promise.all([
    Visitor.find(filter)
      .populate("host", "name role avatar")
      .populate("createdBy", "name")
      .sort({ checkIn: -1 })
      .skip(paging.skip)
      .limit(paging.limit),
    Visitor.countDocuments(filter),
  ]);

  sendPaginated(res, visitors, total, paging);
};

// GET /api/visitors/export?<same filters>  -> every matching row (max 5000), newest first
const exportVisitors = async (req, res) => {
  const filter = buildFilter(res, req.query);
  const visitors = await Visitor.find(filter).populate("createdBy", "name").sort({ checkIn: -1 }).limit(5000);
  res.json({ success: true, data: visitors });
};

// GET /api/visitors/stats?from=&to=&tz=&todayStart=
const getVisitorStats = async (req, res) => {
  const { from, to } = readRange(res, req.query);
  if (!from || !to) {
    res.status(400);
    throw new Error("from and to are required");
  }
  const tz = readTimeZone(req.query.tz);
  const todayStart = readDate(res, req.query.todayStart, "todayStart") || new Date(Date.now() - DAY);

  // The period of the same length just before this one, for the "vs previous" comparison
  const length = to.getTime() - from.getTime();
  const previousFrom = new Date(from.getTime() - length);

  const [summary, previousTotal, insideNow, notCheckedOut] = await Promise.all([
    Visitor.aggregate([
      { $match: { checkIn: { $gte: from, $lt: to } } },
      {
        $facet: {
          totals: [
            {
              $group: {
                _id: null,
                entries: { $sum: 1 },
                people: { $sum: "$visitorsCount" },
                checkedOut: { $sum: { $cond: [{ $ne: ["$checkOut", null] }, 1, 0] } },
                // average stay in minutes, only for visitors who have left
                avgStay: {
                  $avg: {
                    $cond: [
                      { $ne: ["$checkOut", null] },
                      { $divide: [{ $subtract: ["$checkOut", "$checkIn"] }, 60000] },
                      null,
                    ],
                  },
                },
              },
            },
          ],
          byPurpose: [{ $group: { _id: "$purpose", count: { $sum: 1 } } }, { $sort: { count: -1 } }],
          byHour: [{ $group: { _id: { $hour: { date: "$checkIn", timezone: tz } }, count: { $sum: 1 } } }],
        },
      },
    ]),
    Visitor.countDocuments({ checkIn: { $gte: previousFrom, $lt: from } }),
    Visitor.aggregate([
      { $match: { checkOut: null } },
      { $group: { _id: null, entries: { $sum: 1 }, people: { $sum: "$visitorsCount" } } },
    ]),
    Visitor.countDocuments({ checkOut: null, checkIn: { $lt: todayStart } }),
  ]);

  const { totals, byPurpose, byHour } = summary[0];
  const t = totals[0] || { entries: 0, people: 0, checkedOut: 0, avgStay: null };

  // All 24 hours, so the chart has no gaps
  const hourMap = Object.fromEntries(byHour.map((h) => [h._id, h.count]));
  const hours = Array.from({ length: 24 }, (_, hour) => ({ hour, count: hourMap[hour] || 0 }));
  const busiest = hours.reduce((best, h) => (h.count > best.count ? h : best), { hour: null, count: 0 });

  const changePercent = previousTotal ? Math.round(((t.entries - previousTotal) / previousTotal) * 100) : null;

  res.json({
    success: true,
    data: {
      total: t.entries,
      people: t.people,
      checkedOut: t.checkedOut,
      stillInside: t.entries - t.checkedOut,
      avgStayMinutes: t.avgStay == null ? null : Math.round(t.avgStay),
      previousTotal,
      changePercent,
      busiestHour: busiest.count ? busiest : null,
      byPurpose: byPurpose.map((p) => ({ purpose: p._id, count: p.count })),
      byHour: hours,
      insideNow: { entries: insideNow[0]?.entries || 0, people: insideNow[0]?.people || 0 },
      notCheckedOut,
    },
  });
};

// GET /api/visitors/daily?range=7|30|90&tz=
// Same shape as /api/dashboard/trends so the existing TrendChart can draw it.
const getVisitorDaily = async (req, res) => {
  const range = [7, 30, 90].includes(Number(req.query.range)) ? Number(req.query.range) : 30;
  const tz = readTimeZone(req.query.tz);

  const todayKey = dayKey(new Date(), tz);
  const currentStartKey = shiftKey(todayKey, -(range - 1));
  const previousStartKey = shiftKey(currentStartKey, -range);

  // Fetch a little more than needed (time zones can be up to 14h away), then keep only our days
  const rows = await Visitor.aggregate([
    { $match: { checkIn: { $gte: new Date(Date.now() - (2 * range + 1) * DAY) } } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$checkIn", timezone: tz } },
        count: { $sum: 1 },
        people: { $sum: "$visitorsCount" },
      },
    },
  ]);
  const byDay = Object.fromEntries(rows.map((r) => [r._id, r]));

  const points = [];
  for (let i = 0; i < range; i++) {
    const date = shiftKey(currentStartKey, i);
    const previousDate = shiftKey(previousStartKey, i);
    points.push({
      date,
      previousDate,
      current: byDay[date]?.count || 0,
      previous: byDay[previousDate]?.count || 0,
      people: byDay[date]?.people || 0,
    });
  }

  const currentTotal = points.reduce((s, p) => s + p.current, 0);
  const previousTotal = points.reduce((s, p) => s + p.previous, 0);
  const changePercent = previousTotal ? Math.round(((currentTotal - previousTotal) / previousTotal) * 100) : null;

  res.json({ success: true, range, points, currentTotal, previousTotal, changePercent });
};

// ---------- write ----------

// POST /api/visitors
const createVisitor = async (req, res) => {
  const { name, phone, idNumber, purpose, host, hostName, visitorsCount, checkIn, notes } = req.body || {};

  const checkInDate = readDate(res, checkIn, "check-in") || new Date();
  checkNotFuture(res, checkInDate, "Check-in time");

  const visitor = await Visitor.create({
    name,
    phone,
    idNumber,
    purpose,
    ...(await resolveHost(res, host, hostName)),
    visitorsCount,
    checkIn: checkInDate,
    notes,
    createdBy: req.user._id,
  });

  res.status(201).json({ success: true, data: await populateVisitor(visitor) });
};

// PUT /api/visitors/:id   -> send only the fields you want to change.
// checkOut: null re-opens a visit that was checked out by mistake.
const updateVisitor = async (req, res) => {
  const visitor = await findVisitor(res, req.params.id);
  const body = req.body || {};

  for (const field of ["name", "phone", "idNumber", "purpose", "visitorsCount", "notes"]) {
    if (body[field] !== undefined) visitor[field] = body[field];
  }
  if (body.host !== undefined || body.hostName !== undefined) {
    Object.assign(visitor, await resolveHost(res, body.host, body.hostName));
  }
  if (body.checkIn !== undefined) {
    const date = readDate(res, body.checkIn, "check-in");
    if (!date) {
      res.status(400);
      throw new Error("Check-in time is required");
    }
    checkNotFuture(res, date, "Check-in time");
    visitor.checkIn = date;
  }
  if (body.checkOut !== undefined) {
    const date = body.checkOut === null ? null : readDate(res, body.checkOut, "check-out");
    checkNotFuture(res, date, "Check-out time");
    visitor.checkOut = date;
  }

  await visitor.save();
  res.json({ success: true, data: await populateVisitor(visitor) });
};

// PATCH /api/visitors/:id/checkout
const checkOutVisitor = async (req, res) => {
  const visitor = await findVisitor(res, req.params.id);
  if (visitor.checkOut) {
    res.status(400);
    throw new Error(`${visitor.name} is already checked out`);
  }
  visitor.checkOut = new Date();
  await visitor.save();
  res.json({ success: true, data: await populateVisitor(visitor) });
};

// DELETE /api/visitors/:id
const deleteVisitor = async (req, res) => {
  const visitor = await findVisitor(res, req.params.id);
  await visitor.deleteOne();
  res.json({ success: true, message: "Visitor entry deleted" });
};

module.exports = {
  getVisitors,
  exportVisitors,
  getVisitorStats,
  getVisitorDaily,
  createVisitor,
  updateVisitor,
  checkOutVisitor,
  deleteVisitor,
};
