import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, type ModelOption, type Options } from '../api'

export default function SetupPage() {
  const navigate = useNavigate()
  const [options, setOptions] = useState<Options | null>(null)
  const [models, setModels] = useState<ModelOption[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    field: '',
    company: '',
    round_type: 'Mixed',
    difficulty: 'Medium',
    model_id: 'demo',
    question_count: 5,
  })

  useEffect(() => {
    Promise.all([api.options(), api.models()])
      .then(([opts, mods]) => {
        setOptions(opts)
        setModels(mods)
        setForm((f) => ({ ...f, field: opts.fields[0] ?? '' }))
      })
      .catch((e: Error) => setError(e.message))
  }, [])

  const update = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: value }))

  const selectedModel = models.find((m) => m.id === form.model_id)

  async function start(e: FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const session = await api.createSession(form)
      navigate(`/session/${session.id}`)
    } catch (err) {
      setError((err as Error).message)
      setLoading(false)
    }
  }

  if (!options) {
    return error ? <p className="error">{error}</p> : <p className="muted">Loading…</p>
  }

  return (
    <div className="setup">
      <section className="hero">
        <h1>Practise the interview before the interview.</h1>
        <p>
          Pick a role, a company style and a model. You'll get tailored questions and honest,
          scored feedback on every answer.
        </p>
      </section>

      <form className="card form" onSubmit={start}>
        <label>
          Role or field
          <select value={form.field} onChange={(e) => update('field', e.target.value)}>
            {options.fields.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </label>

        <label>
          Company
          <input
            list="companies"
            placeholder="Type or pick, e.g. Google"
            value={form.company}
            maxLength={100}
            onChange={(e) => update('company', e.target.value)}
          />
          <datalist id="companies">
            {options.companies.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          <small className="muted">Questions follow the company's typical style, not leaked questions.</small>
        </label>

        <fieldset>
          <legend>Round type</legend>
          <div className="chips">
            {options.round_types.map((r) => (
              <button
                type="button"
                key={r}
                className={form.round_type === r ? 'chip active' : 'chip'}
                onClick={() => update('round_type', r)}
              >
                {r}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend>Difficulty</legend>
          <div className="chips">
            {options.difficulties.map((d) => (
              <button
                type="button"
                key={d}
                className={form.difficulty === d ? 'chip active' : 'chip'}
                onClick={() => update('difficulty', d)}
              >
                {d}
              </button>
            ))}
          </div>
        </fieldset>

        <label>
          <span>
            Number of questions: <strong>{form.question_count}</strong>
          </span>
          <input
            type="range"
            min={1}
            max={10}
            value={form.question_count}
            onChange={(e) => update('question_count', Number(e.target.value))}
          />
        </label>

        <label>
          AI model
          <select value={form.model_id} onChange={(e) => update('model_id', e.target.value)}>
            {models.map((m) => (
              <option key={m.id} value={m.id} disabled={!m.available}>
                {m.label} · {m.cost}
                {m.available ? '' : ' (add API key)'}
              </option>
            ))}
          </select>
          {selectedModel && <small className="muted">{selectedModel.note}</small>}
        </label>

        {error && <p className="error">{error}</p>}

        <button className="primary" type="submit" disabled={loading || !form.field}>
          {loading ? 'Preparing your questions…' : 'Start practice'}
        </button>
      </form>
    </div>
  )
}
