import React, { useState } from "react";
import { Bot, GraduationCap, Sparkles } from "lucide-react";
import { api } from "../api/client";

function AuthPage({ onAuth }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({
  name: "",
  email: "",
  password: ""
});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = mode === "login" ? await api.login(form) : await api.register(form);
      onAuth(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-shell">
        <div className="auth-copy">
          <div className="brand-mark large">
            <Bot size={34} />
          </div>
          <h1>DoubtSetu</h1>
          <p>Upload your notes, ask doubts naturally, get quizzes, learning plans, exam rescue mode, and retention insights in one workspace.</p>
          <div className="auth-points">
            <span><Sparkles size={16} /> Gemini powered explanations</span>
            <span><GraduationCap size={16} /> Guided AI teacher mode</span>
          </div>
        </div>
        <form className="auth-card" onSubmit={submit}>
          <h2>{mode === "login" ? "Welcome back" : "Create account"}</h2>
          {mode === "register" && (
            <label>
              Name
              <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            </label>
          )}
          <label>
            Email
            <input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
          </label>
          <label>
            Password
            <input type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
          </label>
          {error && <div className="error-text">{error}</div>}
          <button className="primary-btn" disabled={loading}>{loading ? "Please wait..." : mode === "login" ? "Log In" : "Sign Up"}</button>
          <button className="text-btn" type="button" onClick={() => setMode(mode === "login" ? "register" : "login")}>
            {mode === "login" ? "Need an account? Sign up" : "Already have an account? Log in"}
          </button>
        </form>
      </section>
    </main>
  );
}

export default AuthPage;
