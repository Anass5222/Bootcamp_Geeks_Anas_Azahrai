
from test_helpers import make_context, print_result
from tools import execute_tool


def main():

    result = execute_tool(
        name="get_order_status",
        arguments={"order_id": "A407"},
        user_message="Check order A407.",
        context=make_context(request_id="exercise-3"),
    )

    print_result("EXERCISE 3 - Record ownership", result)

    assert result["ok"] is False
    assert result["error"]["code"] == "order_unavailable"

    print(
        "PASS: demo-user-1 cannot read order A407 "
        "owned by demo-user-2."
    )


if __name__ == "__main__":
    main()
