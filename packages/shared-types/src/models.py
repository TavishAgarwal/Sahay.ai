"""Python equivalents of the frontend shared wire types."""

from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

AccessibilityProfile = Literal["standard", "adhd", "dyslexia"]
MessageRole = Literal["user", "assistant", "system"]
CorrectionSeverity = Literal["suggestion", "minor", "major"]
PracticeErrorType = Literal["grammar", "vocab", "pronunciation"]
FSRSState = Literal["learning", "review", "relearning"]
ConsentType = Literal["adult_self", "parental_guardian"]
ConsentStatus = Literal["not_required", "pending_parental_consent", "demo_verified"]


class SharedModel(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        populate_by_name=True,
        serialize_by_alias=True,
    )


class LearnerProfile(SharedModel):
    id: str
    display_name: str = Field(alias="displayName")
    native_language: str = Field(alias="nativeLanguage")
    target_language: str = Field(alias="targetLanguage")
    proficiency_level: str = Field(alias="proficiencyLevel")
    accessibility_profile: AccessibilityProfile = Field(alias="accessibilityProfile")
    consent_verified: bool = Field(alias="consentVerified")
    date_of_birth: date = Field(alias="dateOfBirth")
    age: int
    is_minor: bool = Field(alias="isMinor")
    consent_status: ConsentStatus = Field(alias="consentStatus")


class Message(SharedModel):
    id: str
    role: MessageRole
    content: str
    created_at: datetime = Field(alias="createdAt")
    audio_url: str | None = Field(default=None, alias="audioUrl")


class Correction(SharedModel):
    id: str
    message_id: str = Field(alias="messageId")
    original_text: str = Field(alias="originalText")
    corrected_text: str = Field(alias="correctedText")
    explanation: str
    severity: CorrectionSeverity


class PracticeItem(SharedModel):
    id: int
    learner_id: str = Field(alias="learnerId")
    error_type: PracticeErrorType = Field(alias="errorType")
    original_text: str = Field(alias="originalText")
    correct_answer: str = Field(alias="correctAnswer")
    explanation: str
    state: FSRSState
    difficulty: float | None
    stability: float | None
    last_review: datetime | None = Field(alias="lastReview")
    due_date: datetime = Field(alias="dueDate")
    retrievability: float
    review_count: int = Field(alias="reviewCount")


class ConsentRecord(SharedModel):
    id: int
    learner_id: str = Field(alias="learnerId")
    consent_type: ConsentType = Field(alias="consentType")
    scope_description: str = Field(alias="scopeDescription")
    verification_method: str = Field(alias="verificationMethod")
    verification_status: str = Field(alias="verificationStatus")
    recorded_at: datetime = Field(alias="recordedAt")
