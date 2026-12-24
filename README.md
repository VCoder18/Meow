# Meow

Meow is the working repository for DZ-StageTrack, an internship and PFE portal for Algerian students and companies: structured student CV, school-targeted offers, one-click applications with a guarded status flow, an explainable skill match score, a company application pipeline, GitHub profile enrichment and a seeded demo database.

## Setup

Requirements: Python 3.10+ and Node.js 18+.

From the repository root, run one command:

```bash
python run.py
```

On Windows, if `python` is not on PATH, use `py run.py`.

That command does everything on its own:

- creates the backend virtual environment and installs Python dependencies
- installs the frontend dependencies
- creates and seeds the local SQLite database with demo accounts, schools, offers and applications
- starts the FastAPI backend and the React frontend
- opens the app in your browser

The first run takes a few minutes because it installs dependencies. Later runs start in seconds. Press `Ctrl+C` in the terminal to stop both servers.

Demo accounts:

| Role | Email | Password |
| --- | --- | --- |
| Student | `amine@stagetrack.dz` | `Student123!` |
| Company | `company@stagetrack.dz` | `Company123!` |

The launcher picks port `8000` for the API and `5173` for the web app, or the next free port if one is busy, and prints the exact URLs when the app is ready. Pass `--no-browser` to skip opening the browser: `python run.py --no-browser`.

## Features

- Student and company accounts with JWT authentication and role checks
- Structured student profile: education, experience, skills, printable CV preview and GitHub enrichment
- Company profile and offer management: publish, edit, close, expiry and targeting by partner schools
- Offer search and detail pages with match information
- One-click applications, duplicate protection and an explicit status state machine
- Explainable compatibility score based on normalized skills
- Company pipeline for reviewing applications and following candidates
- CSV and JSON import for schools and specialties with a rejection report
- Demo seed data, API docs at `/docs` and a `/health` endpoint for hosted cold starts

## Stack

- Backend: FastAPI, SQLAlchemy 2, Alembic, Pydantic, PostgreSQL in production and SQLite locally, pytest, ruff and black
- Frontend: React 18, Vite, TypeScript, Tailwind CSS and React Router
- CI: GitHub Actions running backend lint and tests plus frontend lint and build
- Hosting blueprint: Render for the API, Vercel for the frontend and Neon or Supabase for PostgreSQL

## Project layout

```text
.
├── run.py                  one-command local launcher
├── backend/                FastAPI app, models, migrations, seed and tests
├── frontend/               React + Vite + TypeScript application
├── docs/                   ADR, UML, sprint reports and deployment guide
├── .github/workflows/ci.yml
├── docker-compose.yml      API + PostgreSQL with Docker
├── render.yaml             Render blueprint
└── .env.example            backend environment variables template
```

## Configuration

The one-command launcher works without any configuration and stores local data in `backend/stagetrack.db`.

To customize the backend, copy `.env.example` to `backend/.env`. Useful variables:

| Variable | Default | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | empty (SQLite file) | PostgreSQL URL such as `postgresql+psycopg://user:password@host:5432/stagetrack` |
| `JWT_SECRET` | dev value | JWT signing secret, required in production |
| `CORS_ORIGINS` | local Vite origins | Comma-separated allowed frontend origins |
| `GITHUB_TOKEN` | empty | Raises the GitHub API rate limit used by profile enrichment |
| `ADMIN_TOKEN` | empty | Enables `POST /api/admin/schools/import` when set |

For the backend only, `AUTO_CREATE=1` creates tables on startup. Production deployments should set `AUTO_CREATE=0` and run `alembic upgrade head`.

## Tests and checks

The same checks run in GitHub Actions:

```bash
cd backend
.venv/Scripts/python -m pytest -q      # Windows
.venv/bin/python -m pytest -q          # macOS and Linux
```

Frontend checks:

```bash
cd frontend
npm run lint
npm run build
```

Backend lint and formatting (with the virtual environment active):

```bash
ruff check .
black --check .
```

## Docker

To run the API with PostgreSQL:

```bash
docker compose up --build
```

The API is then available at `http://localhost:8000`.

## Deployment

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the free deployment path using Neon or Supabase, Render and Vercel. `render.yaml` is ready for the API blueprint.
