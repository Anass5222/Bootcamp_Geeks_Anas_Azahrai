"""Validated business tools used by the assistant."""

import os
import re

import requests

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    ValidationError,
)


class OrderLookupArguments(BaseModel):
    """Arguments accepted by get_order_status."""

    model_config = ConfigDict(
        extra="forbid",
        strict=True,
    )

    order_id: str = Field(
        pattern=r"^[Aa][0-9]{3}$",
        description="An order reference such as A104.",
    )


GET_ORDER_TOOL = {
    "name": "get_order_status",
    "description": (
        "Retrieve an existing order's current status and any delivery "
        "estimate from the store's order API. Use this tool when the "
        "customer asks about the progress or delivery of a specific "
        "order. The customer must explicitly provide an order ID "
        "in the current message. This read-only tool cannot cancel "
        "orders, issue refunds, or change data."
    ),
    "input_schema": OrderLookupArguments.model_json_schema(),
}


def tool_error(code: str, message: str) -> dict:
    """Return a consistent error object."""

    return {
        "ok": False,
        "error": {
            "code": code,
            "message": message,
        },
    }


def get_order_status(order_id: str) -> dict:
    """Fetch an order from the Express API."""

    api_base_url = os.getenv(
        "ORDER_API_BASE_URL",
        "http://127.0.0.1:3001/internal/orders",
    ).rstrip("/")

    try:
        response = requests.get(
            f"{api_base_url}/{order_id}",
            timeout=5,
        )

        if response.status_code == 404:
            return tool_error(
                "order_not_found",
                "No matching order was found.",
            )

        response.raise_for_status()

        order = response.json()

        allowed_statuses = {
            "processing",
            "shipped",
            "delivered",
        }

        if (
            not isinstance(order, dict)
            or order.get("order_id") != order_id
            or order.get("status") not in allowed_statuses
            or not (
                order.get("delivery_estimate") is None
                or isinstance(
                    order.get("delivery_estimate"),
                    str,
                )
            )
        ):
            return tool_error(
                "invalid_api_response",
                "The order API returned unexpected data.",
            )

        return {
            "ok": True,
            "order": {
                "order_id": order["order_id"],
                "status": order["status"],
                "delivery_estimate": order[
                    "delivery_estimate"
                ],
            },
        }

    except requests.Timeout:
        return tool_error(
            "order_api_timeout",
            "The order API did not respond in time.",
        )

    except (
        requests.RequestException,
        ValueError,
    ):
        return tool_error(
            "order_api_unavailable",
            "The order information could not be retrieved.",
        )


# Explicit allowlist of executable tools
TOOL_HANDLERS = {
    "get_order_status": get_order_status,
}


def execute_tool(
    name: str,
    arguments: dict,
    user_message: str,
) -> dict:
    """
    Validate a model-requested tool, then execute
    an allowlisted handler.
    """

    # 1. Verify tool name
    if name not in TOOL_HANDLERS:
        return tool_error(
            "unknown_tool",
            "The requested operation is unavailable.",
        )

    # 2. Validate arguments
    try:
        validated = OrderLookupArguments.model_validate(
            arguments
        )

    except (
        ValidationError,
        TypeError,
    ):
        return tool_error(
            "invalid_arguments",
            "The order ID must use a format such as A104.",
        )

    # 3. Verify original user message
    if not isinstance(user_message, str):
        return tool_error(
            "unsupported_order_id",
            "The requested order ID was not provided in the message.",
        )

    explicit_ids = {
        value.upper()
        for value in re.findall(
            r"\bA[0-9]{3}\b",
            user_message,
            flags=re.IGNORECASE,
        )
    }

    normalized_order_id = validated.order_id.upper()

    if normalized_order_id not in explicit_ids:
        return tool_error(
            "unsupported_order_id",
            "The requested order ID was not provided in the message.",
        )

    # 4. Execute the registered handler
    handler = TOOL_HANDLERS[name]

    return handler(normalized_order_id)