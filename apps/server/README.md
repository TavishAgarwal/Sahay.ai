# Sahay.ai voice server

The server exposes `POST /api/offer` for Pipecat Small WebRTC signaling and `GET /health` for liveness. Each connection runs a Pipecat pipeline with Silero VAD, Sarvam AI Saaras STT, OpenAI Responses-compatible LLM service, and Sarvam AI Bulbul TTS. The default conversation is English at beginner level with code-mixed Hinglish support.

Copy the root `.env.example` to `.env` and provide `OPENAI_API_KEY` and `SARVAM_API_KEY`. Start PostgreSQL with `docker compose up -d`, then run `uvicorn src.main:app --reload` from this directory using the project virtual environment.

## Corrections and adaptive difficulty

After each final learner transcription, a lightweight structured OpenAI call returns at most one generic grammar, vocabulary, or text-supported pronunciation correction. The correction is sent over the WebRTC data channel as `sahay.correction`. The server updates the learner's vocabulary, grammar, and listening scores using a bounded rule-based adjustment and sends the resulting profile as `sahay.proficiency`. The next learner turn refreshes the main LLM system instruction with the current per-skill levels.

Run the offline progression check with:

```bash
apps/server/.venv/bin/python scripts/test_proficiency.py
```
