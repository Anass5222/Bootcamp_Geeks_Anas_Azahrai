
import os
import re
import requests


TOOL_DEFINITIONS = [
    {
        "name": "get_order_status",
        "description": (
            "Retrieve the current status of a customer's order."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "order_id": {
                    "type": "string",
                    "description": "Order reference such as A104."
                }
            },
            "required": ["order_id"],
            "additionalProperties": False,
        },
    },
    {
        "name": "get_delivery_policy",
        "description": (
            "Retrieve the official company policy for delayed deliveries."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "order_id": {
                    "type": "string"
                }
            },
            "required": ["order_id"],
            "additionalProperties": False,
        },
    },
]


def call_business_api(path):
    base_url = os.getenv("BUSINESS_API_URL")
    token = os.getenv("AI_SERVICE_TOKEN")

    if not base_url or not token:
        return {
            "error": "Business API configuration is missing."
        }

    try:
        response = requests.get(
            f"{base_url.rstrip('/')}/{path.lstrip('/')}",
            headers={
                "X-Service-Token": token
            },
            timeout=10,
        )

        response.raise_for_status()
        return response.json()

    except requests.RequestException:
        return {
            "error": "Could not retrieve business information."
        }

    except ValueError:
        return {
            "error": "Business API returned invalid JSON."
        }


def execute_tool(name, tool_input, expected_order_id):
    if not isinstance(tool_input, dict):
        return {"error": "Invalid tool input."}

    order_id = tool_input.get("order_id")

    if not isinstance(order_id, str):
        return {"error": "Invalid order reference."}

    order_id = order_id.upper()

    if not re.fullmatch(r"A\d{3}", order_id):
        return {"error": "Invalid order ID format."}

    if expected_order_id is None:
        return {
            "error": (
                "No unambiguous order reference was provided. "
                "Ask the customer for clarification."
            )
        }

    if order_id != expected_order_id:
        return {
            "error": "Order reference not confirmed by user history."
        }

    if name == "get_order_status":
        return call_business_api(
            f"orders/{order_id}"
        )

    if name == "get_delivery_policy":
        return call_business_api(
            "policies/delivery-late"
        )

    return {
        "error": f"Unknown tool: {name}"
    }


