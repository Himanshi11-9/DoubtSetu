import { GoogleGenerativeAI } from "@google/generative-ai";

class GeminiServiceError extends Error {
  constructor(message, status = 502, details = {}) {
    super(message);
    this.name = "GeminiServiceError";
    this.status = status;
    this.details = details;
  }
}

const getModel = (modelName) => {
  if (!process.env.GEMINI_API_KEY) return null;
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  return genAI.getGenerativeModel({ model: modelName });
};

const getModelCandidates = () => {
  const configured = process.env.GEMINI_MODEL?.trim();
  const candidates = [
    configured,
    "gemini-2.5-flash-lite",
    "gemini-2.5-flash",
    "gemini-flash-latest",
    "gemini-3.5-flash"
  ].filter(Boolean);

  return [...new Set(candidates)];
};

const fallback = (type, context = {}) => {
  const topics = context.topics?.length ? context.topics : ["core definitions", "important formulas", "examples", "common mistakes"];

  const responses = {
    chat: `Sure. Based on your notes, start with ${topics[0]}. Here is the idea in simple steps:\n\n1. Understand the definition.\n2. Study one solved example.\n3. Try a similar question yourself.\n4. Mark the confusing part and revise it later.\n\nDetected confusion: ${topics.slice(0, 3).join(", ")}.`,
    quiz: JSON.stringify({
      title: "Quick Quiz",
      questions: topics.slice(0, 5).map((topic, index) => ({
        question: `Which statement best explains ${topic}?`,
        options: ["A basic definition", "An unrelated concept", "Only a formula", "None of these"],
        answer: "A basic definition",
        explanation: `${topic} should be understood through definition plus examples.`
      }))
    }),
    exam: JSON.stringify({
      timeline: context.examText || "Exam soon",
      importantTopics: topics.slice(0, 6),
      predictedQuestions: topics.slice(0, 5).map((topic) => `Explain ${topic} with an example.`),
      miniTest: topics.slice(0, 3).map((topic) => `Solve one application-based question from ${topic}.`)
    }),
    path: JSON.stringify({
      goal: context.goal || "Cover the uploaded notes",
      days: 7,
      steps: topics.slice(0, 6).map((topic, index) => ({
        day: index + 1,
        topic,
        task: `Learn ${topic}, make flashcards, and solve 3 questions.`
      }))
    }),
    teacher: `Let's learn this together. First, tell me what you already know about ${topics[0]}. Then we will connect it to an example and I will ask you one guiding question at a time.`
  };

  return responses[type];
};

export const askGemini = async ({ type, prompt, notes, topics = [], context = {} }) => {
  if (!process.env.GEMINI_API_KEY) {
    return fallback(type, { ...context, topics });
  }

  const systemPrompt = `
You are DoubtSetu, a helpful AI tutor. Use the student's uploaded notes as primary context.
Return concise, student-friendly answers. Detect confusion topics when relevant.
For quiz, exam, and learning path requests, return valid JSON only.

Topics: ${topics.join(", ")}
Notes:
${notes.slice(0, 18000)}

Student request:
${prompt}
`;

  const failures = [];

  for (const modelName of getModelCandidates()) {
    try {
      const model = getModel(modelName);
      const result = await model.generateContent(systemPrompt);
      return result.response.text();
    } catch (error) {
      const status = error.status || 502;
      const message = error.message || "Gemini request failed";
      failures.push({ model: modelName, status, message });

      if (status === 429) {
        throw new GeminiServiceError(
          "Gemini quota is exhausted or not enabled for this API key. Check Google AI Studio billing/quota or choose a model available to your key.",
          429,
          { model: modelName, originalMessage: message }
        );
      }

      if (status !== 404) {
        throw new GeminiServiceError(
          "Gemini request failed. Check GEMINI_API_KEY, GEMINI_MODEL, and API access.",
          status,
          { model: modelName, originalMessage: message }
        );
      }

      console.warn(`Gemini model ${modelName} is unavailable, trying another model.`);
    }
  }

  if (process.env.GEMINI_ALLOW_FALLBACK === "true") {
    return fallback(type, { ...context, topics });
  }

  throw new GeminiServiceError(
    "No configured Gemini model is available for generateContent. Update GEMINI_MODEL in server/.env.",
    404,
    { failures }
  );
};

export const parseJsonResponse = (raw, fallbackValue) => {
  try {
    const cleaned = raw.replace(/```json|```/g, "").trim();
    return JSON.parse(cleaned);
  } catch {
    return fallbackValue;
  }
};
