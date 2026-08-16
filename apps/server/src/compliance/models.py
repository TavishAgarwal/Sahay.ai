from datetime import date
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

ConsentStatus = Literal["not_required", "pending_parental_consent", "demo_verified"]


class SecureRequestModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


class OnboardingRequest(SecureRequestModel):
    display_name: str = Field(default="", max_length=120)
    date_of_birth: date
    target_language: str = Field(default="English", min_length=1, max_length=80)

    @field_validator("date_of_birth")
    @classmethod
    def validate_date_of_birth(cls, value: date) -> date:
        if value > date.today():
            raise ValueError("Date of birth cannot be in the future")
        return value


class ParentalConsentDemoRequest(SecureRequestModel):
    guardian_name: str = Field(min_length=1, max_length=120)
    guardian_contact: str = Field(min_length=1, max_length=32)

    @field_validator("guardian_contact")
    @classmethod
    def validate_guardian_contact(cls, value: str) -> str:
        digits = "".join(character for character in value if character.isdigit())
        if len(digits) < 10:
            raise ValueError("Invalid mobile number. Please enter at least 10 digits.")
        if len(digits) > 15:
            raise ValueError("Invalid mobile number. Please enter at most 15 digits.")
        return value

    scope_description: str = Field(
        default=(
            "Voice conversation, learner corrections, proficiency state, and "
            "spaced-repetition practice items."
        ),
        min_length=10,
        max_length=500,
    )


class TrackingEventRequest(SecureRequestModel):
    event_name: str = Field(min_length=1, max_length=120)
    payload: dict[str, object] = Field(default_factory=dict)


def compute_age(date_of_birth: date, today: date | None = None) -> int:
    today = today or date.today()
    age = today.year - date_of_birth.year
    if (today.month, today.day) < (date_of_birth.month, date_of_birth.day):
        age -= 1
    return age


def is_minor_for_date(date_of_birth: date, today: date | None = None) -> bool:
    return compute_age(date_of_birth, today) < 18
