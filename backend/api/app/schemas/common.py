from __future__ import annotations

from datetime import datetime
from typing import Annotated

from pydantic import AfterValidator, BaseModel, ConfigDict, Field

from app.core.util import to_utc

AwareDatetime = Annotated[datetime, AfterValidator(to_utc)]
Kg = Annotated[float, Field(gt=0, le=100_000)]
Name = Annotated[str, Field(min_length=1, max_length=120)]
ShortText = Annotated[str, Field(max_length=500)]
Phone = Annotated[str, Field(pattern=r"^\+?[0-9 \-]{7,20}$")]


class Input(BaseModel):
    """Base for request bodies: unknown fields are rejected, strings are trimmed."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class Output(BaseModel):
    model_config = ConfigDict(extra="ignore")


class Location(Input):
    lat: float = Field(ge=-90, le=90)
    lon: float = Field(ge=-180, le=180)


class LocationOut(Output):
    lat: float
    lon: float


class ErrorBody(Output):
    code: str
    message: str
    details: object | None = None


class ErrorResponse(Output):
    error: ErrorBody
    request_id: str | None = None


ERROR_RESPONSES = {
    400: {"model": ErrorResponse},
    401: {"model": ErrorResponse},
    403: {"model": ErrorResponse},
    404: {"model": ErrorResponse},
    409: {"model": ErrorResponse},
    422: {"model": ErrorResponse},
}
