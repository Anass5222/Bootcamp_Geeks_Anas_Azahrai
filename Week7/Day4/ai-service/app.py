from flask import Flask, request, jsonify
from flask_cors import CORS

from agent import run_agent
from policies import search_policy

app = Flask(__name__)
CORS(app)


@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "message": "RAG API is running"
    })


@app.route("/chat", methods=["POST"])
def chat():
    data = request.get_json(silent=True) or {}

    message = data.get("message")
    conversation_id = data.get("conversation_id")

    if not isinstance(message, str) or not message.strip():
        return jsonify({
            "error": "Le champ message est obligatoire."
        }), 400

    try:
        result = run_agent(
            message=message,
            conversation_id=conversation_id
        )

        return jsonify(result), 200

    except Exception as error:
        app.logger.exception("Erreur pendant le traitement du chat")

        return jsonify({
            "error": "Une erreur est survenue pendant le traitement.",
            "details": str(error)
        }), 500


@app.route("/api/retrieval/search", methods=["POST"])
def retrieval_search():
    data = request.get_json(silent=True) or {}

    query = data.get("query")

    if not isinstance(query, str) or not query.strip():
        return jsonify({
            "error": "Le champ query est obligatoire."
        }), 400

    try:
        results = search_policy(query)

        return jsonify({
            "query": query,
            "results": results,
            "count": len(results)
        }), 200

    except Exception as error:
        app.logger.exception("Erreur de recherche")

        return jsonify({
            "error": str(error)
        }), 500


if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5001,
        debug=True
    )