import mongoose from "mongoose";

const documentSchema = new mongoose.Schema(
  {
    originalName: String,
    mimeType: String,
    size: Number,
    path: String,
    extractedText: String,
    topics: [String],
    uploadedAt: { type: Date, default: Date.now }
  },
  { _id: true }
);

const messageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true },
    confusionTags: [String],
    createdAt: { type: Date, default: Date.now }
  },
  { _id: true }
);

const insightSchema = new mongoose.Schema(
  {
    suggestions: [
      {
        title: String,
        reason: String,
        action: String,
        priority: { type: String, enum: ["Low", "Medium", "High"], default: "Medium" }
      }
    ],
    heatmap: [
      {
        topic: String,
        retention: { type: Number, min: 0, max: 100 },
        confidence: { type: String, enum: ["Weak", "Medium", "Strong"], default: "Medium" }
      }
    ],
    confusion: [
      {
        topic: String,
        level: { type: String, enum: ["Low", "Medium", "High"], default: "Medium" }
      }
    ],
    retentionRate: { type: Number, default: 72 }
  },
  { _id: false }
);

const sessionSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true, trim: true },
    subject: { type: String, default: "General" },
    activeDocument: { type: mongoose.Schema.Types.ObjectId },
    documents: [documentSchema],
    messages: [messageSchema],
    quizzes: [mongoose.Schema.Types.Mixed],
    quizAttempts: [mongoose.Schema.Types.Mixed],
    examPlans: [mongoose.Schema.Types.Mixed],
    learningPaths: [mongoose.Schema.Types.Mixed],
    insights: {
      type: insightSchema,
      default: () => ({
        suggestions: [],
        heatmap: [],
        confusion: [],
        retentionRate: 72
      })
    }
  },
  { timestamps: true }
);

export default mongoose.model("Session", sessionSchema);
