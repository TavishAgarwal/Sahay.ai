# Sahay.ai final hackathon demo runbook

This runbook is designed for a five-minute judge walkthrough. The demo is English-first with code-mixed Hinglish input. Keep the browser console and FastAPI console available only for **Judge mode**; the default product view remains calm and uncluttered.

## Preflight

Start PostgreSQL, the FastAPI server, and the Next.js app. Confirm that provider keys are configured in `.env`, then open the web app in a browser that can access the microphone. If the database is freshly created, use the existing `docker compose up -d` setup so consent, conversation, and FSRS tables are available.

## 1. Compliance gate — approximately 30 seconds

Open the home page. Enter a date of birth that makes the demo profile under 18, such as a 2010 date. Explain that the date of birth is collected for the age branch, not a checkbox-only shortcut. Show the **Verifiable Parental Consent** step and read the amber notice aloud: this is a clearly labeled demo stub, not real DigiLocker or OTP verification. Enter a guardian name and demo contact, select **Simulate parent/guardian verification**, and continue.

Open `/parent-info` if a judge asks what is collected. The page explains the learning-data scope in plain language and states that the product is designed with DPDP Section 9 in mind, not presented as fully legally reviewed.

## 2. Live code-mixed Hinglish conversation

Tap **Start conversation** and say: “Mujhe kal market jaana tha, but I was very tired, so I stayed home.” Then ask: “Aaj ka plan kya hai?” Keep the transcript toggle off initially so the experience reads as voice-first. Turn it on only if the judge wants to see the text stream.

## 3. Deliberate hesitation and turn-taking

Start a sentence, pause for two or three seconds, then finish it: “I want to practice… [pause] talking about my weekend.” The waveform should show listening, then thinking, and the tutor should wait for the completed turn rather than interrupting. If nothing is transcribed, the interface now says that it did not catch the turn and suggests trying closer to the microphone.

## 4. Simulated disfluency and adaptive pacing

Say: “Uh… I, I mean… actually, I want to study tomorrow.” Add one restart and one elongated pause. The cognitive-load middleware uses pauses, response latency, and disfluency markers relative to the session baseline. When the threshold is crossed, the UI should show a calm pace-adjustment notice and the tutor should use shorter, simpler sentences.

For judge telemetry, click **Judge mode** or press `Alt+J`. The panel shows the latest full-turn latency emitted after tutor audio completes. It also contains the demo cue and a link to the roadmap boundaries.

## 5. FSRS practice update

Open **Practice** from the conversation header. Answer the due correction by text or browser voice. Submit once correctly and open **FSRS demo**. Show Difficulty, Stability, Retrievability, state, due date, and review count. Submit another review and point out that the dashboard refreshes after the practice event and on its five-second polling interval.

## Live validation notes

A real provider-backed end-to-end latency sample is emitted as `sahay.latency` and logged as `voice_turn_round_trip_ms=...`; it starts when the learner turn begins and completes after the tutor TTS stop event. The repository’s local environment currently has no `.env` provider credentials or Hinglish audio fixture, so the offline readiness harness validates the fallback path and request mode but cannot honestly claim STT accuracy or provider-backed p95 latency in advance.

The venue network was not supplied. The client uses a 12-second connection timeout, calm reconnect copy, and a server error event instead of a blank screen. Before the demo, collect five live voice-turn samples on the actual venue network and record median/p95 from Judge mode or the FastAPI console. If the venue blocks peer traffic, keep the browser and server on the same reachable host and verify the configured STUN path beforehand.

## Roadmap boundaries

The in-app roadmap at `/roadmap` lists the explicit non-built items: Tier 2/3 languages, a full dyslexia phonetic breakdown, formal legal DPDP review, and on-device execution.
