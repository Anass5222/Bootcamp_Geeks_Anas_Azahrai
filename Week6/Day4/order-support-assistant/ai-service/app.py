"""Flask API for the Order Support Assistant."""

import logging
import os

from anthropic import (
    Anthropic,
    APIError,
    APITimeoutError,
)

from dotenv import load_dotenv

from flask import (
    Flask,
    jsonify,
    request,
)

from tool_chat import answer_with_tool


load_dotenv()

app = Flask(__name__)

app.config["JSON_SORT_KEYS"] = False


# Provider configuration
_api_key = os.getenv(
    "ANTHROPIC_API_KEY",
    "",
).strip()

client = (
    Anthropic(api_key=_api_key)
    if _api_key
    else None
)

model = os.getenv(
    "ANTHROPIC_MODEL",
    "",
).strip()


@app.get("/health")
def health():

    return jsonify({
        "ok": True,
        "service": "ai-service",
    })


@app.post("/assist")
def assist():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "error": "Send a JSON object.",
        }), 400

    message = data.get("message")

    if (
        not isinstance(message, str)
        or not message.strip()
    ):
        return jsonify({
            "error": "Message must be a non-empty string.",
        }), 400

    message = message.strip()

    if len(message) > 2000:
        return jsonify({
            "error": (
                "Message must be 2,000 characters or fewer."
            )
        }), 400

    if client is None or not model:
        return jsonify({
            "error": (
                "AI service is not configured. "
                "Set ANTHROPIC_API_KEY and ANTHROPIC_MODEL "
                "in ai-service/.env."
            )
        }), 503

    try:

        result = answer_with_tool(
            client=client,
            model=model,
            message=message,
        )

        return jsonify(result)

    except APITimeoutError:

        return jsonify({
            "error": "The AI request took too long.",
        }), 504

    except APIError as exc:

        app.logger.error(
            "Provider request failed: %s",
            type(exc).__name__,
        )

        return jsonify({
            "error": (
                "The AI provider request failed. "
                "Check the provider key, model, "
                "and account access."
            )
        }), 502

    except ValueError as exc:

        app.logger.warning(
            "Assistant response rejected: %s",
            str(exc),
        )

        return jsonify({
            "error": (
                "The assistant could not complete this request."
            )
        }), 502


if __name__ == "__main__":

    host = os.getenv(
        "FLASK_HOST",
        "127.0.0.1",
    )

    port = int(
        os.getenv(
            "FLASK_PORT",
            "5001",
        )
    )

    app.run(
        host=host,
        port=port,
        debug=True,
    )