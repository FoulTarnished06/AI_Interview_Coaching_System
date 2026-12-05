import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, type InterviewSession } from '../api'
import FeedbackPanel from '../components/FeedbackPanel'

export default function PracticePage() {
  const { id = '' } = useParams()
  const [session, setSession] = useState<InterviewSession | null>(null)
  const [index, setIndex] = useState(0)
  const [draft, setDraft] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .getSession(id)
      .then((s) => {
        setSession(s)
        const firstOpen = s.questions.findIndex((q) => !q.answer)
        setIndex(firstOpen === -1 ? 0 : firstOpen)
      })
      .catch((e: Error) => setError(e.message))
  }, [id])

  if (!session) {
    return error ? <p className="error">{error}</p> : <p className="muted">Loading…</p>
  }

  const questions = session.questions
  const question = questions[index]
  const answeredCount = questions.filter((q) => q.answer).length
  const isLast = index === questions.length - 1

  function goTo(i: number) {
    setIndex(i)
    setDraft('')
    setError('')
  }

  async function submit() {
    if (!draft.trim() || !session) return
    setSubmitting(true)
    setError('')
    try {
      const updated = await api.submitAnswer(session.id, question.id, draft)
      setSession({
        ...session,
        questions: session.questions.map((q) => (q.id === updated.id ? updated : q)),
      })
      setDraft('')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="practice">
      <div className="session-meta">
        <span>{session.field}</span>
        {session.company && <span>{session.company}</span>}
        <span>{session.round_type}</span>
        <span>{session.difficulty}</span>
      </div>

      <div className="progress">
        {questions.map((q, i) => (
          <button
            key={q.id}
            className={`dot ${q.answer ? 'done' : ''} ${i === index ? 'current' : ''}`}
            onClick={() => goTo(i)}
            title={`Question ${i + 1}`}
          >
            {i + 1}
          </button>
        ))}
        <span className="muted">
          {answeredCount} of {questions.length} answered
        </span>
      </div>

      <section className="card question-card">
        <div className="q-head">
          <span className="q-number">Question {index + 1}</span>
          <span className="tag">{question.category}</span>
        </div>
        <h2>{question.text}</h2>

        {question.answer ? (
          <>
            <div className="your-answer">
              <h4>Your answer</h4>
              <p>{question.answer.text}</p>
            </div>
            <FeedbackPanel answer={question.answer} />
          </>
        ) : (
          <>
            <textarea
              placeholder="Type your answer as you would say it in the interview…"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={8}
              maxLength={8000}
              disabled={submitting}
            />
            <div className="row-between">
              <small className="muted">{draft.trim().split(/\s+/).filter(Boolean).length} words</small>
              <button className="primary" onClick={submit} disabled={submitting || !draft.trim()}>
                {submitting ? 'Evaluating…' : 'Submit answer'}
              </button>
            </div>
          </>
        )}
        {error && <p className="error">{error}</p>}
      </section>

      <div className="row-between">
        <button className="ghost" onClick={() => goTo(index - 1)} disabled={index === 0}>
          ← Previous
        </button>
        {isLast || answeredCount === questions.length ? (
          <Link className="button primary" to={`/session/${session.id}/report`}>
            View report →
          </Link>
        ) : (
          <button className="ghost" onClick={() => goTo(index + 1)}>
            Next →
          </button>
        )}
      </div>
    </div>
  )
}
