import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { api, type Mode, type ModelOption, type Options } from '../api'
import { PERSONAS, type Persona } from '../components/Avatar'
import Interviewer, { useInterviewerView } from '../components/Interviewer'
import { SentenceCombo, SentenceSelect } from '../components/SentenceField'
import { usePref } from '../hooks'

const ROUND_INFO: Record<string, string> = {
  Mixed: 'A mix of HR, technical and behavioural questions',
  HR: 'Motivation, background and fit with the company',
  Technical: 'Concepts, problem solving and trade-offs',
  Behavioural: 'Real situations from your past, answered with STAR',
}

const TECHNICAL: Record<string, string> = {
  'Software Engineering': 'How would you design a URL shortener that handles a billion links?',
  'Web Development': 'What happens between typing a URL and seeing the page?',
  'Data Science': 'How would you explain overfitting to a non-technical manager?',
  'AI / Machine Learning': 'How would you evaluate a model that classifies support tickets?',
  'Cloud / DevOps': 'How would you release a change with zero downtime?',
  Cybersecurity: 'An employee reports a phishing email. What do you do first?',
  'Product Management': 'Three teams want different features this quarter. How do you decide?',
  'Business Analyst': 'Sales dropped 15% last month. How would you find out why?',
  'UI / UX Design': 'Tell me about a design decision you changed after user testing.',
  Marketing: 'How would you launch a product with almost no budget?',
  Finance: 'How would you decide whether a project is worth investing in?',
  'Human Resources': 'How would you handle a conflict between two team members?',
}

function sampleQuestion(field: string, round: string, company: string) {
  const hr = `Why do you want to work at ${company.trim() || 'this company'}?`
  const behavioural = 'Tell me about a time you disagreed with a teammate.'
  const technical = TECHNICAL[field] ?? 'Walk me through a project you are proud of.'
  return round === 'HR' ? hr : round === 'Behavioural' ? behavioural : round === 'Technical' ? technical : technical
}

const LEVELS = ['Easy', 'Medium', 'Hard']

export default function SetupPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [options, setOptions] = useState<Options | null>(null)
  const [models, setModels] = useState<ModelOption[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [persona] = usePref<Persona>('persona', 'asha')
  const [view] = useInterviewerView()
  const urlMode: Mode = params.get('mode') === 'mock' ? 'mock' : 'practice'
  const [mode, setMode] = useState<Mode>(urlMode)
  const [lastUrlMode, setLastUrlMode] = useState(urlMode)
  if (urlMode !== lastUrlMode) {
    setLastUrlMode(urlMode)
    setMode(urlMode)
  }
  const [context, setContext] = useState({ resume_text: '', job_description: '', notes: '' })
  const [contextOpen, setContextOpen] = useState(false)
  const [resumeName, setResumeName] = useState('')
  const [resumeBusy, setResumeBusy] = useState(false)
  const [resumeError, setResumeError] = useState('')
  const resumeInput = useRef<HTMLInputElement>(null)

  async function loadResume(file: File) {
    setResumeBusy(true)
    setResumeError('')
    try {
      const r = await api.readResume(file)
      setContext((c) => ({ ...c, resume_text: r.text }))
      setResumeName(file.name)
    } catch (e) {
      setResumeError((e as Error).message)
    } finally {
      setResumeBusy(false)
    }
  }

  const [form, setForm] = useState({
    field: 'Software Engineering', company: '', round_type: 'Mixed', difficulty: 'Medium', model_id: 'demo', question_count: 5,
  })

  useEffect(() => {
    Promise.all([api.options(), api.models()])
      .then(([opts, mods]) => {
        setOptions(opts)
        setModels(mods)
        const firstReal = mods.find((m) => m.available && m.provider !== 'demo')
        if (firstReal) setForm((f) => ({ ...f, model_id: firstReal.id }))
      })
      .catch((e: Error) => setError(e.message))
  }, [])

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }))
  const model = models.find((m) => m.id === form.model_id)

  async function start(e: FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const s = await api.createSession({ ...form, ...context, mode })
      navigate(mode === 'mock' ? `/app/mock/${s.id}` : `/app/session/${s.id}`)
    } catch (err) {
      setError((err as Error).message)
      setLoading(false)
    }
  }

  if (!options) {
    return <div className="wrap page-body">{error ? <p className="error">{error}</p> : <p className="center-note">Loading…</p>}</div>
  }

  const minutes = Math.round(form.question_count * (mode === 'mock' ? 3 : 2.5))
  const level = LEVELS.indexOf(form.difficulty) + 1

  return (
    <div className="wrap page-body">
      <div className="setup-layout">
        <form className="setup" onSubmit={start}>
          <h1>What are you practising for?</h1>
          <p className="lead">Pick how you want to practise, then fill in the blanks.</p>

          <div className="mode-cards" role="radiogroup" aria-label="How do you want to practise?">
            <button type="button" role="radio" aria-checked={mode === 'practice'} className="mode-card" onClick={() => setMode('practice')}>
              <span className="mode-icon" aria-hidden="true">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></svg>
              </span>
              <span>
                <strong>Practice</strong>
                <span>One question at a time, with feedback after each answer</span>
              </span>
            </button>
            <button type="button" role="radio" aria-checked={mode === 'mock'} className="mode-card" onClick={() => setMode('mock')}>
              <span className="mode-icon" aria-hidden="true">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="6" width="14" height="12" rx="2" /><path d="M16 10l6-3v10l-6-3z" /></svg>
              </span>
              <span>
                <strong>Mock interview</strong>
                <span>A full interview on camera, with one report at the end</span>
              </span>
            </button>
          </div>

          <p className="sentence">
            I'm interviewing for{' '}
            <SentenceSelect label="Role" value={form.field} onChange={(v) => set('field', v)}
              options={options.fields.map((f) => ({ value: f, label: f }))} />{' '}
            at{' '}
            <SentenceCombo label="Company" value={form.company} placeholder="any company"
              suggestions={options.companies} onChange={(v) => set('company', v)} />, in{' '}
            <SentenceSelect label="Round type" value={form.round_type} onChange={(v) => set('round_type', v)}
              options={options.round_types.map((r) => ({ value: r, label: r === 'HR' ? 'an HR' : `a ${r.toLowerCase()}`, hint: ROUND_INFO[r] }))} />{' '}
            round. Make it{' '}
            <SentenceSelect label="Difficulty" value={form.difficulty} onChange={(v) => set('difficulty', v)}
              options={options.difficulties.map((d) => ({ value: d, label: d.toLowerCase() }))} />
            , give me{' '}
            <SentenceSelect label="Number of questions" value={String(form.question_count)} onChange={(v) => set('question_count', Number(v))}
              options={[3, 4, 5, 6, 8, 10].map((n) => ({ value: String(n), label: String(n) }))} />{' '}
            questions, and use{' '}
            <SentenceSelect label="AI model" value={form.model_id} onChange={(v) => set('model_id', v)}
              options={models.map((m) => ({ value: m.id, label: m.label, disabled: !m.available, hint: m.available ? m.note : 'Add its API key to backend/.env' }))} />
            .
          </p>

          <section className={`tailor${contextOpen ? ' open' : ''}`}>
            <button type="button" className="tailor-toggle" aria-expanded={contextOpen} aria-controls="tailor-body" onClick={() => setContextOpen((o) => !o)}>
              <span>
                <strong>Tailor it to you</strong>
                <span className="muted">Optional. Add your resume or the job post and the questions come from them.</span>
              </span>
              <span className="tailor-state">
                {[context.resume_text && 'Resume', context.job_description && 'Job post', context.notes && 'Notes'].filter(Boolean).join(', ') || 'Add'}
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
              </span>
            </button>
            {contextOpen && (
              <div className="tailor-body" id="tailor-body">
                <div className="tailor-field">
                  <div className="tailor-head">
                    <label htmlFor="resume-text">Your resume</label>
                    <div className="row" style={{ marginTop: 0 }}>
                      <button className="btn ghost small" type="button" disabled={resumeBusy} onClick={() => resumeInput.current?.click()}>
                        {resumeBusy ? 'Reading…' : context.resume_text ? 'Upload another' : 'Upload PDF or .txt'}
                      </button>
                      {context.resume_text && <button className="btn ghost small danger" type="button" onClick={() => { setContext((c) => ({ ...c, resume_text: '' })); setResumeName('') }}>Remove</button>}
                    </div>
                    <input ref={resumeInput} type="file" accept=".pdf,.txt,.md,application/pdf,text/plain" hidden
                      onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void loadResume(f) }} />
                  </div>
                  {resumeName && <p className="muted small">Read from {resumeName}. Check it and fix anything that came out wrong.</p>}
                  {resumeError && <p className="error" role="alert">{resumeError}</p>}
                  <textarea id="resume-text" rows={context.resume_text ? 7 : 3} maxLength={30000} placeholder="Or paste your resume text here"
                    value={context.resume_text} onChange={(e) => setContext({ ...context, resume_text: e.target.value })} />
                </div>
                <div className="tailor-field">
                  <label htmlFor="job-desc">The job description</label>
                  <textarea id="job-desc" rows={4} maxLength={15000} placeholder="Paste the job post: responsibilities and requirements"
                    value={context.job_description} onChange={(e) => setContext({ ...context, job_description: e.target.value })} />
                </div>
                <div className="tailor-field">
                  <label htmlFor="notes">Notes for the interviewer</label>
                  <input id="notes" maxLength={2000} placeholder="I want to practise explaining my final-year project"
                    value={context.notes} onChange={(e) => setContext({ ...context, notes: e.target.value })} />
                </div>
                <p className="muted small">This text is sent to the AI model you picked, to write your questions. It's saved with this session only.</p>
              </div>
            )}
          </section>

          {error && <p className="error">{error}</p>}

          <div className="actions">
            <button className="btn primary" type="submit" disabled={loading}>
              {loading ? 'Writing your questions…' : mode === 'mock' ? 'Start mock interview' : 'Start practice'}
            </button>
            <p className="hint">Questions follow the company's usual interview style. They aren't leaked questions.</p>
          </div>
        </form>

        <aside className="ticket" aria-label="Your session">
          <div className="ticket-art">
            {mode === 'mock' ? (
              <div className="ticket-face"><Interviewer persona={persona} view={view} /></div>
            ) : (
              <div className="ticket-note">
                <p><span className="mk-demo">we compared both</span> and picked the faster one.</p>
                <p className="hand">Say how much faster</p>
              </div>
            )}
          </div>
          <div className="ticket-body">
            <p className="muted small">{mode === 'mock' ? `Mock interview with ${PERSONAS[persona].name}` : 'Practice session'}</p>
            <p className="ticket-big"><span className="num">{form.question_count}</span> questions, <span className="num">~{minutes}</span> minutes</p>
            <dl className="ticket-rows">
              <div><dt>Role</dt><dd>{form.field}</dd></div>
              <div><dt>Style</dt><dd>{form.company.trim() ? `${form.company.trim()}` : 'Any company'}</dd></div>
              <div><dt>Round</dt><dd>{ROUND_INFO[form.round_type]}</dd></div>
              <div><dt>Difficulty</dt><dd><span className="meter" aria-label={`${form.difficulty}, level ${level} of 3`}>{[1, 2, 3].map((n) => <i key={n} className={n <= level ? 'on' : ''} />)}</span>{form.difficulty}</dd></div>
              <div><dt>Coach</dt><dd>{model?.label ?? '–'}</dd></div>
              <div><dt>Tailored</dt><dd>{[context.resume_text && 'your resume', context.job_description && 'the job post'].filter(Boolean).join(' and ') || 'Not yet'}</dd></div>
            </dl>
            <div className="ticket-sample">
              <p className="muted small">A question you might get</p>
              <p key={`${form.field}${form.round_type}${form.company}`} className="sample-q">“{sampleQuestion(form.field, form.round_type, form.company)}”</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
