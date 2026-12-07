
import json
import re

from copy import deepcopy
from datetime import datetime, timezone

from tools import (
    TOOL_DEFINITIONS,
    execute_tool,
)


SYSTEM_PROMPT = """
You are a customer support assistant.

Use simple, clear and short answers.

Available tools:
- get_order_status
- get_delivery_policy

ORDER REFERENCE RULES:

You may use an order ID explicitly supplied by the user
in retained user history or the current message.

Prefer an explicitly identified order in the current request.

For a follow-up, use the most recent unambiguous reference.

If the intended order is unclear, ask for clarification.

Never invent an order ID.

STATUS RULES:

Always retrieve the current order status using the tool
when the user asks for its current status.

Earlier tool results describe earlier observations.

Retrieve the order again when the user asks whether its
status has changed.

DELIVERY RULES:

Use get_delivery_policy when the customer asks what to do
about a delayed delivery.

Never invent company policies or delivery information.

Use only information returned by business tools.

If a tool fails, explain that the information
could not be retrieved.
"""


def serialize_content(content):
    return [
        block.model_dump(
            mode="json",
            exclude_none=True,
        )
        for block in content
    ]


def extract_text(content):
    return "\n".join(
        block.text
        for block in content
        if getattr(block, "type", None) == "text"
    )


def latest_order_reference(user_messages):
    pattern = re.compile(
        r"\bA\d{3}\b",
        re.IGNORECASE,
    )

    for message in reversed(user_messages):
        matches = list(dict.fromkeys(
            item.upper()
            for item in pattern.findall(message)
        ))

        if len(matches) == 1:
            return matches[0]

        if len(matches) > 1:
            return None

    return None


def run_agent(
    client,
    model,
    message,
    *,
    history_turns=None,
    max_model_calls=4,
    max_tool_calls=4,
):
    retained_turns = (history_turns or [])[-4:]

    messages = deepcopy([
        entry
        for turn in retained_turns
        for entry in turn["messages"]
    ])

    turn_start = len(messages)

    messages.append({
        "role": "user",
        "content": message,
    })

    user_messages = [
        turn["user_text"]
        for turn in retained_turns
    ] + [message]

    expected_order_id = latest_order_reference(
        user_messages
    )

    model_calls = 0
    tool_calls = 0
    tool_events = []

    def finish(answer, status, reason):
        turn = None

        if status == "completed":
            turn = {
                "user_text": message,
                "answer": answer,
                "created_at": datetime.now(
                    timezone.utc
                ).isoformat(),
                "messages": deepcopy(
                    messages[turn_start:]
                ),
            }

        return {
            "answer": answer,
            "status": status,
            "stop_reason": reason,
            "model_calls": model_calls,
            "tool_calls": tool_calls,
            "tool_events": tool_events,
            "turn": turn,
        }

    for _ in range(max_model_calls):
        model_calls += 1

        response = client.messages.create(
            model=model,
            max_tokens=1000,
            system=SYSTEM_PROMPT,
            tools=TOOL_DEFINITIONS,
            messages=messages,
        )

        messages.append({
            "role": "assistant",
            "content": serialize_content(
                response.content
            ),
        })

        answer = extract_text(response.content)

        if response.stop_reason == "end_turn":
            if not answer.strip():
                return finish(
                    "The assistant returned an empty response.",
                    "stopped",
                    response.stop_reason,
                )

            return finish(
                answer,
                "completed",
                response.stop_reason,
            )

        tool_blocks = [
            block
            for block in response.content
            if getattr(block, "type", None) == "tool_use"
        ]

        if response.stop_reason != "tool_use" or not tool_blocks:
            return finish(
                answer or "Execution interrupted.",
                "stopped",
                response.stop_reason,
            )

        tool_results = []

        for block in tool_blocks:
            if tool_calls >= max_tool_calls:
                return finish(
                    "Maximum number of tool calls reached.",
                    "stopped",
                    response.stop_reason,
                )

            tool_calls += 1

            result = execute_tool(
                name=block.name,
                tool_input=block.input,
                expected_order_id=expected_order_id,
            )

            has_error = "error" in result

            tool_events.append({
                "tool": block.name,
                "input": block.input,
                "success": not has_error,
            })

            tool_results.append({
                "type": "tool_result",
                "tool_use_id": block.id,
                "content": json.dumps(
                    result,
                    ensure_ascii=False,
                ),
                "is_error": has_error,
            })

        messages.append({
            "role": "user",
            "content": tool_results,
        })

    return finish(
        "Maximum model calls reached.",
        "stopped",
        "max_model_calls",
    )

