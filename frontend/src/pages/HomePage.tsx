import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Avatar from '../components/Avatar'
import Bars from '../components/Bars'
import MarkedAnswer from '../components/MarkedAnswer'
import type { Answer } from '../api'
import { reducedMotion, useRecorder } from '../hooks'

const QUESTIONS = [
  'Tell me about a project you are proud of.',
  'How would you explain an API to a non-technical friend?',
  'Why do you want to work here?',
  'Describe a time you missed a deadline.',
]
const COMPANIES = ['Google', 'Amazon', 'Microsoft', 'Infosys', 'TCS', 'Accenture', 'Flipkart', 'Deloitte', 'Adobe', 'Zomato', 'Wipro', 'Startups']

const SAMPLE: Answer = {
  text: 'In my second year project, my teammate wanted Firebase but I suggested PostgreSQL because we needed joins. Um, basically we compared both for a day. We chose Postgres and cut our query time by 40%. It was a good learning experience for the whole team.',
  source: 'text',
  voice_metrics: null,
  overall_score: 7.5,
  scores: { relevance: 9, correctness: 8, structure: 8, clarity: 7, depth: 6 },
  created_at: '',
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

function useTypewriter() {
  const [text, setText] = useState('')
  const [speaking, setSpeaking] = useState(false)
  useEffect(() => {
    if (reducedMotion()) {
      setText(QUESTIONS[0])
      return
    }
    let alive = true
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
    ;(async () => {
      for (let qi = 0; alive; qi++) {
        const q = QUESTIONS[qi % QUESTIONS.length]
        setSpeaking(true)
        for (let i = 1; i <= q.length && alive; i++) { setText(q.slice(0, i)); await wait(38) }
        setSpeaking(false)
        await wait(2600)
        for (let i = q.length; i >= 0 && alive; i -= 2) { setText(q.slice(0, i)); await wait(12) }
        await wait(300)
      }
    })()
    return () => { alive = false }
  }, [])
  return { text, speaking }
}

export default function HomePage() {
  const { text, speaking } = useTypewriter()
  const card = useRef<HTMLDivElement>(null)
  const mic = useRecorder()

  const tilt = (e: React.PointerEvent) => {
    if (reducedMotion() || e.pointerType !== 'mouse' || !card.current) return
    const r = card.current.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    card.current.style.transform = `rotateY(${x * 7}deg) rotateX(${-y * 7}deg)`
  }

  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div>
            <h1>Rehearse the interview before it counts.</h1>
            <p className="lead">Answer real-style questions out loud. A coach marks up every answer and tells you exactly what to fix.</p>
            <div className="cta">
              <Link className="btn primary" to="/new">Start practising</Link>
              <Link className="btn ghost" to="/new?mode=mock">Try a mock interview</Link>
            </div>
            <div className="proof">
              <div><strong>12</strong>roles</div>
              <div><strong>5</strong>skills scored per answer</div>
              <div><strong>6</strong>AI providers</div>
            </div>
          </div>
          <div className="stage">
            <div className="interview-card" ref={card} onPointerMove={tilt} onPointerLeave={() => card.current && (card.current.style.transform = '')}>
              <div className="interviewer-row">
                <Avatar speaking={speaking} />
                <div className="bubble">
                  <div className="who">Asha, your interviewer</div>
                  <div className="q" aria-live="polite">{text}<span className="caret" aria-hidden="true" /></div>
                </div>
              </div>
              <div className="mic-test">
                <div className="mic-row">
                  <span><span className={`dot${mic.state === 'recording' ? ' live' : ''}`} />
                    {mic.state === 'recording' ? 'Listening. Nothing is saved.' : mic.error || 'Check your microphone before you start'}
                  </span>
                  <button className="btn ghost small" type="button"
                    onClick={() => (mic.state === 'recording' ? void mic.stop() : void mic.start())}>
                    {mic.state === 'recording' ? 'Stop' : 'Test microphone'}
                  </button>
                </div>
                <Bars analyser={mic.analyserRef} idle={mic.state !== 'recording'} />
              </div>
            </div>
          </div>
        </div>
        <div className="marquee" aria-label="Company interview styles">
          <p>Practise in the style of</p>
          <div className="track">{[...COMPANIES, ...COMPANIES].map((c, i) => <span key={i}>{c}</span>)}</div>
        </div>
      </section>

      <section className="block">
        <div className="wrap">
          <div className="block-head">
            <h2>Two ways to practise.</h2>
            <p>Warm up one question at a time, or sit the whole interview on camera.</p>
          </div>
          <div className="modes">
            <Link className="mode-card" to="/new">
              <div className="art">
                <p className="hand" style={{ fontSize: 30, color: 'var(--pen)', transform: 'rotate(-3deg)' }}>Cut the fillers</p>
              </div>
              <h3>Practice</h3>
              <p>Type or speak each answer and get marked-up feedback straight away. Try again until it lands.</p>
              <span className="go">Start practice</span>
            </Link>
            <Link className="mode-card dark" to="/new?mode=mock">
              <div className="art"><div style={{ width: 110, height: 110 }}><Avatar large /></div></div>
              <h3>Mock interview</h3>
              <p>The interviewer reads each question aloud, you answer on camera, and you get one full report at the end.</p>
              <span className="go">Start mock interview</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="block" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="block-head">
            <h2>Feedback that sits on your own words.</h2>
            <p>The coach marks the exact sentence, explains why in the margin, and shows how it could sound.</p>
          </div>
          <div className="feedback-sheet">
            <MarkedAnswer answer={SAMPLE} />
          </div>
        </div>
      </section>
    </>
  )
}
