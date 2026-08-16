# Provider rate-limit plan

_Last checked: 16 August 2026. The provider dashboards for the project remain authoritative because limits vary by account, project, plan, and region._

## OpenAI

The official GPT-4.1 mini model page lists the Standard Tier 1 allowance as **500 requests per minute**, **200,000 tokens per minute**, and **10,000 requests per day**. Higher tiers have higher limits. OpenAI states that rate limits are organization- and project-scoped, and that the account limits page is the source of truth for a particular API project.

A five-judge demo with roughly five turns each is far below the documented Tier 1 request ceiling under normal pacing. Each learner turn can still involve one primary tutor call and one optional correction-analysis call, so the application now bounds the number of active voice sessions and separately limits correction-analysis calls rather than allowing an accidental burst.

## Deepgram

Deepgram’s official rate-limit table states that limits apply per project. For Pay As You Go, Flux STT streaming is listed at up to 150 concurrent requests. Flux TTS streaming is listed at up to 45 concurrent requests in North America and up to 5 concurrent requests in Europe or Australia. The actual project and region should be checked before increasing the application cap.

Because the presentation region is not assumed and a demo failure is worse than a short queue, Sahay.ai defaults to **four active voice sessions**, permits one active session per learner ID, and waits up to **eight seconds** for a slot. A fifth simultaneous judge is queued briefly or receives a calm “voice service is busy” message. Correction calls are limited to **two concurrent calls** and may be skipped without interrupting the main conversation.

## Application safeguards

The safeguards are intentionally single-process and in-memory because this is a hackathon demo server. They are not a replacement for production distributed rate limiting. The relevant settings are available in `.env.example`:

| Setting | Default | Purpose |
|---|---:|---|
| `VOICE_MAX_CONCURRENT_SESSIONS` | `4` | Bounds simultaneous Pipecat/Deepgram voice sessions |
| `VOICE_QUEUE_TIMEOUT_SECONDS` | `8` | Maximum wait before returning a calm capacity message |
| `CORRECTION_MAX_CONCURRENT_CALLS` | `2` | Bounds optional OpenAI correction analysis |

The primary tutor call is naturally bounded by the active-session cap. The OpenAI SDK’s own retry behavior remains in place; application code does not add an unbounded retry loop. A 429, quota, billing, or credential error is not blindly retried. Before a live demo, confirm the account limits and billing/usage status in the OpenAI and Deepgram dashboards.

## References

[1]: https://developers.openai.com/api/docs/models/gpt-4.1-mini "OpenAI GPT-4.1 mini model details and rate limits"
[2]: https://developers.openai.com/api/docs/guides/rate-limits "OpenAI rate limits and retry guidance"
[3]: https://developers.deepgram.com/reference/api-rate-limits "Deepgram API rate limits"
[4]: https://developers.deepgram.com/docs/working-with-concurrency-rate-limits "Deepgram concurrency rate-limit guidance"
