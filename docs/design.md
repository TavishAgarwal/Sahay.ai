# Design — Sahay.ai UI

## 1. Design Principles
- **Calm by default.** Low visual noise, generous whitespace — reduces extraneous cognitive load for all users, not just accommodation-mode ones.
- **Audio-first, text-optional.** Every interaction should work with sound on and text minimized.
- **No dark patterns.** No streak-shaming, no aggressive notifications, no urgency manipulation — especially important given the ADHD/dyslexia target audience.
- **Accommodation is a mode, not a separate app.** Toggle-based, not a fork of the experience.

## 2. Core Screens
1. **Onboarding**
   - Age check → (if minor) consent flow screen, clearly explained in plain language.
   - Language selection (Tier 1 highlighted, Tier 2/3 marked "in progress").
   - Optional accessibility profile selection (Standard / ADHD-friendly / Dyslexia-friendly) — framed as "how do you like to learn," not a disability disclosure form.

2. **Conversation Screen (core loop)**
   - Large, central voice-first UI: a single mic button, waveform indicator during listening/speaking.
   - Live transcript toggle (on/off) below the mic — off by default in ADHD-mode to reduce visual clutter, on by default in dyslexia-mode with TTS-read-along.
   - Minimal chrome: no sidebars, no unrelated widgets during an active session.
   - Correction surfaces inline, non-intrusively — a small expandable card, not a modal interrupt.

3. **Correction Detail View**
   - Standard mode: short text explanation + example.
   - Dyslexia mode: audio playback button prioritized; syllable breakdown shown with color-coded grapheme/phoneme mapping.
   - ADHD mode: single-sentence correction, no scrolling required, auto-dismiss after a few seconds (with manual override to keep it open).

4. **Session Summary**
   - Short, visual (not a wall of stats): what was practiced, errors caught, one encouraging line.
   - No large data dumps — save granular stats for the dashboard, not the immediate post-session screen.

5. **Practice Dashboard**
   - Simple upcoming-review list (FSRS-scheduled), grouped by "due today / due soon."
   - Progress shown via a calm, non-gamified visual (e.g. a simple bar or arc) — avoid aggressive streak/flame iconography that can pressure ADHD users into overuse.
   - Optional: expandable technical view for judges/demo showing Difficulty/Stability/Retrievability values live.

6. **Settings / Accessibility Panel**
   - Toggle: text density (low/standard).
   - Toggle: TTS playback speed.
   - Toggle: session length preference (micro / standard).
   - Toggle: spelling-accuracy scoring on/off (dyslexia mode default: off).
   - Clear, jargon-free labels — describe the effect ("shorter responses, faster feedback"), not the mechanism.

## 3. Visual Style
- **Palette:** calm, low-saturation base (navy/charcoal background or soft neutral, per light/dark preference) with a single warm accent color for CTAs — avoid high-contrast, high-saturation combinations that increase visual load.
- **Typography:** standard, well-tested sans-serif (e.g. Inter, system-ui) at a generous size and line-height — do not rely on a "dyslexia font" as an accommodation (see rules.md); prioritize size, spacing, and line-length instead.
- **Motion:** minimal, purposeful only (e.g. waveform pulse during listening) — no decorative animation, which can be distracting for ADHD users.
- **Iconography:** simple, consistent, avoid busy illustrative icons in dense clusters.

## 4. Accessibility Implementation Notes
- All audio content must have a text fallback and vice versa.
- Adjustable playback speed on every TTS output, not just a global setting.
- Session length defaults to short chunks (2–4 min) in ADHD mode; user can always choose "keep going."
- No time-pressure UI elements (countdown timers, "hurry up" prompts) anywhere in the accommodation modes.
- Color is never the only signal (e.g. grapheme/phoneme color-coding is paired with position/shape cues too, for color-vision-deficient users).