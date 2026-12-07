
from time import monotonic

from execution import ExecutionContext


def make_context(
    *,
    user_id="demo-user-1",
    permissions=frozenset({
        "orders:read",
        "policies:read"
    }),
    request_id="manual-check",
    seconds=10,
):

    return ExecutionContext(
        user_id=user_id,
        permissions=permissions,
        request_id=request_id,
        deadline=monotonic() + seconds,
    )


def print_result(title, result):

    print(f"\n{title}")
    print(result)
