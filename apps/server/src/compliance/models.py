from datetime import date
from typing import Literal

from pydantic import BaseModel, Field

ConsentStatus = Literal["not_required", "pending_parental_consent", "demo_verified"]


class OnboardingRequest(BaseModel):
    learner_id: str = Field(default="demo-learner", min_length=1, max_length=120)
    display_name: str = Field(default="", max_length=120)
    date_of_birth: date
    target_language: str = Field(default="English", min_length=1, max_length=80)


class ParentalConsentDemoRequest(BaseModel):
    learner_id: str = Field(min_length=1, max_length=120)
    guardian_name: str = Field(min_length=1, max_length=120)
    guardian_contact: str = Field(min_length=3, max_length=240)
    scope_description: str = Field(
        default=(
            "Voice conversation, learner corrections, proficiency state, and "
            "spaced-repetition practice items."
        ),
        min_length=10,
        max_length=500,
    )


class TrackingEventRequest(BaseModel):
    learner_id: str = Field(min_length=1, max_length=120)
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
