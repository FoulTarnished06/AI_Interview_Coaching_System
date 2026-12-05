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

export interface Feedback {
  strengths: string[]
  improvements: string[]
  missed_points: string[]
  improved_answer: string
}

export interface Answer {
  text: string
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

export interface InterviewSession {
  id: string
  field: string
  company: string
  round_type: string
  difficulty: string
  model_id: string
  mode: string
  status: string
  created_at: string
  questions: Question[]
}

export interface SessionSummary {
  id: string
  field: string
  company: string
  round_type: string
  difficulty: string
  model_id: string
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
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(path, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
    })
  } catch {
    throw new Error('Cannot reach the backend. Is the API server running on port 8000?')
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    const detail = body?.detail
    throw new Error(typeof detail === 'string' ? detail : `Request failed (${res.status})`)
  }
  return res.status === 204 ? (undefined as T) : res.json()
}

export const api = {
  options: () => request<Options>('/api/options'),
  models: () => request<ModelOption[]>('/api/models'),
  listSessions: () => request<SessionSummary[]>('/api/sessions'),
  getSession: (id: string) => request<InterviewSession>(`/api/sessions/${id}`),
  createSession: (body: NewSession) =>
    request<InterviewSession>('/api/sessions', { method: 'POST', body: JSON.stringify(body) }),
  submitAnswer: (sessionId: string, questionId: string, text: string) =>
    request<Question>(`/api/sessions/${sessionId}/questions/${questionId}/answer`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    }),
  deleteSession: (id: string) => request<void>(`/api/sessions/${id}`, { method: 'DELETE' }),
}
