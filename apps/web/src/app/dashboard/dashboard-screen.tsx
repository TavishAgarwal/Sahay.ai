"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchWithTimeout } from "../../lib/fetch-with-timeout";

type PracticeItem = {
  id: number;
  errorType: "grammar" | "vocab" | "pronunciation";
  originalText: string;
  correctAnswer: string;
  state: "learning" | "review" | "relearning";
  difficulty: number | null;
  stability: number | null;
  dueDate: string;
  retrievability: number;
  reviewCount: number;
};

const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

function label(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function Icon({ name, className = "h-5 w-5" }: { name: "home" | "practice" | "progress" | "profile" | "settings" | "refresh" | "arrow" | "clock" | "spark" | "book" | "check" | "compass" | "mic"; className?: string }) {
  const common = { width: 20, height: 20, className: `${className} shrink-0 inline-block`, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  if (name === "home") return <svg {...common}><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9" /><path d="M9 20v-6h6v6" /></svg>;
  if (name === "practice") return <svg {...common}><path d="m8 5 11 7-11 7V5Z" /><path d="M4 5v14" /></svg>;
  if (name === "progress") return <svg {...common}><path d="M4 19V5" /><path d="M4 19h16" /><path d="m7 15 3-4 3 2 5-7" /></svg>;
  if (name === "profile") return <svg {...common}><circle cx="12" cy="8" r="3.5" /><path d="M5 20c.8-3.4 3.1-5 7-5s6.2 1.6 7 5" /></svg>;
  if (name === "settings") return <svg {...common}><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" /><path d="m19.4 15 .1.1a2 2 0 1 1-2.8 2.8l-.1-.1a2 2 0 0 0-3.4 1.4v.2a2 2 0 1 1-4 0v-.2a2 2 0 0 0-3.4-1.4l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A2 2 0 0 0 1.7 11H1.5a2 2 0 1 1 0-4h.2a2 2 0 0 0 1.4-3.4L3 3.5a2 2 0 1 1 2.8-2.8l.1.1A2 2 0 0 0 9.3-.6V-.8a2 2 0 1 1 4 0v.2a2 2 0 0 0 3.4 1.4l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A2 2 0 0 0 20.9 7h.2a2 2 0 1 1 0 4h-.2a2 2 0 0 0-1.5 4Z" transform="translate(0 4) scale(.67)" /></svg>;
  if (name === "refresh") return <svg {...common}><path d="M20 11a8 8 0 0 0-14-4L4 9" /><path d="M4 4v5h5" /><path d="M4 13a8 8 0 0 0 14 4l2-2" /><path d="M20 20v-5h-5" /></svg>;
  if (name === "arrow") return <svg {...common}><path d="M4 12h15" /><path d="m13 6 6 6-6 6" /></svg>;
  if (name === "clock") return <svg {...common}><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3 2" /></svg>;
  if (name === "spark") return <svg {...common}><path d="m12 3 1.3 5.7L19 10l-5.7 1.3L12 17l-1.3-5.7L5 10l5.7-1.3L12 3Z" /><path d="m19 16 .5 2.5L22 19l-2.5.5L19 22l-.5-2.5L16 19l2.5-.5L19 16Z" /></svg>;
  if (name === "check") return <svg {...common}><path d="M20 6 9 17l-5-5" /></svg>;
  if (name === "compass") return <svg {...common}><circle cx="12" cy="12" r="10" /><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" /></svg>;
  if (name === "mic") return <svg {...common}><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" /><path d="M19 10v2a7 7 0 0 1-14 0v-2" /><line x1="12" x2="12" y1="19" y2="22" /></svg>;
  return <svg {...common}><path d="M5 4.5A2.5 2.5 0 0 1 7.5 2H19v17H7.5A2.5 2.5 0 0 0 5 21.5v-17Z" /><path d="M5 4.5v17" /></svg>;
}

const navItems = [
  { href: "/dashboard", label: "Home", icon: "home" as const },
  { href: "/conversation", label: "Live Voice", icon: "mic" as const },
  { href: "/practice", label: "Practice", icon: "practice" as const },
  { href: "/parent-info", label: "Profile", icon: "profile" as const },
];

export default function DashboardScreen() {
  const [items, setItems] = useState<PracticeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadItems = useCallback(async () => {
    try {
      const response = await fetchWithTimeout(`${apiBaseUrl}/api/practice/items`, { cache: "no-store" });
      if (response.status === 401) {
        setItems([]);
        setError(null);
        setLoading(false);
        return;
      }
      if (!response.ok) throw new Error("Practice database is unavailable.");
      const payload = (await response.json()) as { items: PracticeItem[] };
      setItems(payload.items);
      setUpdatedAt(new Date());
      setError(null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load practice items.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadItems();
    const timer = window.setInterval(() => void loadItems(), 5000);
    const refresh = () => void loadItems();
    window.addEventListener("sahay-practice-updated", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("sahay-practice-updated", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [loadItems]);

  const derived = useMemo(() => {
    const due = items.filter((item) => new Date(item.dueDate).getTime() <= Date.now());
    const reviewed = items.reduce((sum, item) => sum + item.reviewCount, 0);
    const areas = new Set(items.map((item) => item.errorType));
    const latest = [...items].sort((a, b) => new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime())[0];
    const estimatedStreak = Math.min(7, Math.max(1, Math.ceil(reviewed / 2)));
    return { due, reviewed, areas, latest, estimatedStreak };
  }, [items]);

  const heroItem = derived.due[0] ?? derived.latest ?? items[0];

  const progressCards = [
    { name: "Speaking", count: items.filter((item) => item.errorType === "pronunciation").length, bg: "bg-[#c7c3f7]", bar: "bg-[#6657e8]", desc: "Pronunciation & clarity" },
    { name: "Listening", count: items.filter((item) => item.errorType === "grammar").length, bg: "bg-[#cbe8df]", bar: "bg-[#27594e]", desc: "Grammar & structure" },
    { name: "Vocabulary", count: items.filter((item) => item.errorType === "vocab").length, bg: "bg-[#f39bd8]", bar: "bg-[#8b3d75]", desc: "Words & expressions" },
  ];

  const learningPathSteps = [
    { title: "Warm-up & Greetings", state: "completed", desc: "Basic introductions and day-to-day icebreakers" },
    { title: "Everyday Situations", state: "current", desc: "Ordering, asking directions, social conversation" },
    { title: "Expressing Opinions", state: "upcoming", desc: "Nuanced thoughts, preferences, and discussions" },
    { title: "Storytelling & Nuance", state: "upcoming", desc: "Complex tenses, metaphors, and natural storytelling" },
  ];

  return (
    <main className="min-h-screen bg-[#f8f7f3] text-[var(--ink)] lg:pl-20">
      {/* Desktop Compact Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-20 flex-col items-center border-r border-[var(--ink)]/10 bg-[#f8f7f3] py-7 lg:flex">
        <Link
          href="/"
          aria-label="Go to Sahay.ai home"
          title="Go to Sahay.ai home"
          className="group grid h-12 w-12 place-items-center rounded-2xl bg-[var(--ink)] text-lg font-black text-white shadow-md transition hover:-translate-y-0.5 hover:bg-[#6657e8]"
        >
          S
        </Link>

        <nav className="mt-14 flex flex-1 flex-col items-center gap-4" aria-label="Primary navigation">
          {navItems.map((item) => (
            <Link
              key={`${item.href}-${item.label}`}
              href={item.href}
              aria-label={item.label}
              title={item.label}
              className={`grid h-11 w-11 place-items-center rounded-2xl transition hover:bg-[#c7c3f7]/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--purple)] ${
                item.label === "Home" ? "bg-[var(--ink)] text-white shadow-sm" : "text-[var(--muted)]"
              }`}
            >
              <Icon name={item.icon} />
            </Link>
          ))}
        </nav>

        <Link
          href="/parent-info"
          aria-label="Settings and parent information"
          title="Settings"
          className="grid h-11 w-11 place-items-center rounded-2xl text-[var(--muted)] transition hover:bg-[#c7c3f7]/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--purple)]"
        >
          <Icon name="settings" />
        </Link>
      </aside>

      <div className="mx-auto max-w-[1440px] px-4 pb-28 pt-6 sm:px-8 lg:px-12 lg:pb-12 lg:pt-9">
        {/* Header */}
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <Link href="/" className="sahay-label text-[var(--purple)] lg:hidden hover:underline">
                Sahay.ai
              </Link>
              <p className="sahay-label hidden text-[var(--purple)] lg:block">Your calm corner to grow</p>
              <span className="text-xs text-[var(--muted)]">·</span>
              <span className="text-xs font-semibold text-[var(--muted)]">English · Conversation</span>
            </div>
            <h1 className="mt-2 text-3xl font-black tracking-[-0.06em] text-[var(--ink)] sm:text-4xl">
              {getGreeting()} 👋<span className="text-[var(--coral)]">.</span>
            </h1>
            <p className="mt-1 text-sm text-[var(--muted)] sm:text-base">
              Ready for a little practice today?
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void loadItems()}
              aria-label="Refresh practice data"
              title="Refresh practice data"
              className="grid h-10 w-10 place-items-center rounded-full bg-white text-[var(--muted)] shadow-[0_4px_16px_rgba(23,23,53,0.06)] transition hover:-rotate-45 hover:text-[var(--purple)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--purple)]"
            >
              <Icon name="refresh" className="h-4 w-4" />
            </button>
            <div className="grid h-10 w-10 place-items-center rounded-full bg-[#f39bd8] font-black text-[var(--ink)] shadow-sm">
              S
            </div>
          </div>
        </header>

        {updatedAt ? (
          <p className="mt-4 text-xs font-medium text-[#9898ae]">
            Synced {updatedAt.toLocaleTimeString()} · Real practice moments
          </p>
        ) : null}

        {error ? (
          <div className="mt-5 border-l-4 border-[var(--coral)] bg-[#fff1ed] p-4 text-sm text-[#a94837]" role="alert">
            {error}
          </div>
        ) : null}

        {loading ? (
          <div className="sahay-surface mt-8 rounded-[1.75rem] p-10 text-center text-[var(--muted)]">
            Loading your practice space…
          </div>
        ) : items.length === 0 ? (
          <section className="mt-8 grid gap-8 rounded-[2rem] bg-[#171735] p-8 text-white shadow-[0_16px_40px_rgba(23,23,53,0.12)] sm:p-12 lg:grid-cols-[1.2fr_.8fr] lg:items-center">
            <div>
              <p className="sahay-label text-[#ffd45a]">A fresh beginning</p>
              <h2 className="mt-4 max-w-xl text-3xl font-black tracking-[-0.05em] sm:text-5xl">
                Your next good conversation starts here.
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-white/70 sm:text-base">
                Start a voice conversation to create your first practice moment. We’ll bring the useful bits back when they are worth another try.
              </p>
              <Link
                href="/conversation"
                className="mt-8 inline-flex items-center gap-2 rounded-2xl bg-[#ffd45a] px-6 py-3.5 text-sm font-black text-[var(--ink)] shadow-lg shadow-amber-900/20 transition hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
              >
                Start a voice conversation <Icon name="arrow" className="h-4 w-4" />
              </Link>
            </div>
            <div className="hidden min-h-44 items-center justify-center lg:flex">
              <div className="relative grid h-40 w-40 place-items-center rounded-full border-2 border-[#c7c3f7]/50">
                <div className="grid h-24 w-24 place-items-center rounded-full bg-[#6657e8] text-white shadow-xl shadow-indigo-950/40">
                  <Icon name="mic" className="h-10 w-10" />
                </div>
                <span className="absolute -right-3 top-3 text-[#ff806b]">
                  <Icon name="spark" />
                </span>
              </div>
            </div>
          </section>
        ) : (
          <>
            {/* Top Status & Spark Row */}
            <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="sahay-lift rounded-[1.25rem] bg-[#ffd45a] p-5 shadow-[0_6px_20px_rgba(255,212,90,0.2)]">
                <div className="flex items-center justify-between">
                  <span className="sahay-label text-[var(--ink)]/80">Your Spark</span>
                  <Icon name="spark" className="h-5 w-5 text-[var(--ink)]" />
                </div>
                <p className="mt-3 text-3xl font-black tracking-tight text-[var(--ink)]">
                  {derived.estimatedStreak} days
                </p>
                <p className="mt-1 text-xs font-bold text-[var(--ink)]/70">
                  {derived.reviewed} practice attempts recorded
                </p>
              </div>

              <div className="sahay-lift rounded-[1.25rem] bg-[#cbe8df] p-5 shadow-[0_6px_20px_rgba(203,232,223,0.3)]">
                <div className="flex items-center justify-between">
                  <span className="sahay-label text-[#27594e]">Today’s Goal</span>
                  <Icon name="clock" className="h-5 w-5 text-[#27594e]" />
                </div>
                <p className="mt-3 text-3xl font-black tracking-tight text-[#27594e]">
                  {derived.due.length} items
                </p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/70">
                  <div
                    className="h-full rounded-full bg-[#27594e]"
                    style={{ width: `${items.length ? Math.min(100, Math.round((derived.due.length / items.length) * 100)) : 0}%` }}
                  />
                </div>
                <p className="mt-1 text-xs font-bold text-[#27594e]/80">
                  {derived.due.length} of {items.length} moments ready to revisit
                </p>
              </div>

              <div className="sahay-lift rounded-[1.25rem] bg-[#c7c3f7] p-5 shadow-[0_6px_20px_rgba(199,195,247,0.3)]">
                <div className="flex items-center justify-between">
                  <span className="sahay-label text-[var(--ink)]/80">Active Areas</span>
                  <Icon name="compass" className="h-5 w-5 text-[var(--ink)]" />
                </div>
                <p className="mt-3 text-3xl font-black tracking-tight text-[var(--ink)]">
                  {derived.areas.size} categories
                </p>
                <p className="mt-1 text-xs font-bold text-[var(--ink)]/70">
                  Speaking · Listening · Vocabulary
                </p>
              </div>

              <div className="sahay-lift rounded-[1.25rem] bg-white p-5 shadow-[0_6px_20px_rgba(23,23,53,0.06)]">
                <div className="flex items-center justify-between">
                  <span className="sahay-label text-[var(--purple)]">Pacing</span>
                  <span className="rounded-full bg-[#6657e8]/10 px-2 py-0.5 text-[10px] font-bold text-[#6657e8]">Adaptive</span>
                </div>
                <p className="mt-3 text-3xl font-black tracking-tight text-[var(--ink)]">
                  FSRS Spaced
                </p>
                <p className="mt-1 text-xs font-bold text-[var(--muted)]">
                  Calm & personalized return
                </p>
              </div>
            </section>

            {/* Hero Continue Card */}
            <section className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(300px,.6fr)]">
              <article className="relative overflow-hidden rounded-[2rem] bg-[#171735] p-7 text-white shadow-[0_12px_40px_rgba(23,23,53,0.15)] sm:p-10">
                <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full border border-[#c7c3f7]/30" />
                <div className="relative max-w-2xl">
                  <div className="flex items-center justify-between gap-4">
                    <p className="sahay-label text-[#ffd45a]">Continue Practicing</p>
                    <span className="rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold text-white/90">
                      {derived.due.length ? `${derived.due.length} to revisit` : "Ready when you are"}
                    </span>
                  </div>

                  <h2 className="mt-6 max-w-xl text-3xl font-black leading-tight tracking-[-0.05em] sm:text-5xl">
                    {heroItem ? heroItem.originalText : "Keep your conversational flow moving"}
                  </h2>

                  <p className="mt-4 max-w-lg text-sm leading-relaxed text-white/70">
                    {heroItem
                      ? `Practice focus · ${label(heroItem.errorType)} · ${heroItem.reviewCount} previous ${heroItem.reviewCount === 1 ? "try" : "tries"}`
                      : "Speaking & Listening · 5 min session"}
                  </p>

                  <div className="mt-8 flex flex-wrap items-center gap-4">
                    <Link
                      href="/practice"
                      className="group inline-flex items-center gap-2 rounded-2xl bg-[#ffd45a] px-6 py-3.5 text-sm font-black text-[var(--ink)] shadow-md transition hover:-translate-y-0.5 hover:bg-[#ffe17b]"
                    >
                      Practice Due Items
                      <Icon name="arrow" className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </Link>
                    <Link
                      href="/conversation"
                      className="inline-flex items-center gap-2 rounded-2xl border border-white/20 px-5 py-3.5 text-sm font-bold text-white/80 transition hover:border-white/50 hover:text-white"
                    >
                      Live Voice
                    </Link>
                  </div>
                </div>

                <div className="absolute bottom-6 right-8 hidden items-end gap-1.5 sm:flex" aria-hidden="true">
                  {[20, 36, 56, 30, 48, 24, 42, 60, 26, 38].map((h, i) => (
                    <span
                      key={i}
                      className="w-1.5 rounded-full bg-[#c7c3f7]/80"
                      style={{ height: `${h}px` }}
                    />
                  ))}
                </div>
              </article>

              {/* Connected Learning Path Snapshot */}
              <article className="sahay-surface flex flex-col justify-between rounded-[2rem] p-7 sm:p-8">
                <div>
                  <div className="flex items-center justify-between">
                    <p className="sahay-label text-[var(--purple)]">Learning Path</p>
                    <span className="text-xs font-bold text-[var(--muted)]">Level 1</span>
                  </div>
                  <h3 className="mt-3 text-xl font-black text-[var(--ink)]">Your progression</h3>

                  <div className="mt-6 space-y-4">
                    {learningPathSteps.map((step, idx) => (
                      <div key={step.title} className="flex items-start gap-3">
                        <div className="flex flex-col items-center">
                          <span
                            className={`grid h-6 w-6 place-items-center rounded-full text-xs font-bold ${
                              step.state === "completed"
                                ? "bg-[#cbe8df] text-[#27594e]"
                                : step.state === "current"
                                ? "bg-[#6657e8] text-white shadow-md shadow-indigo-300"
                                : "border border-[var(--ink)]/15 text-[var(--muted)]"
                            }`}
                          >
                            {step.state === "completed" ? "✓" : idx + 1}
                          </span>
                          {idx < learningPathSteps.length - 1 && (
                            <span className="my-1 h-6 w-0.5 bg-[var(--ink)]/10" />
                          )}
                        </div>
                        <div className="-mt-0.5">
                          <p className={`text-xs font-black ${step.state === "current" ? "text-[#6657e8]" : "text-[var(--ink)]"}`}>
                            {step.title}
                          </p>
                          <p className="text-[11px] leading-4 text-[var(--muted)]">{step.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <Link
                  href="/practice"
                  className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-slate-100 py-2.5 text-xs font-bold text-[var(--ink)] transition hover:bg-slate-200"
                >
                  View full path <Icon name="arrow" className="h-3 w-3" />
                </Link>
              </article>
            </section>

            {/* Your Progress Row */}
            <section className="mt-10">
              <div className="flex items-end justify-between">
                <div>
                  <p className="sahay-label text-[var(--purple)]">A Gentle Signal</p>
                  <h2 className="mt-1 text-2xl font-black tracking-[-0.05em]">Your progress</h2>
                </div>
                <span className="hidden text-xs font-semibold text-[var(--muted)] sm:block">
                  Built from {items.length} verified practice moments
                </span>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                {progressCards.map((card) => (
                  <article key={card.name} className={`sahay-lift rounded-[1.5rem] ${card.bg} p-6`}>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-black text-[var(--ink)]">{card.name}</p>
                        <p className="text-xs text-[var(--ink)]/60">{card.desc}</p>
                      </div>
                      <span className="text-2xl font-black text-[var(--ink)]">{card.count}</span>
                    </div>
                    <div className="mt-6 h-2 overflow-hidden rounded-full bg-white/70">
                      <div
                        className={`h-full rounded-full ${card.bar}`}
                        style={{
                          width: `${items.length ? Math.max(card.count ? 20 : 0, Math.min(100, Math.round((card.count / items.length) * 100))) : 0}%`,
                        }}
                      />
                    </div>
                    <p className="mt-2 text-[11px] font-bold text-[var(--ink)]/60">
                      {card.count} practice moments logged
                    </p>
                  </article>
                ))}
              </div>
            </section>

            {/* Worth Revisiting (Spaced Repetition) & Recent Conversations */}
            <section className="mt-10 grid gap-6 lg:grid-cols-[1.2fr_.8fr]">
              <div>
                <div className="flex items-end justify-between">
                  <div>
                    <p className="sahay-label text-[var(--coral)]">Worth Revisiting ✦</p>
                    <h2 className="mt-1 text-2xl font-black tracking-[-0.05em]">A second look can stick.</h2>
                  </div>
                  <span className="text-xs font-bold text-[var(--muted)]">{derived.due.length} ready</span>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {(derived.due.length ? derived.due : items).slice(0, 2).map((item) => (
                    <article key={item.id} className="sahay-surface sahay-lift rounded-[1.5rem] p-6">
                      <div className="flex items-center justify-between text-xs font-bold text-[var(--muted)]">
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 uppercase tracking-wider text-[10px]">
                          {label(item.errorType)}
                        </span>
                        <span>{Math.round(item.retrievability * 100)}% remembered</span>
                      </div>
                      <h3 className="mt-4 line-clamp-2 font-black leading-snug text-[var(--ink)]">
                        You practiced this recently — let’s try it once more.
                      </h3>
                      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[var(--muted)]">
                        Try: <span className="font-semibold text-[var(--ink)]">{item.correctAnswer}</span>
                      </p>
                      <Link
                        href="/practice"
                        className="mt-5 inline-flex items-center gap-2 text-sm font-black text-[var(--purple)] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--purple)]"
                      >
                        Practice again <Icon name="arrow" className="h-4 w-4" />
                      </Link>
                    </article>
                  ))}

                  {derived.due.length === 0 && items.length > 2 ? (
                    <div className="col-span-2 rounded-[1.5rem] border border-[var(--line)] bg-white/70 p-6 text-sm text-[var(--muted)]">
                      Nothing urgent today. Your recent practice moments are ready whenever you want a refresher.
                    </div>
                  ) : null}
                </div>
              </div>

              <div>
                <div className="flex items-end justify-between">
                  <div>
                    <p className="sahay-label text-[var(--muted)]">Recent Moments</p>
                    <h2 className="mt-1 text-2xl font-black tracking-[-0.05em]">Small steps count.</h2>
                  </div>
                  <span className="text-xs text-[var(--muted)]">{items.length} total</span>
                </div>

                <div className="mt-4 space-y-3">
                  {items.slice(0, 3).map((item) => (
                    <article key={item.id} className="sahay-surface flex items-center justify-between rounded-2xl p-4">
                      <div className="flex items-center gap-3">
                        <div className="grid h-9 w-9 place-items-center rounded-xl bg-[#c7c3f7]/50 text-[var(--purple)]">
                          <Icon name={item.errorType === "vocab" ? "book" : item.errorType === "pronunciation" ? "practice" : "progress"} className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="line-clamp-1 text-xs font-bold text-[var(--ink)]">{item.originalText}</p>
                          <p className="text-[11px] text-[var(--muted)]">
                            {label(item.errorType)} · {item.reviewCount} {item.reviewCount === 1 ? "try" : "tries"}
                          </p>
                        </div>
                      </div>
                      <span className="text-[10px] font-semibold text-[var(--muted)]">
                        {new Date(item.dueDate).toLocaleDateString()}
                      </span>
                    </article>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        className="fixed inset-x-4 bottom-4 z-40 flex items-center justify-around rounded-3xl border border-white bg-white/95 p-2 shadow-[0_8px_30px_rgba(23,23,53,0.12)] backdrop-blur-lg lg:hidden"
        aria-label="Mobile navigation"
      >
        {navItems.map((item) => (
          <Link
            key={`mobile-${item.label}`}
            href={item.href}
            aria-label={item.label}
            className={`flex min-w-14 flex-col items-center gap-1 rounded-2xl px-3 py-2 text-[10px] font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--purple)] ${
              item.label === "Home" ? "bg-[var(--ink)] text-white shadow-sm" : "text-[var(--muted)] hover:text-[var(--ink)]"
            }`}
          >
            <Icon name={item.icon} className="h-5 w-5" />
            {item.label}
          </Link>
        ))}
      </nav>
    </main>
  );
}
