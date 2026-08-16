# Rules — What to Use / What to Avoid

## Use
- **FSRS** (Free Spaced Repetition Scheduler) for all spaced-repetition scheduling.
- **Pipecat** (or an equivalent low-latency voice orchestration framework) for the voice pipeline — not raw REST cascading.
- **Streaming STT/TTS** wherever possible; avoid full-utterance-only transcription.
- **Indic-tuned STT/TTS models** for Hindi and Hinglish (code-switching) — not generic multilingual models.
- **Server-side, behavior-inferred cognitive load** (pauses, latency, disfluency) as the adaptation signal.
- **Evidence-based accommodations only** — Orton-Gillingham-style phonological correction for dyslexia; chunked sessions + immediate feedback for ADHD.
- **Explicit, bounded claims** in all copy and pitch material — "accommodation design," never "treats" or "diagnoses."
- **Immutable, separately-stored consent records** for any minor user.
- **Tiered language rollout**, clearly labeled by confidence level (Tier 1/2/3).

## Avoid
- **Dyslexia-friendly fonts as a primary accommodation.** Evidence does not support meaningful benefit; do not present as a core feature.
- **Static, one-time self-report questionnaires** as the sole basis for accessibility defaults — treat as an initial default only, not ground truth.
- **Naive cascading voice pipelines** (sequential VAD → STT → LLM → TTS with no concurrency) — latency will break the ADHD-friendly conversational experience.
- **SM-2 or other single-rule spaced-repetition heuristics** — use FSRS instead.
- **Any clinical or diagnostic framing** — no "detects ADHD," "diagnoses dyslexia," or similar language anywhere in product or pitch.
- **Behavioral tracking, profiling, or targeted advertising for any user under 18** — hard rule, not a toggle.
- **Treating a checkbox as consent verification** for minors — must route to a real verified-consent flow (or a clearly labeled stub for demo purposes).
- **Overstating vendor performance numbers** (latency, accuracy, benchmark %) without checking current documentation — cite sources, don't assume.
- **Demoing Tier 3 (regional language) support live** unless independently verified working beforehand.
- **Penalizing spelling accuracy** as a proxy for language proficiency in dyslexia-mode — assess comprehension/grammar separately from spelling mechanics.