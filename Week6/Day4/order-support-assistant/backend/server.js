const express = require("express");

const app = express();

const PORT = Number(process.env.PORT || 3001);

const AI_SERVICE_URL =
  process.env.AI_SERVICE_URL ||
  "http://127.0.0.1:5001";

app.use(
  express.json({
    limit: "32kb",
  })
);


// Synthetic development data
const orders = {

  A104: {
    order_id: "A104",
    status: "shipped",
    delivery_estimate: "2–3 business days",
  },

  A205: {
    order_id: "A205",
    status: "processing",
    delivery_estimate: null,
  },

  A306: {
    order_id: "A306",
    status: "delivered",
    delivery_estimate: null,
  },

};


// Health check
app.get("/health", (_req, res) => {

  res.json({
    ok: true,
    service: "order-api",
  });

});


// Business API
app.get(
  "/internal/orders/:orderId",
  (req, res) => {

    const orderId = String(
      req.params.orderId
    ).toUpperCase();

    if (!/^A[0-9]{3}$/.test(orderId)) {

      return res.status(400).json({
        error: "Invalid order ID format.",
      });

    }

    const order = orders[orderId];

    if (!order) {

      return res.status(404).json({
        error: "Order not found.",
      });

    }

    return res.json(order);

  }
);


// Proxy to Flask
app.post(
  "/api/assist",
  async (req, res) => {

    const message = req.body?.message;

    if (
      typeof message !== "string" ||
      !message.trim()
    ) {

      return res.status(400).json({
        error: "Message must be a non-empty string.",
      });

    }

    if (message.trim().length > 2000) {

      return res.status(400).json({
        error: "Message must be 2,000 characters or fewer.",
      });

    }

    try {

      const response = await fetch(
        `${AI_SERVICE_URL}/assist`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            message: message.trim(),
          }),

          signal: AbortSignal.timeout(60000),
        }
      );

      let data;

      try {

        data = await response.json();

      } catch {

        data = {
          error: "The AI service returned an invalid response.",
        };

      }

      return res
        .status(response.status)
        .json(data);

    } catch (error) {

      const timedOut =
        error.name === "TimeoutError" ||
        error.name === "AbortError";

      return res.status(
        timedOut ? 504 : 502
      ).json({

        error: timedOut
          ? "The assistant request took too long."
          : "Could not reach the AI service.",

      });

    }

  }
);


// Error handler
app.use((err, _req, res, _next) => {

  if (
    err instanceof SyntaxError &&
    "body" in err
  ) {

    return res.status(400).json({
      error: "Invalid JSON body.",
    });

  }

  console.error("Express error:", err);

  return res.status(500).json({
    error: "Internal server error.",
  });

});


// Start server
if (require.main === module) {

  app.listen(PORT, "127.0.0.1", () => {

    console.log(
      `Order API listening at http://127.0.0.1:${PORT}`
    );

  });

}

module.exports = {
  app,
  orders,
};