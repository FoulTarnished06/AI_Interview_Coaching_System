import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, RUBRIC, type InterviewSession, type Rubric } from '../api'
import { RadarChart } from '../components/Charts'
import FeedbackView from '../components/FeedbackView'
import ScoreCircle from '../components/ScoreCircle'
import { useInView } from '../hooks'

const COMMENT: Record<Rubric, [string, string, string]> = {
  relevance: ['Answer the exact question asked first.', 'Mostly on topic. Trim the detours.', 'You answer what was asked. Keep it.'],
  correctness: ['Check your facts before the interview.', 'Mostly accurate. Tighten a few claims.', 'Your facts hold up.'],
  structure: ['Use STAR: situation, task, action, result.', 'Good shape. Put the result earlier.', 'Clear and easy to follow.'],
  depth: ['Add names, numbers and what happened next.', 'Some detail. Add one more specific.', 'Rich, specific detail.'],
  clarity: ['Shorter sentences, fewer fillers.', 'Clear enough. Cut the waffle.', 'Crisp and clear.'],
}
const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(xs.length, 1)
const tone = (v: number) => (v < 5.5 ? 'low' : v >= 7.5 ? 'good' : '')

export default function ReportPage() {
  const { id = '' } = useParams()
  const [session, setSession] = useState<InterviewSession | null>(null)
  const [previous, setPrevious] = useState<InterviewSession | null>(null)
  const [error, setError] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const [ref, inView] = useInView<HTMLDivElement>(0.3)

  useEffect(() => {
    api.getSession(id).then(setSession).catch((e: Error) => setError(e.message))
    // The previous session with answers, for the comparison on the skills chart.
    api.listSessions().then(async (list) => {
      const idx = list.findIndex((s) => s.id === id)
      const prev = list.slice(idx + 1).find((s) => s.answered > 0)
      if (prev) setPrevious(await api.getSession(prev.id))
    }).catch(() => undefined)
  }, [id])

  if (!session) {
    return <div className="wrap page-body">{error ? <p className="error">{error}</p> : <p className="center-note">Loading…</p>}</div>
  }

  const answered = session.questions.filter((q) => q.answer)
  if (!answered.length) {
    return (
      <div className="wrap page-body empty">
        <h2>No answers yet</h2>
        <p>Answer at least one question to see your report.</p>
        <Link className="btn primary" to={session.mode === 'mock' ? `/app/mock/${session.id}` : `/app/session/${session.id}`}>Start answering</Link>
      </div>
    )
  }

  const skillAvg = (s: InterviewSession) => {
    const a = s.questions.filter((q) => q.answer)
    return Object.fromEntries(RUBRIC.map((k) => [k, avg(a.map((q) => q.answer!.scores[k] ?? 0))])) as Record<Rubric, number>
  }
  const skills = skillAvg(session)
  const before = previous ? skillAvg(previous) : undefined
  const overall = avg(answered.map((q) => q.answer!.overall_score))
  const sorted = [...RUBRIC].sort((a, b) => skills[a] - skills[b])
  const voiced = answered.filter((q) => q.answer!.voice_metrics)
  const todo = [...new Set(answered.flatMap((q) => q.answer!.feedback.improvements))].slice(0, 4)

  return (
    <div className="wrap page-body report-page">
      <div className="report-head">
        <div>
          <p className="muted">{session.mode === 'mock' ? 'Mock interview' : 'Practice'} report</p>
          <h1>{session.field}{session.company ? ` at ${session.company}` : ''}</h1>
          <p className="muted">{session.round_type} round, {session.difficulty.toLowerCase()}, {answered.length} of {session.questions.length} answered</p>
        </div>
        <div className="row" style={{ marginTop: 0 }}>
          <Link className="btn ghost" to={session.mode === 'mock' ? `/app/mock/${session.id}` : `/app/session/${session.id}`}>Back to questions</Link>
          <button className="btn ghost" type="button" onClick={() => window.print()} title="Opens the print window. Choose Save as PDF as the printer.">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14" /></svg>
            Save as PDF
          </button>
          <Link className="btn primary" to="/app/new">Practise again</Link>
        </div>
      </div>

      <section className="panel" ref={ref} style={{ marginBottom: 24 }}>
        <div className="verdict">
          <ScoreCircle score={overall} drawn={inView} />
          <div style={{ maxWidth: '52ch' }}>
            <h2>{overall >= 7.5 ? 'Interview ready on these questions.' : overall >= 6 ? 'Solid. A few habits to fix.' : 'Worth another round of practice.'}</h2>
            <p className="muted">Your strongest skill is {sorted[sorted.length - 1]}. Focus next on {sorted[0]}{sorted[1] ? ` and ${sorted[1]}` : ''}.</p>
          </div>
        </div>
      </section>

      <div className="two-col" style={{ marginBottom: 24 }}>
        <section className="panel">
          <h3>Skills</h3>
          <p className="sub">{before ? 'Compared with your previous session.' : 'Average across your answers, out of 10.'}</p>
          <RadarChart now={skills} before={before} />
        </section>
        <section className="panel">
          <h3>Report card</h3>
          <p className="sub">Weakest first</p>
          <table className="card-table">
            <thead><tr><th scope="col">Skill</th><th scope="col">Score</th><th scope="col">Coach's comment</th></tr></thead>
            <tbody>
              {sorted.map((k) => (
                <tr key={k}>
                  <td style={{ textTransform: 'capitalize' }}>{k}</td>
                  <td className={`score ${tone(skills[k])}`}>{skills[k].toFixed(1)}</td>
                  <td className="comment">{COMMENT[k][skills[k] < 5.5 ? 0 : skills[k] < 7.5 ? 1 : 2]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      {(voiced.length > 0 || session.mock_metrics) && (
        <section className="panel" style={{ marginBottom: 24 }}>
          <h3>How you sounded</h3>
          <p className="sub">Across {voiced.length} spoken answer{voiced.length === 1 ? '' : 's'}</p>
          <div className="voice-facts" style={{ marginTop: 0 }}>
            {voiced.length > 0 && <>
              <span className="fact">Pace <b>{Math.round(avg(voiced.map((q) => q.answer!.voice_metrics!.wpm)))}</b> words per minute</span>
              <span className="fact"><b>{voiced.reduce((n, q) => n + q.answer!.voice_metrics!.filler_count, 0)}</b> filler words</span>
              <span className="fact"><b>{voiced.reduce((n, q) => n + q.answer!.voice_metrics!.pauses.length, 0)}</b> long pauses</span>
              <span className="fact">Delivery <b>{avg(voiced.map((q) => q.answer!.voice_metrics!.voice_score)).toFixed(1)}</b> / 10</span>
            </>}
            {session.mock_metrics?.eye_contact_pct != null && (
              <span className="fact">Facing the camera <b>{Math.round(session.mock_metrics.eye_contact_pct)}%</b> of the time</span>
            )}
          </div>
        </section>
      )}

      <div className="two-col" style={{ marginBottom: 24, alignItems: 'start' }}>
        <section className="panel">
          <h3>Practise next</h3>
          <p className="sub">Tick them off as you go.</p>
          <ul className="todo">
            {todo.map((t, i) => <li key={i}><label><input type="checkbox" /><span>{t}</span></label></li>)}
          </ul>
        </section>
        <section className="panel">
          <h3>Question by question</h3>
          <p className="sub">Open any question to see its marked-up answer.</p>
          <div className="qlist">
            {session.questions.map((q, i) => (
              <div className="qitem" key={q.id}>
                <button type="button" aria-expanded={open === q.id} onClick={() => setOpen(open === q.id ? null : q.id)} disabled={!q.answer}>
                  <span className="num">{q.kind === 'follow_up' ? '↳' : session.questions.slice(0, i + 1).filter((x) => x.kind !== 'follow_up').length}</span>
                  <span>{q.text}</span>
                  {q.answer ? <span className={`hand`} style={{ fontSize: 26, fontWeight: 700, color: q.answer.overall_score < 5.5 ? 'var(--pen)' : 'var(--accent)' }}>{q.answer.overall_score.toFixed(1)}</span> : <span className="muted">Skipped</span>}
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>

      {open && session.questions.find((q) => q.id === open)?.answer && (
        <section>
          <h3 style={{ fontSize: 22, marginBottom: 14 }}>{session.questions.find((q) => q.id === open)!.text}</h3>
          <FeedbackView answer={session.questions.find((q) => q.id === open)!.answer!} />
        </section>
      )}

      {/* Only in the printed / PDF version: every answer with its main feedback. */}
      <section className="print-only">
        <h2>Answers and feedback</h2>
        {session.questions.filter((q) => q.answer).map((q) => (
          <article key={q.id} className="print-answer">
            <h3>{q.kind === 'follow_up' ? 'Follow-up: ' : ''}{q.text} <span>{q.answer!.overall_score.toFixed(1)} / 10</span></h3>
            <p className="print-text">{q.answer!.text}</p>
            {q.answer!.feedback.strengths.length > 0 && <p><strong>Went well:</strong> {q.answer!.feedback.strengths.join(' ')}</p>}
            {q.answer!.feedback.improvements.length > 0 && <p><strong>Work on:</strong> {q.answer!.feedback.improvements.join(' ')}</p>}
            {q.answer!.voice_metrics && <p><strong>Delivery:</strong> {q.answer!.voice_metrics.wpm} words per minute, {q.answer!.voice_metrics.filler_count} filler words, {q.answer!.voice_metrics.pauses.length} long pauses.</p>}
          </article>
        ))}
        <p className="print-foot">Interview Coach report, {new Date().toLocaleDateString()}</p>
      </section>
    </div>
  )
}
