const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const helmet = require("helmet");
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const loadConfig = require("./config/environment");

dotenv.config();

const config = loadConfig();

// Connect to MongoDB
connectDB();

const app = express();

// Middleware
app.set("trust proxy", config.trustProxy);
app.use(helmet());
app.use(cors({ origin: config.frontendOrigin }));
app.use(express.json({ limit: "1mb" }));

// Root route
app.get("/", (req, res) => {
  res.send("Backend is running 🚀");
});

// Health check route
app.get("/health", (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;
  res.status(databaseConnected ? 200 : 503).json({
    status: databaseConnected ? "OK" : "Unavailable",
    server: "running",
    database: databaseConnected ? "connected" : "disconnected",
    timestamp: new Date().toISOString(),
  });
});


app.use("/api/income", require("./routes/incomeRoutes"));
app.use("/api/savings", require("./routes/savingsRoutes"));
app.use("/api/budgets", require("./routes/budgetRoutes"));
app.use("/api/expenses", require("./routes/expenseRoutes"));
app.use("/api/analytics", require("./routes/analyticsRoutes"));
app.use("/api/auth", require("./routes/authRoutes"));





// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Backend listening on port ${PORT}`);
});
