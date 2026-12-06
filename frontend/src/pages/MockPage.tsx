import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, type InterviewSession } from '../api'
import { PERSONAS, type Persona } from '../components/Avatar'
import Bars from '../components/Bars'
import Interviewer, { useInterviewerView, VIEW_LABELS, type InterviewerView } from '../components/Interviewer'
import { createFaceTracker, type FaceTracker } from '../faceTracker'
import { formatTime, usePref } from '../hooks'
import { prefetchLines, useInterviewerVoice } from '../voice'

type Phase = 'intro' | 'asking' | 'answering' | 'thinking' | 'finishing' | 'done'

const MAX_FOLLOW_UPS = 3

function lineFor(session: InterviewSession, i: number, persona: Persona) {
  const question = session.questions[i]
  const q = question.text
  if (i === 0) return `Hi, I'm ${PERSONAS[persona].name}. Thanks for joining today. Let's begin. ${q}`
  if (question.kind === 'follow_up') return q
  const laterMain = session.questions.slice(i + 1).some((x) => x.kind !== 'follow_up')
  if (!laterMain) return `Last question. ${q}`
  return q
}
const CLOSING = "Thank you, that's the end of the interview. Your report will be ready in a moment."

export default function MockPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const [session, setSession] = useState<InterviewSession | null>(null)
  const [persona, setPersona] = usePref<Persona>('persona', 'asha')
  const [view, setView] = useInterviewerView()
  const [followUps, setFollowUps] = usePref<'on' | 'off'>('follow-ups', 'on')
  const followCount = useRef(0)
  const [captions, setCaptions] = usePref<'on' | 'off'>('captions', 'on')
  const voice = useInterviewerVoice(persona)
  const [phase, setPhase] = useState<Phase>('intro')
  const [index, setIndex] = useState(0)
  const [seconds, setSeconds] = useState(0)
  const [error, setError] = useState('')
  const [failures, setFailures] = useState<string[]>([])
  const [facing, setFacing] = useState<boolean | null>(null)
  const [facingPct, setFacingPct] = useState<number | null>(null)
  const [trackerNote, setTrackerNote] = useState('')
  const [ready, setReady] = useState(false)

  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const analyserRef = useRef<AnalyserNode | null>(null)
  const ctxRef = useRef<AudioContext | null>(null)
  const uploadsRef = useRef<Promise<void>[]>([])
  const trackerRef = useRef<FaceTracker | null>(null)
  const countsRef = useRef({ facing: 0, total: 0 })
  const startedAtRef = useRef(0)
  const answeringRef = useRef(false)

  useEffect(() => {
    api.getSession(id).then(setSession).catch((e: Error) => setError(e.message))
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.getVoices()
  }, [id])

  // Prepare the interviewer's lines while the candidate reads the lobby.
  useEffect(() => {
    if (!session) return
    let alive = true
    setReady(false)
    const lines = [...session.questions.map((_, i) => lineFor(session, i, persona)), CLOSING]
    void prefetchLines(lines.slice(0, 1), persona)
      .then(() => { if (alive) setReady(true) })
      .then(() => prefetchLines(lines, persona))
    return () => { alive = false }
  }, [session, persona])

  function stopEverything() {
    voice.stop()
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop()
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    trackerRef.current?.close()
    trackerRef.current = null
    void ctxRef.current?.close()
    ctxRef.current = null
  }
  const stopRef = useRef(stopEverything)
  useEffect(() => { stopRef.current = stopEverything })
  useEffect(() => () => stopRef.current(), [])

  useEffect(() => {
    if (videoRef.current && streamRef.current && videoRef.current.srcObject !== streamRef.current) {
      videoRef.current.srcObject = streamRef.current
    }
  }, [phase])

  useEffect(() => {
    if (phase !== 'answering') return
    const began = Date.now()
    const t = window.setInterval(() => setSeconds(Math.floor((Date.now() - began) / 1000)), 250)
    return () => window.clearInterval(t)
  }, [phase, index])

  // Counts how often you face the camera while answering. Runs only on this computer.
  useEffect(() => {
    if (phase === 'intro' || phase === 'done') return
    let frame = 0
    let last = 0
    const loop = (now: number) => {
      const tracker = trackerRef.current
      const video = videoRef.current
      if (tracker && video && video.readyState >= 2 && now - last > 120) {
        last = now
        const result = tracker.check(video, now)
        setFacing(result)
        if (answeringRef.current && result !== null) {
          countsRef.current.total++
          if (result) countsRef.current.facing++
          setFacingPct((100 * countsRef.current.facing) / countsRef.current.total)
        }
      }
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [phase])

  async function ask(i: number, current: InterviewSession | null = session) {
    if (!current) return
    setIndex(i)
    setPhase('asking')
    await voice.speak(lineFor(current, i, persona))
    startRecording()
  }

  function startRecording() {
    const stream = streamRef.current
    if (!stream) return
    const rec = new MediaRecorder(new MediaStream(stream.getAudioTracks()))
    chunksRef.current = []
    rec.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data)
    rec.start(250)
    recorderRef.current = rec
    answeringRef.current = true
    setSeconds(0)
    setPhase('answering')
  }

  async function begin() {
    setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480 },
        audio: { echoCancellation: true, noiseSuppression: true },
      })
      streamRef.current = stream
      const ctx = new AudioContext()
      ctxRef.current = ctx
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 256
      ctx.createMediaStreamSource(stream).connect(analyser)
      analyserRef.current = analyser
    } catch {
      setError('The interview needs your camera and microphone. Allow both in the browser, then try again.')
      return
    }
    startedAtRef.current = Date.now()
    createFaceTracker()
      .then((t) => { trackerRef.current = t })
      .catch(() => setTrackerNote('Face check unavailable'))
    void ask(0)
  }

  async function finishAnswer() {
    const rec = recorderRef.current
    if (!rec || !session) return
    answeringRef.current = false
    const q = session.questions[index]
    const qIndex = index
    let scored: (ok: boolean) => void = () => undefined
    const scoredPromise = new Promise<boolean>((r) => { scored = r })
    uploadsRef.current.push(new Promise<void>((resolve) => {
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' })
        api.submitVoice(session.id, q.id, blob)
          .then(() => scored(true))
          .catch((e: Error) => { setFailures((f) => [...f, `Question ${qIndex + 1}: ${e.message}`]); scored(false) })
          .finally(resolve)
      }
    }))
    rec.stop()

    // A follow-up needs your answer first, so wait for it, like an interviewer thinking.
    const wantFollowUp = followUps === 'on' && q.kind === 'main' && followCount.current < MAX_FOLLOW_UPS
    if (wantFollowUp) {
      setPhase('thinking')
      const ok = await scoredPromise
      if (ok) {
        try {
          const updated = await api.addFollowUp(session.id, q.id)
          if (updated.questions.length > session.questions.length) {
            followCount.current += 1
            setSession(updated)
            void ask(index + 1, updated)
            return
          }
        } catch {
          /* no follow-up this time; carry on with the next question */
        }
      }
    }
    if (index < session.questions.length - 1) void ask(index + 1)
    else void finish()
  }

  async function finish() {
    if (!session) return
    setPhase('finishing')
    void voice.speak(CLOSING)
    await Promise.all(uploadsRef.current)
    const { facing: f, total } = countsRef.current
    await api.saveMockMetrics(session.id, {
      eye_contact_pct: total > 20 ? (100 * f) / total : null,
      duration_sec: Math.round((Date.now() - startedAtRef.current) / 1000),
    }).catch(() => undefined)
    stopEverything()
    setPhase('done')
  }

  function leave() {
    if (phase !== 'intro' && phase !== 'done' && !confirm('Leave the interview? Answers you already finished are kept.')) return
    stopEverything()
    navigate(session && session.questions.some((q) => q.answer) ? `/app/session/${session.id}/report` : '/app')
  }

  useEffect(() => {
    if (phase === 'done' && failures.length === 0 && session) navigate(`/app/session/${session.id}/report`)
  }, [phase, failures, session, navigate])

  if (!session) {
    return <div className="call"><div className="wrap">{error ? <p className="error">{error}</p> : <p className="center-note">Loading…</p>}</div></div>
  }

  const q = session.questions[index]
  const mainTotal = session.questions.filter((x) => x.kind !== 'follow_up').length
  const mainNumber = session.questions.slice(0, index + 1).filter((x) => x.kind !== 'follow_up').length
  const name = PERSONAS[persona].name
  const inCall = phase !== 'intro'

  return (
    <div className="call">
      <header className="call-bar">
        <Link to="/app" className="call-title" onClick={(e) => { e.preventDefault(); leave() }}>
          <strong>{session.field}</strong>
          <span>{session.company ? `${session.company} style` : 'Mock interview'}</span>
        </Link>
        {inCall && phase !== 'finishing' && phase !== 'done' && (
          <span className="call-progress" aria-live="polite">
            {q.kind === 'follow_up' ? 'Follow-up' : `Question ${mainNumber} of ${mainTotal}`}
          </span>
        )}
        <button className="btn small leave" type="button" onClick={leave}>{inCall ? 'Leave interview' : 'Back'}</button>
      </header>

      {!inCall ? (
        <div className="lobby wrap">
          <div className="tile lobby-preview">
            <Interviewer persona={persona} view={view} level={voice.level} />
            <span className="name">{name}</span>
          </div>
          <div className="lobby-setup">
            <h1>Your mock interview is ready</h1>
            <p className="muted">{mainTotal} questions. {name} reads each one aloud. Answer when the question ends, then press "I've finished my answer". You get one report at the end.</p>

            <fieldset className="choice">
              <legend>Interviewer</legend>
              <div className="choice-row">
                {(['asha', 'arjun'] as const).map((p) => (
                  <button key={p} type="button" className="choice-card" aria-pressed={persona === p} onClick={() => setPersona(p)}>
                    <span className="choice-face"><Interviewer persona={p} view={view} size="small" /></span>
                    <span><strong>{PERSONAS[p].name}</strong><span>{PERSONAS[p].role}</span></span>
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="choice">
              <legend>Picture</legend>
              <div className="segmented" role="group" aria-label="Interviewer picture">
                {(Object.keys(VIEW_LABELS) as InterviewerView[]).map((v) => (
                  <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}>{VIEW_LABELS[v].label}</button>
                ))}
              </div>
              {view === 'photo' && <p className="muted small">No photo yet? Generate or upload one in <Link to="/app/settings">Settings</Link>.</p>}
            </fieldset>

            <fieldset className="choice">
              <legend>Follow-up questions</legend>
              <div className="segmented" role="group" aria-label="Follow-up questions">
                <button type="button" aria-pressed={followUps === 'on'} onClick={() => setFollowUps('on')}>On</button>
                <button type="button" aria-pressed={followUps === 'off'} onClick={() => setFollowUps('off')}>Off</button>
              </div>
              <p className="muted small">{followUps === 'on' ? `${name} may dig deeper into up to ${MAX_FOLLOW_UPS} of your answers, like a real interviewer.` : 'Only the planned questions.'}</p>
            </fieldset>

            <div className="lobby-actions">
              <button className="btn primary" type="button" onClick={begin}>Turn on my camera and start</button>
              <button className="btn ghost" type="button" onClick={() => (voice.speaking ? voice.stop() : void voice.speak(`Hi, I'm ${name}. Can you hear me clearly?`))}>
                {voice.speaking ? 'Stop' : `Test ${PERSONAS[persona].pronoun} voice`}
              </button>
            </div>
            <p className="muted small">{ready ? 'Interviewer voice ready.' : 'Preparing the interviewer voice…'} Your video stays on this computer and is never recorded.</p>
            {error && <p className="error">{error}</p>}
          </div>
        </div>
      ) : (
        <>
          <div className="call-stage wrap">
            <div className={`tile main${voice.speaking ? ' talking' : ''}`}>
              <Interviewer persona={persona} view={view} level={voice.level} />
              {captions === 'on' && (
                <p className="caption" aria-live="polite">
                  {phase === 'finishing' || phase === 'done' ? 'Thank you. Scoring your answers…' : phase === 'thinking' ? `${name} is thinking about your answer…` : q.text}
                </p>
              )}
              <span className="name">{name}</span>
            </div>
            <div className="side">
              <div className="tile self">
                <video ref={videoRef} autoPlay muted playsInline />
                {facing !== null && <div className={`face-box${facing ? '' : ' away'}`} aria-hidden="true" />}
                <span className="name">You</span>
                {phase === 'answering' && <span className="rec"><i />Recording {formatTime(seconds)}</span>}
              </div>
              <div className="metric">
                <svg className="ring" viewBox="0 0 64 64" aria-hidden="true">
                  <circle className="bg" cx="32" cy="32" r="28" />
                  <circle className="fg" cx="32" cy="32" r="28" style={{ strokeDashoffset: 176 - (176 * (facingPct ?? 0)) / 100 }} />
                </svg>
                <div>
                  <strong>{facingPct === null ? '–' : `${Math.round(facingPct)}%`}</strong>
                  <span>{trackerNote || 'of the time facing the camera'}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="call-controls">
            <div className="mic-level" title="Your microphone">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
              <Bars analyser={analyserRef} idle={false} count={14} />
            </div>
            <button className="btn ghost" type="button" aria-pressed={captions === 'on'} onClick={() => setCaptions(captions === 'on' ? 'off' : 'on')}>
              {captions === 'on' ? 'Hide captions' : 'Show captions'}
            </button>
            {phase === 'asking' && <button className="btn ghost" type="button" onClick={() => voice.stop()}>Skip reading</button>}
            {phase === 'answering' && <button className="btn primary" type="button" onClick={finishAnswer}>I've finished my answer</button>}
            {phase === 'thinking' && <p className="working" role="status"><span className="spinner" />{name} is listening back to your answer…</p>}
            {phase === 'finishing' && <p className="working" role="status"><span className="spinner" />Listening back to your answers…</p>}
          </div>
          {phase === 'done' && failures.length > 0 && (
            <div className="wrap call-failures">
              {failures.map((f, i) => <p className="error" key={i}>{f}</p>)}
              <button className="btn primary" type="button" onClick={() => navigate(`/app/session/${session.id}/report`)}>See the report</button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
