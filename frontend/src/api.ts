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
}

export interface VoiceMetrics {
  duration_sec: number
  speaking_sec: number
  word_count: number
  wpm: number
  filler_count: number
  fillers: { word: string; start: number }[]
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
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(path, init)
  } catch {
    throw new Error("Can't reach the server. Check that the backend is running on port 8000.")
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    const detail = body?.detail
    throw new Error(typeof detail === 'string' ? detail : `Request failed (${res.status}). Try again.`)
  }
  return res.status === 204 ? (undefined as T) : res.json()
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

export const api = {
  options: () => request<Options>('/api/options'),
  models: () => request<ModelOption[]>('/api/models'),
  listSessions: () => request<SessionSummary[]>('/api/sessions'),
  getSession: (id: string) => request<InterviewSession>(`/api/sessions/${id}`),
  createSession: (body: NewSession) => request<InterviewSession>('/api/sessions', json('POST', body)),
  submitAnswer: (sessionId: string, questionId: string, text: string) =>
    request<Question>(`/api/sessions/${sessionId}/questions/${questionId}/answer`, json('POST', { text })),
  submitVoice: (sessionId: string, questionId: string, audio: Blob) => {
    const form = new FormData()
    const ext = audio.type.includes('mp4') ? 'mp4' : audio.type.includes('ogg') ? 'ogg' : 'webm'
    form.append('audio', audio, `answer.${ext}`)
    return request<Question>(`/api/sessions/${sessionId}/questions/${questionId}/voice`, { method: 'POST', body: form })
  },
  saveMockMetrics: (sessionId: string, metrics: { eye_contact_pct: number | null; duration_sec: number }) =>
    request<InterviewSession>(`/api/sessions/${sessionId}/mock-metrics`, json('PUT', metrics)),
  deleteSession: (id: string) => request<void>(`/api/sessions/${id}`, { method: 'DELETE' }),
}
