import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api, RUBRIC, type ModelOption, type Rubric, type SessionSummary } from '../api'
import { type Persona } from '../components/Avatar'
import Interviewer, { useInterviewerView } from '../components/Interviewer'
import { LineChart } from '../components/Charts'
import Frame, { Label } from '../components/Frame'
import { STEPS, StepArt } from '../components/Steps'
import Tally from '../components/Tally'
import { usePref } from '../hooks'

const ADVICE: Record<Rubric, string> = {
  relevance: 'Answer the exact question in your first sentence, then add detail.',
  correctness: 'Check facts and terms before you say them. Precise beats impressive.',
  structure: 'Use situation, task, action, result, and say the result early.',
  depth: 'Add one name, one number and what happened next to every story.',
  clarity: 'Shorter sentences and a silent pause instead of filler words.',
}

const WARM_UPS = [
  'Tell me about yourself in under a minute.',
  'What is one thing you built that you are proud of?',
  'Describe a time you had to learn something fast.',
  'Why do you want this role?',
  'Tell me about a mistake you made and what you changed.',
  'How do you handle a deadline you might miss?',
  'What would your last teammate say about you?',
]

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning.' : h < 17 ? 'Good afternoon.' : 'Good evening.'
}

export default function Dashboard() {
  const navigate = useNavigate()
  const [sessions, setSessions] = useState<SessionSummary[] | null>(null)
  const [skills, setSkills] = useState<Record<Rubric, number> | null>(null)
  const [answerCount, setAnswerCount] = useState(0)
  const [spoken, setSpoken] = useState(0)
  const [models, setModels] = useState<ModelOption[]>([])
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState('')
  const [persona] = usePref<Persona>('persona', 'asha')
  const [view] = useInterviewerView()
  const warmUp = useMemo(() => WARM_UPS[new Date().getDate() % WARM_UPS.length], [])

  useEffect(() => {
    api.models().then(setModels).catch(() => undefined)
    api.listSessions()
      .then(async (list) => {
        setSessions(list)
        setAnswerCount(list.reduce((n, s) => n + s.answered, 0))
        const recent = list.filter((s) => s.answered > 0).slice(0, 3)
        const details = await Promise.all(recent.map((s) => api.getSession(s.id)))
        const answers = details.flatMap((d) => d.questions.flatMap((q) => (q.answer ? [q.answer] : [])))
        setSpoken(answers.filter((a) => a.source === 'voice').length)
        if (answers.length) {
          setSkills(Object.fromEntries(RUBRIC.map((k) => [k, answers.reduce((n, a) => n + (a.scores[k] ?? 0), 0) / answers.length])) as Record<Rubric, number>)
        }
      })
      .catch((e: Error) => setError(e.message))
  }, [])

  async function startWarmUp() {
    setStarting(true)
    setError('')
    const last = sessions?.[0]
    const model = models.find((m) => m.available && m.provider !== 'demo') ?? models.find((m) => m.available)
    try {
      const s = await api.createSession({
        field: last?.field ?? 'Software Engineering', company: last?.company ?? '', round_type: 'HR',
        difficulty: 'Easy', model_id: model?.id ?? 'demo', question_count: 1, mode: 'practice',
      })
      navigate(`/app/session/${s.id}`)
    } catch (e) {
      setError((e as Error).message)
      setStarting(false)
    }
  }

  const weakest = skills ? [...RUBRIC].sort((a, b) => skills[a] - skills[b])[0] : null
  const strongest = skills ? [...RUBRIC].sort((a, b) => skills[b] - skills[a])[0] : null
  const scored = (sessions ?? []).filter((s) => s.average_score !== null).slice(0, 8).reverse()
  const average = scored.length ? scored.reduce((n, s) => n + s.average_score!, 0) / scored.length : null
  const isNew = sessions !== null && sessions.length === 0

  return (
    <div className="wrap page-body dashboard">
      <div className="dash-head">
        <div>
          <Label>{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</Label>
          <h1 className="greeting">{greeting()}</h1>
          <p className="lead">What do you want to practise today?</p>
        </div>
        <Frame className="warmup">
          <Label live>Today's warm-up</Label>
          <p className="warmup-q">“{warmUp}”</p>
          <button className="btn primary small" type="button" onClick={startWarmUp} disabled={starting}>
            {starting ? 'Preparing…' : 'Answer it now'}
          </button>
        </Frame>
      </div>

      <ul className="stat-strip dash-stats">
        <li><strong>{sessions?.length ?? '–'}</strong><span>sessions</span></li>
        <li><strong>{answerCount}</strong><span>answers given</span></li>
        <li><strong>{average !== null ? average.toFixed(1) : '–'}</strong><span>average score</span></li>
        <li><strong className="cap">{strongest ?? '–'}</strong><span>strongest skill</span></li>
        <li><strong>{spoken}</strong><span>spoken answers, recent</span></li>
      </ul>

      <div className="doors">
        <Link className="door" to="/app/new">
          <div className="door-art gridded">
            <p className="door-note"><s>Um, basically</s> we compared both.</p>
            <p className="hand door-hand">Cut the fillers</p>
          </div>
          <div>
            <Label>01 / Practice</Label>
            <h2>Practice</h2>
            <p>One question at a time. Speak or type, get marked-up feedback straight away, and try again until it lands.</p>
          </div>
          <span className="btn primary">Start practice</span>
        </Link>
        <Link className="door dark" to="/app/new?mode=mock">
          <div className="door-art gridded"><div className="door-face"><Interviewer persona={persona} view={view} /></div></div>
          <div>
            <Label>02 / Mock interview</Label>
            <h2>Mock interview</h2>
            <p>A full interview on camera. The interviewer reads each question aloud and you get one report at the end.</p>
          </div>
          <span className="btn primary">Start mock interview</span>
        </Link>
      </div>

      {error && <p className="error">{error}</p>}

      {isNew && (
        <section className="block-lite">
          <Label>How a session works</Label>
          <ol className="steps-grid compact">
            {STEPS.map((s) => (
              <li key={s.n}>
                <Frame className="step-art"><StepArt kind={s.art} /></Frame>
                <p className="step-n">{s.n}</p>
                <h3>{s.title}</h3>
                <p className="muted">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {sessions && sessions.length > 0 && (
        <div className="dash-grid">
          {skills && weakest && (
            <section className="panel">
              <Label>Your focus</Label>
              <p className="focus-line">Lately your weakest skill is <strong>{weakest}</strong>.</p>
              <p className="hand focus-tip">{ADVICE[weakest]}</p>
              <Tally scores={skills} />
            </section>
          )}
          {scored.length > 1 && (
            <section className="panel">
              <Label>Your progress</Label>
              <p className="sub" style={{ marginTop: 8 }}>Average score of your last {scored.length} sessions</p>
              <LineChart points={scored.map((s, i) => ({ label: `S${i + 1}`, value: s.average_score!, title: `${s.field}, ${new Date(s.created_at).toLocaleDateString()}` }))} />
            </section>
          )}
          <section className="panel recent">
            <div className="panel-head">
              <Label>Recent sessions</Label>
              <Link to="/app/progress">See all</Link>
            </div>
            <ul className="rows">
              {sessions.slice(0, 5).map((s) => (
                <li key={s.id}>
                  <Link to={s.answered ? `/app/session/${s.id}/report` : s.mode === 'mock' ? `/app/mock/${s.id}` : `/app/session/${s.id}`}>
                    <span>
                      <strong>{s.field}{s.company ? ` at ${s.company}` : ''}</strong>
                      <span className="muted small">{s.mode === 'mock' ? 'Mock interview' : 'Practice'}, {s.answered} of {s.total} answered, {new Date(s.created_at).toLocaleDateString()}</span>
                    </span>
                    {s.average_score !== null ? <span className="hand row-score">{s.average_score.toFixed(1)}</span> : <span className="muted small">Not started</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  )
}
