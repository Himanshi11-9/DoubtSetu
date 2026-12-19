import "dotenv/config";
import cors from "cors";
import express from "express";
import { connectDB, dbState } from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import sessionRoutes from "./routes/sessionRoutes.js";

const app = express();
const port = process.env.PORT || 5001;
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173,http://127.0.0.1:5173")
  .split(",")
  .map((origin) => origin.trim());

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }
    callback(new Error(`CORS blocked origin: ${origin}`));
  },
  credentials: true
}));
app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", app: "DoubtSetu API", database: dbState });
});

app.use("/api/auth", authRoutes);
app.use("/api/sessions", sessionRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({
    message: err.message || "Server error",
    details: err.details
  });
});

app.listen(port, () => {
  console.log(`DoubtSetu API running on http://localhost:${port}`);

  connectDB().catch((error) => {
    console.error("MongoDB connection failed:", error.message);
    console.error("The API is still running. Fix MONGO_URI or Atlas Network Access, then restart the server.");
  });
});
