# Architecture — Sahay.ai

## 1. High-Level App Flow
1. User opens app → onboarding (age check → consent flow if minor).
2. User selects target language + optional accessibility profile (ADHD-mode / dyslexia-mode / standard).
3. User enters a conversation session (voice or text).
4. Audio/text streams into the orchestration pipeline → transcription → LLM (conversational agent) → correction engine (if error detected) → TTS/text response back to user.
5. Behavioral signals (pause length, latency, disfluency) are tracked in parallel and can trigger a live adaptation of the agent's response style.
6. Errors are tagged and written to the practice-log store.
7. After session, spaced-repetition scheduler updates review intervals; practice sets surface on next login.

## 2. System Diagram (textual)
[Client: Web/Mobile]
|
|--(audio/text)--> [Voice Orchestration Layer: Pipecat / WebRTC]
| |
| v
| [STT: streaming transcription]
| |
| v
| [Cognitive-Load Middleware] --(load metrics)--> [Prompt Modifier]
| |
| v
| [LLM Conversational Agent] <---- [Learner Profile Store]
| |
| +-----------+-----------+
| v v
| [Correction Engine] [Practice-Set Generator (FSRS)]
| | |
| v v
| [TTS: Sarvam / equivalent] [Practice DB]
| |
<-----------(audio/text response)----+

## 3. Core Modules
- **Voice Orchestration Layer** — handles real-time audio in/out, turn-taking, barge-in. (Pipecat over WebRTC/WebSocket)
- **STT/TTS** — Tier 1 languages via Indic-optimized models; Tier 2 via general multilingual TTS.
- **Cognitive-Load Middleware** — computes rolling metrics (pause duration, latency, disfluency rate) and decides when to modify the system prompt.
- **Conversational Agent** — LLM call with dynamic system prompt (proficiency level + accessibility profile + current load state).
- **Correction Engine** — post-processes agent output / detected errors into a modality-appropriate explanation (short text, audio breakdown, phoneme map).
- **Practice-Set Generator** — FSRS-based scheduler; reads/writes to practice log DB.
- **Learner Profile Store** — proficiency vector, accessibility preferences, consent status.
- **Compliance Layer** — age gate, consent flow, tracking kill-switch for minors.

## 4. Suggested Folder / File Structure
sahay-ai/
├── apps/
│ ├── web/ # frontend (React/Next.js)
│ │ ├── src/
│ │ │ ├── components/
│ │ │ │ ├── chat/
│ │ │ │ ├── onboarding/
│ │ │ │ ├── accessibility/
│ │ │ │ └── dashboard/
│ │ │ ├── pages/ or app/
│ │ │ ├── hooks/
│ │ │ ├── lib/
│ │ │ └── styles/
│ │ └── package.json
│ └── server/ # backend
│ ├── src/
│ │ ├── orchestration/ # Pipecat pipeline setup
│ │ ├── agent/ # LLM prompt construction, conversation logic
│ │ ├── correction/ # correction engine logic
│ │ ├── cognitive_load/ # load inference middleware
│ │ ├── practice/ # FSRS scheduler
│ │ ├── compliance/ # consent flow, age gate, tracking kill-switch
│ │ ├── profiles/ # learner profile CRUD
│ │ ├── db/ # models, migrations
│ │ └── routes/
│ ├── requirements.txt / package.json
│ └── main.py / index.ts
├── packages/
│ └── shared-types/ # shared TS/py types between web & server
├── scripts/
│ └── seed_practice_data.py
├── docs/
│ ├── PRD.md
│ ├── architecture.md
│ ├── rules.md
│ ├── phases.md
│ └── design.md
└── README.md

## 5. Tech Stack
| Layer | Choice | Notes |
|---|---|---|
| Frontend | React / Next.js | Fast to build, good WebRTC support |
| Voice orchestration | Pipecat (Python) | Low-latency, WebRTC/WebSocket native |
| STT/TTS (Tier 1) | Sarvam AI (or equivalent Indic-tuned provider) | Needs bake-off before committing |
| STT/TTS (Tier 2) | General multilingual provider (e.g. ElevenLabs/Azure) | Verify German/French quality |
| LLM | Claude / GPT via API | System-prompt-driven adaptation |
| Backend | Python (FastAPI) or Node (Express) | Match to Pipecat if Python chosen |
| Database | PostgreSQL | Learner profiles, practice logs, consent records |
| Spaced repetition | FSRS (open-source Python impl) | Replaces SM-2 |
| Auth | Standard email/OAuth + custom age-gate layer | Consent flow is custom, not off-the-shelf |
| Hosting | Vercel (frontend) + Render/Fly.io (backend) | Fast to deploy for hackathon timeline |

## 6. Data Flow Notes
- Cognitive-load metrics are computed server-side per turn, never stored as a "diagnosis" — only as a rolling session-level adaptation signal.
- Consent records are stored immutably, separate from general user data, with their own access controls.