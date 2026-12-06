import { useEffect, useRef, useState } from 'react'
import { reducedMotion } from '../hooks'
import { useInterviewerVoice } from '../voice'
import Interviewer, { useInterviewerView } from './Interviewer'
import Bars from './Bars'
import { Label } from './Frame'

const SCRIPT: { who: 'coach' | 'you'; text: string }[] = [
  { who: 'coach', text: "Thanks for joining. You're interviewing for Software Engineering at Google, so let's start: walk me through a project you're proud of." },
  { who: 'you', text: 'Sure. I built a college attendance app with React and FastAPI that around 300 students use every day.' },
  { who: 'coach', text: 'Nice. Why FastAPI instead of Django, and what trade-offs did you consider?' },
  { who: 'you', text: "We needed fast async endpoints and a small codebase, so we gave up Django's admin panel and kept things simple." },
]
const QUESTIONS = ['A project you are proud of', 'Framework trade-offs', 'Handling a production bug', 'Working with designers']

/** Which lines are fully typed, and how much of the current line is shown. */
function useScript() {
  const [line, setLine] = useState(0)
  const [chars, setChars] = useState(0)
  useEffect(() => {
    if (reducedMotion()) {
      setLine(SCRIPT.length - 1)
      setChars(SCRIPT[SCRIPT.length - 1].text.length)
      return
    }
    let alive = true
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
    ;(async () => {
      while (alive) {
        for (let l = 0; l < SCRIPT.length && alive; l++) {
          setLine(l)
          const text = SCRIPT[l].text
          for (let c = 0; c <= text.length && alive; c += 2) { setChars(c); await wait(24) }
          setChars(text.length)
          await wait(l % 2 ? 1400 : 900)
        }
        await wait(2600)
      }
    })()
    return () => { alive = false }
  }, [])
  return { line, chars }
}

export default function ProductWindow() {
  const { line, chars } = useScript()
  const voice = useInterviewerVoice('asha')
  const [view] = useInterviewerView()
  const [seconds, setSeconds] = useState(754)
  const transcript = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => window.clearInterval(t)
  }, [])
  useEffect(() => {
    const el = transcript.current
    if (el) el.scrollTop = el.scrollHeight
  }, [line, chars])

  const asked = line >= 2 ? 1 : 0
  const now = line >= 2 ? 1 : 0
  const status = (i: number) => (i < asked ? 'Asked' : i === now ? 'Now' : 'Next')
  const coachSpeaking = SCRIPT[line].who === 'coach' && chars < SCRIPT[line].text.length

  return (
    <section className="pw" aria-label="Example of an interview session">
      <div className="pw-bar">
        <span className="pw-dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="pw-url">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
          interview coach / session
        </span>
        <span className="pw-tag">Sample</span>
      </div>
      <div className="pw-body">
        <div className="pw-main">
          <div className="pw-head">
            <div className="pw-face"><Interviewer persona="asha" view={view} level={voice.level} size="small" /></div>
            <div>
              <strong>Asha</strong>
              <Label live>Live, Software Engineering</Label>
            </div>
            <span className="pw-time">{String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}</span>
            <button className="pw-play" type="button" aria-label={voice.speaking ? 'Stop' : 'Hear Asha'}
              onClick={() => (voice.speaking ? voice.stop() : void voice.speak(SCRIPT[0].text))}>
              {voice.speaking
                ? <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
                : <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" /></svg>}
              {voice.speaking ? 'Stop' : 'Hear her'}
            </button>
          </div>

          <div className="pw-panel">
            <div className="pw-panel-head"><Label>Voice call</Label><Label>Adaptive follow-ups</Label></div>
            <div className={`pw-wave${coachSpeaking || voice.speaking ? ' on' : ''}`}><Bars count={44} /></div>
          </div>

          <div className="pw-panel">
            <div className="pw-panel-head"><Label>Live transcript</Label><span className="pw-rec">● Rec</span></div>
            <div className="pw-transcript" ref={transcript}>
              {SCRIPT.slice(0, line + 1).map((l, i) => (
                <p key={i} className={l.who}>
                  <span className="who">{l.who === 'coach' ? 'Coach' : 'You'}</span>
                  <span>{i === line ? l.text.slice(0, chars) : l.text}{i === line && chars < l.text.length && <i className="pw-caret" />}</span>
                </p>
              ))}
            </div>
          </div>
        </div>

        <aside className="pw-side">
          <section>
            <Label>Session</Label>
            <dl>
              <div><dt>Role</dt><dd>Software Engineering</dd></div>
              <div><dt>Style</dt><dd>Google</dd></div>
              <div><dt>Round</dt><dd>Technical, medium</dd></div>
            </dl>
          </section>
          <section>
            <Label>Questions</Label>
            <ol className="pw-qs">
              {QUESTIONS.map((q, i) => (
                <li key={q} className={status(i).toLowerCase()}>
                  <span className="n">{String(i + 1).padStart(2, '0')}</span>
                  <span className="t">{q}</span>
                  <span className="s">{status(i)}</span>
                </li>
              ))}
            </ol>
          </section>
          <section>
            <Label>Coach notes</Label>
            <p className={`hand pw-note${line >= 1 ? ' show' : ''}`}>Good: a real number, 300 students.</p>
            <p className={`hand pw-note warn${line >= 3 ? ' show' : ''}`}>Next: say what you'd change.</p>
          </section>
          <p className="pw-foot"><span className="sq" aria-hidden="true" /> 5 skills scored after every answer</p>
        </aside>
      </div>
    </section>
  )
}
