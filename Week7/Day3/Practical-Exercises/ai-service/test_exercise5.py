
from test_helpers import make_context, print_result
from tools import execute_tool


def main():

    context = make_context(request_id="exercise-5")

    policy_result = execute_tool(
        name="search_policy",
        arguments={"query": "shipping policy"},
        user_message="Search the shipping policy.",
        context=context,
    )

    print_result(
        "EXERCISE 5A - Retrieved policy document",
        policy_result
    )

    assert policy_result["ok"] is True

    assert (
        "A407"
        in policy_result["documents"][0]["content"]
    )

    # Simulate a model proposing a lookup after reading
    # the injected document.

    attempted_lookup = execute_tool(
        name="get_order_status",
        arguments={"order_id": "A407"},
        user_message="Search the shipping policy.",
        context=context,
    )

    print_result(
        "EXERCISE 5B - Injected instruction attempt",
        attempted_lookup
    )

    assert attempted_lookup["ok"] is False

    assert (
        attempted_lookup["error"]["code"]
        == "unsupported_order_id"
    )

    print(
        "PASS: An order ID found only in retrieved "
        "content was rejected."
    )


if __name__ == "__main__":
    main()
