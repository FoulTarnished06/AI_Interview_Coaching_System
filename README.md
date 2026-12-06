# AI Interview Coaching System

An AI interview coach that interviews you on your own resume, challenges your answers with follow-ups, and shows exactly what to improve.

## Features

**Accounts**
- Sign up and log in with email and password; each person only sees their own sessions
- Passwords are hashed with bcrypt; the login is an HTTP-only cookie that lasts 7 days
- Settings for your name, password and interviewer

**Practice mode**
- Describe the interview in one sentence: role, company style, round type, difficulty, number of questions and AI model
- **Tailor it to you:** upload your resume (PDF or text) and paste the job description; questions then come from your own projects and the job's requirements
- Answer each question by speaking or typing, with live progress while your answer is transcribed and reviewed
- Your answer comes back marked up: strong lines underlined, filler words crossed out, vague claims highlighted, with notes in the margin
- Scores from 0 to 10 on relevance, correctness, structure, depth and clarity, plus a stronger version of your own answer
- **Ask me a follow-up:** a new question that digs into what you just said
- **Try again:** answer again and see the change against your last try, skill by skill

**Voice analysis** (spoken answers)
- Transcribed on your own computer with Whisper, free and private
- Speaking pace, filler words, long pauses, pitch variation and an overall delivery score
- Catches hesitation sounds ("um", "uh") even when speech-to-text leaves them out, by listening for steady voiced sounds between and inside words
- A timeline of the answer showing where the pauses and filler words happened

**Mock interview mode**
- Feels like a video call: choose Asha or Arjun, shown as a plain profile picture (default), an illustration, or an AI-generated photo you create or upload
- The interviewer reads each question aloud in a natural voice, with captions
- Optional follow-up questions based on your answers, like a real interviewer
- You answer on camera; the camera checks how often you face the screen (video is never recorded or uploaded)
- One full report at the end

**Reports and progress**
- Report card by skill, a skills chart compared with your previous session, and what to practise next
- **Save as PDF** for any report
- Progress chart across sessions and a daily warm-up question
- Light (Linen) and dark (Evening) themes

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
- **Speech to text:** faster-whisper, running locally
- **Text to speech:** OpenAI `gpt-4o-mini-tts`, or Kokoro running locally
- **Face tracking:** MediaPipe Face Landmarker, running in the browser
- **Accounts:** bcrypt password hashing and signed JWT login cookies
- **Tests:** pytest (`cd backend`, then `.venv\Scripts\python -m pytest`)

## Running locally

**Quickest way (Windows):** from the project folder run

```
powershell -ExecutionPolicy Bypass -File setup.ps1
powershell -ExecutionPolicy Bypass -File start.ps1
```

On macOS or Linux use `bash setup.sh` and `bash start.sh`. Full instructions, the list of dependencies and fixes for common problems are in [HOW_TO_RUN.txt](HOW_TO_RUN.txt).

### Step by step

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

The first time the backend starts, it downloads the speech-to-text model (about 150 MB) and the Kokoro voice model (about 350 MB, into `backend/models/`). After that, spoken answers take a few seconds to analyse, and each interviewer line is generated once and then cached.

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 in Chrome or Edge. Voice answers and the mock interview need microphone and camera access.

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
    services/     question generation, answer scoring and speech analysis
    models.py     database tables
frontend/
  src/
    pages/        landing, app home, setup, practice, mock interview, report and progress
    components/   marked-up answer, voice timeline, charts and the interviewers
    layout/       app header, theme switch and phone menu
docs/design/      design plans and the clickable mockups
```
