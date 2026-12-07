
import express from "express";

const app = express();

const PORT = 3001;
const AI_SERVICE_URL = "http://127.0.0.1:5001";

// Middleware: read JSON requests
app.use(express.json({ limit: "10kb" }));

// Test Express server
app.get("/health", (req, res) => {
  res.json({
    status: "Express server is running"
  });
});

// Send message to Flask
app.post("/api/chat", async (req, res) => {
  try {
    const response = await fetch(`${AI_SERVICE_URL}/chat`, {
      method: "POST",

      headers: {
        "Content-Type": "application/json"
      },

      body: JSON.stringify({
        message: req.body?.message
      }),

      signal: AbortSignal.timeout(30000)
    });

    const data = await response.json().catch(() => null);

    if (!data) {
      return res.status(502).json({
        error: "Invalid response from AI service."
      });
    }

    // Return Flask response to React
    return res.status(response.status).json(data);

  } catch (error) {

    console.error("Express error:", error.message);

    if (
      error.name === "TimeoutError" ||
      error.name === "AbortError"
    ) {
      return res.status(504).json({
        error: "The AI service took too long."
      });
    }

    return res.status(502).json({
      error: "Could not reach the AI service."
    });
  }
});

// Handle invalid JSON
app.use((error, req, res, next) => {
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({
      error: "Invalid JSON body."
    });
  }

  if (error.type === "entity.too.large") {
    return res.status(413).json({
      error: "Request body is too large."
    });
  }

  console.error(error);

  return res.status(500).json({
    error: "Unexpected server error."
  });
});

// Start Express
app.listen(PORT, "127.0.0.1", () => {
  console.log(
    `Express running at http://127.0.0.1:${PORT}`
  );
});
