
import re
from typing import Literal

from pydantic import BaseModel, ConfigDict, field_validator


class SupportExtraction(BaseModel):

    model_config = ConfigDict(
        strict=True,
        extra="forbid"
    )

    category: Literal[
        "order_status",
        "return_request",
        "payment_issue",
        "general_support",
        "other"
    ]

    order_id: str | None

    @field_validator("order_id", mode="before")
    @classmethod
    def normalize_order_id(cls, value):
        if isinstance(value, str):
            value = value.upper()

            if not re.fullmatch(r"A\d{3}", value):
                raise ValueError("Invalid order ID format.")

        return value
