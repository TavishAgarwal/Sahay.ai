# Known issues and demo rough edges

This list is intentionally explicit so the team can distinguish demo scope from production readiness.

| Area | Known issue | Demo implication / workaround |
|---|---|---|
| Live STT | Hinglish accuracy has not been measured against a real audio fixture in this repository. | Run `scripts/test_hinglish_stt.py` with a Deepgram key and fixture before claiming accuracy. Use the prepared phrases in `docs/demo-runbook.md` and watch the transcript. |
| Live latency | Provider-backed end-to-end voice latency has not been measured in the current environment because provider keys are not stored in the repository. | Configure `.env`, run five live turns on the venue network, and inspect the Judge mode latency samples. Local `/health` latency is not a voice-latency proxy. |
| Browser/WebRTC | A full interactive microphone/WebRTC test requires a real browser session with provider credentials and microphone permission. | Use Chrome first on the presentation Mac, then perform a short Safari smoke test if Safari is part of the fallback plan. |
| Network | Venue NAT, firewall, and outbound WebRTC behavior are unknown until the venue network is tested. | Verify the Google STUN path and complete the five-turn venue-network checklist before the presentation. Keep the text/practice flow ready as a fallback. |
| Capacity | Provider limits differ by account, project, plan, and region. The application cap is intentionally conservative and in-memory. | Four active voice sessions are admitted by default; later sessions queue for up to eight seconds and then receive a calm capacity message. See `docs/provider-rate-limits.md`. |
| Cognitive-load adaptation | The session baseline needs approximately three turns before deviation-based adaptation is meaningful. | Do not expect the first hesitation to trigger the full adaptation notice; use the runbook’s deliberate multi-turn sequence. |
| FSRS dashboard | The dashboard polls every five seconds, so a review can appear stale briefly. | Wait for the next refresh or reload once after submitting a practice answer. |
| Consent | Parental consent is a clearly labeled demo simulation, not real verification. | Say this explicitly if asked; production would require a verified parent/guardian process and legal/operational review. |
| Language scope | Hindi and Tier 2/3 language support are not implemented as independently verified production flows. | Present English-first code-mixed Hinglish only. Do not demo an unverified language path. |
| Phonetic support | The audio-first correction path includes a simple scaffold, not a validated full syllable/phoneme engine. | Describe it as a groundwork/demo scaffold, not a complete phonetic accommodation. |
| Hosting | On-device execution is not supported; the voice loop uses the server and external speech/LLM providers. | Confirm network access and provider credentials before the demo, and keep the roadmap page visible as the scope boundary. |
| Persistence | Admission controls use process-local semaphores and do not coordinate across multiple server replicas. | Suitable for the single-process hackathon demo only; replace with shared rate limiting for production. |

## Pre-demo acknowledgement

The team should verify provider credentials, PostgreSQL, microphone permissions, Chrome WebRTC connectivity, five live latency samples, and the fallback practice/dashboard flow on the actual presentation machine before inviting judges to try the voice loop.
