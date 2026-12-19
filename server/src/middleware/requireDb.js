import { dbState } from "../config/db.js";

export const requireDb = (_req, res, next) => {
  if (dbState.connected) {
    next();
    return;
  }

  res.status(503).json({
    message: "Database is not connected yet. Check server/.env MONGO_URI and MongoDB Atlas Network Access.",
    database: dbState
  });
};
