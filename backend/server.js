const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const { connectDB } = require("./config/db");

// Load environment configurations
dotenv.config();

// Connect to MySQL Database
connectDB();

const app = express();

// Standard Middlewares
app.use(cors()); // Allow cross-origin client requests
app.use(express.json({ limit: "10mb" })); // Enable JSON parsing for body data

// Healthcheck Route
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Hostel Management API is active and running",
  });
});

// Import Route Handlers
const authRoutes = require("./routes/auth.routes");
const studentRoutes = require("./routes/student.routes");
const roomRoutes = require("./routes/room.routes");
const allocationRoutes = require("./routes/allocation.routes");
const feeRoutes = require("./routes/fee.routes");
const complaintRoutes = require("./routes/complaint.routes");
const messRoutes = require("./routes/mess.routes");
const attendanceRoutes = require("./routes/attendance.routes");
const staffRoutes = require("./routes/staff.routes");
const announcementRoutes = require("./routes/announcement.routes").router;
const dashboardRoutes = require("./routes/dashboard.routes");
const roomRequestRoutes = require("./routes/roomRequest.routes");

// Register API Routes
app.use("/api/auth", authRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/rooms", roomRoutes);
app.use("/api/allocations", allocationRoutes);
app.use("/api/fees", feeRoutes);
app.use("/api/complaints", complaintRoutes);
app.use("/api/mess", messRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/staff", staffRoutes);
app.use("/api/announcements", announcementRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/room-requests", roomRequestRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error("Unhandled server error:", err.stack);
  res
    .status(500)
    .json({ success: false, error: err.message || "Internal Server Error" });
});

// Launch server process
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running in mode on port ${PORT}`);
  console.log(`API endpoints mounted at http://localhost:${PORT}/api/`);
});

module.exports = app;
