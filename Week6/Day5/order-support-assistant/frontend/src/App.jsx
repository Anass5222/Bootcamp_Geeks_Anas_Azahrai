import { useState } from "react";


const examples = [

    "Where is order A104?",

    "Check order A104 and explain the relevant delivery-delay guidance.",

    "Check order A205, then find the policy relevant to its current status.",

    "Compare the statuses of orders A104 and A205.",

    "Check my order and explain what I should do next.",

    "Check order A999 and explain its delivery status."

];


export default function App() {

    const [message, setMessage] = useState("");

    const [result, setResult] = useState(null);

    const [error, setError] = useState("");

    const [loading, setLoading] = useState(false);


    // ======================================
    // SEND MESSAGE
    // ======================================

    async function submit(event) {

        event.preventDefault();

        if (!message.trim() || loading) return;


        setLoading(true);

        setError("");

        setResult(null);


        try {

            const response = await fetch("/api/assist", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({

                    message: message.trim()

                })

            });


            const data = await response.json();


            if (!response.ok) {

                throw new Error(

                    data.error || "Request failed."

                );

            }


            setResult(data);


        } catch (err) {

            setError(

                err.message || "Something went wrong."

            );

        } finally {

            setLoading(false);

        }

    }


    // ======================================
    // USER INTERFACE
    // ======================================

    return (

        <main className="page">

            <header className="header">

                <div className="logo">
                    OS
                </div>

                <div>

                    <h1>
                        Order Support Assistant
                    </h1>

                    <p>
                        Multi-step AI agent · Tool execution trace
                    </p>

                </div>

            </header>


            <section className="panel">

                <h2>
                    Ask a question
                </h2>


                <form onSubmit={submit}>

                    <label htmlFor="message">
                        Your message
                    </label>


                    <textarea

                        id="message"

                        rows="4"

                        value={message}

                        onChange={(event) =>

                            setMessage(event.target.value)

                        }

                        placeholder="Example: Check order A104 and explain the delivery policy."

                    />


                    <div className="actions">

                        <button

                            type="submit"

                            disabled={loading || !message.trim()}

                        >

                            {loading
                                ? "Agent is working..."
                                : "Run assistant"
                            }

                        </button>


                        <button

                            type="button"

                            className="secondary"

                            onClick={() => {

                                setMessage("");

                                setResult(null);

                                setError("");

                            }}

                        >

                            Clear

                        </button>

                    </div>

                </form>


                <div className="examples">

                    <h3>
                        Test examples
                    </h3>


                    {examples.map((example) => (

                        <button

                            type="button"

                            className="example"

                            key={example}

                            onClick={() => setMessage(example)}

                        >

                            {example}

                        </button>

                    ))}

                </div>

            </section>


            {/* ERROR */}

            {error && (

                <section className="panel error" role="alert">

                    <h2>
                        Request error
                    </h2>

                    <p>
                        {error}
                    </p>

                </section>

            )}


            {/* RESULT */}

            {result && (

                <section className="panel result">

                    <div className="result-heading">

                        <h2>
                            Assistant response
                        </h2>

                        <span className={`status ${result.status}`}>

                            {result.status}

                        </span>

                    </div>


                    <p className="answer">

                        {result.answer}

                    </p>


                    {/* EXECUTION STATISTICS */}

                    <div className="stats">

                        <div>

                            <strong>
                                {result.model_calls}
                            </strong>

                            <span>
                                Model calls
                            </span>

                        </div>


                        <div>

                            <strong>
                                {result.tool_calls}
                            </strong>

                            <span>
                                Tool calls
                            </span>

                        </div>


                        <div>

                            <strong>
                                {result.stop_reason}
                            </strong>

                            <span>
                                Stop reason
                            </span>

                        </div>

                    </div>


                    {result.status === "stopped" && (

                        <p className="notice" role="status">

                            Execution stopped: {result.stop_reason}

                        </p>

                    )}


                    {/* TOOL EXECUTION TRACE */}

                    <h3>
                        Execution trace
                    </h3>


                    {result.tool_events?.length ? (

                        <div className="events">

                            {result.tool_events.map((event, index) => (

                                <details

                                    className="event"

                                    key={event.call_id || index}

                                >

                                    <summary>

                                        <span>
                                            {event.name}
                                        </span>

                                        <span className={event.status}>
                                            {event.status}
                                        </span>

                                    </summary>


                                    <p>

                                        Requested during model call {event.model_call}

                                    </p>


                                    <h4>
                                        Arguments
                                    </h4>


                                    <pre>

                                        {JSON.stringify(

                                            event.arguments,

                                            null,

                                            2

                                        )}

                                    </pre>


                                    <h4>
                                        Result
                                    </h4>


                                    <pre>

                                        {JSON.stringify(

                                            event.result,

                                            null,

                                            2

                                        )}

                                    </pre>

                                </details>

                            ))}

                        </div>

                    ) : (

                        <p className="muted">
                            No tools were executed.
                        </p>

                    )}

                </section>

            )}

        </main>

    );

}