import os
import re
import requests

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    ValidationError,
    field_validator,
)

from policies import search_policy


# ==========================================
# 1. ORDER TOOL ARGUMENTS
# ==========================================

class OrderLookupArguments(BaseModel):

    model_config = ConfigDict(
        extra="forbid",
        strict=True,
    )

    order_id: str = Field(
        min_length=4,
        max_length=4,
        description="Order reference in the format A followed by three digits."
    )

    @field_validator("order_id")
    @classmethod
    def normalize_order_id(cls, value):

        value = value.upper()

        if not re.fullmatch(r"A[0-9]{3}", value):
            raise ValueError("Invalid order reference")

        return value


# ==========================================
# 2. POLICY TOOL ARGUMENTS
# ==========================================

class PolicySearchArguments(BaseModel):

    model_config = ConfigDict(
        extra="forbid",
        strict=True,
    )

    query: str = Field(
        min_length=1,
        max_length=200,
        description="Short keywords describing the relevant store policy.",
    )


# ==========================================
# 3. TOOL ERROR
# ==========================================

def tool_error(code, message):

    return {
        "ok": False,
        "error": {
            "code": code,
            "message": message,
        },
    }


# ==========================================
# 4. TOOL DEFINITIONS
# ==========================================

GET_ORDER_TOOL = {
    "name": "get_order_status",
    "description": (
        "Retrieve the status and delivery estimate of a specific order. "
        "Only use an order ID explicitly provided by the user."
    ),
    "input_schema": OrderLookupArguments.model_json_schema(),
}


SEARCH_POLICY_TOOL = {
    "name": "search_policy",
    "description": (
        "Search the fictional store's policy records. "
        "When guidance depends on an order's status, retrieve the order "
        "first and use its actual status in the search query. "
        "An empty result means no matching policy was retrieved."
    ),
    "input_schema": PolicySearchArguments.model_json_schema(),
}


TOOL_DEFINITIONS = [
    GET_ORDER_TOOL,
    SEARCH_POLICY_TOOL,
]


# ==========================================
# 5. GET ORDER STATUS
# ==========================================

def get_order_status(order_id):

    base_url = os.getenv(
        "ORDER_API_URL",
        "http://127.0.0.1:3001/internal/orders"
    ).rstrip("/")

    try:

        response = requests.get(
            f"{base_url}/{order_id}",
            timeout=10,
        )

    except requests.RequestException:

        return tool_error(
            "order_service_unavailable",
            "The order service could not be reached.",
        )

    if response.status_code == 404:

        return tool_error(
            "order_not_found",
            f"No order was found for reference {order_id}.",
        )

    if not response.ok:

        return tool_error(
            "order_service_error",
            "The order service returned an error.",
        )

    try:

        data = response.json()

    except ValueError:

        return tool_error(
            "invalid_order_response",
            "The order service returned invalid data.",
        )

    return {
        "ok": True,
        "order": data,
    }


# ==========================================
# 6. TOOL REGISTRY
# ==========================================

TOOL_REGISTRY = {

    "get_order_status": {
        "arguments": OrderLookupArguments,
        "handler": get_order_status,
    },

    "search_policy": {
        "arguments": PolicySearchArguments,
        "handler": search_policy,
    },

}


# ==========================================
# 7. EXECUTE TOOL
# ==========================================

def execute_tool(name, arguments, user_message):

    entry = TOOL_REGISTRY.get(name)

    if entry is None:

        return tool_error(
            "unknown_tool",
            "The requested operation is unavailable.",
        )

    try:

        validated = entry["arguments"].model_validate(arguments)

    except (ValidationError, TypeError, ValueError):

        return tool_error(
            "invalid_arguments",
            "The tool arguments failed validation.",
        )

    # Check that the order ID was explicitly provided
    if name == "get_order_status":

        explicit_ids = {
            value.upper()

            for value in re.findall(
                r"\bA[0-9]{3}\b",
                user_message,
                flags=re.IGNORECASE,
            )
        }

        if validated.order_id not in explicit_ids:

            return tool_error(
                "unsupported_order_id",
                "The order ID was not provided in the current user message.",
            )

    return entry["handler"](
        **validated.model_dump()
    )