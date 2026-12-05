import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { api, type Mode, type ModelOption, type Options } from '../api'

/** A dropdown that sits inside a sentence and is only as wide as its chosen option. */
function Blank({ label, value, onChange, children }: {
  label: string
  value: string
  onChange: (v: string) => void
  children: React.ReactNode
}) {
  const ref = useRef<HTMLSelectElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const fit = () => {
      const probe = document.createElement('span')
      const cs = getComputedStyle(el)
      probe.style.cssText = `position:absolute;visibility:hidden;white-space:pre;font:${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily};letter-spacing:${cs.letterSpacing}`
      probe.textContent = el.options[el.selectedIndex]?.text ?? ''
      document.body.append(probe)
      el.style.width = `${probe.getBoundingClientRect().width + 30}px`
      probe.remove()
    }
    fit()
    void document.fonts.ready.then(fit)
    addEventListener('resize', fit)
    return () => removeEventListener('resize', fit)
  }, [value, children])
  return (
    <select ref={ref} className="blank" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      {children}
    </select>
  )
}

export default function SetupPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [options, setOptions] = useState<Options | null>(null)
  const [models, setModels] = useState<ModelOption[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const urlMode: Mode = params.get('mode') === 'mock' ? 'mock' : 'practice'
  const [mode, setMode] = useState<Mode>(urlMode)
  const [lastUrlMode, setLastUrlMode] = useState(urlMode)
  if (urlMode !== lastUrlMode) {
    setLastUrlMode(urlMode)
    setMode(urlMode)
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
      const s = await api.createSession({ ...form, mode })
      navigate(mode === 'mock' ? `/app/mock/${s.id}` : `/app/session/${s.id}`)
    } catch (err) {
      setError((err as Error).message)
      setLoading(false)
    }
  }

  if (!options) {
    return <div className="wrap page-body">{error ? <p className="error">{error}</p> : <p className="center-note">Loading…</p>}</div>
  }

  return (
    <div className="wrap page-body">
      <form className="setup" onSubmit={start}>
        <h1>What are you practising for?</h1>
        <p className="lead">Fill in the blanks. Questions follow that company's usual interview style, and a coach marks up every answer.</p>

        <div className="mode-switch" role="group" aria-label="How do you want to practise?">
          <button type="button" aria-pressed={mode === 'practice'} onClick={() => setMode('practice')}>Practice, one question at a time</button>
          <button type="button" aria-pressed={mode === 'mock'} onClick={() => setMode('mock')}>Mock interview on camera</button>
        </div>

        <p className="sentence">
          I'm interviewing for{' '}
          <Blank label="Role" value={form.field} onChange={(v) => set('field', v)}>
            {options.fields.map((f) => <option key={f}>{f}</option>)}
          </Blank>{' '}
          at{' '}
          <input className="blank" aria-label="Company" list="companies" placeholder="any company" maxLength={100}
            value={form.company} onChange={(e) => set('company', e.target.value)} />
          <datalist id="companies">{options.companies.map((c) => <option key={c} value={c} />)}</datalist>, in{' '}
          <Blank label="Round type" value={form.round_type} onChange={(v) => set('round_type', v)}>
            {options.round_types.map((r) => <option key={r} value={r}>{r === 'HR' ? 'an HR' : `a ${r.toLowerCase()}`}</option>)}
          </Blank>{' '}
          round. Make it{' '}
          <Blank label="Difficulty" value={form.difficulty} onChange={(v) => set('difficulty', v)}>
            {options.difficulties.map((d) => <option key={d} value={d}>{d.toLowerCase()}</option>)}
          </Blank>
          , give me{' '}
          <Blank label="Number of questions" value={String(form.question_count)} onChange={(v) => set('question_count', Number(v))}>
            {[3, 4, 5, 6, 8, 10].map((n) => <option key={n} value={n}>{n}</option>)}
          </Blank>{' '}
          questions, and use{' '}
          <Blank label="AI model" value={form.model_id} onChange={(v) => set('model_id', v)}>
            {models.map((m) => (
              <option key={m.id} value={m.id} disabled={!m.available}>
                {m.label}{m.available ? '' : ' (add key)'}
              </option>
            ))}
          </Blank>
          .
        </p>

        {error && <p className="error" style={{ marginTop: 20 }}>{error}</p>}

        <div className="actions">
          <button className="btn primary" type="submit" disabled={loading}>
            {loading ? 'Writing your questions…' : mode === 'mock' ? 'Start mock interview' : 'Start practice'}
          </button>
          <p className="hint">
            {model?.note}
            {model && !model.available ? ' Add its API key to backend/.env to use it.' : ''}
          </p>
        </div>
      </form>
    </div>
  )
}
