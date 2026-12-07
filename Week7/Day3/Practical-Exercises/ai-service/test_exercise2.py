
from test_helpers import make_context, print_result
from tools import execute_tool


def main():

    result = execute_tool(
        name="get_order_status",
        arguments={"order_id": "A104"},
        user_message="Check A104.",
        context=make_context(
            permissions=frozenset(),
            request_id="exercise-2",
        ),
    )

    print_result("EXERCISE 2 - Missing permission", result)

    assert result["ok"] is False
    assert result["error"]["code"] == "permission_denied"

    print(
        "PASS: Missing permission was rejected "
        "before any order API call."
    )


if __name__ == "__main__":
    main()
