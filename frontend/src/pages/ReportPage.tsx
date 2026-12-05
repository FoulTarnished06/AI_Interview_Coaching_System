import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, RUBRIC, type InterviewSession, type Rubric } from '../api'
import FeedbackPanel from '../components/FeedbackPanel'
import ScoreBars, { ScoreBadge } from '../components/ScoreBars'

export default function ReportPage() {
  const { id = '' } = useParams()
  const [session, setSession] = useState<InterviewSession | null>(null)
  const [error, setError] = useState('')
  const [open, setOpen] = useState<string | null>(null)

  useEffect(() => {
    api.getSession(id).then(setSession).catch((e: Error) => setError(e.message))
  }, [id])

  if (!session) {
    return error ? <p className="error">{error}</p> : <p className="muted">Loading…</p>
  }

  const answered = session.questions.filter((q) => q.answer)
  if (!answered.length) {
    return (
      <div className="card">
        <p>No answers yet.</p>
        <Link className="button primary" to={`/session/${session.id}`}>
          Start answering
        </Link>
      </div>
    )
  }

  const average = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length
  const overall = average(answered.map((q) => q.answer!.overall_score))
  const rubricAvg = Object.fromEntries(
    RUBRIC.map((k) => [k, average(answered.map((q) => q.answer!.scores[k] ?? 0))]),
  ) as Record<Rubric, number>
  const sorted = [...RUBRIC].sort((a, b) => rubricAvg[a] - rubricAvg[b])
  const weakest = sorted.slice(0, 2)
  const strongest = sorted[sorted.length - 1]

  const topImprovements = answered
    .flatMap((q) => q.answer!.feedback.improvements)
    .slice(0, 5)

  return (
    <div className="report">
      <div className="row-between">
        <div>
          <h1>Interview report</h1>
          <p className="muted">
            {session.field} · {session.company || 'General'} · {session.round_type} ·{' '}
            {session.difficulty}
          </p>
        </div>
        <Link className="button ghost" to={`/session/${session.id}`}>
          Back to questions
        </Link>
      </div>

      <div className="stat-row">
        <div className="card stat">
          <span className="stat-label">Overall score</span>
          <span className="stat-value">
            <ScoreBadge score={overall} />
            <span className="muted"> / 10</span>
          </span>
        </div>
        <div className="card stat">
          <span className="stat-label">Answered</span>
          <span className="stat-value">
            {answered.length}
            <span className="muted"> / {session.questions.length}</span>
          </span>
        </div>
        <div className="card stat">
          <span className="stat-label">Strongest area</span>
          <span className="stat-value cap">{strongest}</span>
        </div>
        <div className="card stat">
          <span className="stat-label">Focus on</span>
          <span className="stat-value cap">{weakest.join(', ')}</span>
        </div>
      </div>

      <div className="report-grid">
        <section className="card">
          <h3>Average by skill</h3>
          <ScoreBars scores={rubricAvg} />
        </section>
        <section className="card">
          <h3>What to practise next</h3>
          <ol className="todo">
            {topImprovements.map((tip, i) => (
              <li key={i}>{tip}</li>
            ))}
          </ol>
        </section>
      </div>

      <section className="card">
        <h3>Question by question</h3>
        <div className="q-list">
          {session.questions.map((q, i) => (
            <div key={q.id} className="q-item">
              <button className="q-row" onClick={() => setOpen(open === q.id ? null : q.id)}>
                <span className="q-index">{i + 1}</span>
                <span className="q-text">{q.text}</span>
                {q.answer ? <ScoreBadge score={q.answer.overall_score} /> : <span className="muted">Skipped</span>}
              </button>
              {open === q.id && q.answer && <FeedbackPanel answer={q.answer} />}
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
