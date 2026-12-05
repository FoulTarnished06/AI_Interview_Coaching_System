import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Answer, VoiceMetrics } from '../api'
import Avatar, { PERSONAS, type Persona } from '../components/Avatar'
import Bars from '../components/Bars'
import { LineChart, RadarChart } from '../components/Charts'
import { VoiceOnly } from '../components/Interviewer'
import MarkedAnswer from '../components/MarkedAnswer'
import { PaceGauge, VoiceTimeline } from '../components/VoicePanel'
import { reducedMotion, useRecorder } from '../hooks'
import Logo from '../layout/Logo'
import ThemeToggle from '../layout/ThemeToggle'
import { useScrollChrome } from '../layout/useScrollChrome'
import { useInterviewerVoice } from '../voice'

const QUESTIONS = [
  'Tell me about a project you are proud of.',
  'How would you explain an API to a non-technical friend?',
  'Why do you want to work here?',
  'Describe a time you missed a deadline.',
]
const COMPANIES = ['Google', 'Amazon', 'Microsoft', 'Infosys', 'TCS', 'Accenture', 'Flipkart', 'Deloitte', 'Adobe', 'Zomato', 'Wipro', 'Startups']
const GREETING = "Hi, I'm Asha. Thanks for joining. Let's start with an easy one: tell me about a project you're proud of."

const SAMPLE_TEXT = 'In my second year project, my teammate wanted Firebase but I suggested PostgreSQL because we needed joins. Um, basically we compared both for a day. We chose Postgres and cut our query time by 40%. It was a good learning experience for the whole team.'
const SAMPLE: Answer = {
  text: SAMPLE_TEXT, source: 'voice', voice_metrics: null, overall_score: 7.5, created_at: '',
  scores: { relevance: 9, correctness: 8, structure: 8, clarity: 7, depth: 6 },
  feedback: {
    strengths: [], improvements: [], missed_points: [],
    improved_answer: 'In my second year project, my teammate wanted Firebase, but our attendance reports joined three tables, so I suggested PostgreSQL. Instead of arguing, we built the same report in both and compared them. Postgres cut query time by 40%, and my teammate agreed once we had the numbers. I learned to settle technical disagreements with a quick experiment instead of opinions.',
    annotations: [
      { start: 27, end: 81, kind: 'vague', quote: '', note: 'Why did joins matter? Say it.' },
      { start: 107, end: 120, kind: 'cut', quote: '', note: 'Cut the fillers' },
      { start: 149, end: 197, kind: 'strong', quote: '', note: 'Strong result, with a number' },
    ],
  },
}
const SAMPLE_VOICE: VoiceMetrics = {
  duration_sec: 90, speaking_sec: 84, word_count: 212, wpm: 142, filler_count: 4,
  fillers: [{ word: 'um', start: 8 }, { word: 'basically', start: 33 }, { word: 'you know', start: 47 }, { word: 'basically', start: 71 }],
  pauses: [{ start: 21, end: 24.5 }, { start: 52, end: 56 }],
  pitch_hz: 180, pitch_variation: 3.1, pitch_label: 'natural', volume_variation_db: 6, voice_score: 7.8,
  scores: { pace: 10, fillers: 6.5, pauses: 7, pitch: 10 },
  tips: ['You used 4 filler words, most often "basically". Take a short silent breath instead.'],
}

function useTypewriter(paused: boolean) {
  const [text, setText] = useState('')
  const [typing, setTyping] = useState(false)
  useEffect(() => {
    if (paused) return
    if (reducedMotion()) {
      setText(QUESTIONS[0])
      return
    }
    let alive = true
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
    ;(async () => {
      for (let qi = 0; alive; qi++) {
        const q = QUESTIONS[qi % QUESTIONS.length]
        setTyping(true)
        for (let i = 1; i <= q.length && alive; i++) { setText(q.slice(0, i)); await wait(38) }
        setTyping(false)
        await wait(2800)
        for (let i = q.length; i >= 0 && alive; i -= 2) { setText(q.slice(0, i)); await wait(12) }
        await wait(300)
      }
    })()
    return () => { alive = false }
  }, [paused])
  return { text, typing }
}

/** Sticky story: which step is in the middle of the screen. */
function useActiveStep(count: number) {
  const refs = useRef<(HTMLDivElement | null)[]>([])
  const [active, setActive] = useState(0)
  useEffect(() => {
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((e) => e.isIntersecting && setActive(Number((e.target as HTMLElement).dataset.step)))
    }, { rootMargin: '-45% 0px -45% 0px' })
    refs.current.slice(0, count).forEach((el) => el && obs.observe(el))
    return () => obs.disconnect()
  }, [count])
  return { refs, active }
}

function Sample({ persona }: { persona: Persona }) {
  const voice = useInterviewerVoice(persona)
  const line = persona === 'asha'
    ? "Hi, I'm Asha. I'll be your interviewer today. Take your time with each answer."
    : "Hi, I'm Arjun. I'll ask you a few technical questions today. Think out loud if it helps."
  return (
    <button className="btn ghost small" type="button" onClick={() => (voice.speaking ? voice.stop() : void voice.speak(line))}>
      {voice.speaking ? 'Stop' : `Hear ${PERSONAS[persona].pronoun} voice`}
    </button>
  )
}

export default function Landing() {
  const { bar, header } = useScrollChrome()
  const voice = useInterviewerVoice('asha')
  const [greeting, setGreeting] = useState(false)
  const { text, typing } = useTypewriter(greeting)
  const card = useRef<HTMLDivElement>(null)
  const mic = useRecorder()
  const { refs, active } = useActiveStep(3)
  const [timer, setTimer] = useState(0)

  useEffect(() => {
    if (active !== 1) return
    setTimer(0)
    const t = window.setInterval(() => setTimer((s) => s + 1), 1000)
    return () => window.clearInterval(t)
  }, [active])

  const tilt = (e: React.PointerEvent) => {
    if (reducedMotion() || e.pointerType !== 'mouse' || !card.current) return
    const r = card.current.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    card.current.style.transform = `rotateY(${x * 6}deg) rotateX(${-y * 6}deg)`
  }

  async function hearAsha() {
    if (voice.speaking) return voice.stop()
    setGreeting(true)
    await voice.speak(GREETING)
    setGreeting(false)
  }

  return (
    <div className="landing">
      <div className="progress" ref={bar} aria-hidden="true" />
      <header className="site-header" ref={header}>
        <div className="wrap bar">
          <Logo />
          <nav className="landing-nav" aria-label="Sections">
            <a href="#how">How it works</a>
            <a href="#feedback">Feedback</a>
            <a href="#voice">Voice</a>
            <a href="#interviewers">Interviewers</a>
          </nav>
          <div className="bar-end">
            <ThemeToggle />
            <Link className="btn primary small" to="/app">Open the app</Link>
          </div>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="wrap hero-grid">
            <div>
              <h1>Rehearse the interview before it counts.</h1>
              <p className="lead">Answer out loud to a real-sounding interviewer. A coach marks up every answer and shows you exactly what to fix.</p>
              <div className="cta">
                <Link className="btn primary" to="/app">Open the app</Link>
                <Link className="btn ghost" to="/app/new?mode=mock">Try a mock interview</Link>
              </div>
              <ul className="proof">
                <li><strong>12</strong> roles</li>
                <li><strong>5</strong> skills scored per answer</li>
                <li><strong>Free</strong> to run on your laptop</li>
              </ul>
            </div>
            <div className="stage">
              <div className="interview-card" ref={card} onPointerMove={tilt} onPointerLeave={() => card.current && (card.current.style.transform = '')}>
                <div className="interviewer-row">
                  <div className="portrait"><Avatar persona="asha" level={voice.level} /></div>
                  <div className="bubble">
                    <p className="who">Asha, your interviewer</p>
                    <p className="q" aria-live="polite">
                      {greeting ? GREETING : text}
                      {!greeting && <span className={`caret${typing ? '' : ' idle'}`} aria-hidden="true" />}
                    </p>
                  </div>
                </div>
                <div className="card-actions">
                  <button className="btn primary small" type="button" onClick={hearAsha}>
                    {voice.speaking ? 'Stop' : 'Hear Asha ask a question'}
                  </button>
                  <button className="btn ghost small" type="button"
                    onClick={() => (mic.state === 'recording' ? void mic.stop() : void mic.start())}>
                    {mic.state === 'recording' ? 'Stop microphone' : 'Test your microphone'}
                  </button>
                </div>
                <Bars analyser={mic.analyserRef} idle={mic.state !== 'recording'} />
                <p className="mic-note">{mic.error || (mic.state === 'recording' ? 'Listening. Nothing is saved.' : 'Your microphone is only used when you press record.')}</p>
              </div>
            </div>
          </div>
          <div className="marquee" aria-label="Company interview styles">
            <p>Practise in the style of</p>
            <div className="track">{[...COMPANIES, ...COMPANIES].map((c, i) => <span key={i} aria-hidden={i >= COMPANIES.length}>{c}</span>)}</div>
          </div>
        </section>

        <section className="block" id="how">
          <div className="wrap">
            <div className="block-head">
              <h2>Three steps, ten minutes a day.</h2>
              <p>Pick where you're interviewing, answer out loud, and read what the coach marked.</p>
            </div>
            <div className="story">
              <div className="steps">
                {[
                  ['Pick the interview', 'Choose the role, the company style, the round and how hard it should be. Questions are written for that setting.'],
                  ['Answer out loud', 'Speak like you would in the room. The coach listens for pace, pauses and filler words while it reads what you said.'],
                  ['Read the coach\'s marks', 'Your own answer comes back marked up, with a stronger version written in your words.'],
                ].map(([title, body], i) => (
                  <div key={i} className={`step${active === i ? ' on' : ''}`} data-step={i} ref={(el) => { refs.current[i] = el }}>
                    <span className="n">{i + 1}</span>
                    <h3>{title}</h3>
                    <p>{body}</p>
                  </div>
                ))}
              </div>
              <div className="device-col" aria-hidden="true">
                <div className="device">
                  <div className="device-bar"><i /><i /><i /></div>
                  <div className={`screen${active === 0 ? ' on' : ''}`}>
                    <p className="muted small">New practice</p>
                    <p className="fill">I'm interviewing for <b>Data Science</b> at <b>Amazon</b>, in a <b>behavioural</b> round. Make it <b>medium</b> with <b>5</b> questions.</p>
                    <span className="btn primary">Start practice</span>
                  </div>
                  <div className={`screen${active === 1 ? ' on' : ''}`}>
                    <p className="muted small">Question 2 of 5</p>
                    <p className="screen-q">Tell me about a time you missed a deadline.</p>
                    <p className="timer">00:{String(timer % 60).padStart(2, '0')}</p>
                    <Bars count={40} />
                  </div>
                  <div className={`screen${active === 2 ? ' on' : ''}`}>
                    <p className="muted small">Feedback</p>
                    <p className="mini-marks"><mark>I took ownership of the delay</mark> and <s>um, kind of</s> told my lead early. <u>We shipped two days later with no bugs.</u></p>
                    <p className="hand big-score">7.8<span>/10</span></p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="block" id="feedback">
          <div className="wrap">
            <div className="block-head">
              <h2>Feedback that sits on your own words.</h2>
              <p>No vague advice. The coach marks the exact sentence, explains why in the margin, and shows how it could sound.</p>
            </div>
            <div className="feedback-sheet">
              <MarkedAnswer answer={SAMPLE} />
            </div>
          </div>
        </section>

        <section className="block" id="voice">
          <div className="wrap">
            <div className="block-head">
              <h2>Hear how you sound, not only what you said.</h2>
              <p>Spoken answers get a timeline of your pauses and filler words, and a pace check. It all runs on your own computer.</p>
            </div>
            <div className="voice-grid">
              <VoiceTimeline m={SAMPLE_VOICE} />
              <PaceGauge wpm={SAMPLE_VOICE.wpm} />
            </div>
          </div>
        </section>

        <section className="block" id="interviewers">
          <div className="wrap">
            <div className="block-head">
              <h2>Choose who interviews you.</h2>
              <p>Practise with Asha or Arjun on screen, or turn their camera off and answer to a voice, like a phone screen.</p>
            </div>
            <div className="people">
              {(['asha', 'arjun'] as const).map((p) => (
                <article className="person" key={p}>
                  <div className="person-face"><Avatar persona={p} /></div>
                  <h3>{PERSONAS[p].name}</h3>
                  <p className="muted">{PERSONAS[p].role}</p>
                  <Sample persona={p} />
                </article>
              ))}
              <article className="person dark">
                <div className="person-face"><VoiceOnly persona="asha" /></div>
                <h3>Voice only</h3>
                <p className="muted">Camera off, like a phone screen</p>
              </article>
            </div>
          </div>
        </section>

        <section className="block" id="report">
          <div className="wrap">
            <div className="block-head">
              <h2>Watch yourself get better.</h2>
              <p>Every session adds to your report. You see which skill is holding you back and how far you've come.</p>
            </div>
            <div className="charts-grid">
              <div className="panel">
                <h3>Skills this session</h3>
                <p className="sub">Compared with your previous session. Depth is your weakest skill.</p>
                <RadarChart now={{ relevance: 8.4, correctness: 7.6, structure: 7, clarity: 6.4, depth: 5.2 }}
                  before={{ relevance: 7.5, correctness: 7, structure: 5.8, clarity: 5.6, depth: 4.1 }} />
              </div>
              <div className="panel">
                <h3>Average score by session</h3>
                <p className="sub">Out of 10, last six sessions</p>
                <LineChart points={[4.6, 5.1, 5, 5.9, 6.3, 6.8].map((v, i) => ({ label: `S${i + 1}`, value: v, title: `Session ${i + 1}` }))} />
              </div>
            </div>
          </div>
        </section>

        <section className="closing">
          <div className="wrap">
            <h2>Walk in having already said it once.</h2>
            <p>Your first practice takes about ten minutes.</p>
            <Link className="btn primary" to="/app">Open the app</Link>
          </div>
        </section>
      </main>
      <footer className="site-footer"><div className="wrap footer-row"><span>Interview Coach, Project Exhibition 2</span><Link to="/app">Open the app</Link></div></footer>
    </div>
  )
}
