import os
from pathlib import Path

from flask import Flask, request, jsonify
from dotenv import load_dotenv
from openai import OpenAI, APIError, APITimeoutError

from extraction import (
    extract_support_request,
    build_analysis
)


# Load environment variables
BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

API_KEY = os.getenv("DEEPSEEK_API_KEY")
MODEL = os.getenv("DEEPSEEK_MODEL", "deepseek-flash")

if not API_KEY or API_KEY == "PASTE_NEW_KEY_HERE":
    raise ValueError(
        "DEEPSEEK_API_KEY is missing. Check your .env file."
    )


# DeepSeek connection
client = OpenAI(
    api_key=API_KEY,
    base_url="https://api.deepseek.com",
    timeout=60.0
)


# Flask application
app = Flask(__name__)


@app.route("/", methods=["GET"])
def home():

    return jsonify({
        "application": "Customer Support AI",
        "provider": "DeepSeek",
        "model": MODEL,
        "status": "running"
    })


@app.route("/analyze", methods=["POST"])
def analyze():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "error": "Send a valid JSON object."
        }), 400

    message = data.get("message")

    if not isinstance(message, str) or not message.strip():
        return jsonify({
            "error": "Message must be a non-empty string."
        }), 400

    message = message.strip()

    if len(message) > 2000:
        return jsonify({
            "error": "Message must be 2000 characters or fewer."
        }), 400

    try:

        # Step 1: AI extraction
        extraction = extract_support_request(
            client=client,
            model=MODEL,
            message=message
        )

        # Step 2: Application rules
        result = build_analysis(extraction)

        # Step 3: Return JSON
        return jsonify(result), 200

    except APITimeoutError:

        app.logger.exception("DeepSeek timeout")

        return jsonify({
            "error": "DeepSeek request timed out."
        }), 504

    except APIError as error:

        app.logger.exception("DeepSeek API error")

        return jsonify({
            "error": "DeepSeek API request failed.",
            "details": str(error)
        }), 502

    except (ValueError, TypeError) as error:

        app.logger.exception("Extraction validation error")

        return jsonify({
            "error": "Invalid AI response.",
            "details": str(error)
        }), 502

    except Exception:

        app.logger.exception("Unexpected application error")

        return jsonify({
            "error": "Unexpected server error."
        }), 500


if __name__ == "__main__":

    print("Starting Customer Support AI...")

    app.run(
        host="127.0.0.1",
        port=5001,
        debug=False
    )
