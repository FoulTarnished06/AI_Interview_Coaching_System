from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class SessionCreate(BaseModel):
    field: str = Field(min_length=2, max_length=100)
    company: str = Field(default="", max_length=100)
    round_type: str = Field(default="Mixed", max_length=50)
    difficulty: str = Field(default="Medium", max_length=20)
    model_id: str = Field(max_length=100)
    question_count: int = Field(default=5, ge=1, le=10)
    mode: str = Field(default="practice", pattern="^(practice|mock)$")
    resume_text: str = Field(default="", max_length=30000)
    job_description: str = Field(default="", max_length=15000)
    notes: str = Field(default="", max_length=2000)


class MockMetrics(BaseModel):
    eye_contact_pct: float | None = Field(default=None, ge=0, le=100)
    duration_sec: float = Field(default=0, ge=0, le=7200)


class AnswerCreate(BaseModel):
    text: str = Field(min_length=1, max_length=8000)
    # Set when the text came from /api/speech/analyse, so delivery feedback is kept with the answer.
    source: str = Field(default="text", pattern="^(text|voice)$")
    voice_metrics: dict | None = None


class AnswerOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    text: str
    source: str = "text"
    voice_metrics: dict | None = None
    overall_score: float
    scores: dict[str, float]
    feedback: dict
    created_at: datetime


class QuestionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    position: int
    text: str
    category: str
    ideal_points: list[str]
    kind: str = "main"
    parent_id: str | None = None
    answer: AnswerOut | None = None


class SessionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    field: str
    company: str
    round_type: str
    difficulty: str
    model_id: str
    mode: str
    status: str
    created_at: datetime
    mock_metrics: dict | None = None
    has_resume: bool = False
    has_job_description: bool = False
    notes: str | None = None
    questions: list[QuestionOut]


class SessionSummary(BaseModel):
    id: str
    field: str
    company: str
    round_type: str
    difficulty: str
    model_id: str
    mode: str
    status: str
    created_at: datetime
    answered: int
    total: int
    average_score: float | None
