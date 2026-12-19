import {
  Bot,
  Brain,
  CalendarClock,
  ChevronDown,
  CircleHelp,
  Flame,
  GraduationCap,
  Home,
  Lightbulb,
  LogOut,
  Map,
  Plus
} from "lucide-react";
import React from "react";

const featureItems = [
  ["quiz", "Quick Quiz", Brain],
  ["exam", "Exam Panic Mode", Flame],
  ["path", "Learning Path", Map],
  ["teacher", "AI Teacher Mode", GraduationCap],
  ["ask", "Ask Without Terms", CircleHelp],
  ["suggestions", "AI Suggestions", Lightbulb],
  ["heatmap", "Memory Heatmap", CalendarClock],
  ["confusion", "Confusion Detection", Bot]
];

function Sidebar({ user, sessions, activeId, activeView, setActiveId, setActiveView, onCreate, onLogout, themeControl }) {
  const ThemeIcon = themeControl?.Icon;

  return (
    <aside className="sidebar">
      <div className="logo-row">
        <div className="brand-mark"><Bot size={26} /></div>
        <div>
          <strong>DoubtSetu</strong>
          <span>AI Notes Q&amp;A</span>
        </div>
      </div>
      <button className="new-session" onClick={onCreate}><Plus size={18} /> New Session</button>

      <nav className="nav-block">
        <small>Dashboard</small>
        <button className={activeView === "chat" ? "active" : ""} onClick={() => setActiveView("chat")}><Home size={17} /> Home</button>
      </nav>

      <nav className="nav-block">
        <small>Sessions</small>
        {sessions.map((session) => (
          <button
            key={session._id}
            className={session._id === activeId ? "active" : ""}
            onClick={() => {
              setActiveId(session._id);
              setActiveView("chat");
            }}
          >
            <CalendarClock size={17} /> {session.title}
          </button>
        ))}
      </nav>

      <nav className="nav-block">
        <small>Features</small>
        {featureItems.map(([id, label, Icon]) => (
          <button key={id} className={activeView === id ? "active" : ""} onClick={() => setActiveView(id)}>
            <Icon size={17} /> {label}
          </button>
        ))}
      </nav>

      <nav className="nav-block bottom-settings">
        <small>Account</small>
        {ThemeIcon && (
          <button onClick={themeControl.onToggle}>
            <ThemeIcon size={17} /> {themeControl.label}
          </button>
        )}
        <button onClick={onLogout}><LogOut size={17} /> Logout</button>
      </nav>

      <div className="profile-row">
        <div className="avatar">{user.name?.[0] || "S"}</div>
        <div>
          <strong>{user.name}</strong>
          <span>{user.email}</span>
        </div>
        <ChevronDown size={16} />
      </div>
    </aside>
  );
}

export default Sidebar;
