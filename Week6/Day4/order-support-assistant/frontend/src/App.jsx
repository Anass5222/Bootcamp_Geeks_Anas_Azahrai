import { useState } from "react";


export default function App() {

  const [message, setMessage] = useState("");

  const [result, setResult] = useState(null);

  const [error, setError] = useState("");

  const [loading, setLoading] = useState(false);


  async function handleSubmit(event) {

    event.preventDefault();

    if (!message.trim() || loading) return;

    setLoading(true);

    setResult(null);

    setError("");


    try {

      const response = await fetch(
        "/api/assist",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            message: message.trim(),
          }),

        }
      );


      const data = await response.json();

      if (!response.ok) {

        throw new Error(
          data.error || "Request failed."
        );

      }

      setResult(data);


    } catch (requestError) {

      setError(
        requestError.message ||
        "Could not contact the assistant."
      );

    } finally {

      setLoading(false);

    }

  }


  const toolEvents = Array.isArray(
    result?.tool_events
  )
    ? result.tool_events
    : [];


  return (

    <main className="page-shell">

      <section className="assistant-card">

        <div className="eyebrow">
          CUSTOMER SUPPORT DEMO
        </div>


        <h1>
          Order Support Assistant
        </h1>


        <p className="intro">

          Ask about a synthetic order:

          <strong> A104 </strong>,

          <strong> A205 </strong>,

          or

          <strong> A306 </strong>.

        </p>


        <form onSubmit={handleSubmit}>

          <label htmlFor="message">
            Your request
          </label>


          <textarea

            id="message"

            value={message}

            onChange={(event) =>
              setMessage(event.target.value)
            }

            rows={4}

            maxLength={2000}

            placeholder="Example: Check order A104."

          />


          <div className="form-footer">

            <span className="character-count">
              {message.length}/2000
            </span>


            <button

              type="submit"

              disabled={
                loading || !message.trim()
              }

            >

              {loading
                ? "Processing..."
                : "Send request"}

            </button>

          </div>

        </form>


        {error && (

          <div
            className="alert error"
            role="alert"
          >

            {error}

          </div>

        )}


        {result && (

          <section
            className="result-section"
            aria-live="polite"
          >

            <h2>
              Answer
            </h2>


            <div className="answer-panel">

              <p>
                {result.answer}
              </p>

            </div>


            <h2>
              Tool activity
            </h2>


            {toolEvents.length === 0 ? (

              <p className="muted">
                No tool was executed for this request.
              </p>

            ) : (

              <div className="tool-list">

                {toolEvents.map(
                  (toolEvent, index) => (

                    <details
                      className="tool-event"
                      key={`${toolEvent.name}-${index}`}
                    >

                      <summary>

                        <span>
                          {toolEvent.name}
                        </span>


                        <span

                          className={
                            `status ${
                              toolEvent.status === "success"
                                ? "success"
                                : "failure"
                            }`
                          }

                        >

                          {toolEvent.status}

                        </span>

                      </summary>


                      <pre>
                        {JSON.stringify(
                          toolEvent.result,
                          null,
                          2
                        )}
                      </pre>

                    </details>

                  )
                )}

              </div>

            )}

          </section>

        )}


        <p className="disclaimer">

          Each request uses only the current message.
          This demo uses synthetic order data.

        </p>

      </section>

    </main>

  );

}