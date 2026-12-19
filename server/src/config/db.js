import mongoose from "mongoose";

export const dbState = {
  connected: false,
  status: "not_started",
  error: null
};

export const connectDB = async () => {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    dbState.connected = false;
    dbState.status = "missing_uri";
    dbState.error = "MONGO_URI is missing in server/.env";
    throw new Error(dbState.error);
  }

  dbState.status = "connecting";
  dbState.error = null;

  await mongoose.connect(uri);
  dbState.connected = true;
  dbState.status = "connected";
  console.log("MongoDB connected");
};

mongoose.connection.on("disconnected", () => {
  dbState.connected = false;
  dbState.status = "disconnected";
});

mongoose.connection.on("error", (error) => {
  dbState.connected = false;
  dbState.status = "error";
  dbState.error = error.message;
});
