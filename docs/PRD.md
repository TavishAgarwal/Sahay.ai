# Product Requirements Document (PRD) — Sahay.ai

## 1. Overview
Sahay.ai is an AI-powered language learning tutor that adapts to a learner's proficiency **and** cognitive/learning profile. It targets Track 05 (AI Language Learning Tutor) with a differentiator: built-in accommodations for ADHD, dyslexia, and other learning differences, across English, Hindi, Spanish, German, French, and Indian regional languages.

## 2. Problem Statement
Mainstream language apps assume a neurotypical learner with sustained attention and standard text processing. Learners with ADHD, dyslexia, or auditory processing differences are forced to adapt to the tool instead of the tool adapting to them, leading to high dropout in this segment.

## 3. Goals
- Hold real, low-latency conversations at the learner's level.
- Correct mistakes with context-aware, modality-appropriate explanations.
- Adjust difficulty dynamically as proficiency improves.
- Generate personalized practice sets from past mistakes (spaced repetition).
- Provide genuine, evidence-based accommodations for ADHD and dyslexia — not cosmetic ones.
- Be compliant-by-design for a user base that may include minors (India, DPDP Act Section 9).

## 4. Non-Goals (for MVP)
- Clinical diagnosis or classification of any learning disability.
- Full support for Tier 3 (Indian regional) languages — roadmap only.
- On-device inference / full offline mode.
- Parent/teacher dashboards beyond a minimal consent flow.

## 5. Target Users
| Persona | Description | Key need |
|---|---|---|
| Neurotypical adult learner | Learning a new language for travel/work | Fast, natural conversation practice |
| Learner with ADHD | Struggles with long sessions, delayed feedback | Short sessions, immediate feedback, low friction |
| Learner with dyslexia | Struggles with reading/spelling accuracy | Audio-first interaction, phonological correction, no spelling penalty |
| Minor learner (under 18, India) | School-age user, parent/guardian involved | Verifiable parental consent, no behavioral tracking |

## 6. Core Features (MVP)
1. **Conversational tutor** — real-time voice + text chat in the target language, level-aware.
2. **Context-aware correction engine** — explains mistakes in a style matched to the learner's profile (short/audio for ADHD, phonetic breakdown for dyslexia).
3. **Adaptive difficulty engine** — proficiency tracked per skill (vocab, grammar, listening); difficulty scales up/down.
4. **Dynamic cognitive-load adaptation** — infers attentional load from pause duration, response latency, and disfluency; adjusts response length/pace automatically (no manual toggle needed).
5. **Practice-set generator** — logs errors, schedules spaced review using FSRS.
6. **Accessibility layer** — audio-first mode, adjustable TTS speed, phonetic input acceptance, chunked micro-lessons.
7. **Compliance gate** — age check → verifiable parental consent flow for minors; no tracking/ads for minor accounts.

## 7. Language Coverage
- **Tier 1 (full support, live demo):** English, Hindi (incl. Hinglish code-switching), Spanish
- **Tier 2 (LLM support, TTS quality varies):** German, French
- **Tier 3 (roadmap only):** Tamil, Bengali, Marathi, Telugu, Punjabi

## 8. Success Metrics (hackathon-scoped)
- Live demo: sub-second perceived response latency in a voice conversation.
- Demonstrated adaptation event (cognitive-load trigger visibly changes agent behavior).
- At least one full accommodation flow working end-to-end (recommend ADHD path).
- Practice set generated and re-scheduled correctly from a mock error log.

## 9. Constraints
- Hackathon timeline — scope must fit a working core loop, not a full product.
- Regional language TTS/STT quality is a known weak point; do not demo unverified.
- No clinical claims anywhere in product copy or pitch.

## 10. Open Questions
- Which STT/TTS vendor for Tier 1 (Sarvam AI vs. alternatives) — needs a cost/latency bake-off.
- Exact consent verification method (DigiLocker vs. OTP) — likely stubbed for demo.