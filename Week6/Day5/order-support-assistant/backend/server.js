import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();

const PORT = Number(process.env.PORT || 3001);

const AI_SERVICE_URL =
    process.env.AI_SERVICE_URL ||
    "http://127.0.0.1:5001";


app.use(cors());

app.use(express.json());



// ORDER DATABASE (FICTIONAL)

const orders = {

    A104: {
        order_id: "A104",
        status: "shipped",
        delivery_estimate: "2–3 business days"
    },

    A205: {
        order_id: "A205",
        status: "processing",
        delivery_estimate: null
    },

    A306: {
        order_id: "A306",
        status: "delivered",
        delivery_estimate: "Delivered"
    }

};


// HEALTH CHECK


app.get("/health", (req, res) => {

    res.json({
        ok: true,
        service: "express-backend"
    });

});


// ORDER API


app.get("/internal/orders/:orderId", (req, res) => {

    const orderId = req.params.orderId.toUpperCase();

    const order = orders[orderId];


    if (!order) {

        return res.status(404).json({

            error: "order_not_found",

            message: "No matching order was found."

        });

    }


    return res.json(order);

});


// AI ASSIST API


app.post("/api/assist", async (req, res) => {

    const { message } = req.body ?? {};


    if (typeof message !== "string" || !message.trim()) {

        return res.status(400).json({

            error: "message must be a non-empty string."

        });

    }


    try {

        const response = await fetch(

            `${AI_SERVICE_URL}/assist`,

            {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    message: message.trim()
                }),

                signal: AbortSignal.timeout(120_000)

            }

        );


        const body = await response.json().catch(() => ({

            error: "The AI service returned an invalid response."

        }));


        return res.status(response.status).json(body);


    } catch (error) {

        const timedOut = error?.name === "TimeoutError";

        return res.status(timedOut ? 504 : 502).json({

            error: timedOut
                ? "The AI service request timed out."
                : "Could not reach the AI service."

        });

    }

});

// START SERVER


app.listen(PORT, () => {

    console.log(
        `Express backend running at http://127.0.0.1:${PORT}`
    );

});