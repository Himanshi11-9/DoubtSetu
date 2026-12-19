import React, { useState } from "react";
import { Bot, Mic, Send, Sparkles } from "lucide-react";

function ChatPanel({ messages = [], onSend, busy }) {
  const [text, setText] = useState("");

  const submit = (event) => {
    event.preventDefault();
    if (!text.trim()) return;
    onSend(text.trim());
    setText("");
  };

  return (
    <section className="chat-panel">
      <div className="messages">
        {messages.map((message, index) => (
          <div key={index} className={`message ${message.role}`}>
            {message.role === "assistant" && <div className="bot-orb"><Bot size={22} /></div>}
            <div className="message-bubble">
              <p>{message.content}</p>
              {message.confusionTags?.length > 0 && (
                <div className="confusion-box">
                  <strong><Sparkles size={16} /> Detected Confusion</strong>
                  <div>
                    {message.confusionTags.map((tag) => <span key={tag}>{tag}</span>)}
                  </div>
                </div>
              )}
              <small>{new Date(message.createdAt || Date.now()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</small>
            </div>
          </div>
        ))}
      </div>
      <div className="prompt-chips">
        <button onClick={() => onSend("Explain this like I am 10")}>Explain Like I'm 10</button>
        <button onClick={() => onSend("Give me an example from these notes")}>Give Example</button>
        <button onClick={() => onSend("Go deeper into this topic")}>Go Deeper</button>
        <button onClick={() => onSend("Show me a simple diagram in text")}>Show Diagram</button>
      </div>
      <form className="chat-input" onSubmit={submit}>
        <input value={text} onChange={(event) => setText(event.target.value)} placeholder="Ask anything about your notes..." />
        <button type="button" title="Voice"><Mic size={18} /></button>
        <button disabled={busy} title="Send"><Send size={18} /></button>
      </form>
    </section>
  );
}

export default ChatPanel;
