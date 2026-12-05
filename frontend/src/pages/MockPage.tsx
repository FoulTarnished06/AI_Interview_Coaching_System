import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api, type InterviewSession } from '../api'
import Avatar from '../components/Avatar'
import Bars from '../components/Bars'
import { formatTime } from '../hooks'
import { createFaceTracker, type FaceTracker } from '../faceTracker'

type Phase = 'intro' | 'asking' | 'answering' | 'finishing' | 'done'

function pickVoice(): SpeechSynthesisVoice | undefined {
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.startsWith('en'))
  return voices.find((v) => /female|zira|samantha|aria|jenny|google uk english female/i.test(v.name)) ?? voices[0]
}

/** Reads text aloud and resolves when done. Falls back to a timer if speech is unavailable. */
function speak(text: string, onStart: () => void): Promise<void> {
  return new Promise((resolve) => {
    const fallbackMs = 2500 + text.split(' ').length * 420
    const timer = window.setTimeout(resolve, fallbackMs + 4000)
    if (typeof speechSynthesis === 'undefined') {
      onStart()
      clearTimeout(timer)
      setTimeout(resolve, fallbackMs)
      return
    }
    speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text)
    const voice = pickVoice()
    if (voice) u.voice = voice
    u.rate = 0.98
    u.onstart = onStart
    u.onend = u.onerror = () => {
      window.clearTimeout(timer)
      resolve()
    }
    speechSynthesis.speak(u)
  })
}

export default function MockPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const [session, setSession] = useState<InterviewSession | null>(null)
  const [phase, setPhase] = useState<Phase>('intro')
  const [index, setIndex] = useState(0)
  const [speaking, setSpeaking] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [error, setError] = useState('')
  const [failures, setFailures] = useState<string[]>([])
  const [facing, setFacing] = useState<boolean | null>(null)
  const [facingPct, setFacingPct] = useState<number | null>(null)
  const [trackerNote, setTrackerNote] = useState('')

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
    // Some browsers load the voice list late.
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.getVoices()
  }, [id])

  const stopEverything = useCallback(() => {
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel()
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    trackerRef.current?.close()
    trackerRef.current = null
    void ctxRef.current?.close()
    ctxRef.current = null
  }, [])
  useEffect(() => stopEverything, [stopEverything])

  // The video element only exists after the intro, so attach the camera once it renders.
  useEffect(() => {
    if (videoRef.current && streamRef.current && videoRef.current.srcObject !== streamRef.current) {
      videoRef.current.srcObject = streamRef.current
    }
  }, [phase])

  // Answer timer
  useEffect(() => {
    if (phase !== 'answering') return
    const began = Date.now()
    setSeconds(0)
    const t = window.setInterval(() => setSeconds(Math.floor((Date.now() - began) / 1000)), 250)
    return () => window.clearInterval(t)
  }, [phase, index])

  // Face tracking loop: counts how often you face the camera while answering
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

  async function ask(i: number) {
    if (!session) return
    setIndex(i)
    setPhase('asking')
    const lead = i === 0 ? "Hi, I'm Asha. Let's begin. " : i === session.questions.length - 1 ? 'Last question. ' : ''
    await speak(lead + session.questions[i].text, () => setSpeaking(true))
    setSpeaking(false)
    startRecording()
  }

  function startRecording() {
    const stream = streamRef.current
    if (!stream) return
    const audioOnly = new MediaStream(stream.getAudioTracks())
    const rec = new MediaRecorder(audioOnly)
    chunksRef.current = []
    rec.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data)
    rec.start(250)
    recorderRef.current = rec
    answeringRef.current = true
    setPhase('answering')
  }

  async function begin() {
    setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: { echoCancellation: true, noiseSuppression: true } })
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
      .catch(() => setTrackerNote('Face tracking could not load, so the camera check is off. Everything else works.'))
    void ask(0)
  }

  function finishAnswer() {
    const rec = recorderRef.current
    if (!rec || !session) return
    answeringRef.current = false
    const q = session.questions[index]
    const qIndex = index
    const done = new Promise<void>((resolve) => {
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' })
        api.submitVoice(session.id, q.id, blob)
          .catch((e: Error) => setFailures((f) => [...f, `Question ${qIndex + 1}: ${e.message}`]))
          .finally(resolve)
      }
    })
    rec.stop()
    uploadsRef.current.push(done)
    if (index < session.questions.length - 1) void ask(index + 1)
    else void finish()
  }

  async function finish() {
    if (!session) return
    setPhase('finishing')
    void speak('Thank you, that was the last question. Your report is on its way.', () => setSpeaking(true)).then(() => setSpeaking(false))
    await Promise.all(uploadsRef.current)
    const { facing: f, total } = countsRef.current
    try {
      await api.saveMockMetrics(session.id, {
        eye_contact_pct: total > 20 ? (100 * f) / total : null,
        duration_sec: Math.round((Date.now() - startedAtRef.current) / 1000),
      })
    } catch {
      /* the report still works without these numbers */
    }
    stopEverything()
    setPhase('done')
  }

  useEffect(() => {
    if (phase === 'done' && failures.length === 0 && session) navigate(`/session/${session.id}/report`)
  }, [phase, failures, session, navigate])

  if (!session) {
    return <div className="mock"><div className="wrap">{error ? <p className="error">{error}</p> : <p className="center-note">Loading…</p>}</div></div>
  }

  const q = session.questions[index]
  const ring = facingPct ?? 0

  return (
    <div className="mock">
      <div className="wrap">
        {phase === 'intro' ? (
          <div className="mock-intro">
            <div style={{ width: 150, height: 150, margin: '0 auto 24px' }}><Avatar large /></div>
            <h1>Your mock interview is ready</h1>
            <p className="muted">{session.questions.length} questions, {session.field}{session.company ? `, ${session.company} style` : ''}.</p>
            <ul>
              <li>Asha reads each question aloud. Answer as soon as she finishes.</li>
              <li>Press "I've finished my answer" to move on. There's no going back, like a real interview.</li>
              <li>Your camera checks whether you face the screen. Video is never recorded or uploaded.</li>
              <li>Feedback comes at the end, in one report.</li>
            </ul>
            <div><button className="btn primary" type="button" onClick={begin}>Turn on camera and start</button></div>
            {error && <p className="error" style={{ marginTop: 20 }}>{error}</p>}
          </div>
        ) : (
          <>
            <div className="mock-grid">
              <div className="tile">
                {(phase === 'asking' || phase === 'answering') && (
                  <span className="rec"><i />Question {index + 1} of {session.questions.length}</span>
                )}
                <Avatar large speaking={speaking} />
                <p className="caption">{phase === 'finishing' || phase === 'done' ? 'Thank you. Scoring your answers…' : q.text}</p>
                <span className="name">Asha, interviewer</span>
              </div>
              <div className="side">
                <div className="tile">
                  <video ref={videoRef} autoPlay muted playsInline />
                  {facing !== null && <div className={`face-box${facing ? '' : ' away'}`} aria-hidden="true" />}
                  <span className="name">You</span>
                </div>
                <div className="metric">
                  <svg className="ring" viewBox="0 0 64 64" aria-hidden="true">
                    <circle className="bg" cx="32" cy="32" r="28" />
                    <circle className="fg" cx="32" cy="32" r="28" style={{ strokeDashoffset: 176 - (176 * ring) / 100 }} />
                  </svg>
                  <div>
                    <strong>{facingPct === null ? '–' : `${Math.round(facingPct)}%`}</strong>
                    <span>{trackerNote || 'of your answers facing the camera'}</span>
                  </div>
                </div>
                <div className="metric" style={{ display: 'block' }}>
                  <strong>{phase === 'answering' ? formatTime(seconds) : phase === 'asking' ? 'Listen…' : 'Done'}</strong>
                  <span className="muted" style={{ fontSize: 14 }}>{phase === 'answering' ? 'Your answer is recording' : phase === 'asking' ? 'Asha is asking the question' : 'Interview complete'}</span>
                  <Bars analyser={analyserRef} idle={false} count={32} />
                </div>
              </div>
            </div>

            <div className="mock-controls">
              {phase === 'answering' && <button className="btn primary" type="button" onClick={finishAnswer}>I've finished my answer</button>}
              {phase === 'asking' && <button className="btn ghost" type="button" onClick={() => { speechSynthesis.cancel() }}>Skip reading</button>}
              {phase === 'finishing' && <p className="working" role="status"><span className="spinner" />Listening back to your answers and writing your report…</p>}
              {phase === 'done' && failures.length > 0 && (
                <div style={{ textAlign: 'center' }}>
                  {failures.map((f, i) => <p className="error" key={i} style={{ marginBottom: 8 }}>{f}</p>)}
                  <button className="btn primary" type="button" onClick={() => navigate(`/session/${session.id}/report`)}>See the report</button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
