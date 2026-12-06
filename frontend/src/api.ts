export interface ModelOption {
  id: string
  label: string
  provider: string
  model: string
  cost: string
  note: string
  available: boolean
}

export interface Options {
  fields: string[]
  companies: string[]
  round_types: string[]
  difficulties: string[]
}

export type Rubric = 'relevance' | 'correctness' | 'structure' | 'depth' | 'clarity'
export const RUBRIC: Rubric[] = ['relevance', 'correctness', 'structure', 'depth', 'clarity']

export type AnnotationKind = 'strong' | 'cut' | 'vague'

export interface Annotation {
  start: number
  end: number
  kind: AnnotationKind
  quote: string
  note: string
}

export interface Feedback {
  strengths: string[]
  improvements: string[]
  missed_points: string[]
  improved_answer: string
  annotations?: Annotation[]
  previous_attempt?: { overall_score: number; scores: Record<Rubric, number>; source: string; created_at: string | null }
}

export interface VoiceMetrics {
  duration_sec: number
  speaking_sec: number
  word_count: number
  wpm: number
  filler_count: number
  fillers: { word: string; start: number; kind?: 'word' | 'sound' }[]
  pauses: { start: number; end: number }[]
  pitch_hz: number | null
  pitch_variation: number | null
  pitch_label: string
  volume_variation_db: number | null
  scores: Record<string, number>
  voice_score: number
  tips: string[]
}

export interface Answer {
  text: string
  source: 'text' | 'voice'
  voice_metrics: VoiceMetrics | null
  overall_score: number
  scores: Record<Rubric, number>
  feedback: Feedback
  created_at: string
}

export interface Question {
  id: string
  position: number
  text: string
  category: string
  ideal_points: string[]
  kind: 'main' | 'follow_up'
  parent_id: string | null
  answer: Answer | null
}

export type Mode = 'practice' | 'mock'

export interface InterviewSession {
  id: string
  field: string
  company: string
  round_type: string
  difficulty: string
  model_id: string
  mode: Mode
  status: string
  created_at: string
  mock_metrics: { eye_contact_pct: number | null; duration_sec: number } | null
  has_resume: boolean
  has_job_description: boolean
  notes: string | null
  questions: Question[]
}

export interface SessionSummary {
  id: string
  field: string
  company: string
  round_type: string
  difficulty: string
  model_id: string
  mode: Mode
  status: string
  created_at: string
  answered: number
  total: number
  average_score: number | null
}

export interface NewSession {
  field: string
  company: string
  round_type: string
  difficulty: string
  model_id: string
  question_count: number
  mode: Mode
  resume_text?: string
  job_description?: string
  notes?: string
}

export interface User {
  id: string
  name: string
  email: string
  created_at: string
}

export interface SpeechAnalysis {
  transcript: string
  metrics: VoiceMetrics
}

/** Fired when the server says the login has expired, so the app can send you to the login page. */
export const SIGNED_OUT_EVENT = 'coach:signed-out'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(path, { credentials: 'same-origin', ...init })
  } catch {
    throw new Error("Can't reach the server. Check that the backend is running on port 8000.")
  }
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('/api/auth/')) window.dispatchEvent(new Event(SIGNED_OUT_EVENT))
    const body = await res.json().catch(() => null)
    const detail = body?.detail
    const message = typeof detail === 'string' ? detail
      : Array.isArray(detail) ? readableValidation(detail)
      : `Request failed (${res.status}). Try again.`
    throw new ApiError(message, res.status)
  }
  return res.status === 204 ? (undefined as T) : res.json()
}

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

function readableValidation(detail: { loc?: string[]; msg?: string }[]): string {
  const first = detail[0]
  const field = first?.loc?.[first.loc.length - 1]
  if (field === 'email') return 'Enter a valid email address.'
  if (field === 'password' || field === 'new_password') return 'Use at least 8 characters for your password.'
  if (field === 'name') return 'Enter your name.'
  return first?.msg ? `Check the form: ${first.msg}` : 'Check the form and try again.'
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

const audioForm = (audio: Blob) => {
  const form = new FormData()
  const ext = audio.type.includes('mp4') ? 'mp4' : audio.type.includes('ogg') ? 'ogg' : 'webm'
  form.append('audio', audio, `answer.${ext}`)
  return form
}

export const api = {
  // Account
  me: () => request<User>('/api/auth/me'),
  register: (name: string, email: string, password: string) => request<User>('/api/auth/register', json('POST', { name, email, password })),
  login: (email: string, password: string) => request<User>('/api/auth/login', json('POST', { email, password })),
  logout: () => request<void>('/api/auth/logout', { method: 'POST' }),
  updateName: (name: string) => request<User>('/api/auth/me', json('PATCH', { name })),
  changePassword: (current_password: string, new_password: string) =>
    request<void>('/api/auth/password', json('POST', { current_password, new_password })),

  // Setup
  options: () => request<Options>('/api/options'),
  models: () => request<ModelOption[]>('/api/models'),
  readResume: (file: File) => {
    const form = new FormData()
    form.append('file', file)
    return request<{ text: string; characters: number }>('/api/resume/read', { method: 'POST', body: form })
  },

  // Sessions
  listSessions: () => request<SessionSummary[]>('/api/sessions'),
  getSession: (id: string) => request<InterviewSession>(`/api/sessions/${id}`),
  createSession: (body: NewSession) => request<InterviewSession>('/api/sessions', json('POST', body)),
  submitAnswer: (sessionId: string, questionId: string, text: string, voice?: SpeechAnalysis) =>
    request<Question>(`/api/sessions/${sessionId}/questions/${questionId}/answer`,
      json('POST', voice ? { text, source: 'voice', voice_metrics: voice.metrics } : { text })),
  analyseSpeech: (audio: Blob) => request<SpeechAnalysis>('/api/speech/analyse', { method: 'POST', body: audioForm(audio) }),
  submitVoice: (sessionId: string, questionId: string, audio: Blob) =>
    request<Question>(`/api/sessions/${sessionId}/questions/${questionId}/voice`, { method: 'POST', body: audioForm(audio) }),
  addFollowUp: (sessionId: string, questionId: string) =>
    request<InterviewSession>(`/api/sessions/${sessionId}/questions/${questionId}/follow-up`, { method: 'POST' }),
  saveMockMetrics: (sessionId: string, metrics: { eye_contact_pct: number | null; duration_sec: number }) =>
    request<InterviewSession>(`/api/sessions/${sessionId}/mock-metrics`, json('PUT', metrics)),
  deleteSession: (id: string) => request<void>(`/api/sessions/${id}`, { method: 'DELETE' }),

  // Interviewer photos
  interviewers: () => request<{ can_generate: boolean; photos: Record<string, boolean> }>('/api/interviewers'),
  generatePhoto: (persona: string) => request<{ ok: boolean }>(`/api/interviewers/${persona}/photo/generate`, { method: 'POST' }),
  uploadPhoto: (persona: string, file: File) => {
    const form = new FormData()
    form.append('image', file)
    return request<{ ok: boolean }>(`/api/interviewers/${persona}/photo`, { method: 'POST', body: form })
  },
  deletePhoto: (persona: string) => request<void>(`/api/interviewers/${persona}/photo`, { method: 'DELETE' }),
  photoUrl: (persona: string, version = 0) => `/api/interviewers/${persona}/photo?v=${version}`,
}
