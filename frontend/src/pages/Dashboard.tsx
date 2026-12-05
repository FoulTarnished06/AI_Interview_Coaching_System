import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, RUBRIC, type Rubric, type SessionSummary } from '../api'
import Avatar from '../components/Avatar'
import { LineChart } from '../components/Charts'
import Tally from '../components/Tally'
import { usePref } from '../hooks'
import type { Persona } from '../components/Avatar'

const ADVICE: Record<Rubric, string> = {
  relevance: 'Answer the exact question in your first sentence, then add detail.',
  correctness: 'Check facts and terms before you say them. Precise beats impressive.',
  structure: 'Use situation, task, action, result, and say the result early.',
  depth: 'Add one name, one number and what happened next to every story.',
  clarity: 'Shorter sentences and a silent pause instead of filler words.',
}

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning.' : h < 17 ? 'Good afternoon.' : 'Good evening.'
}

export default function Dashboard() {
  const [sessions, setSessions] = useState<SessionSummary[] | null>(null)
  const [skills, setSkills] = useState<Record<Rubric, number> | null>(null)
  const [error, setError] = useState('')
  const [persona] = usePref<Persona>('persona', 'asha')

  useEffect(() => {
    api.listSessions()
      .then(async (list) => {
        setSessions(list)
        // Average skills over the three most recent sessions with answers.
        const recent = list.filter((s) => s.answered > 0).slice(0, 3)
        const details = await Promise.all(recent.map((s) => api.getSession(s.id)))
        const answers = details.flatMap((d) => d.questions.flatMap((q) => (q.answer ? [q.answer] : [])))
        if (answers.length) {
          setSkills(Object.fromEntries(RUBRIC.map((k) => [k, answers.reduce((n, a) => n + (a.scores[k] ?? 0), 0) / answers.length])) as Record<Rubric, number>)
        }
      })
      .catch((e: Error) => setError(e.message))
  }, [])

  const weakest = skills ? [...RUBRIC].sort((a, b) => skills[a] - skills[b])[0] : null
  const scored = (sessions ?? []).filter((s) => s.average_score !== null).slice(0, 8).reverse()

  return (
    <div className="wrap page-body dashboard">
      <h1 className="greeting">{greeting()}</h1>
      <p className="lead">What do you want to practise today?</p>

      <div className="doors">
        <Link className="door" to="/app/new">
          <div className="door-art">
            <p className="door-note"><s>Um, basically</s> we compared both.</p>
            <p className="hand door-hand">Cut the fillers</p>
          </div>
          <div>
            <h2>Practice</h2>
            <p>One question at a time. Speak or type, get marked-up feedback straight away, and try again until it lands.</p>
          </div>
          <span className="btn primary">Start practice</span>
        </Link>
        <Link className="door dark" to="/app/new?mode=mock">
          <div className="door-art"><div className="door-face"><Avatar persona={persona} /></div></div>
          <div>
            <h2>Mock interview</h2>
            <p>A full interview on camera. The interviewer reads each question aloud and you get one report at the end.</p>
          </div>
          <span className="btn primary">Start mock interview</span>
        </Link>
      </div>

      {error && <p className="error">{error}</p>}

      {sessions && sessions.length > 0 && (
        <div className="dash-grid">
          {skills && weakest && (
            <section className="panel">
              <h3>Your focus</h3>
              <p className="focus-line">Lately your weakest skill is <strong>{weakest}</strong>.</p>
              <p className="hand focus-tip">{ADVICE[weakest]}</p>
              <Tally scores={skills} />
            </section>
          )}
          {scored.length > 1 && (
            <section className="panel">
              <h3>Your progress</h3>
              <p className="sub">Average score of your last {scored.length} sessions</p>
              <LineChart points={scored.map((s, i) => ({ label: `S${i + 1}`, value: s.average_score!, title: `${s.field}, ${new Date(s.created_at).toLocaleDateString()}` }))} />
            </section>
          )}
          <section className="panel recent">
            <div className="panel-head">
              <h3>Recent sessions</h3>
              <Link to="/app/progress">See all</Link>
            </div>
            <ul className="rows">
              {sessions.slice(0, 5).map((s) => (
                <li key={s.id}>
                  <Link to={s.answered ? `/app/session/${s.id}/report` : s.mode === 'mock' ? `/app/mock/${s.id}` : `/app/session/${s.id}`}>
                    <span>
                      <strong>{s.field}{s.company ? ` at ${s.company}` : ''}</strong>
                      <span className="muted small">{s.mode === 'mock' ? 'Mock interview' : 'Practice'}, {s.answered} of {s.total} answered, {new Date(s.created_at).toLocaleDateString()}</span>
                    </span>
                    {s.average_score !== null ? <span className="hand row-score">{s.average_score.toFixed(1)}</span> : <span className="muted small">Not started</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  )
}
