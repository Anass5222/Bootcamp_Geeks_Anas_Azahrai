
from pydantic import BaseModel, ConfigDict, Field


class OrderLookupArguments(BaseModel):

    model_config = ConfigDict(
        extra="forbid",
        strict=True,
    )

    order_id: str = Field(
        pattern=r"^A[0-9]{3}$"
    )


class PolicySearchArguments(BaseModel):

    model_config = ConfigDict(
        extra="forbid",
        strict=True,
    )

    query: str = Field(
        min_length=2,
        max_length=200,
    )
