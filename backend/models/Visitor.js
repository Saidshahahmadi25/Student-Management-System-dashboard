// models/Visitor.js
// One entry in the front-desk visitor register: someone who came to the school.
// A visitor is "inside" until checkOut is filled in.

const mongoose = require("mongoose");

const PURPOSES = ["parent-meeting", "admission", "delivery", "interview", "official", "other"];

const visitorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Visitor name is required"],
      trim: true,
      maxlength: 80,
    },
    phone: {
      type: String,
      required: [true, "Phone number is required"],
      trim: true,
      maxlength: 30,
    },
    idNumber: { type: String, trim: true, default: "", maxlength: 40 }, // optional ID card number
    purpose: {
      type: String,
      enum: { values: PURPOSES, message: "Unknown purpose: {VALUE}" },
      required: [true, "Purpose is required"],
    },
    // Who they came to see: a staff member / student from Users, or free text ("Principal's office")
    host: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    hostName: { type: String, trim: true, default: "", maxlength: 80 },
    visitorsCount: {
      type: Number,
      default: 1,
      min: [1, "There must be at least 1 visitor"],
      max: [50, "A group can have at most 50 visitors"],
    },
    checkIn: { type: Date, default: Date.now },
    checkOut: { type: Date, default: null }, // null = still inside
    notes: { type: String, trim: true, default: "", maxlength: 500 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

// Check-out can't be before check-in
visitorSchema.pre("validate", function () {
  if (this.checkOut && this.checkIn && this.checkOut < this.checkIn) {
    this.invalidate("checkOut", "Check-out time can't be before check-in time");
  }
});

// "status" is worked out from checkOut, so it can never be out of date
visitorSchema.virtual("status").get(function () {
  return this.checkOut ? "checked-out" : "inside";
});

visitorSchema.set("toJSON", {
  virtuals: true,
  transform: (doc, ret) => {
    delete ret.__v;
    delete ret.id; // we already have _id
    return ret;
  },
});

// Most queries filter by check-in date, and "who is inside" looks for checkOut: null
visitorSchema.index({ checkIn: -1 });
visitorSchema.index({ checkOut: 1, checkIn: -1 });

module.exports = mongoose.model("Visitor", visitorSchema);
module.exports.PURPOSES = PURPOSES;
