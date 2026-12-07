
import subprocess
import sys

from pathlib import Path


HERE = Path(__file__).resolve().parent

TESTS = [
    f"test_exercise{i}.py"
    for i in range(1, 9)
]


def main():

    print(
        "Running Week 7 / Day 3 security exercises"
    )

    print(
        "Make sure business_api.py is running "
        "in another terminal.\n"
    )

    failures = []

    for test_file in TESTS:

        print("\n" + "=" * 65)

        print("RUNNING", test_file)

        print("=" * 65)

        completed = subprocess.run(
            [sys.executable, str(HERE / test_file)]
        )

        if completed.returncode != 0:

            failures.append(test_file)

    print("\n" + "=" * 65)

    if failures:

        print(
            "SOME EXERCISES FAILED:",
            ", ".join(failures)
        )

        print(
            "Check the error above. "
            "Exercises 3, 4, 5, 7 and 8 "
            "need the API running."
        )

        return 1

    print("ALL 8 EXERCISES PASSED.")

    return 0


if __name__ == "__main__":

    raise SystemExit(main())
