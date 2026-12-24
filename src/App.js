import { useEffect, useRef, useState } from "react";

const iconPaths = {
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 11h18" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  close: <path d="m18 6-12 12M6 6l12 12" />,
  mic: <><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8" /></>,
  plus: <path d="M12 5v14m-7-7h14" />,
  send: <><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></>,
  sparkle: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" /><path d="m19 14 1.2 2.8L23 18l-2.8 1.2L19 22l-1.2-2.8L15 18l2.8-1.2L19 14Z" /></>,
  volume: <><path d="M11 5 6 9H3v6h3l5 4V5ZM15.5 8.5a5 5 0 0 1 0 7m3-10a9 9 0 0 1 0 13" /></>,
};

function Icon({ name, size = 18 }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {iconPaths[name] || iconPaths.sparkle}
    </svg>
  );
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function makeReply(message, addReminder) {
  const text = message.toLowerCase().trim();

  if (/\b(help|what can you do|commands)\b/.test(text)) {
    return "I can tell you the current time or date, keep a reminder in this session, and answer simple greetings. Try “What time is it?” or “Remind me to take a break.” I’m in local demo mode, so open-ended AI answers and connected apps aren’t enabled yet.";
  }
  if (/\b(time|what time)\b/.test(text)) {
    return `It’s ${new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date())}.`;
  }
  if (/\b(date|what day|today's date|today is)\b/.test(text)) {
    return `Today is ${new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(new Date())}.`;
  }
  const reminder = message.match(/^(?:please\s+)?remind me to\s+(.+?)[.!?]*$/i);
  if (reminder) {
    const task = reminder[1]?.trim();
    if (task) {
      addReminder(task);
      return `Got it. I’ve added “${task}” to your reminders for this session.`;
    }
  }
  if (/\b(hello|hey|hi|good morning|good afternoon|good evening)\b/.test(text)) {
    return "Hello. I’m here and ready when you are. What would you like to work on?";
  }
  if (/\b(thank you|thanks)\b/.test(text)) {
    return "You’re welcome. Just say the word if you need anything else.";
  }
  return "I heard you. I’m running as a local demo right now, so I can handle time, date, and session reminders—but I’m not connected to an AI service or your apps yet. You can still explore the voice controls, or ask me what I can do.";
}

function App() {
  const [messages, setMessages] = useState([
    {
      id: 1,
      role: "assistant",
      text: "Hello. I’m online and ready to help. You can type a message or tap the microphone to speak.",
    },
  ]);
  const [draft, setDraft] = useState("");
  const [reminders, setReminders] = useState([]);
  const [listening, setListening] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [voiceNotice, setVoiceNotice] = useState("");
  const [now, setNow] = useState(new Date());
  const messageEndRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  useEffect(() => () => {
    recognitionRef.current?.stop();
    window.speechSynthesis?.cancel();
  }, []);

  const speak = (text) => {
    if (!voiceEnabled || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1;
    utterance.pitch = 1;
    window.speechSynthesis.speak(utterance);
  };

  const sendMessage = (value) => {
    const text = value.trim();
    if (!text) return;
    setVoiceNotice("");
    setMessages((current) => [...current, { id: Date.now(), role: "user", text }]);
    setDraft("");
    const reply = makeReply(text, (task) => {
      setReminders((current) => [...current, { id: Date.now(), text: task }]);
    });
    window.setTimeout(() => {
      setMessages((current) => [...current, { id: Date.now() + 1, role: "assistant", text: reply }]);
      speak(reply);
    }, 350);
  };

  const toggleListening = () => {
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceNotice("Voice input isn’t available in this browser. You can still type below.");
      return;
    }
    setVoiceNotice("");
    const recognition = new SpeechRecognition();
    recognition.lang = navigator.language || "en-US";
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.onstart = () => setListening(true);
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setDraft(transcript);
      sendMessage(transcript);
    };
    recognition.onerror = (event) => {
      setVoiceNotice(event.error === "not-allowed"
        ? "Microphone access was blocked. Allow microphone access in your browser settings to speak."
        : "I couldn’t hear that clearly. Try again or type your message.");
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
  };

  const formattedDate = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(now);
  const formattedTime = new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(now);

  return (
    <div className="assistant-app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Icon name="sparkle" size={22} /></div>
          <div>
            <div className="brand-name">J.A.R.V.I.S<span> / AI</span></div>
            <div className="brand-caption">PERSONAL ASSISTANT</div>
          </div>
        </div>

        <div className="sidebar-label">WORKSPACE</div>
        <button className="nav-item nav-item-active" type="button">
          <Icon name="sparkle" /><span>Assistant</span><span className="nav-live-dot" />
        </button>
        <button className="nav-item" type="button" onClick={() => document.getElementById("reminders")?.scrollIntoView({ behavior: "smooth" })}>
          <Icon name="check" /><span>Reminders</span>
          {reminders.length > 0 && <span className="nav-count">{reminders.length}</span>}
        </button>

        <div className="sidebar-bottom">
          <div className="sidebar-status">
            <span className="status-dot" />
            <div><strong>All systems ready</strong><span>Local demo mode</span></div>
          </div>
          <div className="sidebar-footnote">VOICE INTERFACE <span>v1.0</span></div>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div className="breadcrumb"><span>WORKSPACE</span><span className="breadcrumb-slash">/</span><strong>Assistant</strong></div>
          <div className="topbar-actions">
            <span className="topbar-secure"><span className="status-dot" />PRIVATE SESSION</span>
            <button
              className={`icon-button ${voiceEnabled ? "icon-button-on" : ""}`}
              type="button"
              onClick={() => {
                setVoiceEnabled((enabled) => !enabled);
                if (voiceEnabled) window.speechSynthesis?.cancel();
              }}
              aria-label={voiceEnabled ? "Turn voice responses off" : "Turn voice responses on"}
              title={voiceEnabled ? "Voice responses on" : "Voice responses off"}
            >
              <Icon name="volume" />
            </button>
          </div>
        </header>

        <div className="content-grid">
          <section className="assistant-column">
            <div className="greeting-row">
              <div>
                <div className="eyebrow"><span className="eyebrow-line" /> YOUR PERSONAL ASSISTANT</div>
                <h1>{getGreeting()}<br /><span>How can I help?</span></h1>
                <p className="greeting-subtitle">A little more focus. A lot less friction.</p>
              </div>
              <div className="time-chip">
                <Icon name="clock" size={16} />
                <span>{formattedTime}</span>
              </div>
            </div>

            <div className="assistant-card">
              <div className="card-topline">
                <div className="online-label"><span className="status-dot" /> ASSISTANT ONLINE</div>
                <div className="session-label">LOCAL SESSION <span>·</span> PRIVATE</div>
              </div>

              <div className={`orb-stage ${listening ? "orb-stage-listening" : ""}`}>
                <div className="orb-ring orb-ring-outer" />
                <div className="orb-ring orb-ring-inner" />
                <div className="orb-halo" />
                <div className="assistant-orb"><Icon name="sparkle" size={35} /></div>
                <div className="orb-caption">{listening ? "LISTENING" : "READY WHEN YOU ARE"}</div>
              </div>

              <div className="conversation" aria-live="polite">
                {messages.length === 0 && (
                  <div className="empty-conversation">Conversation cleared. Ask me something to get started.</div>
                )}
                {messages.map((message) => (
                  <div className={`message message-${message.role}`} key={message.id}>
                    <div className="message-avatar">{message.role === "assistant" ? <Icon name="sparkle" size={15} /> : "Y"}</div>
                    <div className="message-body">
                      <div className="message-author">{message.role === "assistant" ? "J.A.R.V.I.S" : "YOU"}</div>
                      <p>{message.text}</p>
                    </div>
                  </div>
                ))}
                <div ref={messageEndRef} />
              </div>

              {voiceNotice && <div className="voice-notice" role="status">{voiceNotice}</div>}

              <form className="composer" onSubmit={(event) => {
                event.preventDefault();
                sendMessage(draft);
              }}>
                <button
                  className={`mic-button ${listening ? "mic-button-listening" : ""}`}
                  type="button"
                  onClick={toggleListening}
                  aria-label={listening ? "Stop listening" : "Start voice input"}
                  title={listening ? "Stop listening" : "Speak"}
                >
                  <Icon name="mic" size={19} />
                </button>
                <input
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder={listening ? "I’m listening..." : "Ask me anything..."}
                  aria-label="Message the assistant"
                />
                <button className="send-button" type="submit" disabled={!draft.trim()} aria-label="Send message">
                  <Icon name="send" size={17} />
                </button>
              </form>
              <div className="composer-hint">PRESS <kbd>ENTER</kbd> TO SEND <span>·</span> CLICK THE MIC TO SPEAK</div>
            </div>

            <div className="suggestions">
              <div className="suggestion-heading">GET STARTED <span>·</span> TRY ASKING</div>
              <div className="suggestion-list">
                {["What time is it?", "What can you do?", "Remind me to take a break"].map((suggestion) => (
                  <button type="button" className="suggestion-chip" key={suggestion} onClick={() => sendMessage(suggestion)}>
                    <Icon name="plus" size={14} />{suggestion}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <aside className="insights-column">
            <section className="info-card date-card">
              <div className="info-card-heading"><span>AT A GLANCE</span><Icon name="calendar" size={17} /></div>
              <div className="date-day">{formattedDate.split(",")[0]}</div>
              <div className="date-full">{formattedDate.split(",").slice(1).join(",").trim()}</div>
              <div className="date-divider" />
              <div className="date-time-row"><span>LOCAL TIME</span><strong>{formattedTime}</strong></div>
            </section>

            <section className="info-card reminders-card" id="reminders">
              <div className="info-card-heading"><span>YOUR REMINDERS</span><span className="reminder-count">{reminders.length.toString().padStart(2, "0")}</span></div>
              {reminders.length === 0 ? (
                <div className="reminder-empty">
                  <div className="reminder-empty-icon"><Icon name="check" size={17} /></div>
                  <strong>Room for what matters</strong>
                  <p>Ask me to remind you of something and it’ll appear here.</p>
                </div>
              ) : (
                <div className="reminder-list">
                  {reminders.map((reminder) => (
                    <div className="reminder-item" key={reminder.id}>
                      <span className="reminder-bullet" />
                      <span>{reminder.text}</span>
                      <button
                        type="button"
                        aria-label={`Remove reminder: ${reminder.text}`}
                        onClick={() => setReminders((current) => current.filter((item) => item.id !== reminder.id))}
                      ><Icon name="close" size={15} /></button>
                    </div>
                  ))}
                </div>
              )}
              <div className="reminder-footnote">SAVED FOR THIS SESSION ONLY</div>
            </section>

            <div className="capability-note">
              <div className="capability-icon"><Icon name="sparkle" size={16} /></div>
              <div><strong>Just getting started</strong><p>Connect an AI service to unlock open-ended answers and more.</p></div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

export default App;
