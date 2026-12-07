import { useState } from "react";

import {
  Send,
  Bot,
  User,
  FileText,
  LoaderCircle,
  RotateCcw,
  BookOpen
} from "lucide-react";

const exercises = [
  {
    id: 1,
    title: "Inspect retrieval",
    question: "return window after delivery",
    description: "Test keyword retrieval."
  },
  {
    id: 2,
    title: "Supported question",
    question: "How long do I have to start a return request?",
    description: "Retrieve the return policy."
  },
  {
    id: 3,
    title: "Unsupported question",
    question: "Does this store accept cryptocurrency refunds?",
    description: "Test missing policy information."
  },
  {
    id: 4,
    title: "Order and policy",
    question: "Check order A104 and explain what the delivery-delay policy says.",
    description: "Combine order API and RAG."
  },
  {
    id: 5,
    title: "Change a policy",
    question: "How long do I have to start a return request?",
    description: "Test the updated return policy."
  },
  {
    id: 6,
    title: "Keyword weakness",
    question: "My parcel is taking forever. What now?",
    description: "Test different vocabulary."
  },
  {
    id: 7,
    title: "Citation verification",
    question: "Explain the return policy and cite the supporting source.",
    description: "Check source evidence."
  },
  {
    id: 8,
    title: "Citation validation",
    question: "Check whether the generated source identifiers are valid.",
    description: "Test citation identifiers."
  }
];

function App() {

  const [message, setMessage] = useState("");

  const [turns, setTurns] = useState([]);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [activeExercise, setActiveExercise] = useState(null);

  const [conversationId, setConversationId] = useState(null);


  async function handleSubmit(e) {

    e?.preventDefault();

    const submittedMessage = message.trim();

    if (!submittedMessage || loading) return;

    setLoading(true);
    setError("");
    setMessage("");

    const userTurn = {
      id: Date.now(),
      role: "user",
      content: submittedMessage
    };

    setTurns(previous => [
      ...previous,
      userTurn
    ]);

    try {

      const response = await fetch("/api/chat", {

        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify({
          message: submittedMessage,
          conversation_id: conversationId
        })

      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Server error"
        );
      }

      if (data.conversation_id) {
        setConversationId(data.conversation_id);
      }

      setTurns(previous => [
        ...previous,
        {
          id: Date.now() + 1,
          role: "assistant",
          content: data.answer,
          sources: data.sources || []
        }
      ]);

    } catch (err) {

      setError(err.message);

    } finally {

      setLoading(false);

    }
  }


  function selectExercise(exercise) {

    setActiveExercise(exercise.id);

    setMessage(exercise.question);
  }


  function clearConversation() {

    setTurns([]);
    setMessage("");
    setError("");
    setActiveExercise(null);
    setConversationId(null);

  }


  return (

    <div className="app">

      <aside className="sidebar">

        <div className="brand">
          <div className="brand-icon">
            <BookOpen size={25} />
          </div>

          <div>
            <h2>Knowledge AI</h2>
            <span>RAG Assistant</span>
          </div>
        </div>


        <button
          className="new-chat"
          onClick={clearConversation}
        >
          <RotateCcw size={17} />
          New conversation
        </button>


        <h3 className="sidebar-heading">
          PRACTICAL EXERCISES
        </h3>


        <div className="exercise-list">

          {exercises.map(exercise => (

            <button
              key={exercise.id}
              className={
                activeExercise === exercise.id
                  ? "exercise active"
                  : "exercise"
              }
              onClick={() => selectExercise(exercise)}
            >

              <span className="exercise-number">
                {exercise.id}
              </span>

              <span className="exercise-info">

                <strong>{exercise.title}</strong>

                <small>{exercise.description}</small>

              </span>

            </button>

          ))}

        </div>


        <div className="sidebar-footer">
          <span className="status-dot"></span>
          RAG Knowledge Base
        </div>

      </aside>


      <main className="main">

        <header className="topbar">

          <div>
            <h2>AI Support Assistant</h2>
            <p>Ask questions about store policies</p>
          </div>

          <span className="online">
            <span className="status-dot"></span>
            Assistant ready
          </span>

        </header>


        <section className="conversation">

          {turns.length === 0 && (

            <div className="welcome">

              <div className="welcome-icon">
                <Bot size={40} />
              </div>

              <h1>Welcome to RAG Assistant</h1>

              <p>
                Ask a question or select one of the
                eight practical exercises.
              </p>

              <div className="suggestions">

                {exercises.slice(0, 4).map(exercise => (

                  <button
                    key={exercise.id}
                    onClick={() => selectExercise(exercise)}
                  >
                    <strong>{exercise.title}</strong>
                    <span>{exercise.question}</span>
                  </button>

                ))}

              </div>

            </div>

          )}


          {turns.map(turn => (

            <article
              key={turn.id}
              className={`message ${turn.role}`}
            >

              <div className="message-avatar">

                {turn.role === "assistant"
                  ? <Bot size={20} />
                  : <User size={20} />
                }

              </div>


              <div className="message-content">

                <strong>
                  {turn.role === "assistant"
                    ? "AI Assistant"
                    : "You"
                  }
                </strong>

                <p className="answer">
                  {turn.content}
                </p>


                {turn.sources?.length > 0 && (

                  <div className="sources">

                    <h4>
                      <FileText size={16} />
                      Retrieved sources ({turn.sources.length})
                    </h4>

                    {turn.sources.map(source => (

                      <details key={source.source_id}>

                        <summary>
                          {source.title} — {source.section}
                        </summary>

                        <code>{source.source_id}</code>

                        <p>{source.text}</p>

                      </details>

                    ))}

                  </div>

                )}

              </div>

            </article>

          ))}


          {loading && (

            <div className="loading">

              <LoaderCircle className="spinner" size={20} />

              Searching knowledge base and generating answer...

            </div>

          )}

          {error && (
            <div className="error">
              {error}
            </div>
          )}

        </section>


        <form
          className="input-area"
          onSubmit={handleSubmit}
        >

          <textarea
            value={message}
            onChange={e => setMessage(e.target.value)}
            placeholder="Ask about returns, refunds, shipping..."
            rows={2}
            disabled={loading}
            onKeyDown={e => {
              if (
                e.key === "Enter" &&
                !e.shiftKey
              ) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
          />

          <button
            type="submit"
            disabled={loading || !message.trim()}
          >
            <Send size={19} />
            Send
          </button>

        </form>


        <footer className="footer">
          Powered by React · Express · Flask · RAG
        </footer>

      </main>

    </div>

  );
}

export default App;