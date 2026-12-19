import Session from "../models/Session.js";
import { askGemini, parseJsonResponse } from "../services/geminiService.js";
import { extractTextFromFile, inferTopics } from "../services/documentService.js";
import crypto from "crypto";

const getSessionForUser = async (id, userId) => {
  return Session.findOne({ _id: id, owner: userId });
};

const getActiveDocument = (session, requestedDocumentId) => {
  if (!session.documents.length) return null;

  const id = requestedDocumentId || session.activeDocument?.toString();
  if (id) {
    const selected = session.documents.id(id);
    if (selected) return selected;
  }

  return session.documents[session.documents.length - 1];
};

const collectNotes = (session, documentId) => {
  const activeDocument = getActiveDocument(session, documentId);
  return activeDocument?.extractedText || session.documents.map((doc) => doc.extractedText || "").join("\n\n");
};

const collectTopics = (session, documentId) => {
  const activeDocument = getActiveDocument(session, documentId);
  const source = activeDocument ? [activeDocument] : session.documents;
  return [...new Set(source.flatMap((doc) => doc.topics || []))].slice(0, 12);
};

const buildInsights = (topics) => ({
  suggestions: topics.slice(0, 4).map((topic, index) => ({
    title: index === 0 ? `Revise ${topic}` : `Practice ${topic}`,
    reason: index === 0 ? "You may forget this topic soon" : "Strengthen recall with active practice",
    action: index === 0 ? "Review" : "Practice",
    priority: index < 2 ? "High" : "Medium"
  })),
  heatmap: topics.slice(0, 6).map((topic, index) => ({
    topic,
    retention: Math.max(38, 86 - index * 8),
    confidence: index < 2 ? "Weak" : index < 4 ? "Medium" : "Strong"
  })),
  confusion: topics.slice(0, 3).map((topic, index) => ({
    topic,
    level: index < 2 ? "High" : "Medium"
  })),
  retentionRate: 72
});

const difficultyWeight = (difficulty = "medium") => {
  const weights = { easy: 1, medium: 1.25, hard: 1.6 };
  return weights[String(difficulty).toLowerCase()] || weights.medium;
};

const buildQuizInsights = (attempts = [], fallbackTopics = []) => {
  if (!attempts.length) {
    return buildInsights(fallbackTopics);
  }

  const topicStats = {};
  let totalEarned = 0;
  let totalPossible = 0;

  attempts.forEach((attempt) => {
    const weight = difficultyWeight(attempt.difficulty);
    (attempt.answers || []).forEach((answer) => {
      const topic = answer.topic || "General";
      if (!topicStats[topic]) {
        topicStats[topic] = { earned: 0, possible: 0, wrong: 0, total: 0 };
      }

      topicStats[topic].possible += weight;
      topicStats[topic].total += 1;
      totalPossible += weight;

      if (answer.isCorrect) {
        topicStats[topic].earned += weight;
        totalEarned += weight;
      } else {
        topicStats[topic].wrong += weight;
      }
    });
  });

  const topicRows = Object.entries(topicStats).map(([topic, stat]) => {
    const retention = Math.round((stat.earned / Math.max(stat.possible, 1)) * 100);
    return {
      topic,
      retention,
      confidence: retention >= 75 ? "Strong" : retention >= 50 ? "Medium" : "Weak",
      wrongWeight: stat.wrong
    };
  }).sort((a, b) => a.retention - b.retention);

  const confusion = topicRows
    .filter((row) => row.retention < 75 || row.wrongWeight > 0)
    .slice(0, 5)
    .map((row) => ({
      topic: row.topic,
      level: row.retention < 45 ? "High" : row.retention < 70 ? "Medium" : "Low"
    }));

  const suggestions = topicRows.slice(0, 4).map((row) => ({
    title: row.retention < 50 ? `Revise ${row.topic}` : `Practice ${row.topic}`,
    reason: `Quiz retention: ${row.retention}%`,
    action: row.retention < 50 ? "Review" : "Practice",
    priority: row.retention < 50 ? "High" : "Medium"
  }));

  return {
    suggestions,
    heatmap: topicRows.map(({ topic, retention, confidence }) => ({ topic, retention, confidence })),
    confusion,
    retentionRate: Math.round((totalEarned / Math.max(totalPossible, 1)) * 100)
  };
};

const normalizeQuiz = (quiz, requestedCount = 5, difficulty = "medium", topicList = []) => {
  const answerLetters = ["a", "b", "c", "d"];
  const questions = Array.isArray(quiz.questions) ? quiz.questions : [];

  return {
    quizId: quiz.quizId || crypto.randomUUID(),
    title: quiz.title || `${difficulty[0].toUpperCase()}${difficulty.slice(1)} Quick Quiz`,
    difficulty,
    questionCount: requestedCount,
    questions: questions.slice(0, requestedCount).map((question, index) => {
      const options = Array.isArray(question.options) ? question.options.map(String).slice(0, 4) : [];
      const rawAnswer = String(question.answer || "").trim();
      const normalizedRaw = rawAnswer.toLowerCase().replace(/^option\s+/, "").replace(/^[\(\[]|[\)\].:]$/g, "");
      const letterIndex = answerLetters.indexOf(normalizedRaw);
      const answer = letterIndex >= 0 && options[letterIndex] ? options[letterIndex] : options.find((option) => option.toLowerCase().trim() === rawAnswer.toLowerCase()) || rawAnswer;

      return {
        question: question.question || "Untitled question",
        options,
        answer,
        correctAnswer: answer,
        topic: question.topic || topicList[index % Math.max(topicList.length, 1)] || "General",
        explanation: question.explanation || ""
      };
    }).filter((question) => question.options.length > 0 && question.answer)
  };
};

const normalizeExamPlan = (plan, topics = []) => {
  const rawMiniTest = Array.isArray(plan.miniTest) ? plan.miniTest : [];
  const miniTest = normalizeQuiz({ questions: rawMiniTest }, 5, "medium", topics);

  return {
    timeline: plan.timeline || "Exam soon",
    importantTopics: Array.isArray(plan.importantTopics) ? plan.importantTopics : topics.slice(0, 6),
    predictedQuestions: Array.isArray(plan.predictedQuestions) ? plan.predictedQuestions : topics.slice(0, 5).map((topic) => `Explain ${topic} with an example.`),
    revisionOrder: Array.isArray(plan.revisionOrder) ? plan.revisionOrder : topics.slice(0, 6).map((topic, index) => ({
      order: index + 1,
      topic,
      task: `Revise ${topic}, solve one question, and mark weak points.`
    })),
    miniTest: {
      ...miniTest,
      title: plan.miniTestTitle || "Exam Panic Mini Test",
      questionCount: 5
    }
  };
};

export const listSessions = async (req, res) => {
  const sessions = await Session.find({ owner: req.user._id }).sort({ updatedAt: -1 });
  res.json(sessions);
};

export const createSession = async (req, res) => {
  const { title, subject } = req.body;
  const session = await Session.create({
    owner: req.user._id,
    title: title || "Untitled Study Session",
    subject: subject || "General"
  });
  res.status(201).json(session);
};

export const getSession = async (req, res) => {
  const session = await getSessionForUser(req.params.id, req.user._id);
  if (!session) return res.status(404).json({ message: "Session not found" });
  res.json(session);
};

export const uploadDocument = async (req, res) => {
  const session = await getSessionForUser(req.params.id, req.user._id);
  if (!session) return res.status(404).json({ message: "Session not found" });
  if (!req.file) return res.status(400).json({ message: "No file uploaded" });

  const text = await extractTextFromFile(req.file);
  const topics = inferTopics(text);

  session.documents.push({
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    size: req.file.size,
    path: req.file.path,
    extractedText: text,
    topics
  });
  session.activeDocument = session.documents[session.documents.length - 1]._id;
  session.insights = buildInsights([...new Set([...collectTopics(session), ...topics])]);
  await session.save();

  res.status(201).json(session);
};

export const chat = async (req, res) => {
  const session = await getSessionForUser(req.params.id, req.user._id);
  if (!session) return res.status(404).json({ message: "Session not found" });

  const { message, documentId } = req.body;
  const topics = collectTopics(session, documentId);
  const answer = await askGemini({
    type: "chat",
    prompt: message,
    notes: collectNotes(session, documentId),
    topics
  });

  const confusionTags = topics.filter((topic) => answer.toLowerCase().includes(topic.toLowerCase())).slice(0, 3);
  session.messages.push({ role: "user", content: message });
  session.messages.push({ role: "assistant", content: answer, confusionTags });
  if (confusionTags.length) {
    session.insights.confusion = confusionTags.map((topic, index) => ({ topic, level: index < 2 ? "High" : "Medium" }));
  }
  await session.save();

  res.json({ answer, session });
};

export const quickQuiz = async (req, res) => {
  const session = await getSessionForUser(req.params.id, req.user._id);
  if (!session) return res.status(404).json({ message: "Session not found" });

  const { documentId, questionCount = 5, difficulty = "medium" } = req.body;
  const count = Math.min(Math.max(Number(questionCount) || 5, 1), 20);
  const level = ["easy", "medium", "hard"].includes(String(difficulty).toLowerCase()) ? String(difficulty).toLowerCase() : "medium";
  const topics = collectTopics(session, documentId);
  const raw = await askGemini({
    type: "quiz",
    prompt: `Create a ${count} question ${level} difficulty MCQ quiz from these notes. Return valid JSON only with this exact shape: {"title":"...","difficulty":"${level}","questions":[{"question":"...","options":["...","...","...","..."],"answer":"exact option text from options","explanation":"brief explanation"}]}. The answer must exactly match one of the option strings, not A/B/C/D.`,
    notes: collectNotes(session, documentId),
    topics
  });
  const quiz = normalizeQuiz(parseJsonResponse(raw, { title: "Quick Quiz", questions: [] }), count, level, topics);
  quiz.documentId = documentId || session.activeDocument?.toString() || null;
  quiz.topics = topics;
  quiz.createdAt = new Date();
  session.quizzes.push(quiz);
  await session.save();
  res.json(quiz);
};

export const saveQuizAttempt = async (req, res) => {
  const session = await getSessionForUser(req.params.id, req.user._id);
  if (!session) return res.status(404).json({ message: "Session not found" });

  const {
    quizId,
    title,
    difficulty = "medium",
    documentId,
    answers = [],
    score = 0,
    total = 0
  } = req.body;

  const weight = difficultyWeight(difficulty);
  const attempt = {
    quizId: quizId || crypto.randomUUID(),
    title: title || "Quick Quiz",
    difficulty,
    documentId: documentId || session.activeDocument?.toString() || null,
    score,
    total,
    weightedScore: Number((score * weight).toFixed(2)),
    weightedTotal: Number((total * weight).toFixed(2)),
    percentage: total ? Math.round((score / total) * 100) : 0,
    answers: answers.map((answer) => ({
      question: answer.question,
      selectedAnswer: answer.selectedAnswer,
      correctAnswer: answer.correctAnswer,
      isCorrect: Boolean(answer.isCorrect),
      topic: answer.topic || "General",
      difficulty
    })),
    completedAt: new Date()
  };

  session.quizAttempts.push(attempt);
  session.insights = buildQuizInsights(session.quizAttempts, collectTopics(session, documentId));
  await session.save();

  res.status(201).json({ attempt, insights: session.insights, session });
};

export const examPanic = async (req, res) => {
  const session = await getSessionForUser(req.params.id, req.user._id);
  if (!session) return res.status(404).json({ message: "Session not found" });

  const { examText, documentId } = req.body;
  const topics = collectTopics(session, documentId);
  const raw = await askGemini({
    type: "exam",
    prompt: `Exam panic mode: ${examText}. Return valid JSON only with this exact shape: {"timeline":"...","importantTopics":["..."],"predictedQuestions":["..."],"revisionOrder":[{"order":1,"topic":"...","task":"..."}],"miniTest":[{"question":"...","options":["...","...","...","..."],"answer":"exact option text from options","explanation":"brief explanation"}]}. The miniTest must contain exactly 5 MCQ questions from the notes. The answer must exactly match one option string, not A/B/C/D.`,
    notes: collectNotes(session, documentId),
    topics,
    context: { examText }
  });
  const plan = normalizeExamPlan(parseJsonResponse(raw, { timeline: examText, importantTopics: topics, predictedQuestions: [], revisionOrder: [], miniTest: [] }), topics);
  session.examPlans.push(plan);
  await session.save();
  res.json(plan);
};

export const learningPath = async (req, res) => {
  const session = await getSessionForUser(req.params.id, req.user._id);
  if (!session) return res.status(404).json({ message: "Session not found" });

  const { goal, documentId } = req.body;
  const topics = collectTopics(session, documentId);
  const raw = await askGemini({
    type: "path",
    prompt: `Create a practical learning path for: ${goal || "cover all topics"}. Return valid JSON only with this exact shape: {"goal":"...","days":7,"steps":[{"day":1,"topic":"...","task":"...","time":"...","checkpoint":"..."}]}. Make each task short, specific, and based on the notes.`,
    notes: collectNotes(session, documentId),
    topics,
    context: { goal }
  });
  const path = parseJsonResponse(raw, { goal, days: 7, steps: [] });
  session.learningPaths.push(path);
  await session.save();
  res.json(path);
};

export const teacherMode = async (req, res) => {
  const session = await getSessionForUser(req.params.id, req.user._id);
  if (!session) return res.status(404).json({ message: "Session not found" });

  const { prompt, documentId } = req.body;
  const answer = await askGemini({
    type: "teacher",
    prompt: `Teach using guided questions, do not directly reveal the final answer immediately: ${prompt || "Start teacher mode"}.
Format the response for easy reading with these headings:
Topic:
Simple Explanation:
Guided Questions:
Common Mistake:
Next Step:
Use short paragraphs and bullets where helpful.`,
    notes: collectNotes(session, documentId),
    topics: collectTopics(session, documentId)
  });
  res.json({ answer });
};

export const askWithoutTerms = async (req, res) => {
  const session = await getSessionForUser(req.params.id, req.user._id);
  if (!session) return res.status(404).json({ message: "Session not found" });

  const { description, documentId } = req.body;
  if (!description?.trim()) {
    return res.status(400).json({ message: "Describe what you remember first." });
  }

  const topics = collectTopics(session, documentId);
  const answer = await askGemini({
    type: "chat",
    prompt: `The student does not know the exact term. Based only on the notes, infer the most likely actual topic from this memory: "${description}". Format the answer for easy reading:
Likely topic:
Why this matches:
In-depth explanation:
Simple example:
What to revise next:
Use short paragraphs and bullets where helpful. Keep it clear, student-friendly, and grounded in the notes.`,
    notes: collectNotes(session, documentId),
    topics,
    context: { description }
  });

  res.json({ answer });
};

export const documentAction = async (req, res) => {
  const session = await getSessionForUser(req.params.id, req.user._id);
  if (!session) return res.status(404).json({ message: "Session not found" });

  const { action, documentId } = req.body;
  const actionPrompts = {
    summary: "Summarize these notes in a human-readable format with headings: Overview:, Key Concepts:, Examples:, Quick Revision:. Use short paragraphs and bullets.",
    mindmap: "Create a human-readable text mind map from these notes. Use clear section headings and short branch bullets. Avoid dense paragraphs.",
    points: "Extract the most important exam and revision points from these notes. Use headings: High-Yield Points:, Definitions to Remember:, Likely Exam Questions:, Mistakes to Avoid:. Keep each point short.",
    flashcards: "Create useful flashcards from these notes. Format each card exactly as Q: question text on one line and A: answer text on the next line. Keep answers concise and easy to revise."
  };

  if (!actionPrompts[action]) {
    return res.status(400).json({ message: "Invalid document action" });
  }

  const answer = await askGemini({
    type: "chat",
    prompt: actionPrompts[action],
    notes: collectNotes(session, documentId),
    topics: collectTopics(session, documentId),
    context: { action }
  });

  res.json({ action, answer });
};

export const setActiveDocument = async (req, res) => {
  const session = await getSessionForUser(req.params.id, req.user._id);
  if (!session) return res.status(404).json({ message: "Session not found" });

  const document = session.documents.id(req.params.documentId);
  if (!document) return res.status(404).json({ message: "Document not found" });

  session.activeDocument = document._id;
  session.insights = buildQuizInsights(session.quizAttempts || [], document.topics || []);
  await session.save();

  res.json(session);
};

export const reanalyzeDocument = async (req, res) => {
  const session = await getSessionForUser(req.params.id, req.user._id);
  if (!session) return res.status(404).json({ message: "Session not found" });

  const document = session.documents.id(req.params.documentId);
  if (!document) return res.status(404).json({ message: "Document not found" });

  const text = await extractTextFromFile({
    path: document.path,
    originalname: document.originalName,
    mimetype: document.mimeType
  });
  document.extractedText = text;
  document.topics = inferTopics(text);
  session.activeDocument = document._id;
  session.insights = buildQuizInsights(session.quizAttempts || [], document.topics || []);
  await session.save();

  res.json(session);
};

export const insights = async (req, res) => {
  const session = await getSessionForUser(req.params.id, req.user._id);
  if (!session) return res.status(404).json({ message: "Session not found" });
  res.json(session.insights);
};
