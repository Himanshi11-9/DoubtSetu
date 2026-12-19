import express from "express";
import {
  chat,
  createSession,
  askWithoutTerms,
  documentAction,
  examPanic,
  getSession,
  insights,
  learningPath,
  listSessions,
  quickQuiz,
  reanalyzeDocument,
  saveQuizAttempt,
  setActiveDocument,
  teacherMode,
  uploadDocument
} from "../controllers/sessionController.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { protect } from "../middleware/auth.js";
import { requireDb } from "../middleware/requireDb.js";
import { upload } from "../middleware/upload.js";

const router = express.Router();

router.use(requireDb);
router.use(protect);
router.route("/").get(asyncHandler(listSessions)).post(asyncHandler(createSession));
router.get("/:id", asyncHandler(getSession));
router.post("/:id/upload", upload.single("document"), asyncHandler(uploadDocument));
router.post("/:id/documents/:documentId/active", asyncHandler(setActiveDocument));
router.post("/:id/documents/:documentId/reanalyze", asyncHandler(reanalyzeDocument));
router.post("/:id/chat", asyncHandler(chat));
router.post("/:id/quiz", asyncHandler(quickQuiz));
router.post("/:id/quiz-attempt", asyncHandler(saveQuizAttempt));
router.post("/:id/exam-panic", asyncHandler(examPanic));
router.post("/:id/learning-path", asyncHandler(learningPath));
router.post("/:id/teacher", asyncHandler(teacherMode));
router.post("/:id/ask-without-terms", asyncHandler(askWithoutTerms));
router.post("/:id/action", asyncHandler(documentAction));
router.get("/:id/insights", asyncHandler(insights));

export default router;
