// utils/query.js
// Small helpers shared by the list endpoints (search + pagination).

const mongoose = require("mongoose");

// Makes user text safe to use inside a MongoDB regex search
const escapeRegex = (text = "") => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Builds a case-insensitive "contains" regex, or null when the search is empty
const searchRegex = (text) => {
  const value = String(text || "").trim();
  return value ? new RegExp(escapeRegex(value), "i") : null;
};

// Reads ?page=&limit= from the URL (limit is capped at 100)
const getPagination = (query) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 10));
  return { page, limit, skip: (page - 1) * limit };
};

// Sends every list response in the same shape
const sendPaginated = (res, data, total, { page, limit }) => {
  res.json({
    success: true,
    data,
    pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
  });
};

const isValidId = (id) => mongoose.isValidObjectId(id);

// Throws a 400 error when an id in the URL is not a valid MongoDB id
const requireValidId = (res, id, label = "id") => {
  if (!isValidId(id)) {
    res.status(400);
    throw new Error(`Invalid ${label}`);
  }
};

module.exports = { escapeRegex, searchRegex, getPagination, sendPaginated, isValidId, requireValidId };
