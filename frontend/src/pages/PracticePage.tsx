import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, type InterviewSession, type Question } from '../api'
import { PERSONAS, type Persona } from '../components/Avatar'
import Bars from '../components/Bars'
import FeedbackView from '../components/FeedbackView'
import { formatTime, usePref, useRecorder } from '../hooks'
import { useInterviewerVoice } from '../voice'

type InputMode = 'speak' | 'type'

const TIPS: Record<string, string[]> = {
  behavioural: [
    'Use STAR: the situation, your task, what you did, and the result.',
    'Say "I", not "we", for the parts you did.',
    'End with a number or a lesson.',
  ],
  technical: [
    'Start with a one-line answer, then explain.',
    'Name the trade-offs you considered.',
    'Use a real example from a project if you can.',
  ],
  hr: [
    'Keep it to about a minute.',
    'Link your answer to this role and company.',
    'Be specific, not generic.',
  ],
}

export default function PracticePage() {
  const { id = '' } = useParams()
  const [session, setSession] = useState<InterviewSession | null>(null)
  const [index, setIndex] = useState(0)
  const [retrying, setRetrying] = useState(false)
  const [input, setInput] = usePref<InputMode>('input', 'speak')
  const [persona] = usePref<Persona>('persona', 'asha')
  const voice = useInterviewerVoice(persona)
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState('')
  const [stages, setStages] = useState<{ label: string; state: 'done' | 'now' | 'next' }[]>([])
  const [followBusy, setFollowBusy] = useState(false)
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
  const isLast = index === questions.length - 1
  const tips = TIPS[q.category] ?? TIPS.technical

  function replace(updated: Question) {
    setSession((s) => s && { ...s, questions: s.questions.map((x) => (x.id === updated.id ? updated : x)) })
    setRetrying(false)
    setDraft('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function goTo(i: number) {
    if (rec.state === 'recording') void rec.stop()
    voice.stop()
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
    // Two real steps, shown as they happen: speech to text on this laptop, then the coach's review.
    const labels = ['Turning your speech into text', 'Measuring pace, pauses and filler words', 'The coach is reading what you said']
    setBusy('Listening back to your answer…')
    setStages([{ label: labels[0], state: 'now' }, { label: labels[1], state: 'now' }, { label: labels[2], state: 'next' }])
    try {
      const analysis = await api.analyseSpeech(blob)
      setStages([{ label: labels[0], state: 'done' }, { label: labels[1], state: 'done' }, { label: labels[2], state: 'now' }])
      setBusy(`Heard ${analysis.metrics.word_count} words. The coach is reading them…`)
      replace(await api.submitAnswer(session!.id, q.id, analysis.transcript, analysis))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy('')
      setStages([])
    }
  }

  async function askFollowUp() {
    setFollowBusy(true)
    setError('')
    try {
      const updated = await api.addFollowUp(session!.id, q.id)
      setSession(updated)
      const i = updated.questions.findIndex((x) => x.parent_id === q.id)
      if (i !== -1) goTo(i)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setFollowBusy(false)
    }
  }

  return (
    <div className="wrap page-body">
      <div className="practice-grid">
        <div className="practice-main">
          <p className="muted">
            {q.kind === 'follow_up' ? 'Follow-up question' : `Question ${questions.slice(0, index + 1).filter((x) => x.kind !== 'follow_up').length} of ${questions.filter((x) => x.kind !== 'follow_up').length}`}, {session.field}{session.company ? `, ${session.company} style` : ''}
          </p>
          <h1 className="question">{q.text}</h1>
          <div className="question-tools">
            <span className="tag">{q.category}</span>
            <button className="link-btn" type="button" onClick={() => (voice.speaking ? voice.stop() : void voice.speak(q.text))}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4V5z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /></svg>
              {voice.speaking ? 'Stop' : `Hear ${PERSONAS[persona].name} ask it`}
            </button>
          </div>

          {showFeedback ? (
            <>
              <FeedbackView answer={q.answer!} />
              <div className="row actions-row">
                {!isLast && <button className="btn primary" type="button" onClick={() => goTo(index + 1)}>Next question</button>}
                {isLast && <Link className="btn primary" to={`/app/session/${session.id}/report`}>See report</Link>}
                <button className="btn ghost" type="button" onClick={() => setRetrying(true)}>Try again</button>
                {q.kind === 'main' && !questions.some((x) => x.parent_id === q.id) && (
                  <button className="btn ghost" type="button" onClick={askFollowUp} disabled={followBusy}>
                    {followBusy ? 'Writing a follow-up…' : 'Ask me a follow-up'}
                  </button>
                )}
                {error && <p className="error" style={{ flexBasis: '100%' }}>{error}</p>}
              </div>
            </>
          ) : (
            <div className="answer-box">
              <div className="segmented" role="group" aria-label="How do you want to answer?">
                <button type="button" aria-pressed={input === 'speak'} onClick={() => setInput('speak')} disabled={!!busy || rec.state === 'recording'}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
                  Speak
                </button>
                <button type="button" aria-pressed={input === 'type'} onClick={() => setInput('type')} disabled={!!busy || rec.state === 'recording'}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2" /><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10" /></svg>
                  Type
                </button>
              </div>

              {input === 'speak' ? (
                <div className={`recorder${rec.state === 'recording' ? ' live' : ''}`}>
                  <div className="recorder-top">
                    <span className="time">{formatTime(rec.seconds)}</span>
                    <span className="muted">{rec.state === 'recording' ? <><span className="dot live" />Recording</> : 'Answer out loud, like in the room'}</span>
                  </div>
                  <Bars analyser={rec.analyserRef} idle={false} count={56} />
                  {rec.state === 'recording' ? (
                    <button className="btn primary" type="button" onClick={stopAndSubmit}>Stop and get feedback</button>
                  ) : (
                    <button className="btn record" type="button" onClick={() => void rec.start()} disabled={!!busy}>
                      <span className="rec-dot" aria-hidden="true" />Start recording
                    </button>
                  )}
                  {rec.error && <p className="error">{rec.error}</p>}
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

              {busy && (
                <div className="stages" role="status" aria-live="polite">
                  <p className="working" style={{ marginTop: 0 }}><span className="spinner" />{busy}</p>
                  {stages.length > 0 && (
                    <ol>
                      {stages.map((st) => <li key={st.label} className={st.state}>{st.label}</li>)}
                    </ol>
                  )}
                </div>
              )}
              {error && <p className="error">{error}</p>}
              {retrying && <button className="btn ghost small" type="button" onClick={() => setRetrying(false)}>Back to feedback</button>}
            </div>
          )}
        </div>

        <aside className="practice-side" aria-label="Session">
          <section className="side-block">
            <h2>Questions</h2>
            <p className="muted small">{answered} of {questions.length} answered</p>
            <ol className="q-nav">
              {questions.map((x, i) => (
                <li key={x.id}>
                  <button type="button" onClick={() => goTo(i)} aria-current={i === index ? 'step' : undefined}
                    className={`${i === index ? 'now' : ''}${x.answer ? ' done' : ''}${x.kind === 'follow_up' ? ' follow' : ''}`}>
                    <span className="q-num">{x.answer ? (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-label="answered"><path d="M5 12l5 5L19 7" /></svg>
                    ) : x.kind === 'follow_up' ? '↳' : questions.slice(0, i + 1).filter((y) => y.kind !== 'follow_up').length}</span>
                    <span className="q-label">{x.text}</span>
                    {x.answer && <span className="hand q-score">{x.answer.overall_score.toFixed(1)}</span>}
                  </button>
                </li>
              ))}
            </ol>
            {answered > 0 && <Link className="btn ghost small full" to={`/app/session/${session.id}/report`}>See report so far</Link>}
          </section>

          {showFeedback && q.ideal_points.length > 0 ? (
            <section className="side-block">
              <h2>A strong answer covers</h2>
              <ul className="checklist">{q.ideal_points.map((p, i) => <li key={i}>{p}</li>)}</ul>
            </section>
          ) : (
            <section className="side-block">
              <h2>How to answer this</h2>
              <ul className="checklist">{tips.map((t, i) => <li key={i}>{t}</li>)}</ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  )
}
