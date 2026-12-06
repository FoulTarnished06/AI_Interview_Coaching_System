import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { PERSONAS, type Persona } from '../components/Avatar'
import { Label } from '../components/Frame'
import Interviewer, { useInterviewerView, VIEW_LABELS, type InterviewerView } from '../components/Interviewer'
import { usePref } from '../hooks'
import { useInterviewerVoice } from '../voice'

function PhotoManager({ persona, canGenerate, hasPhoto, onChange }: {
  persona: Persona
  canGenerate: boolean
  hasPhoto: boolean
  onChange: () => void
}) {
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const name = PERSONAS[persona].name

  async function run(label: string, task: () => Promise<unknown>) {
    setBusy(label)
    setError('')
    try {
      await task()
      onChange()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="photo-manager">
      <div className="photo-actions">
        <button className="btn primary small" type="button" disabled={!canGenerate || !!busy}
          onClick={() => run('Generating… this can take up to a minute', () => api.generatePhoto(persona))}>
          {hasPhoto ? `Generate a new photo of ${name}` : `Generate a photo of ${name}`}
        </button>
        <button className="btn ghost small" type="button" disabled={!!busy} onClick={() => file.current?.click()}>Upload an image</button>
        {hasPhoto && <button className="btn ghost small danger" type="button" disabled={!!busy} onClick={() => run('Removing…', () => api.deletePhoto(persona))}>Remove</button>}
        <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" hidden
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void run('Uploading…', () => api.uploadPhoto(persona, f)) }} />
      </div>
      {!canGenerate && <p className="muted small">Generating needs an OpenAI key in backend/.env. You can upload an image you made with any AI image tool instead.</p>}
      {busy && <p className="working" role="status"><span className="spinner" />{busy}</p>}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  )
}

export default function SettingsPage() {
  const { user, setUser, logout } = useAuth()
  const navigate = useNavigate()
  const [persona, setPersona] = usePref<Persona>('persona', 'asha')
  const [view, setView] = useInterviewerView()
  const [status, setStatus] = useState<{ can_generate: boolean; photos: Record<string, boolean> } | null>(null)
  const [version, setVersion] = useState(() => Date.now())
  const [name, setName] = useState(user?.name ?? '')
  const [nameMsg, setNameMsg] = useState('')
  const [pw, setPw] = useState({ current: '', next: '' })
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const voice = useInterviewerVoice(persona)

  const refresh = () => {
    api.interviewers().then(setStatus).catch(() => undefined)
    setVersion(Date.now())
  }
  useEffect(refresh, [])

  async function saveName(e: FormEvent) {
    e.preventDefault()
    try {
      setUser(await api.updateName(name))
      setNameMsg('Name saved.')
    } catch (err) {
      setNameMsg((err as Error).message)
    }
  }

  async function savePassword(e: FormEvent) {
    e.preventDefault()
    if (pw.next.length < 8) {
      setPwMsg({ ok: false, text: 'Use at least 8 characters for the new password.' })
      return
    }
    try {
      await api.changePassword(pw.current, pw.next)
      setPw({ current: '', next: '' })
      setPwMsg({ ok: true, text: 'Password changed.' })
    } catch (err) {
      setPwMsg({ ok: false, text: (err as Error).message })
    }
  }

  return (
    <div className="wrap page-body settings">
      <div className="report-head">
        <div>
          <Label>Settings</Label>
          <h1>Your account and interviewer</h1>
        </div>
        <button className="btn ghost" type="button" onClick={async () => { await logout(); navigate('/') }}>Log out</button>
      </div>

      <section className="panel settings-interviewer">
        <Label>Interviewer</Label>
        <div className="settings-grid">
          <div className="settings-preview">
            <div className="preview-tile">
              <Interviewer persona={persona} view={view} level={voice.level} photoVersion={version} />
              <span className="name">{PERSONAS[persona].name}</span>
            </div>
            <button className="btn ghost small" type="button"
              onClick={() => (voice.speaking ? voice.stop() : void voice.speak(`Hi, I'm ${PERSONAS[persona].name}. This is how I'll sound in your interviews.`))}>
              {voice.speaking ? 'Stop' : `Hear ${PERSONAS[persona].pronoun} voice`}
            </button>
          </div>
          <div className="settings-choices">
            <fieldset className="choice">
              <legend>Who interviews you</legend>
              <div className="segmented" role="group" aria-label="Who interviews you">
                {(['asha', 'arjun'] as const).map((p) => (
                  <button key={p} type="button" aria-pressed={persona === p} onClick={() => setPersona(p)}>
                    {PERSONAS[p].name}, {PERSONAS[p].role.toLowerCase()}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="choice">
              <legend>Picture</legend>
              <div className="view-cards" role="radiogroup" aria-label="Interviewer picture">
                {(Object.keys(VIEW_LABELS) as InterviewerView[]).map((v) => (
                  <button key={v} type="button" role="radio" aria-checked={view === v} className="view-card" onClick={() => setView(v)}>
                    <span className="view-thumb"><Interviewer persona={persona} view={v} size="small" photoVersion={version} /></span>
                    <span><strong>{VIEW_LABELS[v].label}</strong><span>{VIEW_LABELS[v].hint}</span></span>
                  </button>
                ))}
              </div>
            </fieldset>

            {view === 'photo' && status && (
              <PhotoManager persona={persona} canGenerate={status.can_generate} hasPhoto={!!status.photos[persona]} onChange={refresh} />
            )}
            {view === 'photo' && status && !status.photos[persona] && (
              <p className="muted small">Until there is a photo, the plain profile picture is shown.</p>
            )}
          </div>
        </div>
      </section>

      <div className="two-col">
        <section className="panel">
          <Label>Profile</Label>
          <form className="stack-form" onSubmit={saveName}>
            <label><span>Name</span><input value={name} maxLength={80} required onChange={(e) => { setName(e.target.value); setNameMsg('') }} /></label>
            <label><span>Email</span><input value={user?.email ?? ''} disabled /></label>
            <div className="row"><button className="btn primary small" type="submit">Save name</button>{nameMsg && <span className="muted small" role="status">{nameMsg}</span>}</div>
          </form>
        </section>
        <section className="panel">
          <Label>Password</Label>
          <form className="stack-form" onSubmit={savePassword}>
            <label><span>Current password</span><input type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} required /></label>
            <label><span>New password</span><input type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} required /></label>
            <div className="row"><button className="btn primary small" type="submit">Change password</button>
              {pwMsg && <span className={pwMsg.ok ? 'muted small' : 'error-inline'} role="status">{pwMsg.text}</span>}</div>
          </form>
        </section>
      </div>
    </div>
  )
}
