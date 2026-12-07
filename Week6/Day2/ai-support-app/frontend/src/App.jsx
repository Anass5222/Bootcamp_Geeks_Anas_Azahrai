
import { useState } from "react";

function App() {

  // React states
  const [message, setMessage] = useState("");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Submit message
  async function handleSubmit(event) {

    event.preventDefault();

    const userMessage = message.trim();

    if (!userMessage || loading) {
      return;
    }

    setLoading(true);
    setAnswer("");
    setError("");

    try {

      // Send request to Express
      const response = await fetch("/api/chat", {

        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify({
          message: userMessage
        })

      });

      // Read JSON response
      const data = await response.json();

      // Check HTTP status
      if (!response.ok) {
        throw new Error(
          data.error || "Request failed."
        );
      }

      // Display AI answer
      setAnswer(data.answer);

    } catch (err) {

      // Display error
      setError(err.message || "Something went wrong.");

    } finally {

      // Stop loading in all cases
      setLoading(false);

    }
  }

  return (
    <div style={styles.container}>

      <div style={styles.card}>

        <h1 style={styles.title}>
          AI Customer Support
        </h1>

        <p style={styles.subtitle}>
          Ask your questions to our AI assistant.
        </p>

        <form onSubmit={handleSubmit}>

          <label style={styles.label}>
            Your message
          </label>

          <textarea
            style={styles.textarea}
            value={message}
            onChange={(event) =>
              setMessage(event.target.value)
            }
            placeholder="Type your question here..."
            rows="5"
            maxLength={2000}
          />

          <div style={styles.counter}>
            {message.length}/2000
          </div>

          <button
            type="submit"
            disabled={loading || !message.trim()}
            style={{
              ...styles.button,
              opacity:
                loading || !message.trim() ? 0.6 : 1
            }}
          >
            {loading ? "Generating..." : "Send Message"}
          </button>

        </form>

        {loading && (
          <p style={styles.loading}>
            AI is generating an answer...
          </p>
        )}

        {error && (
          <div style={styles.error} role="alert">
            <strong>Error:</strong> {error}
          </div>
        )}

        {answer && (
          <div style={styles.answer} aria-live="polite">

            <h2>AI Response</h2>

            <p style={styles.answerText}>
              {answer}
            </p>

          </div>
        )}

      </div>

    </div>
  );
}


// CSS styles
const styles = {

  container: {
    minHeight: "100vh",
    backgroundColor: "#f3f4f6",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "20px",
    fontFamily: "Arial, sans-serif"
  },

  card: {
    backgroundColor: "white",
    width: "100%",
    maxWidth: "650px",
    padding: "30px",
    borderRadius: "12px",
    boxShadow: "0 4px 15px rgba(0,0,0,0.08)"
  },

  title: {
    color: "#1f2937",
    textAlign: "center"
  },

  subtitle: {
    color: "#6b7280",
    textAlign: "center",
    marginBottom: "30px"
  },

  label: {
    display: "block",
    fontWeight: "bold",
    marginBottom: "10px"
  },

  textarea: {
    width: "100%",
    padding: "12px",
    border: "1px solid #d1d5db",
    borderRadius: "8px",
    fontSize: "15px",
    boxSizing: "border-box",
    resize: "vertical"
  },

  counter: {
    textAlign: "right",
    color: "#6b7280",
    fontSize: "12px",
    marginTop: "5px"
  },

  button: {
    width: "100%",
    padding: "13px",
    marginTop: "15px",
    backgroundColor: "#2563eb",
    color: "white",
    border: "none",
    borderRadius: "8px",
    fontSize: "16px",
    cursor: "pointer"
  },

  loading: {
    color: "#2563eb",
    marginTop: "20px"
  },

  error: {
    backgroundColor: "#fee2e2",
    color: "#b91c1c",
    padding: "15px",
    marginTop: "20px",
    borderRadius: "8px"
  },

  answer: {
    backgroundColor: "#eff6ff",
    padding: "20px",
    marginTop: "25px",
    borderRadius: "8px",
    color: "#1e40af"
  },

  answerText: {
    color: "#374151",
    lineHeight: "1.6",
    whiteSpace: "pre-wrap"
  }

};

export default App;
