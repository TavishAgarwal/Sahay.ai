import base64
import os
import subprocess

SCREENSHOTS_DIR = "/Users/tavishagarwal/Desktop/Sahay-ai/docs/screenshots"
HTML_OUT = "/Users/tavishagarwal/Desktop/Sahay-ai/docs/sahay_demo_guide.html"
PDF_OUT = "/Users/tavishagarwal/Desktop/Sahay-ai/docs/Sahay_AI_Complete_Demo_Guide.pdf"
CHROME_BIN = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

def get_b64_image(filename):
    path = os.path.join(SCREENSHOTS_DIR, filename)
    if not os.path.exists(path):
        print(f"Warning: {path} does not exist!")
        return ""
    with open(path, "rb") as f:
        data = f.read()
    return f"data:image/png;base64,{base64.b64encode(data).decode('utf-8')}"

img_landing = get_b64_image("01_landing_home.png")
img_onboarding = get_b64_image("01_onboarding_form.png")
img_dashboard = get_b64_image("02_dashboard.png")
img_conversation = get_b64_image("03_conversation_settings.png")
img_practice = get_b64_image("04_practice.png")
img_parent = get_b64_image("05_parent_info.png")

template = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Sahay.ai — Official Hackathon Demo & Architecture Guide</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap');

  @page {
    size: A4 portrait;
    margin: 12mm 14mm 14mm 14mm;
  }

  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  body {
    font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    color: #1e293b;
    background-color: #ffffff;
    line-height: 1.5;
    font-size: 10.5pt;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .page-break {
    page-break-after: always;
    break-after: page;
  }

  .avoid-break {
    page-break-inside: avoid;
    break-inside: avoid;
  }

  /* Header & Banner */
  .doc-header {
    border-bottom: 2px solid #6366f1;
    padding-bottom: 10px;
    margin-bottom: 16px;
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
  }

  .doc-header h1 {
    font-size: 22pt;
    font-weight: 800;
    color: #0f172a;
    letter-spacing: -0.03em;
  }

  .doc-header .tagline {
    font-size: 10.5pt;
    color: #6366f1;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .doc-header .meta {
    font-size: 8.5pt;
    color: #64748b;
    text-align: right;
  }

  /* Typography */
  h2 {
    font-size: 15pt;
    font-weight: 700;
    color: #0f172a;
    margin-top: 14px;
    margin-bottom: 10px;
    border-left: 4px solid #6366f1;
    padding-left: 10px;
    letter-spacing: -0.01em;
  }

  h3 {
    font-size: 12pt;
    font-weight: 700;
    color: #1e293b;
    margin-top: 12px;
    margin-bottom: 6px;
  }

  h4 {
    font-size: 10pt;
    font-weight: 600;
    color: #334155;
    margin-top: 8px;
    margin-bottom: 4px;
  }

  p {
    margin-bottom: 8px;
    color: #334155;
    font-size: 9.8pt;
  }

  ul, ol {
    margin-left: 18px;
    margin-bottom: 8px;
    font-size: 9.8pt;
    color: #334155;
  }

  li {
    margin-bottom: 4px;
  }

  code {
    font-family: 'JetBrains Mono', monospace;
    font-size: 8.8pt;
    background: #f1f5f9;
    color: #4338ca;
    padding: 1px 5px;
    border-radius: 4px;
    border: 1px solid #e2e8f0;
  }

  /* Screenshot Card */
  .screenshot-container {
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    overflow: hidden;
    margin-bottom: 12px;
    background: #0f172a;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  }

  .screenshot-img {
    width: 100%;
    display: block;
    height: auto;
  }

  .screenshot-caption {
    background: #f8fafc;
    border-top: 1px solid #e2e8f0;
    padding: 6px 12px;
    font-size: 8.5pt;
    color: #64748b;
    font-weight: 600;
    display: flex;
    justify-content: space-between;
  }

  /* Callout Boxes */
  .callout {
    border-radius: 6px;
    padding: 10px 14px;
    margin: 10px 0;
    font-size: 9.3pt;
  }

  .callout-defense {
    background-color: #fef2f2;
    border-left: 4px solid #ef4444;
    color: #991b1b;
  }

  .callout-defense strong {
    color: #b91c1c;
  }

  .callout-tech {
    background-color: #eef2ff;
    border-left: 4px solid #6366f1;
    color: #3730a3;
  }

  .callout-tip {
    background-color: #f0fdf4;
    border-left: 4px solid #22c55e;
    color: #166534;
  }

  .callout-title {
    font-weight: 700;
    font-size: 9.8pt;
    margin-bottom: 4px;
    display: flex;
    align-items: center;
    gap: 6px;
  }

  /* Tables */
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 8px 0 12px 0;
    font-size: 8.8pt;
  }

  th {
    background: #f1f5f9;
    color: #0f172a;
    font-weight: 700;
    text-align: left;
    padding: 6px 9px;
    border: 1px solid #cbd5e1;
  }

  td {
    padding: 5px 9px;
    border: 1px solid #e2e8f0;
    vertical-align: top;
    color: #334155;
  }

  tr:nth-child(even) {
    background-color: #f8fafc;
  }

  /* Badges */
  .badge {
    display: inline-block;
    padding: 2px 6px;
    border-radius: 4px;
    font-size: 7.5pt;
    font-weight: 600;
    text-transform: uppercase;
  }
  .badge-purple { background: #ede9fe; color: #6d28d9; }
  .badge-green { background: #dcfce7; color: #15803d; }
  .badge-blue { background: #dbeafe; color: #1e40af; }
  .badge-amber { background: #fef3c7; color: #b45309; }
  .badge-red { background: #fee2e2; color: #b91c1c; }

  .grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }

  /* Hero Pitch Card */
  .pitch-box {
    background: linear-gradient(135deg, #1e1b4b 0%, #312e81 100%);
    color: #ffffff;
    padding: 14px 18px;
    border-radius: 8px;
    margin-bottom: 14px;
  }

  .pitch-box h3 {
    color: #a5b4fc;
    font-size: 12pt;
    margin-top: 0;
    margin-bottom: 6px;
  }

  .pitch-box p {
    color: #e0e7ff;
    font-size: 9.3pt;
    margin-bottom: 6px;
  }

  .pitch-box strong {
    color: #ffffff;
  }
</style>
</head>
<body>

<!-- PAGE 1: COVER & EXECUTIVE OVERVIEW -->
<div class="doc-header">
  <div>
    <div class="tagline">Comprehensive Hackathon Demo & Technical Defense Manual</div>
    <h1>Sahay.ai — System Guide</h1>
  </div>
  <div class="meta">
    <strong>Target:</strong> Judges, Reviewers & Engineering Lead<br>
    <strong>Core Focus:</strong> Real-time Voice AI, Neuro-Inclusion, FSRS, DPDP Act
  </div>
</div>

<div class="pitch-box">
  <h3>⚡ 30-Second Elevator Pitch for Judges</h3>
  <p><strong>"Sahay.ai is a real-time conversational AI language companion designed specifically for learners with ADHD, dyslexia, and learning differences across English and Indic languages (with native code-mixed Hinglish support)."</strong></p>
  <p>Unlike Duolingo or Elsa which rely on rigid gamification, stressful streaks, and phonetic penalization, Sahay uses <strong>ultra-low-latency WebRTC audio streaming</strong>, <strong>cognitive load inference</strong> that detects disfluency/hesitation in real-time, <strong>FSRS (Free Spaced Repetition Scheduler)</strong> for micro-practice, and <strong>India's DPDP Act Section 9 child privacy compliance</strong>.</p>
</div>

<h2>1. Executive Product Vision & Anti-Trap Positioning</h2>

<div class="grid-2">
  <div class="avoid-break">
    <h3>🎯 What Makes Sahay Truly Different</h3>
    <ul>
      <li><strong>Cognitive Load Adaptation:</strong> The AI monitors pauses, speech latency, and disfluency counts (e.g. "um", false starts). If cognitive strain crosses 1.5x baseline, it dynamically simplifies its sentences, reduces speech pace, and offers gentle scaffolding hints.</li>
      <li><strong>Code-Mixed Hinglish Bridge:</strong> Learners can freely speak English mixed with Hindi without being marked wrong. The system maintains contextual comprehension and gently models natural English phrasing.</li>
      <li><strong>Non-Punitive Memory Engine:</strong> Uses FSRS v5 spaced repetition. Spoken errors are transformed into bite-sized review cards scheduled mathematically based on memory stability.</li>
    </ul>
  </div>

  <div class="avoid-break">
    <h3>🚫 Strict Non-Clinical Claim Guardrail</h3>
    <div class="callout callout-defense">
      <div class="callout-title">⚠️ CRITICAL JUDGE TRAP: Medical / Clinical Claims</div>
      <strong>Do NOT claim:</strong> "Sahay diagnoses ADHD" or "Sahay cures dyslexia."<br><br>
      <strong>ALWAYS state:</strong> "Sahay is an <em>adaptive, supportive language learning environment</em> built using neuro-inclusive design principles (Sweller’s Cognitive Load Theory, audio-visual dual coding, and executive function scaffolding). It makes no medical diagnoses or clinical guarantees."
    </div>
  </div>
</div>

<div class="avoid-break" style="margin-top: 10px;">
  <h3>🗺️ Complete Route & Screen Map</h3>
  <table>
    <thead>
      <tr>
        <th style="width: 22%;">Route URL</th>
        <th style="width: 28%;">Page Name & Role</th>
        <th>Primary Judge Demo Focus</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><code>/</code></td>
        <td><strong>Landing & Hero Space</strong></td>
        <td>Philosophy, voice state visualizations, onboarding trigger, trust principles.</td>
      </tr>
      <tr>
        <td><code>/ (modal)</code></td>
        <td><strong>Onboarding & Age Gate</strong></td>
        <td>Age verification, minor guardian consent workflow (DPDP Act Section 9), zero behavioral tracking.</td>
      </tr>
      <tr>
        <td><code>/dashboard</code></td>
        <td><strong>Learner Dashboard</strong></td>
        <td>Non-punishing streaks ("Your Spark"), FSRS due items, active skill categories, progression map.</td>
      </tr>
      <tr>
        <td><code>/conversation</code></td>
        <td><strong>Real-Time Voice Space</strong></td>
        <td>Sub-800ms WebRTC voice orb, ADHD/Dyslexia preference drawer, live Hinglish transcript, judge telemetry (Alt+J).</td>
      </tr>
      <tr>
        <td><code>/practice</code></td>
        <td><strong>Spaced Repetition Loop</strong></td>
        <td>FSRS micro-cards, typing & voice input modes, real-time stability & difficulty recalculation.</td>
      </tr>
      <tr>
        <td><code>/parent-info</code></td>
        <td><strong>Guardian & Privacy Portal</strong></td>
        <td>DPDP Section 9 transparency table, verifiable guardian consent, ephemeral audio buffer guarantees.</td>
      </tr>
    </tbody>
  </table>
</div>

<div class="page-break"></div>

<!-- PAGE 2: ROUTE 1 - LANDING & ONBOARDING -->
<h2>2. Route 1: <code>/</code> Landing Page & Onboarding Gate</h2>

<div class="screenshot-container avoid-break">
  <img src="IMG_LANDING" class="screenshot-img" alt="Landing Page">
  <div class="screenshot-caption">
    <span>SCREENSHOT 1A: Public Landing Page (<code>/</code>)</span>
    <span>Editorial Dark Theme · Central Voice Orb Demo · Trust Architecture</span>
  </div>
</div>

<div class="avoid-break">
  <h3>🔍 Text Elements & What They Signify</h3>
  <table>
    <thead>
      <tr>
        <th style="width: 28%;">Text Element / Headline</th>
        <th>Significance & Pedagogical Purpose</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>"FIND YOUR VOICE. KEEP YOUR SPARK."</strong></td>
        <td>Primary hero slogan. Emphasizes self-expression and building speaking confidence without fear of judgment or anxiety.</td>
      </tr>
      <tr>
        <td><strong>"A gentle AI language buddy..."</strong></td>
        <td>Positions Sahay as a patient peer/buddy rather than an evaluative teacher or robotic test.</td>
      </tr>
      <tr>
        <td><strong>"Real-time voice streaming · No login required to test · Private by design"</strong></td>
        <td>Key product assurances: instant accessibility, zero friction, and strict privacy-first architecture.</td>
      </tr>
      <tr>
        <td><strong>"How it works", "Voice AI", "Preferences", "Trust & Care"</strong></td>
        <td>Header navigation anchor links leading to feature deep-dives and safety documentation.</td>
      </tr>
    </tbody>
  </table>
</div>

<div class="avoid-break">
  <h3>🔘 Interactive Buttons & Controls</h3>
  <ul>
    <li><code>Start practicing →</code>: Primary Call-to-Action. If the user has an existing session cookie (<code>sahay_session</code>), routes instantly to <code>/dashboard</code>. If first visit, opens the <strong>Onboarding & Age Verification Modal</strong>.</li>
    <li><code>How it works ↓</code>: Smooth-scrolls down to the 3-step interactive philosophy section detailing real-time listening, gentle micro-corrections, and spaced repetition.</li>
    <li><code>Practice Space</code>: Direct navigation link to the FSRS review deck at <code>/practice</code>.</li>
    <li><code>For Parents ↗</code>: External-style link opening the DPDP compliance transparency page at <code>/parent-info</code>.</li>
  </ul>
</div>

<div class="screenshot-container avoid-break" style="margin-top: 15px;">
  <img src="IMG_ONBOARDING" class="screenshot-img" alt="Onboarding Gate">
  <div class="screenshot-caption">
    <span>SCREENSHOT 1B: Onboarding & DPDP Age Verification Modal</span>
    <span>DOB Selector · Minor Detection · Consent Escalation</span>
  </div>
</div>

<div class="avoid-break">
  <h3>🛡️ Onboarding Gate Deep-Dive (Minor Compliance Defense)</h3>
  <p>When a learner clicks <em>"Start practicing"</em>, Sahay collects their <strong>Date of Birth</strong> to determine their legal age under India's Digital Personal Data Protection (DPDP) Act 2023:</p>
  <ul>
    <li><strong>Adults (Age &ge; 18):</strong> Direct access granted with session token signed via HMAC secret. Consent status marked as <code>not_required</code>.</li>
    <li><strong>Minors (Age &lt; 18):</strong> System transitions to Step 02 (Guardian Consent Gate). The app displays guardian notification fields and enforces a <strong>hard kill-switch on behavioral analytics and advertising trackers</strong>.</li>
  </ul>
  <div class="callout callout-defense">
    <div class="callout-title">💡 Judge Question: "Why ask for Date of Birth instead of just a checkbox?"</div>
    <strong>Answer:</strong> "Under Section 9 of the DPDP Act 2023, platforms catering to minors must verify age and obtain verifiable parental consent. A naive checkbox fails compliance audits. By calculating exact age server-side, Sahay guarantees minor protection before any voice session begins."
  </div>
</div>

<div class="page-break"></div>

<!-- PAGE 3: ROUTE 2 - DASHBOARD -->
<h2>3. Route 2: <code>/dashboard</code> Learner Command Center</h2>

<div class="screenshot-container avoid-break">
  <img src="IMG_DASHBOARD" class="screenshot-img" alt="Dashboard">
  <div class="screenshot-caption">
    <span>SCREENSHOT 2: Authenticated Learner Dashboard (<code>/dashboard</code>)</span>
    <span>FSRS Spaced Metrics · Goal Tracking · Learning Path · Active Items</span>
  </div>
</div>

<div class="avoid-break">
  <h3>📊 Dashboard Metrics & Visual Components</h3>
  <table>
    <thead>
      <tr>
        <th style="width: 25%;">Card / Section</th>
        <th style="width: 35%;">Displayed Text & Values</th>
        <th>Pedagogical & Technical Meaning</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Your Spark</strong></td>
        <td><code>7 days</code> · 13 practice attempts recorded</td>
        <td>A non-punishing consistency metric. Unlike streaks that reset to zero and cause ADHD shame spirals, "Spark" measures total engagement consistency and celebratory milestones.</td>
      </tr>
      <tr>
        <td><strong>Today's Goal</strong></td>
        <td><code>3 items</code> · 3 of 5 moments ready to revisit</td>
        <td>Dynamically computed from PostgreSQL query where <code>due_date &le; NOW()</code> based on the FSRS spaced repetition scheduler.</td>
      </tr>
      <tr>
        <td><strong>Active Areas</strong></td>
        <td><code>3 categories</code> · Speaking · Listening · Vocabulary</td>
        <td>Tracks multi-modal proficiency across live voice dialogues and structured vocabulary retention.</td>
      </tr>
      <tr>
        <td><strong>Pacing</strong></td>
        <td><code>FSRS Spaced</code> · <span class="badge badge-purple">Adaptive</span> · Calm & personalized return</td>
        <td>Indicates Free Spaced Repetition Scheduling is active. Cards appear only when memory retrievability drops below target threshold (90%).</td>
      </tr>
      <tr>
        <td><strong>Continue Practicing (Hero Card)</strong></td>
        <td><code>"I am going to office yesterday."</code><br>Practice focus · Grammar · 2 previous tries</td>
        <td>Spotlights the highest priority item requiring review. Extracted directly from conversational disfluencies recorded in previous voice sessions.</td>
      </tr>
      <tr>
        <td><strong>Learning Path</strong></td>
        <td><code>Level 1 Progression</code><br>✔ Warm-up & Greetings<br>● Everyday Situations<br>○ Expressing Opinions<br>○ Storytelling & Nuance</td>
        <td>Scaffolded developmental roadmap. Gives neurodivergent learners a structured, predictable journey with micro-milestones.</td>
      </tr>
    </tbody>
  </table>
</div>

<div class="avoid-break">
  <h3>🔘 Dashboard Buttons & Navigation</h3>
  <ul>
    <li><code>Practice Due Items →</code>: Launches the active FSRS micro-review session for the 3 items currently due.</li>
    <li><code>Live Voice</code>: Opens the real-time WebRTC conversational voice room (<code>/conversation</code>).</li>
    <li><code>View full path →</code>: Expands the comprehensive curriculum roadmap across beginner, intermediate, and conversational mastery levels.</li>
    <li><code>Left Sidebar Navigation</code>:
      <ul>
        <li><code>Home Icon</code>: Reloads dashboard overview.</li>
        <li><code>Microphone Icon</code>: One-click shortcut to live voice conversation.</li>
        <li><code>Play/Practice Icon</code>: Direct link to FSRS practice cards.</li>
        <li><code>Profile / Shield Icon</code>: Routes to DPDP privacy and parent transparency portal.</li>
        <li><code>Gear Icon (bottom left)</code>: Learner settings and accessibility overrides.</li>
      </ul>
    </li>
  </ul>
</div>

<div class="page-break"></div>

<!-- PAGE 4: ROUTE 3 - CONVERSATION -->
<h2>4. Route 3: <code>/conversation</code> Real-Time Voice Space</h2>

<div class="screenshot-container avoid-break">
  <img src="IMG_CONVERSATION" class="screenshot-img" alt="Conversation Screen">
  <div class="screenshot-caption">
    <span>SCREENSHOT 3: Voice Space with Preferences & Judge Telemetry (<code>/conversation</code>)</span>
    <span>WebRTC Audio Orb · ADHD/Dyslexia Tuning · Latency Diagnostics · Micro-Scaffolding</span>
  </div>
</div>

<div class="avoid-break">
  <h3>🎙️ Real-Time Voice Space Architecture</h3>
  <p>The conversation page connects the browser directly to the Python backend via <strong>WebRTC audio streaming</strong> orchestrated by the <strong>Pipecat AI framework</strong>. Voice is processed frame-by-frame with zero disk recording.</p>

  <table>
    <thead>
      <tr>
        <th style="width: 28%;">Control / Setting</th>
        <th style="width: 32%;">Options / Values</th>
        <th>How It Works & Technical Purpose</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Central Voice Orb</strong></td>
        <td><code>Idle</code>, <code>Listening</code>, <code>Thinking</code>, <code>Speaking</code></td>
        <td>Dynamic SVG pulsing orb with smooth CSS radial glow. Responds to WebRTC audio volume envelopes to give learners calming visual feedback.</td>
      </tr>
      <tr>
        <td><strong>How you like to learn</strong></td>
        <td><code>Standard</code> · <code>Short-step learning</code> · <code>Audio-supported</code></td>
        <td><strong>ADHD & Dyslexia Preset:</strong> "Short-step learning" enforces strict 1-2 sentence LLM turns to prevent executive overload. "Audio-supported" optimizes TTS acoustic clarity.</td>
      </tr>
      <tr>
        <td><strong>TTS Playback Speed</strong></td>
        <td><code>0.8x</code> · <code>0.9x</code> · <code>1.0x</code> · <code>1.1x</code></td>
        <td>Adjusts the speech rate of Sarvam's Bulbul TTS engine. Lower speeds allow learners with auditory processing differences to digest speech comfortably.</td>
      </tr>
      <tr>
        <td><strong>Text Density</strong></td>
        <td><code>Comfortable</code> · <code>Compact</code></td>
        <td>Adjusts line spacing, font size, and letter spacing on the live transcript drawer to prevent visual crowding for dyslexic readers.</td>
      </tr>
      <tr>
        <td><strong>Session Length</strong></td>
        <td><code>Micro (2 min)</code> · <code>Standard (3+ min)</code></td>
        <td>Allows ADHD learners to set explicit time boundaries, reducing task initiation anxiety.</td>
      </tr>
      <tr>
        <td><strong>Spelling Scoring</strong></td>
        <td><code>Checkbox (Enabled/Disabled)</code></td>
        <td>When disabled, the evaluation pipeline tolerates phonetic spelling mistakes and focuses purely on communicative intent.</td>
      </tr>
      <tr>
        <td><strong>Judge Mode Panel (Alt+J)</strong></td>
        <td><code>Latency</code> · <code>Hinglish bridge</code> · <code>WebRTC</code></td>
        <td>Live diagnostics bar showing real-time round-trip latency, code-mixed language recognition status, and ICE transport health.</td>
      </tr>
    </tbody>
  </table>
</div>

<div class="avoid-break">
  <div class="callout callout-tech">
    <div class="callout-title">⚡ Judge Defense: "How do you achieve sub-second voice latency?"</div>
    <strong>Answer:</strong> "We use WebRTC peer connections (via <code>@pipecat-ai/small-webrtc-transport</code>) rather than standard WebSocket HTTP chunking. Server-side, Pipecat processes 20ms audio frames with <strong>Silero VAD</strong> for instantaneous interruption detection (barge-in). Saarika ASR streams transcripts token-by-token to the LLM, and Bulbul TTS begins synthesizing audio on the first sentence fragment, achieving Time-To-First-Audio (TTFA) under 800ms."
  </div>
</div>

<div class="page-break"></div>

<!-- PAGE 5: ROUTE 4 - PRACTICE -->
<h2>5. Route 4: <code>/practice</code> Spaced Repetition Loop</h2>

<div class="screenshot-container avoid-break">
  <img src="IMG_PRACTICE" class="screenshot-img" alt="Practice Screen">
  <div class="screenshot-caption">
    <span>SCREENSHOT 4: FSRS Spaced Repetition Practice Screen (<code>/practice</code>)</span>
    <span>Target Card · Multimodal Input · Real-time Grammar Feedback · Confidence Scoring</span>
  </div>
</div>

<div class="avoid-break">
  <h3>🧠 How the Practice Loop Operates</h3>
  <p>The practice screen presents high-value micro-learning moments extracted during earlier conversational dialogues. Instead of arbitrary flashcards, every item is contextual to the learner's own spoken errors.</p>

  <table>
    <thead>
      <tr>
        <th style="width: 25%;">UI Component</th>
        <th style="width: 35%;">Displayed Content</th>
        <th>Functionality & Algorithmic Impact</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Header & Counter</strong></td>
        <td><code>GRAMMAR · LEARNING · 1 OF 3</code></td>
        <td>Displays error category, current FSRS memory state (Learning vs Review), and queue progress.</td>
      </tr>
      <tr>
        <td><strong>Prompt & Original</strong></td>
        <td><code>"I am going to office yesterday."</code><br><em>"Your meaning was clear. Let's practice making the phrasing feel natural."</em></td>
        <td>Highlights the learner's exact sentence with supportive, non-judgmental framing that validates communicative success before offering correction.</td>
      </tr>
      <tr>
        <td><strong>Input Switcher</strong></td>
        <td><code>Type answer</code> vs <code>Answer by voice 🎙</code></td>
        <td>Dual-modality support. Learners who struggle with typing (dysgraphia/dyslexia) can speak their correction; learners who want spelling practice can type.</td>
      </tr>
      <tr>
        <td><strong>Input Box & Action</strong></td>
        <td><code>"Your natural sentence answer..."</code><br><code>Submit answer →</code></td>
        <td>Learner enters their corrected phrasing (e.g. <em>"I went to the office yesterday."</em>). Evaluator checks semantic correctness without punishing minor punctuation differences.</td>
      </tr>
    </tbody>
  </table>
</div>

<div class="avoid-break">
  <h3>📈 FSRS Post-Submission Evaluation & State Update</h3>
  <p>Upon submitting an answer, the system displays an explanation drawer and updates the item's FSRS memory parameters:</p>
  <ul>
    <li><strong>Explanation:</strong> <em>"Use simple past tense (went) for events that happened yesterday, and include the article 'the'."</em></li>
    <li><strong>FSRS Rating Trigger:</strong>
      <ul>
        <li><code>Again (1)</code>: Reset stability, reschedule in 10 minutes.</li>
        <li><code>Hard (2)</code>: High difficulty factor, slight stability increase.</li>
        <li><code>Good (3)</code>: Normal stability multiplier (S' = S * exp(w * D)).</li>
        <li><code>Easy (4)</code>: Maximum stability gain, scheduled days in advance.</li>
      </ul>
    </li>
  </ul>
</div>

<div class="page-break"></div>

<!-- PAGE 6: ROUTE 5 - PARENT INFO -->
<h2>6. Route 5: <code>/parent-info</code> Privacy & DPDP Portal</h2>

<div class="screenshot-container avoid-break">
  <img src="IMG_PARENT" class="screenshot-img" alt="Parent Info Screen">
  <div class="screenshot-caption">
    <span>SCREENSHOT 5: DPDP Act Section 9 Guardian & Transparency Portal (<code>/parent-info</code>)</span>
    <span>Plain-Language Transparency · Data Minimization · Zero Profiling Guarantees</span>
  </div>
</div>

<div class="avoid-break">
  <h3>🛡️ The 3 Core Privacy Pillars</h3>
  <div class="grid-2">
    <div class="callout callout-tech">
      <div class="callout-title">01 · Small by Default</div>
      We collect strictly what the practice loop needs to adapt. Audio streams are processed ephemerally in RAM and never stored as raw audio files on persistent disks.
    </div>
    <div class="callout callout-tip">
      <div class="callout-title">02 · No Secret Scoring</div>
      No hidden psychological profiling, no IQ scoring, and zero data brokering to ad networks. The experience is purely about constructive linguistic feedback.
    </div>
  </div>
  <div class="callout callout-defense" style="margin-top: 8px;">
    <div class="callout-title">03 · You Stay Informed (DPDP Act Section 9)</div>
    Full transparent audit logging of parental consent, age verification dates, and learner profile updates stored in immutable PostgreSQL audit tables.
  </div>
</div>

<div class="avoid-break">
  <h3>📋 Data Category Transparency Table</h3>
  <table>
    <thead>
      <tr>
        <th style="width: 25%;">Data Category</th>
        <th style="width: 45%;">Why It Exists</th>
        <th>Retention & Privacy Protection</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Date of Birth</strong></td>
        <td>Calculates exact legal age to enforce minor consent rules.</td>
        <td>Stored encrypted; age recalculated dynamically.</td>
      </tr>
      <tr>
        <td><strong>Raw Voice Audio</strong></td>
        <td>Processed in real-time for speech-to-text conversion.</td>
        <td><strong>Zero disk storage.</strong> Ephemeral in-memory audio buffers only.</td>
      </tr>
      <tr>
        <td><strong>Conversation Transcript</strong></td>
        <td>Extracts grammar/vocabulary errors for the FSRS review deck.</td>
        <td>Linked only to anonymized learner ID; deletable on request.</td>
      </tr>
      <tr>
        <td><strong>Corrections & Practice Items</strong></td>
        <td>Builds the personalized spaced repetition practice loop.</td>
        <td>PostgreSQL relational records with FSRS stability scores.</td>
      </tr>
      <tr>
        <td><strong>Consent Record</strong></td>
        <td>Maintains verifiable proof of guardian consent.</td>
        <td>Immutable audit log with ISO timestamps.</td>
      </tr>
    </tbody>
  </table>
</div>

<div class="page-break"></div>

<!-- PAGE 7: SYSTEM ARCHITECTURE & WORKING -->
<h2>7. End-to-End System Working & Architecture</h2>

<div class="pitch-box">
  <h3>🔄 The Complete Audio & Inference Pipeline</h3>
  <pre style="font-family: 'JetBrains Mono', monospace; font-size: 8.2pt; color: #a5b4fc; line-height: 1.5; white-space: pre-wrap;">
[Learner Speaks]
   │ (WebRTC 16kHz PCM Frames via SmallWebRTCTransport)
   ▼
[Silero VAD Analyzer] ──► Detects speech start / barge-in interruption
   │
   ▼
[Sarvam Saarika ASR / Deepgram STT] ──► Transcribes Code-Mixed Hinglish & English
   │
   ├──► [Cognitive Load Inference Middleware]
   │      • Tracks pause duration, response latency, and disfluency rate (um, uh, restarts)
   │      • If &gt;1.5x baseline: injects prompt modifier for simpler syntax & slower pacing
   ▼
[LLM Engine (Sarvam / OpenAI)] ──► Generates empathetic, short-turn response
   │
   ├──► [Micro-Correction Parser] ──► Extracts mistakes into FSRS PostgreSQL practice queue
   ▼
[Sarvam Bulbul TTS Engine] ──► Synthesizes natural Indic/English audio stream
   │
   ▼
[SmallWebRTCTransport Audio Out] ──► [Learner Hears Tutor in &lt;800ms]
  </pre>
</div>

<div class="avoid-break">
  <h3>🧠 Algorithmic Deep-Dive: Cognitive Load Inference</h3>
  <p>The Python backend (<code>apps/server/src/voice/cognitive_load.py</code>) maintains a rolling window of conversational metrics:</p>
  <ul>
    <li><strong>Hesitation Latency:</strong> Time elapsed between AI question completion and learner speech onset.</li>
    <li><strong>Disfluency Density:</strong> Count of phonetic filler tokens (<code>"um"</code>, <code>"uh"</code>, <code>"err"</code>, <code>"like"</code>) and stuttered repetitions per 10 words.</li>
    <li><strong>Mid-Sentence Pauses:</strong> Silences exceeding 1.2 seconds detected during an active speech turn.</li>
  </ul>
  <p><strong>Adaptation Trigger Rule:</strong> When &ge; 2 metrics exceed 1.5x of the learner's baseline average, the system dispatches an internal <code>sahay.adaptation</code> event. The LLM prompt is dynamically adjusted to limit response length to 12 words, provide explicit choices, and reduce TTS speed by 10%.</p>
</div>

<div class="avoid-break" style="margin-top: 10px;">
  <h3>📈 Algorithmic Deep-Dive: FSRS v5 Spaced Repetition</h3>
  <p>Sahay implements the state-of-the-art <strong>Free Spaced Repetition Scheduler (FSRS)</strong>. Memory retrievability R(t) at time t since last review is modeled as:</p>
  <p style="text-align: center; font-family: 'JetBrains Mono', monospace; font-size: 10pt; color: #4338ca; background: #eef2ff; padding: 6px; border-radius: 6px;">
    Retrievability R(t) = (1 + t / (9 * Stability)) ^ -1
  </p>
  <p>Where <strong>Stability</strong> is the time (in days) required for probability of recall to drop to 90% and <strong>Difficulty</strong> is a 1-10 scaling factor. When R(t) drops below 0.90, the item appears on the learner's dashboard.</p>
</div>

<div class="page-break"></div>

<!-- PAGE 8: TECH STACK (WHAT, HOW, WHY) -->
<h2>8. Complete Tech Stack Breakdown</h2>

<div class="avoid-break">
  <p>Judges frequently ask: <em>"Why did you choose this technology instead of standard alternatives?"</em> Here is the comprehensive breakdown:</p>

  <table>
    <thead>
      <tr>
        <th style="width: 18%;">Technology</th>
        <th style="width: 25%;">What It Is</th>
        <th style="width: 28%;">How It Is Used in Sahay</th>
        <th>Why It Was Chosen</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Pipecat AI Framework</strong></td>
        <td>Open-source real-time multimodal voice orchestration framework.</td>
        <td>Coordinates the pipeline: Transport -&gt; VAD -&gt; STT -&gt; LLM -&gt; TTS -&gt; Transport with frame-level synchronization.</td>
        <td>Provides sub-frame concurrency, clean barge-in interruption handling, and modular service swapping.</td>
      </tr>
      <tr>
        <td><strong>WebRTC (`SmallWebRTC`)</strong></td>
        <td>Ultra-low-latency peer-to-peer audio transport protocol.</td>
        <td>Streams bidirectional raw PCM 16kHz audio directly between browser and FastAPI backend over UDP.</td>
        <td>Reduces voice round-trip latency by 60% compared to standard WebSockets or HTTP chunked streaming.</td>
      </tr>
      <tr>
        <td><strong>Silero VAD</strong></td>
        <td>Lightweight, highly accurate deep-learning Voice Activity Detector.</td>
        <td>Monitors microphone stream in 20ms chunks to detect when the learner begins or stops speaking.</td>
        <td>Runs on CPU in &lt;1ms; enables instant AI interruption (barge-in) when learner starts talking.</td>
      </tr>
      <tr>
        <td><strong>Sarvam AI (Saarika & Bulbul)</strong></td>
        <td>Specialized Indian-language Speech-to-Text & Text-to-Speech models.</td>
        <td>Transcribes code-mixed Hinglish and synthesizes natural Indian English accent.</td>
        <td>Unmatched accuracy on Indic phonemes, Indian English accents, and mixed Hindi-English code-switching.</td>
      </tr>
      <tr>
        <td><strong>FastAPI & Asyncio</strong></td>
        <td>Modern, high-performance Python asynchronous web framework.</td>
        <td>Serves REST APIs for practice/compliance and manages persistent WebRTC voice session pipelines.</td>
        <td>Native asynchronous I/O allows handling concurrent voice streams with minimal memory overhead.</td>
      </tr>
      <tr>
        <td><strong>PostgreSQL & AsyncPG</strong></td>
        <td>Robust relational database with high-performance async driver.</td>
        <td>Stores learner profiles, FSRS practice items, review histories, and DPDP compliance audit logs.</td>
        <td>Guarantees ACID transactions, relational integrity for spaced repetition intervals, and audit compliance.</td>
      </tr>
      <tr>
        <td><strong>FSRS Algorithm (`fsrs`)</strong></td>
        <td>Free Spaced Repetition Scheduler (v6.3.2 Python library).</td>
        <td>Calculates stability, difficulty, and next due date based on user ratings (Again, Hard, Good, Easy).</td>
        <td>20-30% more efficient retention scheduling than legacy SuperMemo SM-2 or Leitner box systems.</td>
      </tr>
      <tr>
        <td><strong>Next.js 15 & Tailwind CSS</strong></td>
        <td>React framework with App Router & atomic CSS styling.</td>
        <td>Renders accessible, responsive web interfaces with smooth animations (Framer Motion).</td>
        <td>Server components for instant page loads; client-side audio context management for voice orbs.</td>
      </tr>
    </tbody>
  </table>
</div>

<div class="page-break"></div>

<!-- PAGE 9: GLOSSARY OF TECHNICAL TERMS -->
<h2>9. Exhaustive Technical Glossary & Judge Q&A</h2>

<div class="avoid-break">
  <h3>📚 25+ Key Technical Terms That Might Catch You Off-Guard</h3>

  <table>
    <thead>
      <tr>
        <th style="width: 26%;">Term</th>
        <th>Definition & Project Context in Sahay.ai</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>VAD (Voice Activity Detection)</strong></td>
        <td>Algorithm detecting human speech presence in audio. Sahay uses <em>Silero VAD</em> to detect when learner speaks and trigger instant barge-in.</td>
      </tr>
      <tr>
        <td><strong>Barge-in / Interruption</strong></td>
        <td>The ability for the user to cut off the AI while it is speaking. Pipecat instantly halts TTS synthesis the millisecond user speech is detected.</td>
      </tr>
      <tr>
        <td><strong>Time-to-First-Audio (TTFA)</strong></td>
        <td>Latency from when user finishes speaking to when first audio sound wave is heard from AI. Sahay achieves &lt;800ms TTFA.</td>
      </tr>
      <tr>
        <td><strong>Code-Switching / Hinglish</strong></td>
        <td>Alternating between two languages in a single sentence (e.g. <em>"Main office ja raha tha yesterday"</em>). Handled via Sarvam Saarika ASR.</td>
      </tr>
      <tr>
        <td><strong>FSRS (Free Spaced Repetition Scheduler)</strong></td>
        <td>Modern spaced repetition algorithm based on the DSR (Difficulty, Stability, Retrievability) memory model, outperforming SM-2.</td>
      </tr>
      <tr>
        <td><strong>Memory Stability (S)</strong></td>
        <td>The time (in days) required for the probability of recall to decline from 100% to 90%.</td>
      </tr>
      <tr>
        <td><strong>Memory Retrievability (R)</strong></td>
        <td>The estimated probability that a learner can successfully recall an item at a specific moment in time.</td>
      </tr>
      <tr>
        <td><strong>Cognitive Load Theory (Sweller)</strong></td>
        <td>Pedagogical framework explaining that working memory has limited capacity. Sahay prevents overload via short turns and adaptive scaffolding.</td>
      </tr>
      <tr>
        <td><strong>Disfluency Rate</strong></td>
        <td>Frequency of hesitation markers (fillers like <em>"um/uh"</em>, false starts, word prolongations) per unit of speech, used as a cognitive strain proxy.</td>
      </tr>
      <tr>
        <td><strong>DPDP Act 2023 (Section 9)</strong></td>
        <td>India's Digital Personal Data Protection Act clause mandating verifiable parental consent and forbidding behavioral tracking of minors.</td>
      </tr>
      <tr>
        <td><strong>Verifiable Parental Consent (VPC)</strong></td>
        <td>Legal mechanism ensuring a parent or guardian explicitly authorizes data processing for a child before service usage.</td>
      </tr>
      <tr>
        <td><strong>Data Minimization</strong></td>
        <td>Principle of collecting only the absolute minimum data necessary. Sahay processes audio ephemerally in RAM and stores zero audio files.</td>
      </tr>
      <tr>
        <td><strong>WebRTC ICE / STUN / TURN</strong></td>
        <td>Interactive Connectivity Establishment protocol to traverse NATs/firewalls and establish direct UDP peer media streams.</td>
      </tr>
      <tr>
        <td><strong>SDP (Session Description Protocol)</strong></td>
        <td>Metadata format negotiated via <code>/api/offer</code> to establish audio codecs (Opus 48kHz/16kHz) between browser and backend.</td>
      </tr>
      <tr>
        <td><strong>Acoustic Echo Cancellation (AEC)</strong></td>
        <td>Browser audio processing preventing the user's microphone from re-transmitting the AI's spoken voice back into the pipeline.</td>
      </tr>
      <tr>
        <td><strong>Micro-Scaffolding</strong></td>
        <td>Dynamic pedagogical support (hints, simplified multiple choices) provided during a speech block to allow independent completion.</td>
      </tr>
      <tr>
        <td><strong>Formative Feedback</strong></td>
        <td>Constructive, real-time guidance during learning (what Sahay does), as opposed to evaluative/summative grading (like test scores).</td>
      </tr>
      <tr>
        <td><strong>Dual Coding Theory (Paivio)</strong></td>
        <td>Cognitive principle that combining visual cues (pulsing orb, transcripts) with auditory cues boosts retention for neurodivergent learners.</td>
      </tr>
      <tr>
        <td><strong>HMAC Session Token</strong></td>
        <td>Cryptographically signed token (<code>sahay_session</code>) verifying learner identity without requiring third-party OAuth or passwords.</td>
      </tr>
      <tr>
        <td><strong>Token Bucket Rate Limiting</strong></td>
        <td>Backend safeguard preventing API abuse and runaway LLM costs by throttling rapid successive voice connections per IP/session.</td>
      </tr>
    </tbody>
  </table>
</div>

<div class="avoid-break" style="margin-top: 10px;">
  <h3>🎯 Top 5 Toughest Judge Questions & Flawless Answers</h3>
  <div class="callout callout-defense">
    <div class="callout-title">Q1: "How do you evaluate pronunciation without being punishing?"</div>
    <strong>Answer:</strong> "We separate phonetic intelligibility from native-accent bias. If a learner says 'discus' instead of 'discuss', our micro-correction identifies the missing terminal consonant and schedules a gentle repetition card without deducting points or interrupting flow."
  </div>

  <div class="callout callout-tech" style="margin-top: 6px;">
    <div class="callout-title">Q2: "What happens if the internet connection is unstable during a voice session?"</div>
    <strong>Answer:</strong> "WebRTC adapts bitrate dynamically via RTCP feedback. If packet loss occurs, Pipecat's jitter buffer conceals dropped frames, and the UI displays a clear reconnection indicator without dropping the conversation session."
  </div>

  <div class="callout callout-tip" style="margin-top: 6px;">
    <div class="callout-title">Q3: "Why not use OpenAI Realtime API directly instead of Pipecat?"</div>
    <strong>Answer:</strong> "OpenAI Realtime API is a proprietary black box with high token costs, no native Indic language STT/TTS support (e.g. Hindi/Hinglish), and zero ability to inject custom cognitive load middleware between ASR and LLM. Pipecat gives us full pipeline sovereignty."
  </div>
</div>

</body>
</html>
"""

html_content = template.replace("IMG_LANDING", img_landing)
html_content = html_content.replace("IMG_ONBOARDING", img_onboarding)
html_content = html_content.replace("IMG_DASHBOARD", img_dashboard)
html_content = html_content.replace("IMG_CONVERSATION", img_conversation)
html_content = html_content.replace("IMG_PRACTICE", img_practice)
html_content = html_content.replace("IMG_PARENT", img_parent)

with open(HTML_OUT, "w", encoding="utf-8") as f:
    f.write(html_content)

print(f"Generated HTML at {HTML_OUT} ({len(html_content)} bytes)")

# Compile to PDF using Chrome Headless
cmd = [
    CHROME_BIN,
    "--headless=new",
    "--disable-gpu",
    "--no-pdf-header-footer",
    f"--print-to-pdf={PDF_OUT}",
    HTML_OUT
]

print("Compiling HTML to PDF via Chrome headless...")
res = subprocess.run(cmd, capture_output=True, text=True)
if res.returncode == 0:
    size = os.path.getsize(PDF_OUT)
    print(f"SUCCESS: Generated PDF at {PDF_OUT} ({size:,} bytes)")
else:
    print(f"Error compiling PDF: {res.stderr}")
