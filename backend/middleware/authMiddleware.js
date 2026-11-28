// middleware/authMiddleware.js
// protect   -> the request must carry a valid JWT ("Authorization: Bearer <token>")
// authorize -> the logged-in user must have one of the allowed roles
//
// Usage in a route file:
//   router.get("/users", protect, authorize("admin"), getUsers);

const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
  const header = req.headers.authorization || "";

  if (!header.startsWith("Bearer ")) {
    res.status(401);
    throw new Error("Not authorized: no token provided");
  }

  const token = header.split(" ")[1];

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    res.status(401);
    throw new Error("Not authorized: token is invalid or expired");
  }

  // Load the user from the database so a deleted or deactivated account,
  // or a changed role, takes effect straight away.
  const user = await User.findById(decoded.id);
  if (!user) {
    res.status(401);
    throw new Error("Not authorized: user no longer exists");
  }
  if (user.status !== "active") {
    res.status(403);
    throw new Error("Your account is inactive. Contact an administrator.");
  }

  req.user = user;
  next();
};

const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    res.status(403);
    throw new Error(`Access denied: this action needs the ${allowedRoles.join(" or ")} role`);
  }
  next();
};

module.exports = { protect, authorize };
