from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class SessionCreate(BaseModel):
    field: str = Field(min_length=2, max_length=100)
    company: str = Field(default="", max_length=100)
    round_type: str = Field(default="Mixed", max_length=50)
    difficulty: str = Field(default="Medium", max_length=20)
    model_id: str = Field(max_length=100)
    question_count: int = Field(default=5, ge=1, le=10)


class AnswerCreate(BaseModel):
    text: str = Field(min_length=1, max_length=8000)


class AnswerOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    text: str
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
    questions: list[QuestionOut]


class SessionSummary(BaseModel):
    id: str
    field: str
    company: str
    round_type: str
    difficulty: str
    model_id: str
    status: str
    created_at: datetime
    answered: int
    total: int
    average_score: float | None
