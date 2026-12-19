import { ArrowRight, Brain, Flame, Lightbulb, Target } from "lucide-react";
import React from "react";

function InsightsPanel({ insights = {}, hasQuizAttempts = false, onGoQuiz, onNavigate }) {
  const suggestions = insights.suggestions || [];
  const heatmap = insights.heatmap || [];
  const confusion = insights.confusion || [];

  return (
    <aside className="insights-column">
      {!hasQuizAttempts && (
        <section className="insight-card quiz-needed-card">
          <h3><Brain size={22} /> Quiz Required</h3>
          <p>Retention, heatmap, and confusion detection unlock after the first quiz result.</p>
          <button className="primary-btn" onClick={onGoQuiz}>Take Quiz</button>
        </section>
      )}
      <section className="insight-card suggestions-card">
        <h3><Lightbulb size={22} /> AI Suggestions</h3>
        <p>Recommended for you today</p>
        {suggestions.map((item) => (
          <div className="suggestion-row" key={item.title}>
            <div>
              <strong>{item.title}</strong>
              <span>{item.reason}</span>
            </div>
            <button>{item.action}</button>
          </div>
        ))}
        <button className="link-line" onClick={() => onNavigate("suggestions")}>View All Suggestions <ArrowRight size={15} /></button>
      </section>

      <section className="insight-card">
        <h3><Flame size={22} /> Memory Heatmap</h3>
        <p>Your topic retention overview</p>
        <div className="heatmap-labels"><span></span><span>Weak</span><span>Medium</span><span>Strong</span></div>
        {heatmap.map((item) => (
          <div className="heatmap-row" key={item.topic}>
            <span>{item.topic}</span>
            <div className={item.confidence === "Weak" ? "hot active" : "hot"}></div>
            <div className={item.confidence === "Medium" ? "warm active" : "warm"}></div>
            <div className={item.confidence === "Strong" ? "cool active" : "cool"}></div>
          </div>
        ))}
      </section>

      <section className="insight-card retention-card">
        <h3>Retention Rate</h3>
        <strong>{hasQuizAttempts ? insights.retentionRate || 0 : 0}%</strong>
        <span>Good</span>
        <svg viewBox="0 0 220 60" aria-hidden="true">
          <path d="M0 42 C20 8 33 52 55 27 S91 47 112 23 S150 51 173 26 S199 26 220 11" fill="none" stroke="#6747ee" strokeWidth="3" />
        </svg>
      </section>

      <section className="insight-card">
        <h3><Target size={22} /> Confusion Detection</h3>
        <p>Topics you struggle most with</p>
        {confusion.map((item, index) => (
          <div className="confusion-row" key={item.topic}>
            <span>{index + 1}. {item.topic}</span>
            <b className={item.level.toLowerCase()}>{item.level}</b>
          </div>
        ))}
        <button className="link-line" onClick={() => onNavigate("confusion")}>View Full Report <ArrowRight size={15} /></button>
      </section>
    </aside>
  );
}

export default InsightsPanel;
