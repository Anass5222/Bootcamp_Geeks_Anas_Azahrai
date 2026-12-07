from types import SimpleNamespace

from unittest.mock import Mock

from agent import run_agent


def test_model_call_limit():

    fake_client = Mock()

    fake_client.messages.create.return_value = SimpleNamespace(

        stop_reason="tool_use",

        content=[

            SimpleNamespace(

                type="tool_use",

                id="test_call_1",

                name="get_order_status",

                input={
                    "order_id": "A104"
                },

            )

        ],

    )


    result = run_agent(

        client=fake_client,

        model="unused-in-this-check",

        message="Where is A104?",

        max_model_calls=1,

    )


    print("Status:", result["status"])

    print("Stop reason:", result["stop_reason"])

    print("Tool calls:", result["tool_calls"])


    assert result["status"] == "stopped"

    assert result["stop_reason"] == "model_call_limit"

    assert result["tool_calls"] == 0


if __name__ == "__main__":

    test_model_call_limit()