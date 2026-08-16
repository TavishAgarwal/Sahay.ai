# Presentation-device and browser checklist

Run this checklist on the actual presentation Mac before inviting judges to use the voice loop. Chrome is the primary path; Safari is the fallback path.

## Chrome primary path

- [ ] Open the deployed or venue-local Sahay.ai URL in the installed Google Chrome application.
- [ ] Confirm the address is the intended deployment and not an old localhost tab.
- [ ] Allow microphone access for the site. If permission was previously denied, reset it from Chrome’s site controls before retrying.
- [ ] Complete the DOB gate. For the under-18 demonstration, show the clearly labeled demo parental-consent simulation and say that it is not production verification.
- [ ] Select `Short-step learning` or `Audio-supported learning` from the “How you like to learn” control. These are product behavior preferences, not diagnostic categories.
- [ ] Start the voice connection and wait for the calm connected status before speaking.
- [ ] Complete five short turns, including one code-mixed Hinglish sentence. Confirm that the tutor audio returns and that the transcript is not blank.
- [ ] Pause deliberately during a turn, then use a filler and restart. Confirm the status remains calm and that the later adaptation notice appears only after the session has enough baseline turns.
- [ ] Trigger one correction, expand the inline correction card, and confirm it does not block the conversation.
- [ ] Press `Alt+J` or use Judge mode. Confirm latency and adaptation telemetry are visible only there, then turn Judge mode off for the learner-facing view.
- [ ] Open `/practice`, submit one due item by text or voice, and open `/dashboard`. Confirm the FSRS values and due date refresh within the polling window.
- [ ] Keep the practice/dashboard flow ready as the fallback if venue NAT, microphone permission, or provider availability prevents voice.

## Safari fallback path

- [ ] Open the same intended URL in the installed Safari application.
- [ ] Allow microphone access when prompted.
- [ ] Repeat one short voice turn and confirm audio return, transcript behavior, and the calm error message path if the provider is unavailable.
- [ ] Visit `/parent-info`, `/roadmap`, `/practice`, and `/dashboard` once to confirm the fallback routes render.

## Provider and network preflight

- [ ] Confirm the local `.env` contains working OpenAI and Deepgram credentials without displaying or committing them.
- [ ] Confirm PostgreSQL is running and the schema has been applied.
- [ ] Confirm the venue network permits outbound HTTPS and WebRTC/STUN traffic.
- [ ] Record five Judge mode latency samples and note the median and p95 in the demo notes. Do not present localhost health latency as voice latency.
- [ ] If several judges will try the voice loop simultaneously, keep the application’s conservative four-session cap unless the provider project and region limits have been checked.
