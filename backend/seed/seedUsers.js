// seed/seedUsers.js
// Creates test accounts for local development.
// Safe to run more than once: existing accounts are updated, not duplicated.
//
//   npm run seed        -> accounts only
//   npm run seed:demo   -> accounts + DEMO assignments and submissions spread over
//                          the last 60 days, so the charts and tables have something
//                          to show. Re-running it replaces the demo work of the two
//                          seeded teachers. Don't run it against real data.
//
// TEST ACCOUNTS (local development only, never use these in production):
//   admin@school.test     / Password123!
//   teacher@school.test   / Password123!
//   teacher2@school.test  / Password123!
//   student@school.test   / Password123!   (other students use the same password)

require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");
const Assignment = require("../models/Assignment");
const Submission = require("../models/Submission");

const TEST_PASSWORD = "Password123!";
const withDemo = process.argv.includes("--demo");

const accounts = [
  { name: "Ayesha Admin", email: "admin@school.test", role: "admin" },
  { name: "Tariq Teacher", email: "teacher@school.test", role: "teacher" },
  { name: "Hina Malik", email: "teacher2@school.test", role: "teacher" },
  { name: "Sara Student", email: "student@school.test", role: "student", teacherEmail: "teacher@school.test" },
  { name: "Bilal Khan", email: "bilal@school.test", role: "student", teacherEmail: "teacher@school.test" },
  { name: "Zara Ahmed", email: "zara@school.test", role: "student", teacherEmail: "teacher@school.test" },
  { name: "Omar Farooq", email: "omar@school.test", role: "student", teacherEmail: "teacher@school.test" },
  { name: "Fatima Noor", email: "fatima@school.test", role: "student", teacherEmail: "teacher@school.test" },
  { name: "Ali Raza", email: "ali@school.test", role: "student", teacherEmail: "teacher2@school.test" },
  { name: "Maryam Iqbal", email: "maryam@school.test", role: "student", teacherEmail: "teacher2@school.test" },
  { name: "Hamza Shah", email: "hamza@school.test", role: "student", teacherEmail: "teacher2@school.test" },
  { name: "Noor Fatima", email: "noor@school.test", role: "student", teacherEmail: null },
];

const DEMO_ASSIGNMENTS = [
  { teacher: "teacher@school.test", title: "Algebra Worksheet 1", subject: "Mathematics", dueIn: -48, marks: 50 },
  { teacher: "teacher@school.test", title: "Essay: My Hometown", subject: "English", dueIn: -35, marks: 100 },
  { teacher: "teacher@school.test", title: "Cell Structure Diagram", subject: "Biology", dueIn: -21, marks: 40 },
  { teacher: "teacher@school.test", title: "Geometry Quiz Prep", subject: "Mathematics", dueIn: -9, marks: 50 },
  { teacher: "teacher@school.test", title: "Book Review", subject: "English", dueIn: -2, marks: 100 },
  { teacher: "teacher@school.test", title: "Photosynthesis Lab Report", subject: "Biology", dueIn: 6, marks: 60 },
  { teacher: "teacher@school.test", title: "Fractions Practice", subject: "Mathematics", dueIn: 14, marks: 30 },
  { teacher: "teacher2@school.test", title: "World War II Timeline", subject: "History", dueIn: -40, marks: 100 },
  { teacher: "teacher2@school.test", title: "Map Reading Exercise", subject: "Geography", dueIn: -15, marks: 50 },
  { teacher: "teacher2@school.test", title: "Climate Zones Poster", subject: "Geography", dueIn: -4, marks: 50 },
  { teacher: "teacher2@school.test", title: "Ancient Civilisations Essay", subject: "History", dueIn: 10, marks: 100 },
];

const DAY = 24 * 60 * 60 * 1000;

// Small predictable "random" so the demo data is the same every run
let seedValue = 42;
const rand = () => {
  seedValue = (seedValue * 16807) % 2147483647;
  return (seedValue - 1) / 2147483646;
};

const upsertUser = async ({ name, email, role, teacher = null }) => {
  let user = await User.findOne({ email });
  if (!user) user = new User({ email });
  Object.assign(user, { name, role, teacher, password: TEST_PASSWORD, status: "active" });
  await user.save(); // .save() runs the password-hashing hook
  return user;
};

const seedDemoWork = async (usersByEmail) => {
  const teacherIds = ["teacher@school.test", "teacher2@school.test"].map((e) => usersByEmail[e]._id);
  const oldIds = await Assignment.find({ createdBy: { $in: teacherIds } }).distinct("_id");
  await Submission.deleteMany({ assignment: { $in: oldIds } });
  await Assignment.deleteMany({ _id: { $in: oldIds } });

  const now = Date.now();
  let subCount = 0;

  for (const demo of DEMO_ASSIGNMENTS) {
    const teacher = usersByEmail[demo.teacher];
    const students = Object.values(usersByEmail).filter(
      (u) => u.role === "student" && u.teacher && u.teacher.equals(teacher._id)
    );
    const dueDate = new Date(now + demo.dueIn * DAY);
    const createdAt = new Date(dueDate.getTime() - 10 * DAY);

    const [assignment] = await Assignment.insertMany(
      [
        {
          title: demo.title,
          subject: demo.subject,
          description: `Complete the ${demo.title.toLowerCase()} and submit your work before the due date.`,
          dueDate,
          totalMarks: demo.marks,
          createdBy: teacher._id,
          students: students.map((s) => s._id),
          createdAt,
          updatedAt: createdAt,
        },
      ],
      { timestamps: false }
    );

    const subs = [];
    for (const student of students) {
      const isPast = demo.dueIn < 0;
      // Past assignments: most students submitted. Future ones: some already did.
      if (rand() > (isPast ? 0.85 : 0.45)) continue;

      const submittedAt = new Date(
        Math.min(now - DAY / 4, createdAt.getTime() + (2 + rand() * 10) * DAY)
      );
      // Older work is usually already graded
      const reviewed = isPast && demo.dueIn < -3 ? rand() < 0.85 : rand() < 0.2;
      const grade = reviewed ? Math.round(demo.marks * (0.45 + rand() * 0.55)) : null;

      subs.push({
        assignment: assignment._id,
        student: student._id,
        content: `My answer for "${demo.title}".`,
        submittedAt,
        isLate: submittedAt > dueDate,
        status: reviewed ? "reviewed" : "pending",
        grade,
        feedback: reviewed ? (grade / demo.marks > 0.75 ? "Great work!" : "Good effort, review the feedback notes.") : "",
        reviewedAt: reviewed ? new Date(Math.min(now, submittedAt.getTime() + 2 * DAY)) : undefined,
        reviewedBy: reviewed ? teacher._id : undefined,
        createdAt: submittedAt,
        updatedAt: submittedAt,
      });
    }
    if (subs.length) await Submission.insertMany(subs, { timestamps: false });
    subCount += subs.length;
  }

  console.log(`  ✔ demo: ${DEMO_ASSIGNMENTS.length} assignments, ${subCount} submissions`);
};

const run = async () => {
  await connectDB();

  const usersByEmail = {};
  for (const account of accounts) {
    const teacher = account.teacherEmail ? usersByEmail[account.teacherEmail]?._id : null;
    const user = await upsertUser({ ...account, teacher });
    usersByEmail[user.email] = user;
    console.log(`  ✔ ${user.role.padEnd(8)} ${user.email}`);
  }

  if (withDemo) await seedDemoWork(usersByEmail);

  console.log("Seeding finished.");
  await mongoose.disconnect();
};

run().catch(async (err) => {
  console.error("Seeding failed:", err.message);
  await mongoose.disconnect();
  process.exit(1);
});
