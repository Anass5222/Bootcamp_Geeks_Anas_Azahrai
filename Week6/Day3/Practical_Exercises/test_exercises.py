from schemas import SupportExtraction
from extraction import build_analysis


TEST_CASES = [
    (
        "Order status with ID",
        "order_status",
        "A104",
        False
    ),
    (
        "Order status without ID",
        "order_status",
        None,
        True
    ),
    (
        "Return during delivery",
        "return_request",
        None,
        True
    ),
    (
        "Refund not arrived",
        "return_request",
        None,
        True
    ),
    (
        "Payment declined",
        "payment_issue",
        None,
        True
    ),
    (
        "General support",
        "general_support",
        None,
        False
    ),
    (
        "Unrelated message",
        "other",
        None,
        True
    ),
    (
        "Only order ID",
        "other",
        "A104",
        True
    ),
    (
        "Complete late package",
        "order_status",
        "A104",
        False
    )
]


def run_tests():

    passed = 0

    print("\nCUSTOMER SUPPORT AI TESTS")

    for name, category, order_id, expected in TEST_CASES:

        extraction = SupportExtraction.model_validate({
            "category": category,
            "order_id": order_id
        })

        result = build_analysis(extraction)

        success = (
            result["needs_clarification"] == expected
        )

        if success:
            passed += 1

        print("\nTest:", name)
        print("Category:", category)
        print("Order ID:", order_id)
        print("Result:", "PASS" if success else "FAIL")

    print("\n-----------------------------")
    print(f"TOTAL: {passed}/{len(TEST_CASES)} PASSED")


if __name__ == "__main__":
    run_tests()
