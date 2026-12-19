import { Bot, Brain, FileText, Flame, Map, MessageSquare, MoreVertical, Share2 } from "lucide-react";
import React from "react";

const tabs = [
  ["chat", "Chat", MessageSquare],
  ["notes", "Notes", FileText],
  ["quiz", "Quick Quiz", Brain],
  ["exam", "Exam Panic Mode", Flame],
  ["path", "Learning Path", Map],
  ["teacher", "AI Teacher Mode", Bot]
];

function TopTabs({ activeView, setActiveView, onQuickAction }) {
  return (
    <div className="top-tabs">
      <div className="tab-list">
        {tabs.map(([id, label, Icon]) => (
          <button key={id} className={activeView === id ? "selected" : ""} onClick={() => setActiveView(id)}><Icon size={16} /> {label}</button>
        ))}
        <button onClick={() => setActiveView("ask")}><MoreVertical size={16} /> More</button>
      </div>
      <div className="header-actions">
        <button title="Share" onClick={() => onQuickAction("summary")}><Share2 size={18} /></button>
        <button title="More" onClick={() => setActiveView("suggestions")}><MoreVertical size={18} /></button>
      </div>
    </div>
  );
}

export default TopTabs;
