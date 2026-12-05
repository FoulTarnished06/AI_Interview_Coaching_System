# AI Interview Coaching System

An AI interview coach that interviews you on your own resume, challenges your answers with follow-ups, and shows exactly what to improve.

## Features

**Working now**
- Choose a role, a company style, a round type (HR, Technical, Behavioural or Mixed), a difficulty and the number of questions
- Choose the AI model that runs the interview
- Get tailored questions and type your answers
- Each answer is scored from 0 to 10 on relevance, correctness, structure, depth and clarity, with strengths, things to improve, missed points and a stronger version of your answer
- An interview report with average scores by skill and what to practise next
- Interview history saved in PostgreSQL

**Planned**
- Voice answers with speaking pace, filler words, pauses and pitch analysis
- Questions based on your uploaded resume, and follow-up questions
- Mock interview mode with a talking avatar and camera-based eye contact tracking
- Charts and progress across interviews

## Supported models

| Provider | Models | Key in `.env` |
|---|---|---|
| Demo (offline) | Sample questions and rule-based scoring | none |
| OpenAI | GPT-6.2 Sol, GPT-6.2 Astra | `OPENAI_API_KEY` |
| Google | Gemini 4 Argon | `GEMINI_API_KEY` |
| Groq | Llama 3.3 70B | `GROQ_API_KEY` |
| Anthropic | Claude Haiku 5.5, Sonnet 5.5, Opus 5.5 | `ANTHROPIC_API_KEY` |
| Ollama (local) | Llama 3.2 | `OLLAMA_ENABLED=true` |

A model is selectable once its key is set. To add or change models, edit `backend/app/llm/models.json`.

## Tech stack

- **Frontend:** React, TypeScript, Vite
- **Backend:** Python, FastAPI, SQLAlchemy
- **Database:** PostgreSQL on Neon (falls back to a local SQLite file when no database URL is set)

## Running locally

You need Python 3.11 or later and Node.js 20 or later.

### 1. Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate          # Windows
# source .venv/bin/activate     # macOS / Linux
pip install -r requirements.txt
copy .env.example .env          # Windows  (cp on macOS / Linux)
uvicorn app.main:app --reload --port 8000
```

Open `backend/.env` and add your database URL and the API keys you have. API docs are at http://localhost:8000/docs.

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

### Database (free PostgreSQL)

1. Create a free project at [neon.com](https://neon.com).
2. Copy the connection string.
3. Paste it as `DATABASE_URL` in `backend/.env`.

Tables are created automatically when the backend starts.

## Project structure

```
backend/
  app/
    llm/          model providers and the model list
    routers/      API endpoints
    services/     question generation and answer scoring
    models.py     database tables
frontend/
  src/
    pages/        setup, practice, report and history screens
    components/   score bars and feedback panel
```
