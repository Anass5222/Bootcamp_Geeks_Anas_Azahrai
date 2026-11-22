from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

@app.route('/chat', methods=['POST'])
def chat():
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "Invalid JSON"}), 400

    message = data.get("message")

    if not isinstance(message, str):
        return jsonify({"error": "Message must be a string"}), 400

    if not message.strip():
        return jsonify({"error": "Message cannot be empty"}), 400

    return jsonify({
        "response": "Message received successfully"
    }), 200

if __name__ == '__main__':
    app.run(port=5001, debug=True)