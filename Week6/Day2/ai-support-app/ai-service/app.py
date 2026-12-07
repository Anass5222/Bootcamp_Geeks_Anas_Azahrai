
import os
from pathlib import Path

from flask import Flask, request, jsonify
from dotenv import load_dotenv
from anthropic import Anthropic, APIError, APITimeoutError


# Load environment variables from .env
load_dotenv(Path(__file__).with_name(".env"))

# Get API configuration
api_key = os.getenv("ANTHROPIC_API_KEY")
model = os.getenv("LLM_MODEL")

if not api_key or not model:
    raise RuntimeError(
        "Please configure ANTHROPIC_API_KEY and LLM_MODEL in .env"
    )


# Initialize Flask
app = Flask(__name__)

# Initialize AI client
client = Anthropic(
    api_key=api_key,
    timeout=20.0,
    max_retries=0
)


# System prompt
SYSTEM_PROMPT = """
You are a customer-support assistant.

Your instructions:
- Give short answers.
- Use plain and simple language.
- Ask a clarification question when necessary.
- Never invent company policies.
- Never invent order information.
- You cannot access customer orders or company databases.
- Never pretend to have checked an order.
- If information is unavailable, explain this clearly.
"""


# Health check
@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok"
    })


# Chat endpoint
@app.route("/chat", methods=["POST"])
def chat():

    # Read JSON data
    data = request.get_json(silent=True)

    # Validate JSON object
    if not isinstance(data, dict):
        return jsonify({
            "error": "Send a JSON object."
        }), 400

    # Get user message
    message = data.get("message")

    # Validate message
    if not isinstance(message, str) or not message.strip():
        return jsonify({
            "error": "Message must be a non-empty string."
        }), 400

    message = message.strip()

    # Validate message length
    if len(message) > 2000:
        return jsonify({
            "error": "Message must be 2,000 characters or fewer."
        }), 400

    try:
        # Send request to the AI model
        response = client.messages.create(
            model=model,
            max_tokens=300,
            system=SYSTEM_PROMPT,
            messages=[
                {
                    "role": "user",
                    "content": message
                }
            ]
        )

        # Extract text from the response
        answer = "\n".join(
            block.text
            for block in response.content
            if block.type == "text"
        ).strip()

        # Check AI response
        if not answer:
            return jsonify({
                "error": "The model returned no text answer."
            }), 502

        # Return answer
        return jsonify({
            "answer": answer
        }), 200

    except APITimeoutError:
        return jsonify({
            "error": "The AI service took too long. Try again."
        }), 504

    except APIError as exc:
        app.logger.error(
            "AI provider error: %s",
            type(exc).__name__
        )

        return jsonify({
            "error": "The AI provider request failed."
        }), 502

    except Exception:
        app.logger.exception("Unexpected server error")

        return jsonify({
            "error": "An unexpected server error occurred."
        }), 500


# Run Flask server
if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5001,
        debug=True
    )
