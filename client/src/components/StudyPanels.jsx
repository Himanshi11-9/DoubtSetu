import { Brain, File, FileText, Lightbulb, Map, RefreshCcw } from "lucide-react";
import React from "react";

function StudyPanels({ session, onUpload, onQuickAction, onSelectDocument, onReanalyze, selectedDocumentId, busyLabel }) {
  const documents = session.documents || [];
  const doc = documents.find((item) => item._id === selectedDocumentId) || documents[documents.length - 1];
  const topics = doc?.topics || ["Normalization", "SQL", "Transactions"];

  return (
    <>
      <section className="overview-grid">
        <div className="panel upload-panel">
          <h3>Your Study Material</h3>
          <label className="drop-zone">
            <input type="file" accept=".pdf,.docx,.txt" onChange={(event) => event.target.files?.[0] && onUpload(event.target.files[0])} />
            <div className="file-icons">
              <span className="pdf">PDF</span>
              <span className="doc">DOCX</span>
              <span className="txt">TXT</span>
            </div>
            <strong>Upload PDF / Docs / Notes</strong>
            <span>or drag and drop here</span>
            <small>Max file size: 50MB</small>
          </label>
        </div>

        <div className="panel">
          <h3>Document Overview</h3>
          <div className="stat-line"><FileText size={16} /> File: {doc?.originalName || "No document uploaded yet"}</div>
          <div className="stat-line"><File size={16} /> Pages: {doc ? "Auto parsed" : "0"}</div>
          <div className="stat-line"><Brain size={16} /> Topics Found: {topics.length}</div>
          <button className="outline-btn" onClick={onReanalyze} disabled={!doc || Boolean(busyLabel)}><RefreshCcw size={16} /> {busyLabel || "Re-analyze Document"}</button>
          <div className="document-list">
            <strong>Uploaded Documents</strong>
            {documents.length === 0 && <span>No documents uploaded yet</span>}
            {documents.map((item, index) => (
              <button
                key={item._id || index}
                className={(item._id || index) === selectedDocumentId ? "active" : ""}
                onClick={() => onSelectDocument(item._id)}
                disabled={!item._id || Boolean(busyLabel)}
              >
                <FileText size={15} />
                <span>{item.originalName}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="panel">
          <h3>Quick Actions</h3>
          <button className="action-line" onClick={() => onQuickAction("summary")} disabled={Boolean(busyLabel)}><FileText size={16} /> {busyLabel || "Summarize Notes"}</button>
          <button className="action-line" onClick={() => onQuickAction("mindmap")} disabled={Boolean(busyLabel)}><Map size={16} /> Generate Mind Map</button>
          <button className="action-line" onClick={() => onQuickAction("points")} disabled={Boolean(busyLabel)}><Lightbulb size={16} /> Extract Important Points</button>
          <button className="action-line" onClick={() => onQuickAction("flashcards")} disabled={Boolean(busyLabel)}><Brain size={16} /> Generate Flashcards</button>
        </div>
      </section>
    </>
  );
}

export default StudyPanels;
