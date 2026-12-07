import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();

const PORT = process.env.PORT || 5000;
const FLASK_URL =
  process.env.FLASK_URL || "http://127.0.0.1:5001";

app.use(cors());
app.use(express.json());


// Health check
app.get("/", (req, res) => {
  res.json({
    message: "RAG Express API is running",
    status: "success"
  });
});


// Chat endpoint
app.post("/api/chat", async (req, res) => {
  try {
    const { message, conversation_id } = req.body;

    if (
      typeof message !== "string" ||
      !message.trim()
    ) {
      return res.status(400).json({
        error: "A valid message is required"
      });
    }

    const response = await fetch(
      `${FLASK_URL}/chat`,
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify({
          message: message.trim(),
          conversation_id: conversation_id || null
        }),

        signal: AbortSignal.timeout(120000)
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json(data);
    }

    return res.json({
      answer: data.answer,
      sources: data.sources || [],
      conversation_id: data.conversation_id || null,
      status: "success"
    });

  } catch (error) {

    console.error("Express error:", error.message);

    return res.status(502).json({
      error: "Unable to communicate with the Flask AI service",
      details: error.message
    });
  }
});


// Start server
app.listen(PORT, () => {
  console.log(
    `Express server running at http://localhost:${PORT}`
  );
});