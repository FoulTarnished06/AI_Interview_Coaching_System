import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, type SessionSummary } from '../api'
import { LineChart } from '../components/Charts'

export default function HistoryPage() {
  const [sessions, setSessions] = useState<SessionSummary[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.listSessions().then(setSessions).catch((e: Error) => setError(e.message))
  }, [])

  async function remove(s: SessionSummary) {
    if (!confirm(`Delete the ${s.field} interview and all its answers? This can't be undone.`)) return
    try {
      await api.deleteSession(s.id)
      setSessions((list) => list?.filter((x) => x.id !== s.id) ?? null)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  if (error) return <div className="wrap page-body"><p className="error">{error}</p></div>
  if (!sessions) return <div className="wrap page-body"><p className="center-note">Loading…</p></div>

  if (!sessions.length) {
    return (
      <div className="wrap page-body empty">
        <h2>Start your first interview</h2>
        <p>Your sessions and progress show up here.</p>
        <Link className="btn primary" to="/app/new">Start practising</Link>
      </div>
    )
  }

  const scored = sessions.filter((s) => s.average_score !== null).slice(0, 10).reverse()

  return (
    <div className="wrap page-body">
      <div className="report-head">
        <div>
          <h1>Your progress</h1>
          <p className="muted">{sessions.length} interview{sessions.length === 1 ? '' : 's'} so far</p>
        </div>
        <Link className="btn primary" to="/app/new">New interview</Link>
      </div>

      {scored.length > 0 && (
        <section className="panel" style={{ marginBottom: 24 }}>
          <h3>Average score by session</h3>
          <p className="sub">Out of 10, your last {scored.length} scored session{scored.length === 1 ? '' : 's'}</p>
          <LineChart points={scored.map((s, i) => ({
            label: `S${i + 1}`,
            value: s.average_score!,
            title: `${s.field}, ${new Date(s.created_at).toLocaleDateString()}`,
          }))} />
        </section>
      )}

      <div className="history">
        {sessions.map((s) => (
          <div className="history-item" key={s.id}>
            <div>
              <strong>{s.field}{s.company ? ` at ${s.company}` : ''}</strong>
              <p className="muted">
                {s.mode === 'mock' ? 'Mock interview' : 'Practice'}, {s.round_type.toLowerCase()} round, {s.answered} of {s.total} answered, {new Date(s.created_at).toLocaleDateString()}
              </p>
            </div>
            <div className="actions">
              {s.average_score !== null && <span className="hand" style={{ fontSize: 28, fontWeight: 700, color: 'var(--accent)' }}>{s.average_score.toFixed(1)}</span>}
              <Link className="btn ghost small" to={s.answered ? `/app/session/${s.id}/report` : s.mode === 'mock' ? `/app/mock/${s.id}` : `/app/session/${s.id}`}>
                {s.answered ? 'Open report' : 'Continue'}
              </Link>
              <button className="btn ghost small danger" type="button" onClick={() => remove(s)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
