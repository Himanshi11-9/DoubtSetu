import React, { useEffect, useMemo, useState } from "react";
import {
  Bot,
  Brain,
  CheckCircle2,
  Flame,
  HelpCircle,
  Lightbulb,
  Map,
  MessageSquare,
  RefreshCcw,
  Target,
  ThermometerSun
} from "lucide-react";

const featureMeta = {
  notes: {
    title: "Notes Workspace",
    subtitle: "Upload, inspect, summarize, and convert your material into study assets.",
    icon: MessageSquare
  },
  quiz: {
    title: "Quick Quiz",
    subtitle: "Generate short MCQ practice from the current session notes.",
    icon: Brain
  },
  exam: {
    title: "Exam Panic Mode",
    subtitle: "Prioritize important topics, predicted questions, and a mini test for urgent revision.",
    icon: Flame
  },
  path: {
    title: "Learning Path",
    subtitle: "Turn your available time into a topic-by-topic study plan.",
    icon: Map
  },
  teacher: {
    title: "AI Teacher Mode",
    subtitle: "Learn through guided questions instead of direct answers.",
    icon: Bot
  },
  ask: {
    title: "Ask Without Terms",
    subtitle: "Describe what you mean naturally, even when you do not remember exact keywords.",
    icon: HelpCircle
  },
  suggestions: {
    title: "AI Suggestions",
    subtitle: "See what DoubtSetu recommends based on weak recall and recent activity.",
    icon: Lightbulb
  },
  heatmap: {
    title: "Memory Heatmap",
    subtitle: "Track retention strength topic by topic.",
    icon: ThermometerSun
  },
  confusion: {
    title: "Confusion Detection",
    subtitle: "Review concepts where your doubts and answers show repeated confusion.",
    icon: Target
  }
};

function FeatureHeader({ view }) {
  const meta = featureMeta[view] || featureMeta.notes;
  const Icon = meta.icon;

  return (
    <div className="feature-page-header">
      <div className="feature-page-icon"><Icon size={26} /></div>
      <div>
        <h2>{meta.title}</h2>
        <p>{meta.subtitle}</p>
      </div>
    </div>
  );
}

const isHeadingLine = (line) => {
  const trimmed = line.trim();
  return trimmed.length > 0 && trimmed.length < 80 && /:$/.test(trimmed) && !/^q:/i.test(trimmed) && !/^a:/i.test(trimmed);
};

const cleanListText = (line) => line
  .replace(/^\s*[-*•]\s*/, "")
  .replace(/^\s*\d+[.)]\s*/, "")
  .replace(/^\s*(->|=>|-->)\s*/, "")
  .trim();

const parseReadableOutput = (value) => {
  const lines = String(value || "")
    .split("\n")
    .map((line) => line.trimEnd())
    .filter((line, index, all) => line.trim() || all[index - 1]?.trim());

  const flashcards = [];
  const sections = [];
  let currentSection = { title: "Generated Output", items: [], paragraphs: [] };
  let pendingQuestion = "";

  const pushSection = () => {
    if (currentSection.items.length || currentSection.paragraphs.length) {
      sections.push(currentSection);
    }
  };

  lines.forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed) return;

    if (/^q\s*:/i.test(trimmed)) {
      pendingQuestion = trimmed.replace(/^q\s*:/i, "").trim();
      return;
    }

    if (/^a\s*:/i.test(trimmed) && pendingQuestion) {
      flashcards.push({
        question: pendingQuestion,
        answer: trimmed.replace(/^a\s*:/i, "").trim()
      });
      pendingQuestion = "";
      return;
    }

    if (isHeadingLine(trimmed)) {
      pushSection();
      currentSection = {
        title: trimmed.replace(/:$/, ""),
        items: [],
        paragraphs: []
      };
      return;
    }

    if (/^\s*([-*•]|\d+[.)]|->|=>|-->)\s+/.test(line) || line.includes("->")) {
      currentSection.items.push(cleanListText(line));
      return;
    }

    currentSection.paragraphs.push(trimmed);
  });

  pushSection();

  return { sections, flashcards };
};

function ReadableTextOutput({ result }) {
  const { sections, flashcards } = parseReadableOutput(result);

  return (
    <div className="readable-output">
      {sections.map((section, index) => (
        <section className="readable-section" key={`${section.title}-${index}`}>
          <h3>{section.title}</h3>
          {section.paragraphs.map((paragraph, paragraphIndex) => (
            <p key={`${section.title}-p-${paragraphIndex}`}>{paragraph}</p>
          ))}
          {section.items.length > 0 && (
            <ul>
              {section.items.map((item, itemIndex) => <li key={`${section.title}-i-${itemIndex}`}>{item}</li>)}
            </ul>
          )}
        </section>
      ))}

      {flashcards.length > 0 && (
        <section className="readable-section">
          <h3>Flashcards</h3>
          <div className="flashcard-output-grid">
            {flashcards.map((card, index) => (
              <article className="flashcard-output-card" key={`${card.question}-${index}`}>
                <strong>Q: {card.question}</strong>
                <p>A: {card.answer}</p>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function OutputPanel({ result }) {
  if (!result) return null;
  if (typeof result === "object" && result.type === "learning-path") {
    return (
      <div className="result-box feature-output learning-path-output">
        <div className="path-output-header">
          <span>Learning Path</span>
          <h3>{result.goal}</h3>
          {result.duration && <p>Duration: {result.duration}</p>}
        </div>
        <div className="path-step-list">
          {(result.steps || []).map((step, index) => (
            <article className="path-step-card" key={`${step.label}-${step.topic}-${index}`}>
              <div className="path-step-number">{step.label}</div>
              <div>
                <h4>{step.topic}</h4>
                <p>{step.task}</p>
                {(step.time || step.checkpoint) && (
                  <div className="path-step-meta">
                    {step.time && <span>Time: {step.time}</span>}
                    {step.checkpoint && <span>Checkpoint: {step.checkpoint}</span>}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="result-box feature-output">
      <ReadableTextOutput result={result} />
    </div>
  );
}

const normalizeAnswer = (value) => String(value || "").trim().toLowerCase();

function QuizPlayer({ quizData, onGenerate, onSaveQuizResult, documentId, busy }) {
  const [questionCount, setQuestionCount] = useState(5);
  const [difficulty, setDifficulty] = useState("medium");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [finished, setFinished] = useState(false);

  const questions = quizData?.questions || [];
  const currentQuestion = questions[currentIndex];
  const selectedAnswer = answers[currentIndex];
  const score = questions.reduce((total, question, index) => {
    return normalizeAnswer(answers[index]) === normalizeAnswer(question.correctAnswer || question.answer) ? total + 1 : total;
  }, 0);
  const allAnswers = questions.map((question, index) => {
    const correctAnswer = question.correctAnswer || question.answer;
    const selectedAnswer = answers[index] || "";
    return {
      question: question.question,
      selectedAnswer,
      correctAnswer,
      isCorrect: normalizeAnswer(selectedAnswer) === normalizeAnswer(correctAnswer),
      topic: question.topic || "General"
    };
  });

  useEffect(() => {
    setCurrentIndex(0);
    setAnswers({});
    setFinished(false);
  }, [quizData]);

  const chooseAnswer = (option) => {
    if (selectedAnswer) return;
    setAnswers((current) => ({ ...current, [currentIndex]: option }));
  };

  if (!quizData) {
    return (
      <div className="panel feature-workbench">
        <h3>Quiz Setup</h3>
        <p>DoubtSetu will build an MCQ quiz from the current notes and detected topics.</p>
        <div className="quiz-setup-grid">
          <label>
            Number of questions
            <input
              type="number"
              min="1"
              max="20"
              value={questionCount}
              onChange={(event) => setQuestionCount(event.target.value)}
            />
          </label>
          <label>
            Difficulty
            <select value={difficulty} onChange={(event) => setDifficulty(event.target.value)}>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </label>
        </div>
        <button className="primary-btn" onClick={() => onGenerate({ questionCount, difficulty })} disabled={busy}>{busy ? "Generating..." : "Generate Quiz"}</button>
      </div>
    );
  }

  if (!questions.length) {
    return (
      <div className="panel feature-workbench">
        <h3>Quiz Ready</h3>
        <p>No questions were returned. Try generating the quiz again after uploading or re-analyzing notes.</p>
        <button className="primary-btn" onClick={() => onGenerate({ questionCount, difficulty })} disabled={busy}>{busy ? "Generating..." : "Generate Again"}</button>
      </div>
    );
  }

  if (finished) {
    return (
      <div className="panel quiz-player">
        <h3>Quiz Complete</h3>
        <div className="score-card">
          <strong>{score}/{questions.length}</strong>
          <span>{Math.round((score / questions.length) * 100)}% Score</span>
        </div>
        <button className="primary-btn" onClick={() => onGenerate({ questionCount, difficulty })} disabled={busy}>{busy ? "Generating..." : "Take New Quiz"}</button>
      </div>
    );
  }

  const correctAnswer = currentQuestion.correctAnswer || currentQuestion.answer;
  const isCorrect = normalizeAnswer(selectedAnswer) === normalizeAnswer(correctAnswer);

  return (
    <div className="panel quiz-player">
      <div className="quiz-progress">
        <span>Question {currentIndex + 1} of {questions.length}</span>
        <strong>Score: {score}</strong>
      </div>
      <h3>{currentQuestion.question}</h3>
      <div className="quiz-options">
        {(currentQuestion.options || []).map((option) => (
          <button
            key={option}
            className={[
              selectedAnswer === option ? "selected" : "",
              selectedAnswer && normalizeAnswer(option) === normalizeAnswer(correctAnswer) ? "correct" : "",
              selectedAnswer === option && normalizeAnswer(option) !== normalizeAnswer(correctAnswer) ? "wrong" : ""
            ].filter(Boolean).join(" ")}
            onClick={() => chooseAnswer(option)}
            disabled={Boolean(selectedAnswer)}
          >
            {option}
          </button>
        ))}
      </div>
      {selectedAnswer && (
        <div className={isCorrect ? "answer-feedback correct" : "answer-feedback wrong"}>
          {isCorrect ? "Correct. Point added." : `Wrong. Correct answer: ${correctAnswer}`}
          {currentQuestion.explanation && <p>{currentQuestion.explanation}</p>}
        </div>
      )}
      <div className="quiz-actions">
        <button
          className="primary-btn"
          disabled={!selectedAnswer}
          onClick={() => {
            if (currentIndex === questions.length - 1) {
              onSaveQuizResult({
                quizId: quizData.quizId,
                title: quizData.title,
                difficulty: quizData.difficulty || difficulty,
                documentId,
                score,
                total: questions.length,
                answers: allAnswers
              });
              setFinished(true);
              return;
            }
            setCurrentIndex((index) => index + 1);
          }}
        >
          {currentIndex === questions.length - 1 ? "Finish Quiz" : "Next Question"}
        </button>
      </div>
    </div>
  );
}

function MiniTestPlayer({ miniTest }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [finished, setFinished] = useState(false);

  const questions = miniTest?.questions || [];
  const currentQuestion = questions[currentIndex];
  const selectedAnswer = answers[currentIndex];
  const score = questions.reduce((total, question, index) => {
    return normalizeAnswer(answers[index]) === normalizeAnswer(question.correctAnswer || question.answer) ? total + 1 : total;
  }, 0);

  useEffect(() => {
    setCurrentIndex(0);
    setAnswers({});
    setFinished(false);
  }, [miniTest]);

  if (!questions.length) return null;

  if (finished) {
    return (
      <div className="panel quiz-player">
        <h3>Mini Test Complete</h3>
        <div className="score-card">
          <strong>{score}/{questions.length}</strong>
          <span>{Math.round((score / questions.length) * 100)}% Score</span>
        </div>
      </div>
    );
  }

  const correctAnswer = currentQuestion.correctAnswer || currentQuestion.answer;
  const isCorrect = normalizeAnswer(selectedAnswer) === normalizeAnswer(correctAnswer);

  return (
    <div className="panel quiz-player exam-mini-test">
      <div className="quiz-progress">
        <span>Mini Test Question {currentIndex + 1} of {questions.length}</span>
        <strong>Score: {score}</strong>
      </div>
      <h3>{currentQuestion.question}</h3>
      <div className="quiz-options">
        {(currentQuestion.options || []).map((option) => (
          <button
            key={option}
            className={[
              selectedAnswer === option ? "selected" : "",
              selectedAnswer && normalizeAnswer(option) === normalizeAnswer(correctAnswer) ? "correct" : "",
              selectedAnswer === option && normalizeAnswer(option) !== normalizeAnswer(correctAnswer) ? "wrong" : ""
            ].filter(Boolean).join(" ")}
            onClick={() => {
              if (!selectedAnswer) {
                setAnswers((current) => ({ ...current, [currentIndex]: option }));
              }
            }}
            disabled={Boolean(selectedAnswer)}
          >
            {option}
          </button>
        ))}
      </div>
      {selectedAnswer && (
        <div className={isCorrect ? "answer-feedback correct" : "answer-feedback wrong"}>
          {isCorrect ? "Correct. Point added." : `Wrong. Correct answer: ${correctAnswer}`}
          {currentQuestion.explanation && <p>{currentQuestion.explanation}</p>}
        </div>
      )}
      <div className="quiz-actions">
        <button
          className="primary-btn"
          disabled={!selectedAnswer}
          onClick={() => currentIndex === questions.length - 1 ? setFinished(true) : setCurrentIndex((index) => index + 1)}
        >
          {currentIndex === questions.length - 1 ? "Finish Mini Test" : "Next Question"}
        </button>
      </div>
    </div>
  );
}

function FeaturePage({
  view,
  session,
  topics,
  insights,
  result,
  quizData,
  quizAttempts,
  examPlan,
  busy,
  onUpload,
  onSelectDocument,
  onReanalyze,
  selectedDocumentId,
  onQuiz,
  onSaveQuizResult,
  onGoQuiz,
  onExam,
  onPath,
  onTeacher,
  onAskWithoutTerms,
  onQuickAction,
  onClearOutput,
  busyLabel
}) {
  const [examText, setExamText] = useState("Exam in 3 days");
  const [goal, setGoal] = useState("Cover these notes in one week");
  const [teacherPrompt, setTeacherPrompt] = useState("Teach me this topic step by step");
  const [naturalQuestion, setNaturalQuestion] = useState("I forgot the exact term, but it is about reducing duplicate data in tables.");

  const documents = session.documents || [];
  const doc = documents.find((item) => item._id === selectedDocumentId) || documents[documents.length - 1];
  const uniqueTopics = useMemo(() => [...new Set(topics)].slice(0, 8), [topics]);
  const suggestions = insights?.suggestions || [];
  const heatmap = insights?.heatmap || [];
  const confusion = insights?.confusion || [];
  const hasQuizAttempts = (quizAttempts || []).length > 0;
  const requiresQuizFirst = ["suggestions", "heatmap", "confusion"].includes(view) && !hasQuizAttempts;

  return (
    <section className="feature-page">
      <FeatureHeader view={view} />

      {requiresQuizFirst && (
        <div className="panel empty-insight-state">
          <h3>Take a quiz first</h3>
          <p>Retention rate, memory heatmap, AI suggestions, and confusion detection are calculated from your quiz results in this session.</p>
          <button className="primary-btn" onClick={onGoQuiz}>Go to Quick Quiz</button>
        </div>
      )}

      {!requiresQuizFirst && view === "notes" && (
        <div className="feature-detail-grid two">
          <div className="panel upload-panel">
            <h3>Your Study Material</h3>
            <label className="drop-zone compact">
              <input type="file" accept=".pdf,.docx,.txt" onChange={(event) => event.target.files?.[0] && onUpload(event.target.files[0])} />
              <strong>Upload PDF / DOCX / TXT</strong>
              <span>{doc?.originalName || "No uploaded document yet"}</span>
              <small>Max file size: 50MB</small>
            </label>
          </div>
          <div className="panel">
            <h3>Document Controls</h3>
            <div className="document-list roomy">
              <strong>Uploaded Documents</strong>
              {documents.length === 0 && <span>No documents uploaded yet</span>}
              {documents.map((item, index) => (
                <button
                  key={item._id || index}
                  className={(item._id || index) === selectedDocumentId ? "active" : ""}
                  onClick={() => onSelectDocument(item._id)}
                  disabled={!item._id || Boolean(busyLabel)}
                >
                  <MessageSquare size={15} />
                  <span>{item.originalName}</span>
                </button>
              ))}
            </div>
            <button className="outline-btn" onClick={onReanalyze} disabled={!doc || Boolean(busyLabel)}><RefreshCcw size={16} /> {busyLabel || "Re-analyze Selected Document"}</button>
            <button className="action-line" onClick={() => onQuickAction("summary")} disabled={Boolean(busyLabel)}><MessageSquare size={16} /> {busyLabel || "Summarize Notes"}</button>
            <button className="action-line" onClick={() => onQuickAction("mindmap")} disabled={Boolean(busyLabel)}><Map size={16} /> Generate Mind Map</button>
            <button className="action-line" onClick={() => onQuickAction("points")} disabled={Boolean(busyLabel)}><Lightbulb size={16} /> Extract Important Points</button>
            <button className="action-line" onClick={() => onQuickAction("flashcards")} disabled={Boolean(busyLabel)}><Brain size={16} /> Generate Flashcards</button>
          </div>
        </div>
      )}

      {!requiresQuizFirst && view === "quiz" && (
        <div className="feature-detail-grid">
          <div className="panel">
            <h3>Quiz Topics</h3>
            {quizData?.difficulty && <p className="quiz-meta">Difficulty: {quizData.difficulty} • Questions: {quizData.questions?.length || 0}</p>}
            <div className="topic-pill-row">{uniqueTopics.map((topic) => <span key={topic}>{topic}</span>)}</div>
          </div>
          <QuizPlayer quizData={quizData} onGenerate={onQuiz} onSaveQuizResult={onSaveQuizResult} documentId={selectedDocumentId} busy={busy} />
        </div>
      )}

      {!requiresQuizFirst && view === "exam" && (
        <div className="feature-detail-grid">
          <div className="feature-detail-grid two">
            <div className="panel feature-workbench">
              <h3>Urgency Input</h3>
              <label>
                Exam timeline
                <input value={examText} onChange={(event) => setExamText(event.target.value)} />
              </label>
              <button className="primary-btn" onClick={() => onExam(examText)} disabled={busy}>{busy ? "Planning..." : "Activate Panic Mode"}</button>
            </div>
            <div className="panel checklist-panel">
              <h3>Output Includes</h3>
              <span><CheckCircle2 size={16} /> Most important topics</span>
              <span><CheckCircle2 size={16} /> Predicted questions</span>
              <span><CheckCircle2 size={16} /> 5-question mini test</span>
              <span><CheckCircle2 size={16} /> Revision order</span>
            </div>
          </div>

          {examPlan && (
            <div className="exam-plan-grid">
              <div className="panel">
                <h3>Most Important Topics</h3>
                <div className="topic-stack">
                  {(examPlan.importantTopics || []).map((topic) => <span key={topic}>{topic}</span>)}
                </div>
              </div>
              <div className="panel">
                <h3>Predicted Questions</h3>
                <ol className="exam-list">
                  {(examPlan.predictedQuestions || []).map((question) => <li key={question}>{question}</li>)}
                </ol>
              </div>
              <div className="panel">
                <h3>Revision Order</h3>
                <ol className="exam-list">
                  {(examPlan.revisionOrder || []).map((item, index) => (
                    <li key={`${item.topic || item}-${index}`}>
                      <strong>{item.topic || `Step ${index + 1}`}</strong>
                      <span>{item.task || item}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <MiniTestPlayer miniTest={examPlan.miniTest} />
            </div>
          )}
        </div>
      )}

      {!requiresQuizFirst && view === "path" && (
        <div className="feature-detail-grid two">
          <div className="panel feature-workbench">
            <h3>Learning Goal</h3>
            <label>
              Goal or deadline
              <input value={goal} onChange={(event) => setGoal(event.target.value)} />
            </label>
            <button className="primary-btn" onClick={() => onPath(goal)} disabled={busy}>{busy ? "Building..." : "Generate Learning Path"}</button>
          </div>
          <div className="panel">
            <h3>Detected Topics</h3>
            <div className="topic-stack">{uniqueTopics.map((topic) => <span key={topic}>{topic}</span>)}</div>
          </div>
        </div>
      )}

      {!requiresQuizFirst && view === "teacher" && (
        <div className="feature-detail-grid two">
          <div className="panel feature-workbench">
            <h3>Guided Prompt</h3>
            <label>
              What should the teacher guide?
              <input value={teacherPrompt} onChange={(event) => setTeacherPrompt(event.target.value)} />
            </label>
            <button className="primary-btn" onClick={() => onTeacher(teacherPrompt)} disabled={busy}>{busy ? "Starting..." : "Start Teacher Mode"}</button>
          </div>
          <div className="panel teacher-script">
            <h3>Teaching Style</h3>
            <p>Guided learning uses small questions, checks your assumptions, and reveals the final answer gradually.</p>
          </div>
        </div>
      )}

      {!requiresQuizFirst && view === "ask" && (
        <div className="feature-detail-grid">
          <div className="panel feature-workbench">
            <h3>Natural Doubt</h3>
            <label>
              Describe what you remember
              <input value={naturalQuestion} onChange={(event) => setNaturalQuestion(event.target.value)} />
            </label>
            <button className="primary-btn" onClick={() => onAskWithoutTerms(naturalQuestion)} disabled={busy}>{busy ? "Thinking..." : "Ask DoubtSetu"}</button>
          </div>
        </div>
      )}

      {!requiresQuizFirst && view === "suggestions" && (
        <div className="feature-detail-grid">
          <div className="panel">
            <h3>Recommended Today</h3>
            <div className="detail-list">
              {suggestions.map((item) => (
                <div key={item.title}>
                  <strong>{item.title}</strong>
                  <span>{item.reason}</span>
                  <button onClick={() => onAskWithoutTerms(`${item.action} ${item.title}. Explain what I should study from my notes and why.`)}>{item.action}</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {!requiresQuizFirst && view === "heatmap" && (
        <div className="feature-detail-grid">
          <div className="panel">
            <h3>Topic Retention</h3>
            <div className="retention-list">
              {heatmap.map((item) => (
                <div key={item.topic}>
                  <span>{item.topic}</span>
                  <meter min="0" max="100" value={item.retention}></meter>
                  <strong>{item.retention}%</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {!requiresQuizFirst && view === "confusion" && (
        <div className="feature-detail-grid">
          <div className="panel">
            <h3>Confusion Report</h3>
            <div className="detail-list">
              {confusion.map((item) => (
                <div key={item.topic}>
                  <strong>{item.topic}</strong>
                  <span>Priority: {item.level}</span>
                  <button onClick={() => onAskWithoutTerms(`Explain ${item.topic} slowly with examples`)}>Review</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {!requiresQuizFirst && <OutputPanel result={result} />}
      {!requiresQuizFirst && result && <button className="outline-btn refresh-action" onClick={onClearOutput} disabled={Boolean(busyLabel)}><RefreshCcw size={16} /> Clear Feature Output</button>}
    </section>
  );
}

export default FeaturePage;
