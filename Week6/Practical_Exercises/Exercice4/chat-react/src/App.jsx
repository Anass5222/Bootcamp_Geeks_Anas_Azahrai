
import React, { useState } from "react";
import "./App.css";

function App() {
  const [message, setMessage] = useState("");
  const [response, setResponse] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const sendMessage = async () => {
    if (!message.trim()) {
      setError("Please enter a message.");
      return;
    }

    setLoading(true);
    setError("");
    setResponse("");

    try {
      const res = await fetch("http://127.0.0.1:5001/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Server error");
      }

      setResponse(data.response);
    } catch (err) {
      setError("Server unavailable. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="chat-box">
        <h1>React Flask Chat</h1>

        <p className="subtitle">
          Test Service Failure
        </p>

        <input
          type="text"
          placeholder="Write your message..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          disabled={loading}
        />

        <button onClick={sendMessage} disabled={loading}>
          {loading ? "Loading..." : "Send Message"}
        </button>

        {loading && (
          <p className="loading">Sending message...</p>
        )}

        {error && (
          <p className="error">{error}</p>
        )}

        {response && (
          <p className="success">{response}</p>
        )}
      </div>
    </div>
  );
}

export default App;
