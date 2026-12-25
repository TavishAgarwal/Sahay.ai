# Sahay.ai

Sahay.ai is an inclusive AI language-learning tutor. It combines a low-latency Pipecat voice loop with structured feedback, adaptive pacing, learning-preference modes, FSRS practice scheduling, and a DPDP-aware onboarding design. The product language is intentionally bounded: it is **designed with DPDP Section 9 in mind**, not presented as legally reviewed or fully DPDP compliant.

## Repository layout

| Path | Purpose |
|---|---|
| `apps/web` | Next.js, TypeScript, and Tailwind frontend with onboarding, conversation, practice, dashboard, parent-information, and roadmap screens |
| `apps/server` | Python FastAPI backend with Pipecat WebRTC voice orchestration, PostgreSQL persistence, compliance routes, FSRS routes, and demo-safe provider admission controls |
| `packages/shared-types` | Mirrored TypeScript and Pydantic models for learner profiles, messages, corrections, practice items, and consent records |
| `docs` | Product, architecture, design, rules, demo runbook, provider-limit plan, and phase documentation |
| `scripts` | Offline readiness, compliance, cognitive-load, proficiency, FSRS, maturity, and optional live Hinglish checks |

## Prerequisites

Use Node.js 22 or newer, Python 3.11 or newer, Docker Desktop with Compose, and a PostgreSQL-capable local Docker runtime. The presentation machine used for the current demo is a Mac with Google Chrome and Safari installed. A microphone is required for the live voice flow.

## Local setup

From the repository root, create a local environment file and fill in the provider values:

```bash
cp .env.example .env
```

At minimum, configure `OPENAI_API_KEY`, `SARVAM_API_KEY`, `DATABASE_URL`, `SARVAM_VOICE_ID`, `NEXT_PUBLIC_VOICE_SERVER_URL`, `NEXT_PUBLIC_API_BASE_URL`, and `WEB_ORIGIN`. Never commit `.env` or paste provider keys into source files.

Start PostgreSQL and install dependencies:

```bash
docker compose up -d
npx --yes pnpm install
python3 -m venv apps/server/.venv
apps/server/.venv/bin/pip install -r apps/server/requirements-dev.txt
```

Apply the schema using the PostgreSQL client available in the container or your local environment:

```bash
docker compose exec -T postgres psql -U sahay -d sahay < apps/server/src/db/schema.sql
```

Optionally add sample practice items, so `/practice` and `/dashboard` have content before the first voice session. They belong to the shared demo learner, which is used without sign-in when `ALLOW_DEMO_CONSENT=true`:

```bash
PYTHONPATH=apps/server apps/server/.venv/bin/python scripts/seed_practice_data.py
```

Run the backend in one terminal:

```bash
PYTHONPATH=apps/server apps/server/.venv/bin/uvicorn src.main:app --app-dir apps/server --reload --port 8000
```

Run the frontend in another terminal:

```bash
npx --yes pnpm --dir apps/web dev
```

Open `http://localhost:3000`. The browser must be allowed to use the microphone. For a production-style frontend check, use `npx --yes pnpm --dir apps/web build`.

## Demo flow

Use [`docs/demo-runbook.md`](docs/demo-runbook.md) for the judge walkthrough. It covers the DOB gate, the clearly labeled demo parental-consent stub, code-mixed Hinglish, deliberate hesitation, cognitive-load adaptation, and the FSRS practice/dashboard view. Press `Alt+J` or use the visible Judge mode control to reveal latency and adaptation telemetry without exposing it in the default learner view.

The roadmap at `/roadmap` explicitly states what is not built: additional language tiers, a full phonetic learning scaffold, formal legal review, production consent verification, and on-device execution.

## Validation commands

```bash
apps/server/.venv/bin/ruff check apps/server/src packages/shared-types/src/models.py scripts
apps/server/.venv/bin/mypy apps/server/src
npx --yes pnpm --dir apps/web lint
npx --yes pnpm --dir apps/web exec tsc --noEmit
npx --yes pnpm --dir apps/web build
PYTHONPATH=apps/server apps/server/.venv/bin/python scripts/test_compliance.py
PYTHONPATH=apps/server apps/server/.venv/bin/python scripts/test_cognitive_load.py
PYTHONPATH=apps/server apps/server/.venv/bin/python scripts/test_proficiency.py
PYTHONPATH=apps/server apps/server/.venv/bin/python scripts/test_fsrs_week.py
PYTHONPATH=apps/server apps/server/.venv/bin/python scripts/test_regression_contracts.py
PYTHONPATH=apps/server apps/server/.venv/bin/python scripts/test_security_hardening.py
PYTHONPATH=apps/server apps/server/.venv/bin/python scripts/test_provider_limits.py
PYTHONPATH=apps/server apps/server/.venv/bin/python scripts/demo_readiness.py
```

The Hinglish STT harness is intentionally optional because it needs a real audio fixture and live Sarvam AI credentials:

```bash
HINGLISH_AUDIO_PATH=/path/to/fixture.wav \
HINGLISH_EXPECTED="I want to practice English today" \
PYTHONPATH=apps/server apps/server/.venv/bin/python scripts/test_hinglish_stt.py
```

## Important boundaries

The parental-consent implementation is an explicitly labeled demo stub. Tracking is gated for minor profiles. Accommodation controls are framed as **learning preferences** and adjust pacing, transcript density, correction presentation, and audio support; they are not diagnosis or treatment features. See [`KNOWN_ISSUES.md`](KNOWN_ISSUES.md) for rough edges to mention if a judge asks.
