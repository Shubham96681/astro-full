# Astro Full

Monorepo for the AstroNext platform.

## Structure

- **`astronext3/`** — Next.js frontend (App Router, BFF API routes)
- **`astro-backend/`** — FastAPI backend (PayU, auth, astrologers, enrolment)

## Quick start

### Backend

```bash
cd astro-backend
python -m venv venv
venv\Scripts\activate   # Windows
pip install -r requirements.txt
cp .env.example .env    # fill in credentials
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### Frontend

```bash
cd astronext3
npm install
cp .env.local.example .env.local
npm run dev
```

Open http://localhost:3000
