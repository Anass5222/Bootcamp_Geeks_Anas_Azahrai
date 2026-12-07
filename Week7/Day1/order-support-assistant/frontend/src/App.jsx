
import { useEffect, useState } from "react";
import "./index.css";


// API helper: never blindly parse HTML as JSON
async function api(path, options = {}) {

  const response = await fetch(`/api${path}`, {
    ...options,

    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const contentType =
    response.headers.get("content-type") || "";

  const raw = await response.text();

  let data;

  try {
    data = raw ? JSON.parse(raw) : {};
  } catch {
    console.error("Invalid API response:", {
      url: response.url,
      status: response.status,
      contentType,
      response: raw.slice(0, 300),
    });

    throw new Error(
      `API returned HTML or invalid JSON (${response.status}). Check Vite proxy and Express routes.`
    );
  }

  if (!contentType.includes("application/json")) {
    throw new Error(
      `Expected JSON but received ${contentType || "unknown content type"}.`
    );
  }

  if (!response.ok) {
    throw new Error(
      data.error || `Request failed (${response.status}).`
    );
  }

  return data;
}


// SVG icons
function Icon({ name }) {

  const paths = {

    headset: (
      <>
        <path d="M3 13v-2a9 9 0 0 1 18 0v2" />
        <path d="M3 13h3v7H4a1 1 0 0 1-1-1z" />
        <path d="M21 13h-3v7h2a1 1 0 0 0 1-1z" />
      </>
    ),

    chat: (
      <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 8.7 4a8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z" />
    ),

    refresh: (
      <>
        <path d="M20 7v5h-5" />
        <path d="M4 17v-5h5" />
        <path d="M5.6 9a7 7 0 0 1 11.6-2L20 12" />
        <path d="M4 12l2.8 5a7 7 0 0 0 11.6-2" />
      </>
    ),

    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),

    bot: (
      <>
        <rect x="3" y="7" width="18" height="14" rx="4" />
        <path d="M12 3v4M8 13h.01M16 13h.01M9 17h6" />
        <circle cx="12" cy="2.5" r="1" />
      </>
    ),

    clip: (
      <path d="m21 11.5-8.5 8.5a6 6 0 0 1-8.5-8.5l9-9a4 4 0 0 1 5.7 5.7l-9 9a2 2 0 0 1-2.8-2.8l8.5-8.5" />
    ),

  };

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}


// Convert date into a readable time
function formatTime(value) {

  if (!value) return "";

  const normalized = value.includes("T")
    ? value
    : `${value.replace(" ", "T")}Z`;

  const date = new Date(normalized);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}


// Format sidebar date
function formatSidebarDate(value) {

  if (!value) return "";

  const normalized = value.includes("T")
    ? value
    : `${value.replace(" ", "T")}Z`;

  const date = new Date(normalized);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const today = new Date();

  const isToday =
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear();

  const time = date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  if (isToday) {
    return `Today, ${time}`;
  }

  const day = date.toLocaleDateString([], {
    month: "short",
    day: "numeric",
  });

  return `${day}, ${time}`;
}


// Create sidebar title
function getConversationTitle(conversation) {

  const title = conversation.title || "";

  const match = title.match(/\bA\d{3}\b/i);

  if (match) {
    return `Order ${match[0].toUpperCase()} – Status & Policy`;
  }

  if (/refund/i.test(title)) {
    return "Refund request";
  }

  if (/deliver/i.test(title)) {
    return "Delivery time";
  }

  return title || "New conversation";
}


// Find order reference in user messages
function getOrderReference(turns) {

  for (const turn of turns) {

    const match = turn.user.match(
      /\bA\d{3}\b/i
    );

    if (match) {
      return match[0].toUpperCase();
    }
  }

  return null;
}


export default function App() {

  const [conversationId, setConversationId] = useState(null);

  const [conversations, setConversations] = useState([]);

  const [turns, setTurns] = useState([]);

  const [message, setMessage] = useState("");

  const [result, setResult] = useState(null);

  const [error, setError] = useState("");

  const [busy, setBusy] = useState(true);

  const [refreshing, setRefreshing] = useState(false);


  const orderId = getOrderReference(turns);


  // Load list of conversations
  async function loadConversationList() {

    const data = await api("/conversations");

    const items = data.conversations || [];

    setConversations(items);

    return items;
  }


  // Load one transcript
  async function loadConversation(id) {

    const data = await api(
      `/conversations/${encodeURIComponent(id)}`
    );

    const formattedTurns = (
      data.turns || []
    ).map((turn) => ({
      ...turn,
      time: formatTime(turn.created_at),
    }));

    setConversationId(data.conversation_id);

    setTurns(formattedTurns);

    localStorage.setItem(
      "conversation_id",
      data.conversation_id
    );

    return data;
  }


  // Restore conversation after refresh
  useEffect(() => {

    let active = true;

    async function restore() {

      try {

        const list = await api("/conversations");

        if (!active) return;

        const items = list.conversations || [];

        setConversations(items);


        const savedId = localStorage.getItem(
          "conversation_id"
        );

        const selected =
          items.find((item) => item.id === savedId) ||
          items[0];


        if (selected) {

          const data = await api(
            `/conversations/${encodeURIComponent(selected.id)}`
          );

          if (!active) return;

          const formattedTurns = (
            data.turns || []
          ).map((turn) => ({
            ...turn,
            time: formatTime(turn.created_at),
          }));

          setConversationId(data.conversation_id);

          setTurns(formattedTurns);

          localStorage.setItem(
            "conversation_id",
            data.conversation_id
          );

        } else {

          setConversationId(null);

          setTurns([]);

          localStorage.removeItem("conversation_id");

        }

      } catch (err) {

        if (active) {
          setError(err.message);
        }

      } finally {

        if (active) {
          setBusy(false);
        }

      }

    }

    restore();

    return () => {
      active = false;
    };

  }, []);


  // Create new conversation
  async function handleNewConversation() {

    setBusy(true);

    setError("");

    try {

      const data = await api(
        "/conversations",
        {
          method: "POST",
          body: JSON.stringify({}),
        }
      );

      setConversationId(data.conversation_id);

      setTurns([]);

      setMessage("");

      setResult(null);

      localStorage.setItem(
        "conversation_id",
        data.conversation_id
      );

      await loadConversationList();

    } catch (err) {

      setError(err.message);

    } finally {

      setBusy(false);

    }

  }


  // Select old conversation
  async function handleSelectConversation(id) {

    if (busy || id === conversationId) return;

    setBusy(true);

    setError("");

    setResult(null);

    try {

      await loadConversation(id);

      setMessage("");

    } catch (err) {

      setError(err.message);

    } finally {

      setBusy(false);

    }

  }


  // Refresh from SQLite
  async function handleRefresh() {

    setRefreshing(true);

    setError("");

    try {

      const items = await loadConversationList();

      if (conversationId) {

        const exists = items.some(
          (item) => item.id === conversationId
        );

        if (exists) {
          await loadConversation(conversationId);
        }

      }

    } catch (err) {

      setError(err.message);

    } finally {

      setRefreshing(false);

    }

  }


  // Submit message
  async function handleSubmit(event) {

    event.preventDefault();

    if (busy || !message.trim()) return;

    const submittedMessage = message.trim();

    setBusy(true);

    setError("");

    setResult(null);


    try {

      let id = conversationId;


      if (!id) {

        const created = await api(
          "/conversations",
          {
            method: "POST",
            body: JSON.stringify({}),
          }
        );

        id = created.conversation_id;

        setConversationId(id);

        localStorage.setItem(
          "conversation_id",
          id
        );

      }


      const data = await api(
        `/conversations/${encodeURIComponent(id)}/messages`,
        {
          method: "POST",
          body: JSON.stringify({
            message: submittedMessage,
          }),
        }
      );


      setResult(data);


      if (data.status === "completed") {

        await loadConversation(id);

        await loadConversationList();

        setMessage("");

      }

    } catch (err) {

      setError(err.message);

    } finally {

      setBusy(false);

    }

  }


  return (

    <main className="app-shell">


      {/* SIDEBAR */}

      <aside className="sidebar">


        <div className="brand">

          <div className="brand-icon">
            <Icon name="headset" />
          </div>

          <h2>Support Agent</h2>

        </div>


        <button
          className="new-conversation"
          onClick={handleNewConversation}
          disabled={busy}
        >
          <span className="plus">+</span>
          New conversation
        </button>


        <h3 className="sidebar-heading">
          Conversations
        </h3>


        <div className="conversation-list">

          {conversations.map((conversation) => (

            <button
              key={conversation.id}

              className={
                conversation.id === conversationId
                  ? "conversation-item active"
                  : "conversation-item"
              }

              onClick={() =>
                handleSelectConversation(conversation.id)
              }

              disabled={busy}
            >

              <span className="conversation-icon">
                <Icon name="chat" />
              </span>


              <span className="conversation-info">

                <strong>
                  {getConversationTitle(conversation)}
                </strong>

                <small>
                  {formatSidebarDate(
                    conversation.updated_at
                  )}
                </small>

              </span>

            </button>

          ))}

          {conversations.length === 0 && !busy && (
            <p className="no-conversations">
              No conversations yet.
            </p>
          )}

        </div>

      </aside>



      {/* CHAT PANEL */}

      <section className="chat-panel">


        {/* HEADER */}

        <header className="chat-header">


          <div className="header-title">

            <div className="header-chat-icon">
              <Icon name="chat" />
            </div>


            <div>

              <h1>Support Conversation</h1>

              <p>
                Order assistance
                {orderId ? ` • Order ${orderId}` : ""}
              </p>

            </div>

          </div>



          <div className="header-actions">


            <details className="execution-dropdown">

              <summary>

                <span className="terminal-icon">
                  &gt;_
                </span>

                Latest execution

                <span className="dropdown-arrow">
                  ⌄
                </span>

              </summary>


              <div className="execution-content">

                {result ? (

                  <pre>
                    {JSON.stringify(
                      result,
                      null,
                      2
                    )}
                  </pre>

                ) : (

                  <p>No execution available yet.</p>

                )}

              </div>

            </details>



            <button
              className="refresh-button"
              onClick={handleRefresh}
              disabled={refreshing || busy}
              title="Refresh conversation"
              aria-label="Refresh conversation"
            >

              <span className={
                refreshing ? "rotating" : ""
              }>
                <Icon name="refresh" />
              </span>

            </button>


          </div>

        </header>



        {/* MESSAGES */}

        <div className="messages-container">


          {turns.length === 0 && (

            <div className="welcome">

              <h2>Support Agent</h2>

              <p>
                How can I help you with your order?
              </p>

            </div>

          )}



          {turns.map((turn, index) => (

            <div className="message-group" key={index}>


              {/* USER MESSAGE */}

              <div className="message-row user-row">

                <div className="message-bubble user-bubble">

                  <div className="avatar user-avatar">
                    <Icon name="user" />
                  </div>

                  <div className="message-content">
                    <strong>{turn.user}</strong>
                  </div>

                  <span className="message-time">
                    {turn.time}
                  </span>

                  <span className="message-check">
                    ✓✓
                  </span>

                </div>

              </div>



              {/* ASSISTANT MESSAGE */}

              <div className="message-row assistant-row">

                <div className="message-bubble assistant-bubble">

                  <div className="avatar bot-avatar">
                    <Icon name="bot" />
                  </div>

                  <div className="message-content">
                    <p>{turn.assistant}</p>
                  </div>

                  <span className="message-time">
                    {turn.time}
                  </span>

                </div>

              </div>


            </div>

          ))}


          {result?.status === "stopped" && (
            <div className="error-message" role="status">
              {result.answer}
            </div>
          )}

        </div>



        {/* ERROR */}

        {error && (

          <div
            className="error-message"
            role="alert"
          >
            {error}
          </div>

        )}



        {/* INPUT */}

        <form
          className="message-input-area"
          onSubmit={handleSubmit}
        >

          <div className="input-wrapper">


            <span className="attachment-icon">
              <Icon name="clip" />
            </span>


            <textarea
              value={message}

              onChange={(event) =>
                setMessage(event.target.value)
              }

              placeholder="Type your message..."

              rows={1}

              maxLength={2000}

              disabled={busy}

              onKeyDown={(event) => {

                if (
                  event.key === "Enter" &&
                  !event.shiftKey
                ) {

                  event.preventDefault();

                  event.currentTarget.form.requestSubmit();

                }

              }}
            />


            <button
              type="submit"
              className="send-button"
              disabled={busy || !message.trim()}
              aria-label="Send message"
            >
              ➤
            </button>


          </div>

        </form>


      </section>

    </main>
  );
}


