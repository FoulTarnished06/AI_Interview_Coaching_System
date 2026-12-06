import { Link } from 'react-router-dom'
import type { Answer, VoiceMetrics } from '../api'
import Avatar, { PERSONAS, type Persona } from '../components/Avatar'
import { LineChart, RadarChart } from '../components/Charts'
import Frame, { Label } from '../components/Frame'
import Interviewer, { VIEW_LABELS } from '../components/Interviewer'
import { useAuth } from '../auth'
import MarkedAnswer from '../components/MarkedAnswer'
import ProductWindow from '../components/ProductWindow'
import { STEPS, StepArt } from '../components/Steps'
import { PaceGauge, VoiceTimeline } from '../components/VoicePanel'
import Logo from '../layout/Logo'
import ThemeToggle from '../layout/ThemeToggle'
import { useScrollChrome } from '../layout/useScrollChrome'
import { useInterviewerVoice } from '../voice'

const COMPANIES = ['Google', 'Amazon', 'Microsoft', 'Infosys', 'TCS', 'Accenture', 'Flipkart', 'Deloitte', 'Adobe', 'Zomato', 'Wipro', 'Startups']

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

const FAQ = [
  ['Is it free?', 'Yes. Speech analysis and the interviewer voice run on your own laptop. AI scoring uses the model you choose; demo mode needs no key at all.'],
  ['Are these real company questions?', 'No. Questions follow the usual interview style of that company and role. They are not leaked questions.'],
  ['Is my video recorded?', 'Never. The camera only checks whether you face the screen, on your computer. Only your voice answers are sent for scoring.'],
  ['Which AI models can I use?', 'OpenAI, Google Gemini, Llama on Groq, Anthropic Claude, or a local model with Ollama. Add a key and it appears in the list.'],
  ['What roles are covered?', 'Twelve fields, from software engineering and data science to product, design, marketing, finance and HR, with HR, technical, behavioural or mixed rounds.'],
]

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

function SectionHead({ n, label, title, body }: { n: string; label: string; title: string; body: string }) {
  return (
    <div className="block-head">
      <Label>{n} / {label}</Label>
      <h2>{title}</h2>
      <p>{body}</p>
    </div>
  )
}

export default function Landing() {
  const { bar, header } = useScrollChrome()
  const { user } = useAuth()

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
            <a href="#faq">FAQ</a>
          </nav>
          <div className="bar-end">
            <ThemeToggle />
            {!user && <Link className="nav-login" to="/login">Log in</Link>}
            <Link className="btn primary small" to={user ? '/app' : '/signup'}>{user ? 'Open the app' : 'Sign up free'}</Link>
          </div>
        </div>
      </header>

      <main id="main">
        <section className="hero">
          <div className="wrap hero-center">
            <Label>AI interview practice</Label>
            <h1>Rehearse the interview before it counts.</h1>
            <p className="mono-sub">Mock interviews tailored to your role</p>
            <p className="lead">Pick a role and a company style, answer out loud to a real-sounding interviewer, and get every answer marked up with exactly what to fix.</p>
            <div className="cta">
              <Link className="btn primary" to="/app">Open the app</Link>
              <a className="btn ghost" href="#how">How it works</a>
            </div>
          </div>
          <div className="wrap hero-window">
            <ProductWindow />
          </div>
          <div className="wrap">
            <ul className="stat-strip">
              <li><strong>12</strong><span>roles to practise</span></li>
              <li><strong>4</strong><span>round types</span></li>
              <li><strong>5</strong><span>skills scored per answer</span></li>
              <li><strong>2</strong><span>interviewers, or voice only</span></li>
              <li><strong>0</strong><span>videos recorded, ever</span></li>
            </ul>
          </div>
          <div className="marquee" aria-label="Company interview styles">
            <p>Practise in the style of</p>
            <div className="track">{[...COMPANIES, ...COMPANIES].map((c, i) => <span key={i} aria-hidden={i >= COMPANIES.length}>{c}</span>)}</div>
          </div>
        </section>

        <section className="block" id="how">
          <div className="wrap">
            <SectionHead n="01" label="Process" title="How it works" body="Four steps to better interview answers, about ten minutes a day." />
            <ol className="steps-grid">
              {STEPS.map((s) => (
                <li key={s.n}>
                  <Frame className="step-art"><StepArt kind={s.art} /></Frame>
                  <p className="step-n">{s.n}</p>
                  <h3>{s.title}</h3>
                  <p className="muted">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="block" id="feedback">
          <div className="wrap">
            <SectionHead n="02" label="Feedback" title="Feedback that sits on your own words." body="No vague advice. The coach marks the exact sentence, explains why in the margin, and shows how it could sound." />
            <div className="feedback-sheet"><MarkedAnswer answer={SAMPLE} /></div>
          </div>
        </section>

        <section className="block" id="voice">
          <div className="wrap">
            <SectionHead n="03" label="Voice" title="Hear how you sound, not only what you said." body="Spoken answers get a timeline of pauses and filler words, and a pace check. It all runs on your own computer." />
            <div className="voice-grid">
              <VoiceTimeline m={SAMPLE_VOICE} />
              <PaceGauge wpm={SAMPLE_VOICE.wpm} />
            </div>
          </div>
        </section>

        <section className="block" id="interviewers">
          <div className="wrap">
            <SectionHead n="04" label="Interviewers" title="Choose who interviews you." body="Asha or Arjun asks the questions out loud. By default they show a plain profile picture, like a call with the camera off. You can switch to an illustration or an AI-generated photo in Settings." />
            <div className="people">
              <article className="person">
                <Frame className="person-face dark"><Interviewer persona="asha" view="blank" /></Frame>
                <h3>{VIEW_LABELS.blank.label}</h3>
                <p className="muted">{VIEW_LABELS.blank.hint}. The default.</p>
                <Sample persona="asha" />
              </article>
              <article className="person">
                <Frame className="person-face"><Avatar persona="arjun" /></Frame>
                <h3>{VIEW_LABELS.illustrated.label}</h3>
                <p className="muted">{VIEW_LABELS.illustrated.hint}.</p>
                <Sample persona="arjun" />
              </article>
              <article className="person">
                <Frame className="person-face photo-sample">
                  <div className="photo-placeholder">
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="M21 16l-5-5-9 9" /></svg>
                    <span>Generated for you</span>
                  </div>
                </Frame>
                <h3>{VIEW_LABELS.photo.label}</h3>
                <p className="muted">{VIEW_LABELS.photo.hint}, from Settings once you have an account.</p>
              </article>
            </div>
          </div>
        </section>

        <section className="block" id="report">
          <div className="wrap">
            <SectionHead n="05" label="Progress" title="Watch yourself get better." body="Every session adds to your report. You see which skill is holding you back and how far you've come." />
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

        <section className="block" id="faq">
          <div className="wrap faq-grid">
            <SectionHead n="06" label="FAQ" title="Questions people ask" body="Still curious? Open the app and try a demo session, no key needed." />
            <div className="faq">
              {FAQ.map(([q, a]) => (
                <details key={q}>
                  <summary>{q}<span aria-hidden="true">+</span></summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="closing">
          <div className="wrap">
            <Frame className="closing-frame">
              <Label>Ready when you are</Label>
              <h2>Walk in having already said it once.</h2>
              <p>Your first practice takes about ten minutes.</p>
              <Link className="btn primary" to="/app">Open the app</Link>
            </Frame>
          </div>
        </section>
      </main>
      <footer className="site-footer"><div className="wrap footer-row"><span>Interview Coach, Project Exhibition 2</span><Link to="/app">Open the app</Link></div></footer>
    </div>
  )
}
