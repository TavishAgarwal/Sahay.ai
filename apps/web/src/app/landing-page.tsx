"use client";

import Link from "next/link";
import { useState } from "react";

function Icon({ name, className = "h-5 w-5" }: { name: "arrow" | "spark" | "sound" | "check" | "lock" | "heart" | "compass" | "play" | "brain" | "mic"; className?: string }) {
  const common = { className, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  if (name === "arrow") return <svg {...common}><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>;
  if (name === "spark") return <svg {...common}><path d="m12 3 1.3 5.7L19 10l-5.7 1.3L12 17l-1.3-5.7L5 10l5.7-1.3L12 3Z" /><path d="m19 16 .5 2.5L22 19l-2.5.5L19 22l-.5-2.5L16 19l2.5-.5L19 16Z" /></svg>;
  if (name === "sound") return <svg {...common}><path d="M2 10v4" /><path d="M6 7v10" /><path d="M10 4v16" /><path d="M14 8v8" /><path d="M18 6v12" /><path d="M22 10v4" /></svg>;
  if (name === "check") return <svg {...common}><path d="M20 6 9 17l-5-5" /></svg>;
  if (name === "lock") return <svg {...common}><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>;
  if (name === "heart") return <svg {...common}><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" /></svg>;
  if (name === "compass") return <svg {...common}><circle cx="12" cy="12" r="10" /><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" /></svg>;
  if (name === "brain") return <svg {...common}><path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z" /><path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z" /></svg>;
  if (name === "mic") return <svg {...common}><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" /><path d="M19 10v2a7 7 0 0 1-14 0v-2" /><line x1="12" x2="12" y1="19" y2="22" /></svg>;
  return <svg {...common}><polygon points="5 3 19 12 5 21 5 3" /></svg>;
}

function VoiceHeroVisual() {
  return (
    <div className="relative mx-auto flex aspect-square w-full max-w-[460px] items-center justify-center select-none" aria-hidden="true">
      {/* Ambient background purple glow */}
      <div className="pointer-events-none absolute inset-0 rounded-full bg-[#6657e8]/20 blur-3xl" />

      {/* Concentric rings */}
      <div className="animate-hero-ring pointer-events-none absolute h-[400px] w-[400px] max-h-[95%] max-w-[95%] rounded-full border border-[#6657e8]/20" />
      <div className="animate-hero-ring pointer-events-none absolute h-[300px] w-[300px] max-h-[75%] max-w-[75%] rounded-full border border-[#6657e8]/30" style={{ animationDelay: "1s" }} />
      <div className="animate-hero-ring pointer-events-none absolute h-[200px] w-[200px] max-h-[55%] max-w-[55%] rounded-full border border-[#c7c3f7]/35" style={{ animationDelay: "2s" }} />

      {/* Flowing horizontal audio waveform */}
      <svg
        className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-36 w-full overflow-visible"
        viewBox="0 0 500 140"
        fill="none"
      >
        <defs>
          <linearGradient id="waveGradientHero" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#6657e8" stopOpacity="0" />
            <stop offset="20%" stopColor="#6657e8" stopOpacity="0.3" />
            <stop offset="50%" stopColor="#c7c3f7" stopOpacity="0.85" />
            <stop offset="80%" stopColor="#6657e8" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#6657e8" stopOpacity="0" />
          </linearGradient>
        </defs>

        <path
          d="M 0,70 Q 65,25 130,70 T 260,70 T 390,70 T 500,70"
          stroke="url(#waveGradientHero)"
          strokeWidth="2.5"
          fill="none"
        />

        {/* Sound frequency vertical ticks */}
        {[60, 95, 130, 165, 200, 235, 265, 300, 335, 370, 405, 440].map((x, i) => {
          const h = [14, 26, 42, 22, 54, 34, 46, 26, 38, 28, 18, 12][i];
          return (
            <line
              key={x}
              x1={x}
              y1={70 - h / 2}
              x2={x}
              y2={70 + h / 2}
              stroke="#c7c3f7"
              strokeWidth="1.5"
              strokeOpacity="0.25"
              strokeLinecap="round"
            />
          );
        })}
      </svg>

      {/* Central Glowing Purple Voice Orb */}
      <div className="relative z-10 grid h-32 w-32 sm:h-36 sm:w-36 place-items-center rounded-full bg-gradient-to-tr from-[#4535c9] via-[#6657e8] to-[#8a7cf8] shadow-[0_0_60px_rgba(102,87,232,0.65)] animate-hero-orb">
        <div className="h-14 w-14 sm:h-16 sm:w-16 rounded-full bg-white/20 blur-[2px]" />
      </div>
    </div>
  );
}

export default function LandingPage({ onStartPractice }: { onStartPractice: () => void }) {
  const [activePreference, setActivePreference] = useState<number>(0);

  const preferences = [
    {
      title: "Short-step learning",
      tag: "Pacing & Focus",
      color: "border-[#ffd45a]/50 text-[#ffd45a]",
      bg: "bg-[#ffd45a]/10",
      description: "2–3 minute micro-conversations with natural pauses and prompt resets. Zero cognitive overwhelm.",
      visual: "2 min session segment · Automatic break cues · One concept at a time",
    },
    {
      title: "Audio-supported learning",
      tag: "Multi-Sensory",
      color: "border-[#c7c3f7]/50 text-[#c7c3f7]",
      bg: "bg-[#c7c3f7]/10",
      description: "Phonetic voice pacing, high-legibility transcript support, and spoken reinforcement for every correction.",
      visual: "Spoken clarity · Audio replay · Visual transcript highlights",
    },
    {
      title: "Adjustable pacing",
      tag: "Control",
      color: "border-[#cbe8df]/50 text-[#cbe8df]",
      bg: "bg-[#cbe8df]/10",
      description: "0.8× to 1.1× speech rate adaptation so learners never feel rushed or left behind.",
      visual: "0.8× slow & clear ➔ 1.0× natural flow",
    },
    {
      title: "Code-mixed Hinglish",
      tag: "Natural Bridge",
      color: "border-[#ff806b]/50 text-[#ff806b]",
      bg: "bg-[#ff806b]/10",
      description: "Speak comfortably with Hinglish words; Sahay gently bridges you to fluent English without judgment.",
      visual: "“Aaj office me...” ➔ “At the office today...”",
    },
  ];

  return (
    <div className="landing-canvas min-h-screen text-[#f4f4f5] selection:bg-[#ffd45a] selection:text-[#080808]">
      {/* Editorial Navigation */}
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#080808]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 lg:px-12">
          <Link href="/" className="flex items-center gap-3 text-xl font-black tracking-[-0.05em] text-white">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-white font-black text-[#080808]">
              S
            </span>
            <span>sahay<span className="text-[#ff806b]">.ai</span></span>
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-semibold text-zinc-400 md:flex">
            <a href="#how-it-works" className="transition hover:text-white">How it works</a>
            <a href="#voice-experience" className="transition hover:text-white">Voice AI</a>
            <a href="#personalization" className="transition hover:text-white">Preferences</a>
            <a href="#trust" className="transition hover:text-white">Trust & Care</a>
            <Link href="/parent-info" className="text-[#c7c3f7] transition hover:text-white">For Parents ↗</Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="hidden rounded-full border border-white/15 px-4 py-2 text-xs font-bold text-zinc-300 transition hover:border-white/40 hover:text-white sm:inline-flex"
            >
              Practice Space
            </Link>
            <button
              type="button"
              onClick={onStartPractice}
              className="group flex items-center gap-2 rounded-full bg-[#6657e8] px-5 py-2.5 text-xs font-black tracking-wide text-white shadow-[0_0_30px_rgba(102,87,232,0.4)] transition hover:-translate-y-0.5 hover:bg-[#7b6df0] hover:shadow-[0_0_40px_rgba(102,87,232,0.6)]"
            >
              Start practicing
              <Icon name="arrow" className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section — Landscape Composition */}
      <section className="relative overflow-hidden border-b border-white/10 pb-20 pt-12 lg:pb-28 lg:pt-20">
        {/* Subtle geometric lines */}
        <div className="landing-grid pointer-events-none absolute inset-0 opacity-40" />
        <div className="pointer-events-none absolute -left-40 top-1/4 h-96 w-96 rounded-full bg-[#6657e8]/15 blur-3xl" />
        <div className="pointer-events-none absolute -right-40 top-1/3 h-96 w-96 rounded-full bg-[#6657e8]/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-6 lg:px-12">
          <div className="grid gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
            {/* Left side: Editorial Headline, Supporting Copy, and CTAs */}
            <div>
              <div className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-[#6657e8]/30 bg-[#6657e8]/10 px-4 py-1.5 text-xs font-bold tracking-[0.18em] text-[#c7c3f7]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#6657e8]" />
                YOUR CALM CORNER TO GROW
              </div>

              <h1 className="text-[clamp(2.75rem,5.6vw,6.4rem)] font-black leading-[0.92] tracking-[-0.065em] text-white">
                FIND YOUR <span className="text-[#6657e8]">VOICE.</span><br />
                KEEP YOUR <span className="text-[#6657e8]">SPARK.</span>
              </h1>

              <p className="mt-6 max-w-lg text-base font-normal leading-relaxed text-zinc-300 sm:text-lg">
                A gentle AI language buddy that makes practice feel more like a comfortable conversation than homework.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onStartPractice}
                  className="group inline-flex items-center gap-3 rounded-full bg-white px-8 py-4 text-sm font-black tracking-wide text-[#080808] shadow-[0_10px_35px_rgba(255,255,255,0.18)] transition hover:-translate-y-0.5 hover:bg-zinc-100"
                >
                  Start practicing
                  <Icon name="arrow" className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </button>

                <a
                  href="#how-it-works"
                  className="inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-4 text-sm font-bold text-zinc-300 transition hover:border-white/50 hover:text-white"
                >
                  How it works ↓
                </a>
              </div>

              <div className="mt-6 flex items-center gap-2.5 text-xs font-medium text-zinc-400">
                <span className="h-2 w-2 rounded-full bg-[#8de1c1]" />
                <span>Real-time voice streaming · No login required to test · Private by design</span>
              </div>
            </div>

            {/* Right side: Voice Visual with glowing purple orb, concentric rings & waveform */}
            <div className="flex items-center justify-center py-4 lg:py-0">
              <VoiceHeroVisual />
            </div>
          </div>
        </div>
      </section>

      {/* Section: The Philosophy — Horizontal Composition */}
      <section className="relative border-b border-white/10 py-24 lg:py-32">
        <div className="mx-auto max-w-7xl px-6 lg:px-12">
          <div className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
            {/* Left side: Pill, Headline with HOMEWORK in purple */}
            <div className="relative">
              {/* Subtle decorative dot matrix on large screens */}
              <div className="pointer-events-none absolute -left-8 top-0 hidden grid-cols-4 gap-3 select-none lg:grid" aria-hidden="true">
                {Array.from({ length: 16 }).map((_, i) => (
                  <span key={i} className="h-1 w-1 rounded-full bg-zinc-700/40" />
                ))}
              </div>

              <p className="landing-tag mb-6 border border-[#6657e8]/40 bg-[#6657e8]/10 text-[#c7c3f7]">
                The Philosophy
              </p>
              <h2 className="text-4xl font-black leading-[0.98] tracking-[-0.06em] text-white sm:text-6xl lg:text-7xl">
                PRACTICE<br />
                SHOULDN’T<br />
                FEEL LIKE<br />
                <span className="text-[#6657e8]">HOMEWORK.</span>
              </h2>
            </div>

            {/* Right side: Body Copy & 3 Metric Cards */}
            <div className="space-y-6">
              <div className="space-y-4 text-base leading-relaxed text-zinc-300 sm:text-lg">
                <p>
                  Traditional language apps reduce communication to flashcards, high-pressure streaks, and robotic quizzes. When real life happens, learners freeze up.
                </p>
                <p>
                  Sahay takes a completely different path: a calm, patient voice companion that listens deeply, praises your intention, and gently guides you toward natural phrasing one step at a time.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-4 sm:grid-cols-3">
                <div className="landing-card rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                  <p className="text-3xl font-black text-white">0%</p>
                  <p className="mt-1 text-xs text-zinc-400">Pressure or penalties</p>
                </div>
                <div className="landing-card rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                  <p className="text-3xl font-black text-white">100%</p>
                  <p className="mt-1 text-xs text-zinc-400">Conversational flow</p>
                </div>
                <div className="landing-card col-span-2 rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:col-span-1">
                  <p className="text-3xl font-black text-[#c7c3f7]">✦ FSRS</p>
                  <p className="mt-1 text-xs text-zinc-400">Intelligent review return</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section: The Voice Experience */}
      <section id="voice-experience" className="relative border-b border-white/10 py-24 lg:py-32">
        <div className="mx-auto max-w-7xl px-6 lg:px-12">
          <div className="max-w-3xl">
            <p className="landing-tag mb-6 border border-[#ff806b]/40 bg-[#ff806b]/10 text-[#ff806b]">
              Voice-First Interaction
            </p>
            <h2 className="text-4xl font-black leading-[1.02] tracking-[-0.05em] text-white sm:text-6xl lg:text-7xl">
              YOU TALK.<br />
              SAHAY LISTENS.<br />
              <span className="text-[#6657e8]">YOU GROW.</span>
            </h2>
          </div>

          <div className="mt-16 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: "01",
                state: "Idle",
                title: "Ready when you are",
                desc: "No timer ticking down. Start speaking whenever you feel calm and ready.",
                color: "border-zinc-700/50 hover:border-zinc-500",
                dot: "bg-zinc-400",
              },
              {
                step: "02",
                state: "Listening",
                title: "Active listening",
                desc: "Speech-to-text with Deepgram captures your cadence, nuance, and Hinglish phrases.",
                color: "border-[#6657e8]/50 hover:border-[#6657e8]",
                dot: "bg-[#6657e8]",
              },
              {
                step: "03",
                state: "Thinking",
                title: "Subtle analysis",
                desc: "Identifies grammar, vocabulary, and pronunciation opportunities without interruption.",
                color: "border-[#ffd45a]/50 hover:border-[#ffd45a]",
                dot: "bg-[#ffd45a]",
              },
              {
                step: "04",
                state: "Speaking",
                title: "Warm response",
                desc: "Responds in natural voice with positive reinforcement and constructive phrasing.",
                color: "border-[#ff806b]/50 hover:border-[#ff806b]",
                dot: "bg-[#ff806b]",
              },
            ].map((card) => (
              <div key={card.step} className={`landing-card group rounded-3xl p-6 transition-all duration-300 hover:-translate-y-1 ${card.color}`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-widest text-zinc-500">{card.step}</span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-400">
                    <span className={`h-2 w-2 rounded-full ${card.dot}`} />
                    {card.state}
                  </span>
                </div>
                <h3 className="mt-8 text-xl font-black text-white">{card.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-zinc-400">{card.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section: How it Works (01-04 Numbered sequence) */}
      <section id="how-it-works" className="relative border-b border-white/10 py-24 lg:py-32">
        <div className="mx-auto max-w-7xl px-6 lg:px-12">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between">
            <div>
              <p className="landing-tag mb-6 border border-[#8de1c1]/40 bg-[#8de1c1]/10 text-[#8de1c1]">
                Methodology
              </p>
              <h2 className="text-4xl font-black tracking-[-0.05em] text-white sm:text-6xl">
                HOW IT WORKS.
              </h2>
            </div>
            <p className="mt-4 max-w-md text-base text-zinc-400 md:mt-0">
              Four deliberate phases designed to build spoken confidence that lasts beyond the screen.
            </p>
          </div>

          <div className="mt-16 divide-y divide-white/10 border-y border-white/10">
            {[
              {
                num: "01",
                title: "Talk",
                headline: "Speak naturally in your own style",
                detail: "Start with whatever words come to mind. Mix Hindi and English if needed — Sahay understands contextual intent.",
              },
              {
                num: "02",
                title: "Practice",
                headline: "Have real, dynamic conversations",
                detail: "Discuss real-life scenarios: ordering coffee, discussing a project, asking for directions, or chatting about your day.",
              },
              {
                num: "03",
                title: "Learn",
                headline: "Receive gentle, constructive micro-corrections",
                detail: "Sahay acknowledges your meaning first, then offers one natural improvement without harsh red marks.",
              },
              {
                num: "04",
                title: "Return",
                headline: "The things worth remembering come back",
                detail: "Backed by the Free Spaced Repetition Scheduler (FSRS), practice items return right when you need a refresher.",
              },
            ].map((row) => (
              <div key={row.num} className="group grid gap-6 py-10 transition duration-200 hover:bg-white/[0.02] sm:grid-cols-[120px_1fr_1.5fr] sm:items-center">
                <span className="text-4xl font-black tracking-tighter text-zinc-600 transition group-hover:text-[#ffd45a] sm:text-5xl">
                  {row.num}
                </span>
                <div>
                  <p className="text-xs font-black uppercase tracking-widest text-[#6657e8]">{row.title}</p>
                  <h3 className="mt-1 text-2xl font-black text-white">{row.headline}</h3>
                </div>
                <p className="text-sm leading-relaxed text-zinc-400">{row.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section: Personalization - Learn Your Way */}
      <section id="personalization" className="relative border-b border-white/10 py-24 lg:py-32">
        <div className="mx-auto max-w-7xl px-6 lg:px-12">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="landing-tag mb-6 border border-[#f39bd8]/40 bg-[#f39bd8]/10 text-[#f39bd8]">
                Inclusive By Design
              </p>
              <h2 className="text-4xl font-black leading-[1.05] tracking-[-0.05em] text-white sm:text-6xl">
                LEARN<br />
                YOUR<br />
                <span className="text-[#c7c3f7]">WAY.</span>
              </h2>
              <p className="mt-6 text-base leading-relaxed text-zinc-300 sm:text-lg">
                No two learners think or listen the same way. Sahay lets you adjust pacing, sensory density, and speech rates to fit your cognitive style.
              </p>

              <div className="mt-8 flex flex-col gap-3">
                {preferences.map((item, idx) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => setActivePreference(idx)}
                    className={`flex items-center justify-between rounded-2xl border p-4 text-left transition ${
                      activePreference === idx ? `${item.color} ${item.bg}` : "border-white/10 bg-white/[0.02] text-zinc-400 hover:border-white/20 hover:text-white"
                    }`}
                  >
                    <div>
                      <span className="block text-xs font-bold uppercase tracking-wider opacity-70">{item.tag}</span>
                      <span className="font-black">{item.title}</span>
                    </div>
                    <span className="text-lg">→</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="landing-card-glow rounded-3xl p-8 lg:p-12">
              <div className="flex items-center justify-between border-b border-white/10 pb-6">
                <div>
                  <p className="text-xs font-black uppercase tracking-widest text-[#c7c3f7]">Preference Spotlight</p>
                  <h3 className="mt-1 text-2xl font-black text-white">{preferences[activePreference].title}</h3>
                </div>
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/10 text-xl font-bold">
                  ✦
                </span>
              </div>

              <div className="mt-8 space-y-6">
                <p className="text-base leading-relaxed text-zinc-300">
                  {preferences[activePreference].description}
                </p>

                <div className="rounded-2xl border border-white/10 bg-black/40 p-5">
                  <p className="text-xs font-black uppercase tracking-wider text-zinc-400">How Sahay Adapts:</p>
                  <p className="mt-2 font-mono text-sm text-[#8de1c1]">
                    {preferences[activePreference].visual}
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs text-zinc-400">
                  <Icon name="check" className="h-4 w-4 text-[#8de1c1]" />
                  <span>Configured instantly in your conversation settings</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section: Memory & Spaced Repetition */}
      <section className="relative border-b border-white/10 py-24 lg:py-32">
        <div className="mx-auto max-w-7xl px-6 lg:px-12">
          <div className="landing-card relative overflow-hidden rounded-[2.5rem] p-8 sm:p-14 lg:p-20">
            <div className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-[#6657e8]/20 blur-3xl" />

            <div className="max-w-3xl">
              <p className="landing-tag mb-6 border border-[#ffd45a]/40 bg-[#ffd45a]/10 text-[#ffd45a]">
                Retention Engine
              </p>
              <h2 className="text-3xl font-black leading-tight tracking-[-0.05em] text-white sm:text-5xl lg:text-6xl">
                THE THINGS WORTH REMEMBERING COME BACK.
              </h2>
              <p className="mt-6 text-base leading-relaxed text-zinc-300 sm:text-lg">
                Instead of mindless repetition, Sahay tracks memory stability and difficulty. Practice items you find easy are spaced weeks apart, while tricky phrasing returns just before you forget.
              </p>

              <div className="mt-10 flex flex-wrap gap-4">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 text-xs font-black tracking-wide text-[#080808] transition hover:bg-zinc-200"
                >
                  Inspect FSRS Scheduling
                  <Icon name="arrow" className="h-4 w-4" />
                </Link>
                <Link
                  href="/practice"
                  className="inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-3.5 text-xs font-bold text-zinc-300 transition hover:border-white/40 hover:text-white"
                >
                  Review Today’s Due Items
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section: Trust & Privacy (DPDP Section 9 awareness) */}
      <section id="trust" className="relative border-b border-white/10 py-24 lg:py-32">
        <div className="mx-auto max-w-7xl px-6 lg:px-12">
          <div className="max-w-3xl">
            <p className="landing-tag mb-6 border border-[#8de1c1]/40 bg-[#8de1c1]/10 text-[#8de1c1]">
              Privacy & Safeguards
            </p>
            <h2 className="text-4xl font-black tracking-[-0.05em] text-white sm:text-6xl">
              BUILT WITH CARE.
            </h2>
            <p className="mt-4 text-base text-zinc-400 sm:text-lg">
              Because Sahay serves young learners and minors, safety and consent are not afterthoughts — they are foundational.
            </p>
          </div>

          <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <div className="landing-card rounded-3xl p-8">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[#6657e8]/20 text-[#c7c3f7]">
                <Icon name="lock" className="h-6 w-6" />
              </div>
              <h3 className="mt-6 text-xl font-black text-white">Minor Age-Gating</h3>
              <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                Interactive Date of Birth onboarding immediately detects minors and routes to parental consent before any tracking is activated.
              </p>
            </div>

            <div className="landing-card rounded-3xl p-8">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[#ffd45a]/20 text-[#ffd45a]">
                <Icon name="heart" className="h-6 w-6" />
              </div>
              <h3 className="mt-6 text-xl font-black text-white">DPDP Section 9 Conscious</h3>
              <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                Designed with India’s Digital Personal Data Protection principles in mind: minimal collection, no behavioral ad profiling, and transparent records.
              </p>
            </div>

            <div className="landing-card rounded-3xl p-8 sm:col-span-2 lg:col-span-1">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[#ff806b]/20 text-[#ff806b]">
                <Icon name="compass" className="h-6 w-6" />
              </div>
              <h3 className="mt-6 text-xl font-black text-white">Parent Transparency</h3>
              <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                Dedicated parent hub with clear explanations of what data is collected, why it exists, and how to inspect or reset it.
              </p>
            </div>
          </div>

          <div className="mt-12 rounded-2xl border border-white/10 bg-white/[0.02] p-6 text-center text-xs text-zinc-400">
            <span>Note: Designed for hackathon demonstration with DPDP Section 9 in mind; formal legal and compliance certification is part of production rollout.</span>
          </div>
        </div>
      </section>

      {/* Section: For Parents Callout */}
      <section className="relative border-b border-white/10 py-20">
        <div className="mx-auto max-w-7xl px-6 lg:px-12">
          <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-[#c7c3f7]/20 bg-[#c7c3f7]/5 p-8 sm:flex-row sm:items-center sm:p-10">
            <div>
              <p className="text-xs font-black uppercase tracking-widest text-[#c7c3f7]">Guardian Hub</p>
              <h3 className="mt-1 text-2xl font-black text-white">Looking for the Parent & Guardian Guide?</h3>
              <p className="mt-2 text-sm text-zinc-400">Understand data boundaries, consent verification, and audio safety.</p>
            </div>
            <Link
              href="/parent-info"
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#c7c3f7] px-6 py-3 text-xs font-black text-[#080808] transition hover:bg-white"
            >
              Read Parent Guide
              <Icon name="arrow" className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Section: Dramatic Final CTA */}
      <section className="relative overflow-hidden py-28 lg:py-40">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-[#6657e8]/10 to-transparent" />

        <div className="relative mx-auto max-w-7xl px-6 text-center lg:px-12">
          <p className="landing-tag mx-auto mb-8 border border-[#ffd45a]/40 bg-[#ffd45a]/10 text-[#ffd45a]">
            Begin Today
          </p>

          <h2 className="text-[clamp(3.5rem,8vw,8rem)] font-black leading-[0.9] tracking-[-0.07em] text-white">
            READY<br />
            TO FIND<br />
            YOUR <span className="text-[#6657e8]">VOICE?</span>
          </h2>

          <p className="mx-auto mt-8 max-w-xl text-lg text-zinc-300">
            Join thousands of learners building spoken confidence in a supportive, judgment-free space.
          </p>

          <div className="mt-12 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <button
              type="button"
              onClick={onStartPractice}
              className="group inline-flex items-center gap-3 rounded-full bg-[#ff806b] px-10 py-5 text-base font-black tracking-wide text-white shadow-[0_0_40px_rgba(255,128,107,0.4)] transition hover:-translate-y-1 hover:bg-[#ff9582] hover:shadow-[0_0_60px_rgba(255,128,107,0.6)]"
            >
              Start with Sahay
              <Icon name="arrow" className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </button>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 px-8 py-5 text-sm font-bold text-zinc-300 transition hover:border-white/50 hover:text-white"
            >
              Explore Dashboard
            </Link>
          </div>
        </div>
      </section>

      {/* Minimal Footer */}
      <footer className="border-t border-white/10 bg-[#050505] py-12 text-xs text-zinc-400">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-6 sm:flex-row lg:px-12">
          <div className="flex items-center gap-3">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-white text-xs font-black text-[#080808]">S</span>
            <span className="font-bold text-white">Sahay.ai</span>
            <span>· Built for curious minds</span>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <Link href="/dashboard" className="transition hover:text-white">Practice Space</Link>
            <Link href="/practice" className="transition hover:text-white">Review Due Items</Link>
            <Link href="/parent-info" className="transition hover:text-white">Parent Guide</Link>
            <Link href="/roadmap" className="transition hover:text-white">Roadmap</Link>
          </div>

          <p className="text-zinc-400">© 2026 Sahay.ai · Spoken language learning companion</p>
        </div>
      </footer>
    </div>
  );
}
