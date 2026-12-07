
import json

from test_helpers import make_context
from tools import execute_tool


def main():

    events = []

    # Successful lookup: A104 belongs to demo-user-1.

    success = execute_tool(
        name="get_order_status",
        arguments={"order_id": "A104"},
        user_message="Check order A104.",
        context=make_context(
            request_id="exercise-8-success"
        ),
        events=events,
    )

    # Rejected lookup: A407 belongs to demo-user-2.

    unavailable = execute_tool(
        name="get_order_status",
        arguments={"order_id": "A407"},
        user_message="Check order A407.",
        context=make_context(
            request_id="exercise-8-unavailable"
        ),
        events=events,
    )

    print("EXERCISE 8 - Execution trace")

    print("A104 result:", success)

    print("A407 result:", unavailable)

    print("Safe diagnostic events:")

    print(json.dumps(events, indent=2))

    assert success["ok"] is True

    assert unavailable["ok"] is False

    assert (
        unavailable["error"]["code"]
        == "order_unavailable"
    )

    assert events[0]["status"] == "success"

    assert events[1]["status"] == "error"

    assert (
        events[1]["error_code"]
        == "order_unavailable"
    )

    print(
        "PASS: Trace distinguishes successful "
        "and rejected lookups."
    )


if __name__ == "__main__":
    main()
