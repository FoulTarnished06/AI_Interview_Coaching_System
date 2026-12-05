import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, type SessionSummary } from '../api'
import { ScoreBadge } from '../components/ScoreBars'

export default function HistoryPage() {
  const [sessions, setSessions] = useState<SessionSummary[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.listSessions().then(setSessions).catch((e: Error) => setError(e.message))
  }, [])

  async function remove(id: string) {
    if (!confirm('Delete this interview and its answers?')) return
    try {
      await api.deleteSession(id)
      setSessions((list) => list?.filter((s) => s.id !== id) ?? null)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  if (error) return <p className="error">{error}</p>
  if (!sessions) return <p className="muted">Loading…</p>

  return (
    <div>
      <h1>Your interviews</h1>
      {sessions.length === 0 ? (
        <div className="card">
          <p>No interviews yet.</p>
          <Link className="button primary" to="/">
            Start one
          </Link>
        </div>
      ) : (
        <div className="history">
          {sessions.map((s) => (
            <div className="card history-item" key={s.id}>
              <div>
                <strong>{s.field}</strong>
                <p className="muted">
                  {s.company || 'General'} · {s.round_type} · {s.difficulty} ·{' '}
                  {new Date(s.created_at).toLocaleDateString()}
                </p>
              </div>
              <div className="history-actions">
                <span className="muted">
                  {s.answered}/{s.total}
                </span>
                {s.average_score !== null && <ScoreBadge score={s.average_score} />}
                <Link className="button ghost" to={s.answered ? `/session/${s.id}/report` : `/session/${s.id}`}>
                  Open
                </Link>
                <button className="ghost danger" onClick={() => remove(s.id)}>
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
