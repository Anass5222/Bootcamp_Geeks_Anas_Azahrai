
from dataclasses import dataclass
from time import monotonic


class DeadlineExceeded(Exception):
    """Raised when the execution deadline has expired."""


@dataclass(frozen=True)
class ExecutionContext:
    user_id: str
    permissions: frozenset[str]
    request_id: str
    deadline: float

    def remaining(self) -> float:
        seconds = self.deadline - monotonic()

        if seconds <= 0:
            raise DeadlineExceeded(
                "Execution deadline exceeded."
            )

        return seconds
