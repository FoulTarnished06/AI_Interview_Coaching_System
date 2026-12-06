import io
import logging

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.concurrency import run_in_threadpool
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from ..db import get_db
from ..llm.base import LLMError
from ..llm.registry import get_provider
from ..models import Answer, InterviewSession, Question, User
from ..schemas import AnswerCreate, MockMetrics, QuestionOut, SessionCreate, SessionOut, SessionSummary
from ..services import speech
from ..services.auth import current_user
from ..services.interview import evaluate_answer, generate_follow_up, generate_questions

router = APIRouter(prefix="/api", tags=["sessions"])
log = logging.getLogger("coach.sessions")

MAX_AUDIO_BYTES = 25 * 1024 * 1024
MAX_RESUME_BYTES = 5 * 1024 * 1024


def _out(session: InterviewSession) -> SessionOut:
    out = SessionOut.model_validate(session)
    out.has_resume = bool(session.resume_text)
    out.has_job_description = bool(session.job_description)
    return out


def _load(db: Session, session_id: str, user: User) -> InterviewSession:
    session = db.scalar(
        select(InterviewSession)
        .where(InterviewSession.id == session_id, InterviewSession.user_id == user.id)
        .options(selectinload(InterviewSession.questions).selectinload(Question.answer))
    )
    if session is None:  # also when it belongs to someone else, so ids can't be probed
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
        log.warning("Scoring failed for session %s: %s", session.id, exc)
        raise HTTPException(502, str(exc)) from exc

    feedback = result["feedback"]
    if question.answer is not None:
        # Answering again: keep a short record of the last attempt so the two can be compared.
        old = question.answer
        feedback["previous_attempt"] = {
            "overall_score": old.overall_score, "scores": old.scores, "source": old.source,
            "created_at": old.created_at.isoformat() if old.created_at else None,
        }
        db.delete(old)
        db.flush()
    question.answer = Answer(text=text, source=source, voice_metrics=voice_metrics,
                             overall_score=result["overall"], scores=result["scores"], feedback=feedback)
    if all(q.answer for q in session.questions):
        session.status = "completed"
    db.commit()
    db.refresh(question)
    return question


def _read_resume(name: str, data: bytes) -> str:
    lower = name.lower()
    if lower.endswith(".pdf") or data[:5] == b"%PDF-":
        from pypdf import PdfReader
        try:
            reader = PdfReader(io.BytesIO(data))
            text = "\n".join((page.extract_text() or "") for page in reader.pages[:10])
        except Exception as exc:  # noqa: BLE001  (pypdf raises many error types)
            raise HTTPException(422, "That PDF could not be read. Try saving it again, or paste the text instead.") from exc
    elif lower.endswith((".txt", ".md")):
        text = data.decode("utf-8", errors="replace")
    else:
        raise HTTPException(415, "Upload a PDF or a .txt file.")
    text = "\n".join(line.rstrip() for line in text.splitlines() if line.strip())
    if len(text) < 40:
        raise HTTPException(422, "No text was found in that file. If it's a scanned image, paste the text instead.")
    return text[:30000]


@router.post("/resume/read")
async def read_resume(file: UploadFile = File(...), user: User = Depends(current_user)):
    """Turns an uploaded resume into plain text, which the browser then shows for checking."""
    data = await file.read(MAX_RESUME_BYTES + 1)
    if len(data) > MAX_RESUME_BYTES:
        raise HTTPException(413, "That file is larger than 5 MB.")
    text = await run_in_threadpool(_read_resume, file.filename or "", data)
    return {"text": text, "characters": len(text)}


@router.post("/sessions", response_model=SessionOut, status_code=201)
async def create_session(body: SessionCreate, user: User = Depends(current_user), db: Session = Depends(get_db)):
    try:
        provider = get_provider(body.model_id)
        questions = await generate_questions(
            provider, field=body.field, company=body.company, round_type=body.round_type,
            difficulty=body.difficulty, count=body.question_count, resume_text=body.resume_text,
            job_description=body.job_description, notes=body.notes,
        )
    except LLMError as exc:
        log.warning("Question generation failed: %s", exc)
        raise HTTPException(502, str(exc)) from exc

    session = InterviewSession(
        user_id=user.id, field=body.field, company=body.company, round_type=body.round_type,
        difficulty=body.difficulty, model_id=body.model_id, mode=body.mode,
        resume_text=body.resume_text.strip() or None, job_description=body.job_description.strip() or None,
        notes=body.notes.strip() or None,
    )
    session.questions = [Question(position=i, **q) for i, q in enumerate(questions)]
    db.add(session)
    db.commit()
    return _out(_load(db, session.id, user))


@router.get("/sessions", response_model=list[SessionSummary])
def list_sessions(user: User = Depends(current_user), db: Session = Depends(get_db)):
    sessions = db.scalars(
        select(InterviewSession)
        .where(InterviewSession.user_id == user.id)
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


@router.get("/sessions/{session_id}", response_model=SessionOut)
def get_session(session_id: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    return _out(_load(db, session_id, user))


@router.post("/sessions/{session_id}/questions/{question_id}/answer", response_model=QuestionOut)
async def submit_answer(session_id: str, question_id: str, body: AnswerCreate,
                        user: User = Depends(current_user), db: Session = Depends(get_db)):
    session = _load(db, session_id, user)
    question = _find_question(session, question_id)
    return await _score_and_save(db, session, question, body.text.strip(), source=body.source,
                                 voice_metrics=body.voice_metrics if body.source == "voice" else None)


async def _analyse_upload(audio: UploadFile) -> dict:
    data = await audio.read(MAX_AUDIO_BYTES + 1)
    if len(data) > MAX_AUDIO_BYTES:
        raise HTTPException(413, "The recording is too long. Keep answers under about 5 minutes.")
    try:
        return await run_in_threadpool(speech.analyse, data)
    except speech.SpeechError as exc:
        raise HTTPException(422, str(exc)) from exc


@router.post("/speech/analyse")
async def analyse_speech(audio: UploadFile = File(...), user: User = Depends(current_user)):
    """Step one of a spoken answer: the transcript and delivery measurements, before scoring."""
    return await _analyse_upload(audio)


@router.post("/sessions/{session_id}/questions/{question_id}/voice", response_model=QuestionOut)
async def submit_voice_answer(session_id: str, question_id: str, audio: UploadFile = File(...),
                              user: User = Depends(current_user), db: Session = Depends(get_db)):
    session = _load(db, session_id, user)
    question = _find_question(session, question_id)
    analysis = await _analyse_upload(audio)
    return await _score_and_save(db, session, question, analysis["transcript"],
                                 source="voice", voice_metrics=analysis["metrics"])


@router.post("/sessions/{session_id}/questions/{question_id}/follow-up", response_model=SessionOut)
async def add_follow_up(session_id: str, question_id: str, user: User = Depends(current_user),
                        db: Session = Depends(get_db)):
    """Adds one follow-up question right after an answered question, based on what was said."""
    session = _load(db, session_id, user)
    question = _find_question(session, question_id)
    if question.answer is None:
        raise HTTPException(409, "Answer the question first, then ask for a follow-up.")
    if question.kind == "follow_up":
        raise HTTPException(409, "Follow-ups go one level deep. Move on to the next question.")
    existing = next((q for q in session.questions if q.parent_id == question.id), None)
    if existing is not None:
        return _out(session)
    try:
        follow = await generate_follow_up(
            get_provider(session.model_id), field=session.field, round_type=session.round_type,
            question=question.text, answer=question.answer.text, resume_text=session.resume_text,
            job_description=session.job_description,
        )
    except LLMError as exc:
        log.warning("Follow-up failed for session %s: %s", session.id, exc)
        raise HTTPException(502, str(exc)) from exc
    for q in session.questions:
        if q.position > question.position:
            q.position += 1
    session.questions.append(Question(
        position=question.position + 1, text=follow["text"], category="follow-up",
        ideal_points=follow["ideal_points"], kind="follow_up", parent_id=question.id,
    ))
    session.status = "in_progress"
    db.commit()
    db.expire_all()
    return _out(_load(db, session_id, user))


@router.put("/sessions/{session_id}/mock-metrics", response_model=SessionOut)
def save_mock_metrics(session_id: str, body: MockMetrics, user: User = Depends(current_user),
                      db: Session = Depends(get_db)):
    session = _load(db, session_id, user)
    session.mock_metrics = body.model_dump()
    db.commit()
    return _out(_load(db, session_id, user))


@router.delete("/sessions/{session_id}", status_code=204)
def delete_session(session_id: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    db.delete(_load(db, session_id, user))
    db.commit()
