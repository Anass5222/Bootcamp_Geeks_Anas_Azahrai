from pydantic import ValidationError
from schemas import SupportExtraction


print("TEST 1: Valid object")

result = SupportExtraction.model_validate({
    "category": "order_status",
    "order_id": "A104"
})

print(result.model_dump())


print("\nTEST 2: Extra field")

try:

    SupportExtraction.model_validate({
        "category": "order_status",
        "order_id": "A104",
        "approved": True
    })

except ValidationError as error:

    print("PASS: Extra field rejected")
    print(error)


print("\nTEST 3: Invalid category")

try:

    SupportExtraction.model_validate({
        "category": "shipping_problem",
        "order_id": "A104"
    })

except ValidationError:

    print("PASS: Invalid category rejected")


print("\nTEST 4: Invalid order ID type")

try:

    SupportExtraction.model_validate({
        "category": "order_status",
        "order_id": 104
    })

except ValidationError:

    print("PASS: Invalid type rejected")
