import React, { useEffect, useMemo, useState } from "react";
import { api } from "./api/client";
import AuthPage from "./pages/AuthPage";
import Dashboard from "./pages/Dashboard";

const demoSession = {
  _id: "demo",
  title: "DBMS Notes",
  subject: "Database Management",
  createdAt: "2025-05-12T10:00:00.000Z",
  updatedAt: new Date().toISOString(),
  activeDocument: "demo-doc-dbms",
  documents: [
    {
      _id: "demo-doc-dbms",
      originalName: "File_DBMS_Complete_Notes.pdf",
      size: 1320000,
      topics: ["Normalization", "SQL", "Transactions", "ER Model", "Concurrency", "Indexing"]
    }
  ],
  messages: [
    {
      role: "user",
      content: "Explain normalization in DBMS. I don't understand functional dependency properly.",
      createdAt: new Date().toISOString()
    },
    {
      role: "assistant",
      content:
        "Sure. Normalization is the process of organizing data to reduce redundancy.\n\nFunctional Dependency means one attribute depends on another.\n\nExample: If StudentID -> StudentName, then StudentName depends on StudentID.\n\nDetected confusion: Functional Dependency, Normal Forms, Decomposition.",
      confusionTags: ["Functional Dependency", "Normal Forms", "Decomposition"],
      createdAt: new Date().toISOString()
    }
  ],
  insights: {
    suggestions: [
      { title: "Revise Normalization", reason: "You often forget this topic", action: "Review", priority: "High" },
      { title: "Practice SQL Queries", reason: "Strength: Good", action: "Practice", priority: "Medium" },
      { title: "Read about Transactions", reason: "New topic detected", action: "Read", priority: "Medium" }
    ],
    heatmap: [
      { topic: "Normalization", retention: 42, confidence: "Weak" },
      { topic: "SQL", retention: 61, confidence: "Medium" },
      { topic: "Transactions", retention: 48, confidence: "Weak" },
      { topic: "ER Model", retention: 76, confidence: "Strong" },
      { topic: "Concurrency", retention: 55, confidence: "Medium" },
      { topic: "Indexing", retention: 82, confidence: "Strong" }
    ],
    confusion: [
      { topic: "Functional Dependency", level: "High" },
      { topic: "Normal Forms", level: "High" },
      { topic: "Decomposition", level: "Medium" }
    ],
    retentionRate: 72
  }
};

function App() {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem("doubtsetu_user");
    return raw ? JSON.parse(raw) : null;
  });
  const [sessions, setSessions] = useState([demoSession]);
  const [activeId, setActiveId] = useState("demo");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const activeSession = useMemo(
    () => sessions.find((session) => session._id === activeId) || sessions[0],
    [sessions, activeId]
  );

  const saveUser = (data) => {
    localStorage.setItem("doubtsetu_token", data.token);
    localStorage.setItem("doubtsetu_user", JSON.stringify(data));
    setUser(data);
  };

  const loadSessions = async () => {
    if (!localStorage.getItem("doubtsetu_token")) return;
    try {
      setLoading(true);
      const data = await api.sessions();
      if (data.length) {
        setSessions(data);
        setActiveId(data[0]._id);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) loadSessions();
  }, [user]);

  const updateActiveSession = (next) => {
    setSessions((current) => current.map((session) => (session._id === next._id ? next : session)));
  };

  const handleLogout = () => {
    localStorage.removeItem("doubtsetu_token");
    localStorage.removeItem("doubtsetu_user");
    setUser(null);
    setSessions([demoSession]);
    setActiveId("demo");
  };

  if (!user) {
    return <AuthPage onAuth={saveUser} />;
  }

  return (
    <Dashboard
      user={user}
      sessions={sessions}
      activeSession={activeSession}
      activeId={activeId}
      loading={loading}
      error={error}
      setError={setError}
      setActiveId={setActiveId}
      setSessions={setSessions}
      updateActiveSession={updateActiveSession}
      onLogout={handleLogout}
    />
  );
}

export default App;
