from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.concurrency import run_in_threadpool
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from ..db import get_db
from ..llm.base import LLMError
from ..llm.registry import get_provider
from ..models import Answer, InterviewSession, Question
from ..schemas import AnswerCreate, MockMetrics, QuestionOut, SessionCreate, SessionOut, SessionSummary
from ..services import speech
from ..services.interview import evaluate_answer, generate_questions

router = APIRouter(prefix="/api/sessions", tags=["sessions"])

MAX_AUDIO_BYTES = 25 * 1024 * 1024


def _load(db: Session, session_id: str) -> InterviewSession:
    session = db.scalar(
        select(InterviewSession)
        .where(InterviewSession.id == session_id)
        .options(selectinload(InterviewSession.questions).selectinload(Question.answer))
    )
    if session is None:
        raise HTTPException(404, "Interview session not found.")
    return session


def _find_question(session: InterviewSession, question_id: str) -> Question:
    question = next((q for q in session.questions if q.id == question_id), None)
    if question is None:
        raise HTTPException(404, "Question not found in this session.")
    return question


async def _score_and_save(db: Session, session: InterviewSession, question: Question, text: str,
                          source: str = "text", voice_metrics: dict | None = None) -> Question:
    try:
        result = await evaluate_answer(
            get_provider(session.model_id), field=session.field, round_type=session.round_type,
            difficulty=session.difficulty, question=question.text,
            ideal_points=question.ideal_points, answer=text,
        )
    except LLMError as exc:
        raise HTTPException(502, str(exc)) from exc

    if question.answer is not None:  # answering again replaces the earlier attempt
        db.delete(question.answer)
        db.flush()
    question.answer = Answer(text=text, source=source, voice_metrics=voice_metrics,
                             overall_score=result["overall"], scores=result["scores"],
                             feedback=result["feedback"])
    if all(q.answer for q in session.questions):
        session.status = "completed"
    db.commit()
    db.refresh(question)
    return question


@router.post("", response_model=SessionOut, status_code=201)
async def create_session(body: SessionCreate, db: Session = Depends(get_db)):
    try:
        provider = get_provider(body.model_id)
        questions = await generate_questions(
            provider, field=body.field, company=body.company, round_type=body.round_type,
            difficulty=body.difficulty, count=body.question_count,
        )
    except LLMError as exc:
        raise HTTPException(502, str(exc)) from exc

    session = InterviewSession(
        field=body.field, company=body.company, round_type=body.round_type,
        difficulty=body.difficulty, model_id=body.model_id, mode=body.mode,
    )
    session.questions = [Question(position=i, **q) for i, q in enumerate(questions)]
    db.add(session)
    db.commit()
    return _load(db, session.id)


@router.get("", response_model=list[SessionSummary])
def list_sessions(db: Session = Depends(get_db)):
    sessions = db.scalars(
        select(InterviewSession)
        .options(selectinload(InterviewSession.questions).selectinload(Question.answer))
        .order_by(InterviewSession.created_at.desc())
        .limit(50)
    ).all()
    result = []
    for s in sessions:
        scores = [q.answer.overall_score for q in s.questions if q.answer]
        result.append(SessionSummary(
            id=s.id, field=s.field, company=s.company, round_type=s.round_type,
            difficulty=s.difficulty, model_id=s.model_id, mode=s.mode, status=s.status,
            created_at=s.created_at, answered=len(scores), total=len(s.questions),
            average_score=round(sum(scores) / len(scores), 1) if scores else None,
        ))
    return result


@router.get("/{session_id}", response_model=SessionOut)
def get_session(session_id: str, db: Session = Depends(get_db)):
    return _load(db, session_id)


@router.post("/{session_id}/questions/{question_id}/answer", response_model=QuestionOut)
async def submit_answer(session_id: str, question_id: str, body: AnswerCreate,
                        db: Session = Depends(get_db)):
    session = _load(db, session_id)
    question = _find_question(session, question_id)
    return await _score_and_save(db, session, question, body.text.strip())


@router.post("/{session_id}/questions/{question_id}/voice", response_model=QuestionOut)
async def submit_voice_answer(session_id: str, question_id: str, audio: UploadFile = File(...),
                              db: Session = Depends(get_db)):
    session = _load(db, session_id)
    question = _find_question(session, question_id)

    data = await audio.read(MAX_AUDIO_BYTES + 1)
    if len(data) > MAX_AUDIO_BYTES:
        raise HTTPException(413, "The recording is too long. Keep answers under about 5 minutes.")
    try:
        analysis = await run_in_threadpool(speech.analyse, data)
    except speech.SpeechError as exc:
        raise HTTPException(422, str(exc)) from exc

    return await _score_and_save(db, session, question, analysis["transcript"],
                                 source="voice", voice_metrics=analysis["metrics"])


@router.put("/{session_id}/mock-metrics", response_model=SessionOut)
def save_mock_metrics(session_id: str, body: MockMetrics, db: Session = Depends(get_db)):
    session = _load(db, session_id)
    session.mock_metrics = body.model_dump()
    db.commit()
    return _load(db, session_id)


@router.delete("/{session_id}", status_code=204)
def delete_session(session_id: str, db: Session = Depends(get_db)):
    db.delete(_load(db, session_id))
    db.commit()
