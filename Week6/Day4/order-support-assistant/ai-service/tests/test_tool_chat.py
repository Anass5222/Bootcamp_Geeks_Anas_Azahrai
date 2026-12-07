import unittest

from types import SimpleNamespace
from unittest.mock import patch

from tool_chat import answer_with_tool


def block_text(text):

    return SimpleNamespace(
        type="text",
        text=text,
    )


def block_tool(
    name="get_order_status",
    call_id="toolu_test_1",
    tool_input=None,
):

    return SimpleNamespace(
        type="tool_use",
        name=name,
        id=call_id,
        input=tool_input or {
            "order_id": "A104"
        },
    )


class FakeMessages:

    def __init__(self, responses):

        self.responses = list(responses)
        self.calls = []

    def create(self, **kwargs):

        self.calls.append(kwargs)

        return self.responses.pop(0)


class ToolChatTests(unittest.TestCase):

    @patch("tool_chat.execute_tool")
    def test_tool_result_is_linked_to_invocation_and_assistant_message_preserved(
        self,
        mock_execute,
    ):

        tool_request = block_tool()

        first_content = [
            block_text("I will check."),
            tool_request,
        ]

        first = SimpleNamespace(
            stop_reason="tool_use",
            content=first_content,
        )

        final = SimpleNamespace(
            stop_reason="end_turn",
            content=[
                block_text(
                    "Order A104 has shipped."
                )
            ],
        )

        fake_messages = FakeMessages([
            first,
            final,
        ])

        client = SimpleNamespace(
            messages=fake_messages
        )

        mock_execute.return_value = {
            "ok": True,
            "order": {
                "order_id": "A104",
                "status": "shipped",
                "delivery_estimate": (
                    "2–3 business days"
                ),
            },
        }

        result = answer_with_tool(
            client,
            "test-model",
            "Check order A104.",
        )

        self.assertEqual(
            result["answer"],
            "Order A104 has shipped.",
        )

        self.assertEqual(
            len(result["tool_events"]),
            1,
        )

        second_messages = (
            fake_messages.calls[1]["messages"]
        )

        self.assertEqual(
            second_messages[1]["role"],
            "assistant",
        )

        self.assertIs(
            second_messages[1]["content"],
            first_content,
        )

        tool_result = (
            second_messages[2]["content"][0]
        )

        self.assertEqual(
            tool_result["tool_use_id"],
            "toolu_test_1",
        )

        self.assertFalse(
            tool_result["is_error"]
        )

        self.assertEqual(
            fake_messages.calls[1]["tool_choice"],
            {"type": "none"},
        )

    def test_model_can_answer_without_a_tool(self):

        first = SimpleNamespace(
            stop_reason="end_turn",
            content=[
                block_text(
                    "Please provide your order ID."
                )
            ],
        )

        fake_messages = FakeMessages([first])

        client = SimpleNamespace(
            messages=fake_messages
        )

        result = answer_with_tool(
            client,
            "test-model",
            "Where is my order?",
        )

        self.assertEqual(
            result["answer"],
            "Please provide your order ID.",
        )

        self.assertEqual(
            result["tool_events"],
            [],
        )

        self.assertEqual(
            len(fake_messages.calls),
            1,
        )

    def test_multiple_tool_calls_are_rejected(self):

        first = SimpleNamespace(
            stop_reason="tool_use",
            content=[
                block_tool(call_id="one"),
                block_tool(call_id="two"),
            ],
        )

        fake_messages = FakeMessages([first])

        client = SimpleNamespace(
            messages=fake_messages
        )

        with self.assertRaisesRegex(
            ValueError,
            "exactly one tool call",
        ):

            answer_with_tool(
                client,
                "test-model",
                "Check order A104.",
            )

        self.assertEqual(
            len(fake_messages.calls),
            1,
        )

    @patch("tool_chat.execute_tool")
    def test_tool_error_is_marked_as_error_for_model(
        self,
        mock_execute,
    ):

        first = SimpleNamespace(
            stop_reason="tool_use",
            content=[
                block_tool()
            ],
        )

        final = SimpleNamespace(
            stop_reason="end_turn",
            content=[
                block_text(
                    "I could not find that order."
                )
            ],
        )

        fake_messages = FakeMessages([
            first,
            final,
        ])

        client = SimpleNamespace(
            messages=fake_messages
        )

        mock_execute.return_value = {
            "ok": False,
            "error": {
                "code": "order_not_found",
                "message": "No matching order was found.",
            },
        }

        answer_with_tool(
            client,
            "test-model",
            "Check order A104.",
        )

        tool_result = (
            fake_messages.calls[1]
            ["messages"][2]["content"][0]
        )

        self.assertTrue(
            tool_result["is_error"]
        )


if __name__ == "__main__":
    unittest.main()