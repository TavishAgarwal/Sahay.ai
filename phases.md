# Project Phases — Sahay.ai

## Phase 0 — Setup & Scoping (Day 0)
- Finalize tech stack decisions (STT/TTS vendor, LLM provider, hosting).
- Set up repo structure, CI, environment configs.
- Assign roles: Core Engine Architect, Pedagogical Logic Lead, Frontend & Compliance Specialist.
- Lock MVP scope: which languages, which accommodation flow (recommend ADHD-path for demo).

## Phase 1 — Core Conversational Loop
- Build basic voice orchestration pipeline (Pipecat + STT + LLM + TTS), no adaptation yet.
- Get a working end-to-end conversation in English (and Hindi if time allows).
- Validate latency is within an acceptable range before adding complexity.

## Phase 2 — Correction & Difficulty Engine
- Build context-aware correction logic (error detection + explanation generation).
- Build basic proficiency tracking (heuristic/Elo-style scorer per skill).
- Wire difficulty adjustment into the LLM system prompt.

## Phase 3 — Accessibility Layer
- Implement cognitive-load middleware (pause/latency/disfluency tracking → prompt modification).
- Implement one full accommodation flow end-to-end (ADHD: chunked sessions, immediate feedback, streak UI).
- Stub or partially implement dyslexia phonological correction if time allows.

## Phase 4 — Practice Engine
- Implement error logging from conversation sessions.
- Integrate FSRS scheduler; build practice-set retrieval logic.
- Build a minimal dashboard showing Difficulty/Stability/Retrievability updating.

## Phase 5 — Compliance Layer
- Build age-gate at onboarding.
- Build (or convincingly stub) verifiable parental consent flow.
- Implement tracking kill-switch for minor accounts (even if just a config flag for demo purposes).

## Phase 6 — Polish & Demo Prep
- End-to-end run-through of the full demo script.
- Fix highest-risk failure points (latency spikes, STT misfires on code-switching).
- Build the roadmap slide explicitly listing what's NOT built (Tier 2/3 languages, full dyslexia flow, legal review, on-device execution).
- Rehearse the live demo sequence: compliance gate → Hinglish conversation → hesitation/turn-taking demo → cognitive-load adaptation trigger → practice dashboard.

## Phase 7 — Buffer
- Reserve time for the inevitable last-mile bugs (audio permissions, API rate limits, demo-day network issues).
- Have a fallback pre-recorded demo clip in case live voice fails on stage.