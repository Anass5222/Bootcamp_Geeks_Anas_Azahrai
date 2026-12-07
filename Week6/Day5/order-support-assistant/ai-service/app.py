import os

from dotenv import load_dotenv

from flask import Flask, jsonify, request

from flask_cors import CORS

from anthropic import Anthropic, APIError

from agent import run_agent


# CONFIGURATION


load_dotenv()

app = Flask(__name__)

CORS(app)


# AI CLIENT


client = None

api_key = os.getenv("ANTHROPIC_API_KEY")

if api_key:

    client = Anthropic(
        api_key=api_key
    )


MODEL = os.getenv(
    "ANTHROPIC_MODEL",
    "claude-haiku-4-5-20251001"
)

# HEALTH CHECK


@app.get("/health")
def health():

    return jsonify({

        "ok": True,

        "service": "ai-service",

        "provider_configured": client is not None,

    })

# ASSIST ENDPOINT


@app.post("/assist")
def assist():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):

        return jsonify({
            "error": "A JSON object is required."
        }), 400


    message = data.get("message")


    if not isinstance(message, str) or not message.strip():

        return jsonify({
            "error": "message must be a non-empty string."
        }), 400


    if len(message) > 2000:

        return jsonify({
            "error": "message is too long."
        }), 400


    if client is None:

        return jsonify({
            "error": "ANTHROPIC_API_KEY is not configured."
        }), 503


    try:

        result = run_agent(

            client=client,

            model=MODEL,

            message=message.strip(),

            max_model_calls=4,

            max_tool_calls=4,

        )

        return jsonify(result)


    except APIError:

        app.logger.exception(
            "AI provider request failed"
        )

        return jsonify({
            "error": "The AI provider request failed."
        }), 502


    except Exception:

        app.logger.exception(
            "Unexpected agent error"
        )

        return jsonify({
            "error": "An unexpected server error occurred."
        }), 500



# RUN SERVER


if __name__ == "__main__":

    port = int(
        os.getenv("FLASK_PORT", "5001")
    )

    app.run(
        host="127.0.0.1",
        port=port,
        debug=True,
    )