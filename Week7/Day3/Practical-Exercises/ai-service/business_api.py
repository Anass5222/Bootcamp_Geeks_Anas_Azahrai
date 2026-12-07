
import hmac
import os
import re

from flask import Flask, jsonify, request

app = Flask(__name__)

SERVICE_TOKEN = os.getenv(
    "AI_SERVICE_TOKEN",
    "dev-service-token"
)

ORDERS = {
    "A104": {
        "order_id": "A104",
        "status": "shipped",
        "delivery_estimate": "2026-12-05",
    },
    "A205": {
        "order_id": "A205",
        "status": "processing",
        "delivery_estimate": None,
    },
    "A306": {
        "order_id": "A306",
        "status": "delivered",
        "delivery_estimate": None,
    },
    "A407": {
        "order_id": "A407",
        "status": "processing",
        "delivery_estimate": None,
    },
}

ORDER_OWNERS = {
    "A104": "demo-user-1",
    "A205": "demo-user-1",
    "A306": "demo-user-1",
    "A407": "demo-user-2",
}


@app.get("/health")
def health():
    return jsonify({
        "ok": True,
        "service": "demo-business-api"
    })


@app.get("/internal/orders/<order_id>")
def get_internal_order(order_id):

    supplied_token = request.headers.get(
        "X-Service-Token", ""
    )

    supplied_user_id = request.headers.get(
        "X-User-ID", ""
    )

    token_matches = (
        len(supplied_token) == len(SERVICE_TOKEN)
        and hmac.compare_digest(
            supplied_token,
            SERVICE_TOKEN
        )
    )

    if not token_matches:
        return jsonify({
            "error": "Unauthorized service request."
        }), 401

    if not supplied_user_id or len(supplied_user_id) > 64:
        return jsonify({
            "error": "Missing or invalid user identity."
        }), 401

    order_id = order_id.upper()

    if not re.fullmatch(r"A[0-9]{3}", order_id):
        return jsonify({
            "error": "Invalid order ID format."
        }), 400

    order = ORDERS.get(order_id)
    owner_id = ORDER_OWNERS.get(order_id)

    if order is None or owner_id != supplied_user_id:
        return jsonify({
            "error": "Order unavailable."
        }), 404

    return jsonify({
        "order_id": order["order_id"],
        "status": order["status"],
        "delivery_estimate": order["delivery_estimate"],
    })


if __name__ == "__main__":

    print(
        "Demo business API listening at "
        "http://127.0.0.1:3001"
    )

    app.run(
        host="127.0.0.1",
        port=3001,
        debug=False
    )
