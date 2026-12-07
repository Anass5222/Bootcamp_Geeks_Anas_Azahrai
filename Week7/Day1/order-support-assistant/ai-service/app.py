
import os
import hmac

from pathlib import Path
from dotenv import load_dotenv

from flask import Flask, request, jsonify, g

from anthropic import (
    Anthropic,
    APIError,
    APITimeoutError,
)

from memory import (
    ConversationConflict,
    ConversationNotFound,
    append_turn,
    create_conversation,
    init_db,
    load_conversation,
    list_conversations,
)

from agent import run_agent


# Load environment variables before creating the client
load_dotenv(Path(__file__).with_name(".env"))

app = Flask(__name__)

api_key = os.getenv("ANTHROPIC_API_KEY")
model = os.getenv("ANTHROPIC_MODEL")
service_token = os.getenv("AI_SERVICE_TOKEN")

if not api_key:
    raise RuntimeError("ANTHROPIC_API_KEY is missing.")

if not model:
    raise RuntimeError("ANTHROPIC_MODEL is missing.")

if not service_token:
    raise RuntimeError("AI_SERVICE_TOKEN is missing.")


client = Anthropic(
    api_key=api_key,
    timeout=60,
)

# Initialize SQLite
init_db()


# Protect all internal conversation routes
@app.before_request
def protect_conversation_routes():

    if not request.path.startswith("/conversations"):
        return None

    supplied_token = request.headers.get(
        "X-Service-Token", ""
    )

    user_id = request.headers.get(
        "X-User-ID", ""
    )

    if not hmac.compare_digest(
        supplied_token.encode("utf-8"),
        service_token.encode("utf-8"),
    ):
        return jsonify({
            "error": "Unauthorized service request."
        }), 401

    if not user_id:
        return jsonify({
            "error": "Missing user identity."
        }), 401

    g.user_id = user_id


# Health check
@app.get("/health")
def health():
    return jsonify({
        "status": "ok",
        "service": "AI Service",
    })


# Create conversation
@app.post("/conversations")
def new_conversation():

    conversation_id = create_conversation(
        g.user_id
    )

    return jsonify({
        "conversation_id": conversation_id,
    }), 201


# List conversations
@app.get("/conversations")
def get_conversations():

    conversations = list_conversations(
        g.user_id
    )

    return jsonify({
        "conversations": conversations,
    })


# Load transcript
@app.get("/conversations/<conversation_id>")
def get_conversation(conversation_id):

    record = load_conversation(
        conversation_id,
        g.user_id,
    )

    return jsonify({
        "conversation_id": conversation_id,
        "turns": [
            {
                "user": turn["user_text"],
                "assistant": turn["answer"],
                "created_at": turn.get("created_at"),
            }
            for turn in record["turns"]
        ],
    })


# Send a message
@app.post("/conversations/<conversation_id>/messages")
def send_conversation_message(conversation_id):

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "error": "Send a JSON object."
        }), 400

    message = data.get("message")

    if (
        not isinstance(message, str)
        or not message.strip()
        or len(message.strip()) > 2000
    ):
        return jsonify({
            "error": "Message must contain 1-2000 characters."
        }), 400

    message = message.strip()

    # Load conversation from SQLite
    record = load_conversation(
        conversation_id,
        g.user_id,
    )

    try:
        result = run_agent(
            client=client,
            model=model,
            message=message,
            history_turns=record["turns"],
        )

        # Remove internal turn before returning JSON
        turn = result.pop("turn", None)

        # Save only completed turns
        if turn is not None:
            append_turn(
                conversation_id=conversation_id,
                owner_id=g.user_id,
                expected_revision=record["revision"],
                turn=turn,
            )

        return jsonify(result)

    except APITimeoutError:
        return jsonify({
            "error": "The AI request took too long."
        }), 504

    except APIError:
        app.logger.exception("Anthropic API error")

        return jsonify({
            "error": "The AI provider request failed."
        }), 502

    except ConversationConflict:
        return jsonify({
            "error": "The conversation changed. Reload it."
        }), 409


# Conversation not found or not owned
@app.errorhandler(ConversationNotFound)
def conversation_not_found(error):
    return jsonify({
        "error": "Conversation not found."
    }), 404


@app.errorhandler(ConversationConflict)
def conversation_conflict(error):
    return jsonify({
        "error": "The conversation changed. Reload it."
    }), 409


# Return JSON instead of Flask HTML error pages
@app.errorhandler(404)
def route_not_found(error):
    return jsonify({
        "error": "AI service route not found.",
        "path": request.path,
    }), 404


@app.errorhandler(500)
def internal_error(error):
    app.logger.exception("Internal Flask error")

    return jsonify({
        "error": "Internal AI service error."
    }), 500


if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5001,
        debug=False,
    )


