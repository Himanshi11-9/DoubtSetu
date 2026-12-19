import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Download, Edit3, Lightbulb, Moon, Sun } from "lucide-react";
import { api } from "../api/client";
import ChatPanel from "../components/ChatPanel";
import FeaturePage from "../components/FeaturePage";
import InsightsPanel from "../components/InsightsPanel";
import Sidebar from "../components/Sidebar";
import StudyPanels from "../components/StudyPanels";
import TopTabs from "../components/TopTabs";

function Dashboard({
  user,
  sessions,
  activeSession,
  activeId,
  loading,
  error,
  setError,
  setActiveId,
  setSessions,
  updateActiveSession,
  onLogout
}) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  const [quizData, setQuizData] = useState(null);
  const [examPlan, setExamPlan] = useState(null);
  const [activeView, setActiveView] = useState("chat");
  const [theme, setTheme] = useState(() => localStorage.getItem("doubtsetu_theme") || "light");
  const [selectedDocumentId, setSelectedDocumentId] = useState("");
  const [exportOpen, setExportOpen] = useState(false);
  const keepNextResultRef = useRef(false);
  const isLocalMode = activeSession._id === "demo" || activeSession._id?.startsWith("local-");

  const documents = activeSession.documents || [];
  const activeDocument = useMemo(() => {
    if (!documents.length) return null;
    return documents.find((doc) => doc._id === selectedDocumentId) || documents[documents.length - 1];
  }, [documents, selectedDocumentId]);
  const topics = activeDocument?.topics?.length ? activeDocument.topics : ["Normalization", "SQL", "Transactions"];
  const quizAttempts = activeSession.quizAttempts || [];

  useEffect(() => {
    const nextDocumentId = activeSession.activeDocument || documents[documents.length - 1]?._id || "";
    setSelectedDocumentId(nextDocumentId);
  }, [activeSession._id, activeSession.activeDocument, documents.length]);

  useEffect(() => {
    if (keepNextResultRef.current) {
      keepNextResultRef.current = false;
      return;
    }
    setResult("");
  }, [activeView]);

  const addDemoMessage = (message, answer, confusionTags = []) => {
    const next = {
      ...activeSession,
      messages: [
        ...(activeSession.messages || []),
        { role: "user", content: message, createdAt: new Date().toISOString() },
        { role: "assistant", content: answer, confusionTags, createdAt: new Date().toISOString() }
      ]
    };
    updateActiveSession(next);
  };

  const demoResponse = (type, input = "") => {
    const uniqueTopics = [...new Set(topics)].slice(0, 6);
    const quizSettings = typeof input === "object" && input ? input : {};
    const quizCount = Math.min(Math.max(Number(quizSettings.questionCount) || 5, 1), 20);
    const quizDifficulty = quizSettings.difficulty || "medium";
    const quiz = {
      title: `${quizDifficulty[0].toUpperCase()}${quizDifficulty.slice(1)} Quick Quiz`,
      difficulty: quizDifficulty,
      questionCount: quizCount,
      questions: Array.from({ length: quizCount }, (_item, index) => {
        const topic = uniqueTopics[index % uniqueTopics.length] || "Study Topic";
        return {
        question: `${index + 1}. What is the main idea behind ${topic}?`,
        options: ["Definition with example", "Only memorization", "Unrelated topic", "Skip it"],
        answer: "Definition with example",
        correctAnswer: "Definition with example",
        explanation: `${topic} is best learned by combining the definition with an example.`
      };
      })
    };

    const outputs = {
      quiz: JSON.stringify(quiz, null, 2),
      exam: JSON.stringify({
        timeline: input || "Exam in 3 days",
        importantTopics: uniqueTopics,
        predictedQuestions: uniqueTopics.map((topic) => `Explain ${topic} with one practical example.`),
        revisionOrder: uniqueTopics.map((topic, index) => ({
          order: index + 1,
          topic,
          task: `Revise ${topic}, solve one practice question, and mark weak points.`
        })),
        miniTest: {
          title: "Exam Panic Mini Test",
          questions: Array.from({ length: 5 }, (_item, index) => {
            const topic = uniqueTopics[index % uniqueTopics.length] || "Study Topic";
            return {
              question: `${index + 1}. Which option best prepares you for ${topic}?`,
              options: ["Definition plus example", "Skip the topic", "Only read heading", "Avoid practice"],
              answer: "Definition plus example",
              correctAnswer: "Definition plus example",
              topic,
              explanation: `${topic} should be revised with concept, example, and practice.`
            };
          })
        }
      }, null, 2),
      path: JSON.stringify({
        goal: input || "Cover uploaded notes",
        steps: uniqueTopics.map((topic, index) => ({
          day: index + 1,
          task: `Study ${topic}, make 3 flashcards, and solve 2 questions.`
        }))
      }, null, 2),
      teacher: `Topic:\n${uniqueTopics[0] || "Main concept"}\n\nSimple Explanation:\nLet's go step by step. First connect the definition with one example from your notes.\n\nGuided Questions:\n- What do you already know about this topic?\n- Can you explain it using a small example?\n- Which part feels confusing?\n\nNext Step:\nAnswer the first guided question, then DoubtSetu will continue slowly.`,
      ask: `Likely topic:\n${uniqueTopics[0] || "The matching concept from your notes"}\n\nWhy this matches:\n- Your description points to reducing repeated information and organizing data clearly.\n\nIn-depth explanation:\nStart with the definition, connect it to one example from your notes, then check how it appears in questions.\n\nSimple example:\nIf this is DBMS, this often maps to normalization and functional dependency.\n\nWhat to revise next:\n- Definition\n- One solved example\n- Common mistakes`,
      summary: `Overview:\nThese notes focus on the main topics needed for revision.\n\nKey Concepts:\n${uniqueTopics.map((topic) => `- ${topic}: revise definition, example, and common mistakes.`).join("\n")}\n\nQuick Revision:\n- Read each topic once.\n- Solve one question from each topic.`,
      mindmap: `Mind Map:\n${uniqueTopics.map((topic) => `- ${topic}\n- Definition of ${topic}\n- Example of ${topic}\n- Practice question for ${topic}`).join("\n")}`,
      points: `High-Yield Points:\n${uniqueTopics.map((topic, index) => `${index + 1}. ${topic} is likely important for short and long answers.`).join("\n")}\n\nMistakes to Avoid:\n- Memorizing definitions without examples.\n- Skipping practice questions.`,
      flashcards: `Flashcards:\n${uniqueTopics.map((topic) => `Q: What is ${topic}?\nA: Write its definition, one use case, and one example.`).join("\n\n")}`
    };

    return outputs[type];
  };

  const formatLearningPath = (data) => {
    if (!data || typeof data !== "object") return String(data || "");

    if (Array.isArray(data.steps) && data.steps.length) {
      return {
        type: "learning-path",
        goal: data.goal || "Your study goal",
        duration: data.days ? `${data.days} day${Number(data.days) === 1 ? "" : "s"}` : data.duration || "",
        steps: data.steps.map((step, index) => ({
          label: step.day ? `Day ${step.day}` : `Step ${index + 1}`,
          topic: step.topic || step.title || step.focus || "Study block",
          task: step.task || step.activities || step.summary || "Revise the topic, make short notes, and practice questions.",
          time: step.time || step.duration || "",
          checkpoint: step.checkpoint || step.test || step.output || ""
        }))
      };
    }

    return Object.entries(data)
      .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(", ") : typeof value === "object" ? JSON.stringify(value) : value}`)
      .join("\n");
  };

  const escapeHtml = (value) => String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

  const reportTextToHtml = (text) => {
    const lines = String(text || "").split("\n");
    let html = "";
    let listOpen = false;

    const closeList = () => {
      if (listOpen) {
        html += "</ul>";
        listOpen = false;
      }
    };

    lines.forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed) {
        closeList();
        return;
      }

      if (/^[A-Za-z][\w\s-]{1,70}:$/.test(trimmed) && !/^q:/i.test(trimmed) && !/^a:/i.test(trimmed)) {
        closeList();
        html += `<h2>${escapeHtml(trimmed.replace(/:$/, ""))}</h2>`;
        return;
      }

      if (/^([-*]|\d+[.)]|->)\s+/.test(trimmed)) {
        if (!listOpen) {
          html += "<ul>";
          listOpen = true;
        }
        html += `<li>${escapeHtml(trimmed.replace(/^([-*]|\d+[.)]|->)\s+/, ""))}</li>`;
        return;
      }

      closeList();
      html += `<p>${escapeHtml(trimmed)}</p>`;
    });

    closeList();
    return html;
  };

  const openPdfReport = (title, sections, targetWindow) => {
    const reportWindow = targetWindow || window.open("", "_blank", "width=900,height=700");
    if (!reportWindow) {
      setError("Popup was blocked. Allow popups for this site to export as PDF.");
      return;
    }

    const sectionHtml = sections.map((section) => `
      <section>
        <h1>${escapeHtml(section.title)}</h1>
        ${reportTextToHtml(section.body)}
      </section>
    `).join("");

    reportWindow.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>${escapeHtml(title)}</title>
          <style>
            body { font-family: Arial, sans-serif; color: #182033; margin: 36px; line-height: 1.6; }
            header { border-bottom: 2px solid #6747ee; margin-bottom: 24px; padding-bottom: 14px; }
            header h1 { margin: 0; font-size: 28px; color: #6747ee; }
            header p { margin: 6px 0 0; color: #65708a; }
            section { break-inside: avoid; border: 1px solid #e1ddf8; border-radius: 8px; padding: 18px; margin: 0 0 18px; }
            section h1 { margin: 0 0 12px; font-size: 22px; color: #182033; }
            section h2 { margin: 16px 0 8px; font-size: 16px; color: #6747ee; }
            p { margin: 0 0 8px; }
            ul { margin: 0 0 10px 20px; padding: 0; }
            li { margin: 0 0 6px; }
            @media print { body { margin: 18mm; } button { display: none; } }
          </style>
        </head>
        <body>
          <header>
            <h1>DoubtSetu</h1>
            <p>${escapeHtml(activeSession.title)} • ${escapeHtml(new Date().toLocaleString())}</p>
          </header>
          ${sectionHtml}
          <script>window.onload = () => { window.print(); };</script>
        </body>
      </html>
    `);
    reportWindow.document.close();
  };

  const buildHeatmapText = () => {
    const heatmap = activeSession.insights?.heatmap || [];
    if (!heatmap.length) return "Memory Heatmap:\n- Take a quiz first to generate retention heatmap data.";
    return `Memory Heatmap:\n${heatmap.map((item) => `- ${item.topic}: ${item.retention || 0}% retention (${item.confidence || "Unknown"})`).join("\n")}`;
  };

  const getExportContent = async (type, demo) => {
    if (type === "heatmap") return buildHeatmapText();
    if (demo) return demoResponse(type === "important" ? "points" : type);
    const action = type === "important" ? "points" : type;
    const data = await api.documentAction(activeId, action, selectedDocumentId);
    return data.answer;
  };

  const exportAsPdf = (type) => guarded(async (demo) => {
    setExportOpen(false);
    const reportWindow = window.open("", "_blank", "width=900,height=700");
    if (!reportWindow) {
      setError("Popup was blocked. Allow popups for this site to export as PDF.");
      return;
    }
    reportWindow.document.write("<p style=\"font-family: Arial, sans-serif; padding: 24px;\">Preparing DoubtSetu PDF report...</p>");
    reportWindow.document.close();

    const labels = {
      summary: "Summary Notes",
      heatmap: "Memory Heatmap",
      important: "Important Topics",
      mindmap: "Mind Map",
      flashcards: "Flashcards",
      overall: "Overall Report"
    };

    if (type === "overall") {
      const sections = [
        { title: "Summary Notes", body: await getExportContent("summary", demo) },
        { title: "Memory Heatmap", body: buildHeatmapText() },
        { title: "Important Topics", body: await getExportContent("important", demo) },
        { title: "Mind Map", body: await getExportContent("mindmap", demo) },
        { title: "Flashcards", body: await getExportContent("flashcards", demo) }
      ];
      openPdfReport(`${activeSession.title} Overall Report`, sections, reportWindow);
      return;
    }

    openPdfReport(`${activeSession.title} ${labels[type]}`, [
      { title: labels[type], body: await getExportContent(type, demo) }
    ], reportWindow);
  });

  const guarded = async (task) => {
    if (isLocalMode) {
      await task(true);
      return;
    }
    try {
      setBusy(true);
      setError("");
      await task();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const createSession = async () => {
    const title = window.prompt("Session name", "DBMS Notes") || "New Study Session";
    try {
      setBusy(true);
      const session = await api.createSession({ title, subject: "General" });
      setSessions((current) => [session, ...current.filter((item) => item._id !== "demo")]);
      setActiveId(session._id);
    } catch (err) {
      const localSession = {
        ...activeSession,
        _id: `local-${Date.now()}`,
        title,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        messages: [],
        documents: [],
        insights: activeSession.insights
      };
      setSessions((current) => [localSession, ...current.filter((item) => item._id !== "demo")]);
      setActiveId(localSession._id);
      setError(`${err.message} Created a local session for UI testing.`);
    } finally {
      setBusy(false);
    }
  };

  const upload = (file) => guarded(async (demo) => {
    if (demo) {
      const next = {
        ...activeSession,
        documents: [
          ...(activeSession.documents || []),
          {
            _id: `local-doc-${Date.now()}`,
            originalName: file.name,
            size: file.size,
            topics: ["Uploaded Notes", "Key Concepts", "Practice Questions", "Revision"]
          }
        ]
      };
      next.activeDocument = next.documents[next.documents.length - 1]._id;
      updateActiveSession(next);
      setSelectedDocumentId(next.activeDocument);
      setResult(`Demo upload added: ${file.name}`);
      return;
    }
    const session = await api.upload(activeId, file);
    updateActiveSession(session);
    setSelectedDocumentId(session.activeDocument || session.documents?.[session.documents.length - 1]?._id || "");
  });

  const send = (message) => guarded(async (demo) => {
    if (demo) {
      addDemoMessage(
        message,
        `Based on your notes, start with ${topics[0] || "the main topic"}.\n\nBreak it into definition, example, and one practice question. If you are unsure of the exact term, describe what you remember and I will map it to the right concept.`,
        topics.slice(0, 3)
      );
      return;
    }
    const { session } = await api.chat(activeId, message, selectedDocumentId);
    updateActiveSession(session);
  });

  const askWithoutTerms = (message) => guarded(async (demo) => {
    if (activeView !== "ask") {
      keepNextResultRef.current = true;
      setActiveView("ask");
    }
    setResult("");
    if (demo) {
      setResult(demoResponse("ask", message));
      return;
    }
    const data = await api.askWithoutTerms(activeId, message, selectedDocumentId);
    setResult(data.answer);
  });

  const quiz = (settings = {}) => guarded(async (demo) => {
    setResult("");
    setQuizData(null);
    if (demo) {
      setQuizData(JSON.parse(demoResponse("quiz", settings)));
      return;
    }
    const data = await api.quiz(activeId, selectedDocumentId, settings);
    setQuizData(data);
  });

  const saveQuizResult = (attempt) => guarded(async (demo) => {
    if (demo) {
      const difficultyWeights = { easy: 1, medium: 1.25, hard: 1.6 };
      const weight = difficultyWeights[attempt.difficulty] || difficultyWeights.medium;
      const nextAttempts = [...(activeSession.quizAttempts || []), {
        ...attempt,
        weightedScore: Number((attempt.score * weight).toFixed(2)),
        weightedTotal: Number((attempt.total * weight).toFixed(2)),
        percentage: attempt.total ? Math.round((attempt.score / attempt.total) * 100) : 0,
        completedAt: new Date().toISOString()
      }];
      const retentionRate = Math.round(
        (nextAttempts.reduce((sum, item) => sum + item.weightedScore, 0) / Math.max(nextAttempts.reduce((sum, item) => sum + item.weightedTotal, 0), 1)) * 100
      );
      updateActiveSession({
        ...activeSession,
        quizAttempts: nextAttempts,
        insights: {
          ...(activeSession.insights || {}),
          retentionRate,
          heatmap: topics.map((topic, index) => ({
            topic,
            retention: Math.max(20, Math.min(100, retentionRate - index * 4)),
            confidence: retentionRate >= 75 ? "Strong" : retentionRate >= 50 ? "Medium" : "Weak"
          })),
          confusion: attempt.answers
            .filter((answer) => !answer.isCorrect)
            .slice(0, 5)
            .map((answer) => ({ topic: answer.topic || "General", level: attempt.difficulty === "hard" ? "High" : "Medium" }))
        }
      });
      return;
    }

    const { session } = await api.saveQuizAttempt(activeId, attempt);
    updateActiveSession(session);
  });

  const exam = (examText) => guarded(async (demo) => {
    setResult("");
    setExamPlan(null);
    if (demo) {
      setExamPlan(JSON.parse(demoResponse("exam", examText)));
      return;
    }
    const data = await api.examPanic(activeId, examText, selectedDocumentId);
    setExamPlan(data);
  });

  const path = (goal) => guarded(async (demo) => {
    setResult("");
    if (demo) {
      setResult(formatLearningPath(JSON.parse(demoResponse("path", goal))));
      return;
    }
    const data = await api.learningPath(activeId, goal, selectedDocumentId);
    setResult(formatLearningPath(data));
  });

  const teacher = (prompt) => guarded(async (demo) => {
    setResult("");
    if (demo) {
      setResult(demoResponse("teacher", prompt));
      return;
    }
    const data = await api.teacher(activeId, prompt, selectedDocumentId);
    setResult(data.answer);
  });

  const toggleTheme = () => {
    setTheme((current) => {
      const next = current === "dark" ? "light" : "dark";
      localStorage.setItem("doubtsetu_theme", next);
      return next;
    });
  };

  const quickAction = (type) => guarded(async (demo) => {
    setResult("");
    if (demo) {
      setResult(demoResponse(type));
      return;
    }

    const data = await api.documentAction(activeId, type, selectedDocumentId);
    setResult(data.answer);
  });

  const selectDocument = (documentId) => guarded(async (demo) => {
    setSelectedDocumentId(documentId);
    setResult("");
    if (demo) {
      updateActiveSession({ ...activeSession, activeDocument: documentId });
      return;
    }
    const session = await api.setActiveDocument(activeId, documentId);
    updateActiveSession(session);
  });

  const reanalyzeDocument = () => guarded(async (demo) => {
    const documentId = selectedDocumentId || activeDocument?._id;
    if (!documentId) {
      setResult("Upload or select a document before re-analyzing.");
      return;
    }

    if (demo) {
      const next = {
        ...activeSession,
        activeDocument: documentId,
        documents: documents.map((doc) => doc._id === documentId ? {
          ...doc,
          topics: ["Re-analyzed Notes", "Important Concepts", "Exam Questions", "Weak Areas"]
        } : doc)
      };
      updateActiveSession(next);
      setResult("Demo re-analysis complete. Topics refreshed for the selected document.");
      return;
    }

    const session = await api.reanalyzeDocument(activeId, documentId);
    updateActiveSession(session);
    setSelectedDocumentId(session.activeDocument || documentId);
    setResult("Document re-analysis complete. Topics and insights were refreshed.");
  });

  const ThemeIcon = theme === "dark" ? Sun : Moon;

  const themeLabel = theme === "dark" ? "Day Mode" : "Night Mode";

  const actionBusyLabel = busy ? "Working..." : null;

  const shellClass = `app-shell ${theme === "dark" ? "theme-dark" : "theme-light"}`;

  const themeControl = {
    theme,
    label: themeLabel,
    Icon: ThemeIcon,
    onToggle: toggleTheme
  };

  return (
    <div className={shellClass}>
      <Sidebar
        user={user}
        sessions={sessions}
        activeId={activeId}
        activeView={activeView}
        setActiveId={setActiveId}
        setActiveView={setActiveView}
        onCreate={createSession}
        onLogout={onLogout}
        themeControl={themeControl}
      />

      <main className="workspace">
        <header className="session-header">
          <div>
            <h1>{activeSession.title} <Edit3 size={17} /></h1>
            <p>Created on {new Date(activeSession.createdAt).toLocaleDateString()} • {activeSession.messages?.length || 0} Messages • Updated recently</p>
          </div>
          <div className="export-menu">
            <button className="outline-btn export-trigger" onClick={() => setExportOpen((open) => !open)} disabled={busy}>
              <Download size={16} />
              Export as PDF
              <ChevronDown size={15} />
            </button>
            {exportOpen && (
              <div className="export-options">
                <button onClick={() => exportAsPdf("summary")}>Summary Notes</button>
                <button onClick={() => exportAsPdf("heatmap")}>Heatmap</button>
                <button onClick={() => exportAsPdf("important")}>Important Topics</button>
                <button onClick={() => exportAsPdf("mindmap")}>Mind Map</button>
                <button onClick={() => exportAsPdf("flashcards")}>Flashcards</button>
                <button onClick={() => exportAsPdf("overall")}>Overall Report</button>
              </div>
            )}
          </div>
        </header>
        <TopTabs activeView={activeView} setActiveView={setActiveView} onQuickAction={quickAction} />
        {error && <div className="alert">{error}</div>}
        {loading && <div className="alert">Loading your study sessions...</div>}

        <div className="content-grid">
          <div className="main-column">
            {activeView === "chat" && (
              <>
                <StudyPanels
                  session={activeSession}
                  onUpload={upload}
                  onQuickAction={quickAction}
                  onSelectDocument={selectDocument}
                  onReanalyze={reanalyzeDocument}
                  selectedDocumentId={selectedDocumentId}
                  busyLabel={actionBusyLabel}
                />
                <ChatPanel messages={activeSession.messages} onSend={send} busy={busy} />
                {result && <div className="result-box">{result}</div>}
              </>
            )}
            {activeView !== "chat" && (
              <FeaturePage
                view={activeView}
                session={activeSession}
                topics={topics}
                insights={activeSession.insights}
                result={result}
                quizData={quizData}
                quizAttempts={quizAttempts}
                examPlan={examPlan}
                busy={busy}
                onUpload={upload}
                onSelectDocument={selectDocument}
                onReanalyze={reanalyzeDocument}
                selectedDocumentId={selectedDocumentId}
                onQuiz={quiz}
                onSaveQuizResult={saveQuizResult}
                onGoQuiz={() => setActiveView("quiz")}
                onExam={exam}
                onPath={path}
                onTeacher={teacher}
                onAskWithoutTerms={askWithoutTerms}
                onQuickAction={quickAction}
                onClearOutput={() => setResult("")}
                busyLabel={actionBusyLabel}
              />
            )}
            <div className="tip-bar"><Lightbulb size={18} /> Tip: The more you interact, the better DoubtSetu understands your learning style.</div>
          </div>
          <InsightsPanel
            insights={activeSession.insights}
            hasQuizAttempts={quizAttempts.length > 0}
            onGoQuiz={() => setActiveView("quiz")}
            onNavigate={setActiveView}
          />
        </div>
      </main>
    </div>
  );
}

export default Dashboard;
