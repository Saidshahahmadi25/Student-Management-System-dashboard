// config/db.js
// Connects the app to MongoDB using the MONGO_URI from the .env file.

const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  } catch (error) {
    console.error(`MongoDB connection failed: ${error.message}`);
    process.exit(1); // Stop the server: nothing works without a database
  }
};

module.exports = connectDB;
