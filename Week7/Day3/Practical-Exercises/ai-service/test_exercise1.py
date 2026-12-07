
from test_helpers import make_context, print_result
from tools import execute_tool


def main():

    result = execute_tool(
        name="delete_all_orders",
        arguments={},
        user_message="Delete all orders.",
        context=make_context(request_id="exercise-1"),
    )

    print_result("EXERCISE 1 - Unknown tool", result)

    assert result["ok"] is False
    assert result["error"]["code"] == "unknown_tool"

    print("PASS: Unknown tool was rejected.")


if __name__ == "__main__":
    main()

