
import express from "express";
import "dotenv/config";

import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

import { fileURLToPath } from "node:url";


const app = express();

app.use(express.json({
  limit: "20kb"
}));


const PORT = Number(process.env.PORT || 3001);

const AI_SERVICE_URL =
  process.env.AI_SERVICE_URL ||
  "http://127.0.0.1:5001";

const SERVICE_TOKEN =
  process.env.AI_SERVICE_TOKEN;

const DEMO_USER_ID =
  process.env.DEMO_USER_ID || "demo-user-1";


if (!SERVICE_TOKEN) {
  throw new Error("AI_SERVICE_TOKEN is missing in backend/.env");
}


const __filename = fileURLToPath(import.meta.url);

const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, "data");


// Read JSON business files
async function readJsonFile(filename) {

  const filePath = path.join(
    DATA_DIR,
    filename
  );

  const content = await fs.readFile(
    filePath,
    "utf-8"
  );

  return JSON.parse(content);
}


// Protect internal business endpoints
function requireService(req, res, next) {

  const supplied = Buffer.from(
    req.headers["x-service-token"] || ""
  );

  const expected = Buffer.from(
    SERVICE_TOKEN
  );

  if (
    supplied.length !== expected.length ||
    !crypto.timingSafeEqual(supplied, expected)
  ) {
    return res.status(401).json({
      error: "Unauthorized service request."
    });
  }

  next();
}


// Send a request to Flask
async function forwardConversationRequest(
  req,
  res,
  route
) {

  try {

    const options = {
      method: req.method,

      headers: {
        "Content-Type": "application/json",
        "X-Service-Token": SERVICE_TOKEN,
        "X-User-ID": DEMO_USER_ID,
      },

      signal: AbortSignal.timeout(120000),
    };


    if (req.method === "POST") {

      options.body = JSON.stringify(
        req.body || {}
      );

    }


    const baseURL = AI_SERVICE_URL.replace(
      /\/$/,
      ""
    );

    const response = await fetch(
      `${baseURL}${route}`,
      options
    );


    // Read response as text first
    const responseText = await response.text();

    let data;

    try {

      data = JSON.parse(responseText);

    } catch (parseError) {

      console.error(
        "Flask returned a non-JSON response:",
        response.status,
        responseText.slice(0, 300)
      );

      return res.status(502).json({
        error: "AI service returned an invalid response.",
        service_status: response.status,
      });

    }


    return res.status(response.status).json(data);

  } catch (error) {

    console.error("Flask communication error:", error);

    const timedOut =
      error.name === "TimeoutError" ||
      error.name === "AbortError";

    return res.status(
      timedOut ? 504 : 502
    ).json({
      error: timedOut
        ? "The AI request took too long."
        : "Could not reach the AI service.",
    });

  }

}


// -------------------------
// CONVERSATION ROUTES
// -------------------------


// Create conversation
app.post("/api/conversations", (req, res) => {

  return forwardConversationRequest(
    req,
    res,
    "/conversations"
  );

});


// List conversations
app.get("/api/conversations", (req, res) => {

  return forwardConversationRequest(
    req,
    res,
    "/conversations"
  );

});


// Load a conversation
app.get("/api/conversations/:id", (req, res) => {

  const id = encodeURIComponent(
    req.params.id
  );

  return forwardConversationRequest(
    req,
    res,
    `/conversations/${id}`
  );

});


// Send a message
app.post(
  "/api/conversations/:id/messages",
  (req, res) => {

    const id = encodeURIComponent(
      req.params.id
    );

    return forwardConversationRequest(
      req,
      res,
      `/conversations/${id}/messages`
    );

  }
);


// -------------------------
// BUSINESS TOOLS API
// -------------------------


// Retrieve order status
app.get(
  "/internal/orders/:id",
  requireService,
  async (req, res) => {

    try {

      const orders = await readJsonFile(
        "orders.json"
      );

      const orderId = req.params.id.toUpperCase();

      const order = orders[orderId];

      if (!order) {

        return res.status(404).json({
          error: "Order not found."
        });

      }

      return res.json(order);

    } catch (error) {

      console.error(error);

      return res.status(500).json({
        error: "Could not read order data."
      });

    }

  }
);


// Retrieve delayed delivery policy
app.get(
  "/internal/policies/delivery-late",
  requireService,
  async (req, res) => {

    try {

      const policies = await readJsonFile(
        "policies.json"
      );

      return res.json(
        policies.delivery_late
      );

    } catch (error) {

      console.error(error);

      return res.status(500).json({
        error: "Could not read policy data."
      });

    }

  }
);


// -------------------------
// HEALTH CHECK
// -------------------------

app.get("/health", (req, res) => {

  res.json({
    status: "ok",
    service: "Express Backend",
  });

});


// Unknown API routes must return JSON
app.use("/api", (req, res) => {

  res.status(404).json({
    error: "Express API route not found.",
    path: req.originalUrl,
  });

});


// Unknown routes must also return JSON
app.use((req, res) => {

  res.status(404).json({
    error: "Route not found.",
    path: req.originalUrl,
  });

});


// Error middleware
app.use((err, req, res, next) => {

  console.error("Express error:", err);

  if (res.headersSent) {
    return next(err);
  }

  res.status(500).json({
    error: "Internal backend error.",
  });

});


// Start server
app.listen(PORT, "127.0.0.1", () => {

  console.log(
    `Express running on http://127.0.0.1:${PORT}`
  );

});

