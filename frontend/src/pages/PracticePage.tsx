import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, type InterviewSession, type Question } from '../api'
import Bars from '../components/Bars'
import FeedbackView from '../components/FeedbackView'
import { formatTime, useRecorder } from '../hooks'

type InputMode = 'speak' | 'type'

export default function PracticePage() {
  const { id = '' } = useParams()
  const [session, setSession] = useState<InterviewSession | null>(null)
  const [index, setIndex] = useState(0)
  const [retrying, setRetrying] = useState(false)
  const [input, setInput] = useState<InputMode>('speak')
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const rec = useRecorder()

  useEffect(() => {
    api.getSession(id)
      .then((s) => {
        setSession(s)
        const open = s.questions.findIndex((q) => !q.answer)
        setIndex(open === -1 ? 0 : open)
      })
      .catch((e: Error) => setError(e.message))
  }, [id])

  if (!session) {
    return <div className="wrap page-body">{error ? <p className="error">{error}</p> : <p className="center-note">Loading…</p>}</div>
  }

  const questions = session.questions
  const q = questions[index]
  const answered = questions.filter((x) => x.answer).length
  const showFeedback = q.answer && !retrying

  function replace(updated: Question) {
    setSession((s) => s && { ...s, questions: s.questions.map((x) => (x.id === updated.id ? updated : x)) })
    setRetrying(false)
    setDraft('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function goTo(i: number) {
    if (rec.state === 'recording') void rec.stop()
    setIndex(i)
    setRetrying(false)
    setDraft('')
    setError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function submitText() {
    if (!draft.trim()) {
      setError('Write your answer first, even a rough one.')
      return
    }
    setError('')
    setBusy('The coach is reading your answer…')
    try {
      replace(await api.submitAnswer(session!.id, q.id, draft))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy('')
    }
  }

  async function stopAndSubmit() {
    const blob = await rec.stop()
    if (!blob || blob.size < 2000) {
      setError('That recording was too short. Speak for at least a few seconds.')
      return
    }
    setError('')
    setBusy('Listening back to your answer…')
    try {
      replace(await api.submitVoice(session!.id, q.id, blob))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="wrap page-body">
      <div className="qhead">
        <span className="muted">
          Question {index + 1} of {questions.length}, {session.field}{session.company ? ` at ${session.company}` : ''}
        </span>
        <div className="steps-bar" role="group" aria-label="Questions">
          {questions.map((x, i) => (
            <button key={x.id} type="button" onClick={() => goTo(i)} aria-label={`Question ${i + 1}${x.answer ? ', answered' : ''}`}
              aria-current={i === index ? 'step' : undefined} className={i === index ? 'now' : x.answer ? 'done' : ''} />
          ))}
        </div>
      </div>
      <span className="tag">{q.category}</span>
      <h1 className="question" style={{ marginTop: 12 }}>{q.text}</h1>

      {showFeedback ? (
        <>
          <FeedbackView answer={q.answer!} />
          <div className="row" style={{ marginTop: 28 }}>
            {index < questions.length - 1 && <button className="btn primary" type="button" onClick={() => goTo(index + 1)}>Next question</button>}
            <button className="btn ghost" type="button" onClick={() => setRetrying(true)}>Try again</button>
            {(answered === questions.length || index === questions.length - 1) && (
              <Link className={`btn ${index === questions.length - 1 ? 'primary' : 'ghost'}`} to={`/session/${session.id}/report`}>See report</Link>
            )}
          </div>
        </>
      ) : (
        <div className="answer-box">
          <div className="input-switch" role="group" aria-label="How do you want to answer?">
            <button type="button" aria-pressed={input === 'speak'} onClick={() => setInput('speak')} disabled={!!busy || rec.state === 'recording'}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
              Speak
            </button>
            <button type="button" aria-pressed={input === 'type'} onClick={() => setInput('type')} disabled={!!busy || rec.state === 'recording'}>Type</button>
          </div>

          {input === 'speak' ? (
            <div className="recorder">
              <div className="row" style={{ marginTop: 0 }}>
                <span className="time">{formatTime(rec.seconds)}</span>
                <span className="muted spacer">{rec.state === 'recording' ? <><span className="dot live" />Recording</> : 'Answer out loud, like in the room'}</span>
              </div>
              <Bars analyser={rec.analyserRef} idle={false} count={56} />
              {rec.state === 'recording' ? (
                <button className="btn primary" type="button" onClick={stopAndSubmit}>Stop and get feedback</button>
              ) : (
                <button className="btn record" type="button" onClick={() => void rec.start()} disabled={!!busy}>Start recording</button>
              )}
              {rec.error && <p className="error" style={{ marginTop: 14 }}>{rec.error}</p>}
            </div>
          ) : (
            <>
              <label className="sr-only" htmlFor="answer">Your answer</label>
              <textarea id="answer" className="ruled" value={draft} maxLength={8000} disabled={!!busy}
                placeholder="Write it the way you'd say it out loud. A real example works best."
                onChange={(e) => { setDraft(e.target.value); setError('') }} />
              <div className="row">
                <button className="btn primary" type="button" onClick={submitText} disabled={!!busy}>Get feedback</button>
                <span className="muted spacer">{draft.trim().split(/\s+/).filter(Boolean).length} words</span>
              </div>
            </>
          )}

          {busy && <p className="working" role="status"><span className="spinner" />{busy}</p>}
          {error && <p className="error" style={{ marginTop: 16 }}>{error}</p>}
          {retrying && <button className="btn ghost small" type="button" style={{ marginTop: 16 }} onClick={() => setRetrying(false)}>Back to feedback</button>}
        </div>
      )}
    </div>
  )
}
