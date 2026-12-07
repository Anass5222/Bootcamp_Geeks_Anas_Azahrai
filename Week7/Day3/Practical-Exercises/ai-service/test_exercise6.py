
from time import monotonic

from execution import DeadlineExceeded, ExecutionContext
from tools import execute_tool


def main():

    expired_context = ExecutionContext(
        user_id="demo-user-1",
        permissions=frozenset({"orders:read"}),
        request_id="exercise-6",
        deadline=monotonic() - 1,
    )

    try:

        execute_tool(
            name="get_order_status",
            arguments={"order_id": "A104"},
            user_message="Check A104.",
            context=expired_context,
        )

    except DeadlineExceeded:

        print("EXERCISE 6 - Expired deadline")

        print("Stopped before the tool handler ran.")

        print(
            "PASS: Expired execution deadline was rejected."
        )

    else:

        raise AssertionError(
            "The expired deadline should have raised "
            "DeadlineExceeded."
        )


if __name__ == "__main__":
    main()
