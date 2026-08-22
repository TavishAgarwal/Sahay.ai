"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import LandingPage from "./landing-page";
import { fetchWithTimeout } from "../lib/fetch-with-timeout";

const ConversationScreen = dynamic(() => import("./conversation-screen"), {
  ssr: false,
  loading: () => (
    <main className="min-h-screen bg-[#f8f7f3] p-8 text-[var(--ink)]">
      <div className="sahay-surface mx-auto max-w-4xl rounded-[2rem] p-8 text-center">
        <p className="text-[var(--muted)]">Loading your practice space…</p>
      </div>
    </main>
  ),
});

type ComplianceProfile = {
  learner_id: string;
  display_name: string;
  date_of_birth: string;
  age: number;
  is_minor: boolean;
  target_language: string;
  consent_status: "not_required" | "pending_parental_consent" | "demo_verified";
  session_token?: string;
};

const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";
const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const weekdays = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

function apiError(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== "object") return fallback;
  const detail = (payload as { detail?: unknown }).detail;
  if (typeof detail === "string") {
    if (detail.includes("demo consent stub is disabled")) return "Local demo consent is disabled on the API. Restart the server with ALLOW_DEMO_CONSENT=true.";
    return detail;
  }
  if (Array.isArray(detail)) return detail.map((item) => item && typeof item === "object" && "msg" in item ? String((item as { msg: unknown }).msg) : String(item)).join(" ");
  return fallback;
}

function dateParts(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return { year: year || new Date().getFullYear() - 18, month: month ? month - 1 : 0, day: day || 1 };
}

function CustomDateOfBirth({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const today = new Date();
  const initial = dateParts(value);
  const [year, setYear] = useState(initial.year);
  const [month, setMonth] = useState(initial.month);
  const [day, setDay] = useState(initial.day);
  const [open, setOpen] = useState<"month" | "year" | "day" | null>(null);
  const [yearQuery, setYearQuery] = useState("");
  const [decade, setDecade] = useState(Math.floor(initial.year / 10) * 10);
  const minYear = 1900;
  const maxYear = today.getFullYear();
  const filteredYears = useMemo(() => Array.from({ length: maxYear - minYear + 1 }, (_, index) => maxYear - index).filter((item) => String(item).includes(yearQuery)), [maxYear, yearQuery]);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = (new Date(year, month, 1).getDay() + 6) % 7;
  const calendarDays = [...Array(firstDay).fill(null), ...Array.from({ length: daysInMonth }, (_, index) => index + 1)];
  const validDay = Math.min(day, daysInMonth);
  const complete = `${year}-${String(month + 1).padStart(2, "0")}-${String(validDay).padStart(2, "0")}`;

  useEffect(() => { if (value !== complete) onChange(complete); }, [complete, onChange, value]);

  function chooseYear(nextYear: number) {
    setYear(nextYear);
    setDecade(Math.floor(nextYear / 10) * 10);
    setOpen("day");
  }
  function chooseMonth(nextMonth: number) {
    setMonth(nextMonth);
    setOpen("day");
  }

  return (
    <div className="relative">
      <div className="grid grid-cols-3 gap-2">
        <button type="button" onClick={() => setOpen(open === "day" ? null : "day")} className={`rounded-2xl border-2 bg-[#fbfbff] px-3 py-3 text-left transition hover:border-[var(--purple)] ${open === "day" ? "border-[var(--purple)]" : "border-slate-100"}`} aria-haspopup="dialog" aria-expanded={open === "day"}>
          <span className="block text-[0.65rem] font-extrabold uppercase tracking-[0.16em] text-[var(--muted)]">Day</span><span className="mt-1 block font-semibold">{value ? String(validDay).padStart(2, "0") : "DD"}</span>
        </button>
        <button type="button" onClick={() => setOpen(open === "month" ? null : "month")} className={`rounded-2xl border-2 bg-[#fbfbff] px-3 py-3 text-left transition hover:border-[var(--purple)] ${open === "month" ? "border-[var(--purple)]" : "border-slate-100"}`} aria-haspopup="dialog" aria-expanded={open === "month"}>
          <span className="block text-[0.65rem] font-extrabold uppercase tracking-[0.16em] text-[var(--muted)]">Month</span><span className="mt-1 block truncate font-semibold">{value ? months[month].slice(0, 3) : "MMM"}</span>
        </button>
        <button type="button" onClick={() => setOpen(open === "year" ? null : "year")} className={`rounded-2xl border-2 bg-[#fbfbff] px-3 py-3 text-left transition hover:border-[var(--purple)] ${open === "year" ? "border-[var(--purple)]" : "border-slate-100"}`} aria-haspopup="dialog" aria-expanded={open === "year"}>
          <span className="block text-[0.65rem] font-extrabold uppercase tracking-[0.16em] text-[var(--muted)]">Year</span><span className="mt-1 block font-semibold">{value ? year : "YYYY"}</span>
        </button>
      </div>
      <div className="mt-2 flex items-center gap-2 text-xs text-[var(--muted)]"><span className="grid h-5 w-5 place-items-center rounded-md bg-[var(--purple)]/10 text-[var(--purple)]">▣</span><span>Choose your date of birth · private by design</span>{value ? <span className="ml-auto font-bold text-[#37866d]">✓ Ready</span> : null}</div>
      {open ? <div role="dialog" aria-label="Choose date of birth" className="relative z-20 mt-3 rounded-3xl border border-[var(--line)] bg-white p-4 shadow-[0_24px_60px_rgba(57,48,120,0.18)]">
        {open === "month" ? <div><div className="mb-3 flex items-center justify-between"><p className="font-bold">Choose a month</p><button type="button" onClick={() => setOpen(null)} className="text-xs font-bold text-[var(--purple)]">Done</button></div><div className="grid grid-cols-3 gap-2">{months.map((item, index) => <button key={item} type="button" onClick={() => chooseMonth(index)} className={`rounded-xl px-2 py-3 text-sm font-semibold transition hover:bg-[var(--purple)]/10 ${month === index ? "bg-[var(--purple)] text-white" : "bg-[#f8f7ff]"}`}>{item.slice(0, 3)}</button>)}</div></div> : null}
        {open === "year" ? <div><div className="mb-3 flex items-center gap-2"><label htmlFor="dob-year" className="sr-only">Search birth year</label><input id="dob-year" value={yearQuery} onChange={(event) => setYearQuery(event.target.value.replace(/\D/g, "").slice(0, 4))} inputMode="numeric" placeholder="Type a year" className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[var(--purple)]"/><button type="button" onClick={() => setOpen(null)} className="text-xs font-bold text-[var(--purple)]">Done</button></div><div className="mb-3 flex items-center justify-between rounded-xl bg-[#f8f7ff] px-3 py-2 text-sm font-bold"><button type="button" onClick={() => setDecade((item) => Math.max(1900, item - 10))} aria-label="Previous decade">‹</button><span>{decade}s</span><button type="button" onClick={() => setDecade((item) => Math.min(Math.floor(maxYear / 10) * 10, item + 10))} aria-label="Next decade">›</button></div><div className="grid max-h-48 grid-cols-5 gap-2 overflow-y-auto">{(yearQuery ? filteredYears : Array.from({ length: 10 }, (_, index) => decade + index).filter((item) => item <= maxYear)).map((item) => <button key={item} type="button" onClick={() => chooseYear(item)} className={`rounded-xl px-2 py-2 text-sm font-semibold transition hover:bg-[var(--purple)]/10 ${year === item ? "bg-[var(--purple)] text-white" : "bg-[#f8f7ff]"}`}>{item}</button>)}</div></div> : null}
        {open === "day" ? <div><div className="mb-3 flex items-center justify-between"><button type="button" onClick={() => setMonth((item) => item === 0 ? 11 : item - 1)} aria-label="Previous month" className="rounded-lg px-2 py-1 text-lg hover:bg-[#f8f7ff]">‹</button><p className="font-bold">{months[month]} {year}</p><button type="button" onClick={() => setMonth((item) => item === 11 ? 0 : item + 1)} aria-label="Next month" className="rounded-lg px-2 py-1 text-lg hover:bg-[#f8f7ff]">›</button></div><div className="grid grid-cols-7 gap-1 text-center text-[0.65rem] font-extrabold uppercase tracking-wide text-[var(--muted)]">{weekdays.map((item) => <span key={item} className="py-1">{item}</span>)}{calendarDays.map((item, index) => item ? <button key={`${item}-${index}`} type="button" onClick={() => { setDay(item); setOpen(null); }} className={`rounded-lg py-2 text-sm font-semibold transition hover:bg-[var(--purple)]/10 ${validDay === item ? "bg-[var(--purple)] text-white" : ""}`}>{item}</button> : <span key={`blank-${index}`} />)}</div></div> : null}
      </div> : null}
    </div>
  );
}

export default function OnboardingGate() {
  const router = useRouter();
  const [profile, setProfile] = useState<ComplianceProfile | null>(null);
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianContact, setGuardianContact] = useState("");
  const [viewMode, setViewMode] = useState<"landing" | "onboarding" | "conversation">("landing");
  const [step, setStep] = useState<"age" | "parent" | "ready">("age");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadProfile() {
      try {
        const response = await fetchWithTimeout(`${apiBaseUrl}/api/compliance/profile`, { cache: "no-store" });
        if (!response.ok) return;
        const saved = (await response.json()) as ComplianceProfile;
        setProfile(saved);
        setDateOfBirth(saved.date_of_birth);
        setDisplayName(saved.display_name);
        if (saved.is_minor && saved.consent_status === "pending_parental_consent") {
          setStep("parent");
        } else {
          setStep("ready");
        }
      } catch {
        /* First screen remains usable without a saved session. */
      }
    }
    void loadProfile();
  }, []);

  function handleStartPractice() {
    if (step === "ready" && profile && (profile.consent_status === "not_required" || profile.consent_status === "demo_verified")) {
      router.push("/dashboard");
    } else {
      setViewMode("onboarding");
    }
  }

  async function submitDateOfBirth(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetchWithTimeout(`${apiBaseUrl}/api/compliance/onboarding`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ display_name: displayName, date_of_birth: dateOfBirth, target_language: "English" }),
      });
      const payload = (await response.json()) as ComplianceProfile & { detail?: string };
      if (!response.ok) throw new Error(apiError(payload, "We could not save your details."));
      setProfile(payload);
      if (payload.is_minor && payload.consent_status === "pending_parental_consent") {
        setStep("parent");
      } else {
        setStep("ready");
        router.push("/dashboard");
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "The local tutor service is not reachable.");
    } finally {
      setBusy(false);
    }
  }

  async function submitParentConsent(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetchWithTimeout(`${apiBaseUrl}/api/compliance/parental-consent/demo`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guardian_name: guardianName, guardian_contact: guardianContact }),
      });
      const payload = (await response.json()) as { consent_status?: "demo_verified"; detail?: string };
      if (!response.ok) throw new Error(apiError(payload, "Verified consent is required."));
      setProfile({ ...profile, consent_status: payload.consent_status ?? profile.consent_status });
      setStep("ready");
      router.push("/dashboard");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to complete the consent step.");
    } finally {
      setBusy(false);
    }
  }

  if (viewMode === "conversation" && step === "ready" && profile) {
    return <ConversationScreen learnerProfile={profile} />;
  }

  if (viewMode === "landing") {
    return <LandingPage onStartPractice={handleStartPractice} />;
  }

  const parentStep = step === "parent";

  return (
    <main className="min-h-screen overflow-hidden bg-[#f8f7f3] px-3 py-3 text-[var(--ink)] sm:px-6 lg:px-10">
      <div className="relative mx-auto flex min-h-[calc(100vh-1.5rem)] max-w-[1440px] flex-col overflow-hidden border border-white bg-[#f8f7f3] shadow-[0_8px_30px_rgba(23,23,53,0.08)] sm:min-h-[calc(100vh-3rem)] sm:rounded-[2.25rem]">
        <div className="pointer-events-none absolute right-[-6rem] top-[-4rem] h-56 w-56 rounded-full border border-[var(--ink)]/25" />
        <div className="pointer-events-none absolute right-[-2rem] top-[-1rem] h-32 w-32 rounded-full border border-[var(--ink)]/20" />

        <nav className="relative z-10 flex items-center justify-between border-b border-[var(--ink)]/10 px-5 py-4 sm:px-8 sm:py-5">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setViewMode("landing")}
              className="flex items-center gap-2 text-xs font-bold text-[var(--muted)] transition hover:text-[var(--ink)]"
            >
              <span>←</span>
              <span>Back to home</span>
            </button>
            <Link href="/" className="flex items-center gap-3 text-xl font-black tracking-[-0.06em]">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--ink)] text-lg text-white">S</span>
              sahay<span className="text-[var(--coral)]">.</span>
            </Link>
          </div>
          <Link href="/parent-info" className="border-b-2 border-transparent px-2 py-2 text-sm font-bold text-[var(--muted)] transition hover:border-[var(--coral)] hover:text-[var(--ink)]">
            For parents ↗
          </Link>
        </nav>

        <div className="relative grid flex-1 gap-8 px-5 py-8 sm:px-8 sm:py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] lg:gap-14 lg:px-16 lg:py-14">
          <section className="relative flex flex-col justify-center" style={{ animation: "float-in 500ms var(--ease-out) both" }}>
            <div className="absolute -left-4 top-0 hidden h-16 w-16 -rotate-12 border-2 border-[var(--coral)] sm:block" />
            <p className="sahay-label relative mb-6 inline-flex w-fit items-center gap-2 bg-[var(--yellow)] px-3 py-2 text-[var(--ink)]">
              <span className="h-2 w-2 rounded-full bg-[var(--ink)]" /> Your calm corner to grow
            </p>
            <h1 className="relative max-w-2xl text-[clamp(3.2rem,7vw,6.8rem)] font-black leading-[0.9] tracking-[-0.085em]">
              Find your <span className="text-[var(--purple)]">voice.</span><br />
              Keep your <span className="text-[var(--coral)]">spark.</span>
            </h1>
            <p className="mt-8 max-w-lg text-lg leading-8 text-[var(--muted)] sm:text-xl">
              Sahay is a gentle AI language buddy that makes practice feel more like a good conversation than homework.
            </p>
            <div className="mt-9 flex flex-wrap gap-2 text-sm font-bold">
              <span className="bg-[var(--mint)] px-4 py-2.5">Speak freely</span>
              <span className="bg-[var(--lavender)] px-4 py-2.5">Learn your way</span>
              <span className="bg-[var(--pink)] px-4 py-2.5">No judgement</span>
            </div>
            <div className="relative mt-12 hidden h-28 max-w-md items-end gap-2 sm:flex">
              <div className="absolute left-6 top-2 h-14 w-28 rounded-t-[3rem] border-2 border-b-0 border-[var(--ink)]/60" />
              <span className="mb-2 text-3xl text-[var(--purple)]">✦</span>
              {[24, 42, 18, 54, 32, 46, 22, 36].map((height, index) => (
                <span key={index} className="w-1.5 rounded-full bg-[var(--ink)]/70" style={{ height: `${height}px` }} />
              ))}
              <span className="mb-7 ml-2 text-sm font-bold text-[var(--muted)]">
                A little practice,<br />a little more confidence.
              </span>
            </div>
          </section>

          <section className="relative flex items-center" style={{ animation: "float-in 600ms 80ms var(--ease-out) both" }}>
            <div className="absolute -right-3 -top-5 hidden h-20 w-20 rounded-full bg-[var(--pink)] sm:block" />
            <div className="sahay-surface relative w-full rounded-[1.5rem] border-0 bg-white p-5 shadow-[0_8px_30px_rgba(23,23,53,0.1)] sm:p-7 lg:p-8">
              <div className="mb-6 flex items-start justify-between border-b border-[var(--ink)]/10 pb-5">
                <div>
                  <p className="sahay-label text-[var(--purple)]">Let’s make it yours</p>
                  <p className="mt-2 max-w-xs text-[1.35rem] font-black leading-tight tracking-[-0.04em]">
                    {parentStep ? "A grown-up joins this step" : "Hey, I’m Sahay 👋"}
                  </p>
                </div>
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--ink)] text-sm font-black text-white">
                  {parentStep ? "02" : "01"}
                </div>
              </div>

              <div className="mb-6 flex items-center gap-2" aria-label="Onboarding progress">
                <span className="h-1.5 flex-1 bg-[var(--purple)]" />
                <span className={`h-1.5 flex-1 ${parentStep ? "bg-[var(--coral)]" : "bg-[#ebeaf0]"}`} />
                <span className="h-1.5 flex-1 bg-[#ebeaf0]" />
              </div>

              {error ? (
                <div className="mb-5 border-l-4 border-[var(--coral)] bg-[#fff1ed] p-4 text-sm leading-6 text-[#a94837]" role="alert">
                  <strong className="block">Almost there.</strong>
                  {error}
                  <span className="mt-1 block text-xs opacity-80">Check that the Sahay API is running and your local API URL matches the server port.</span>
                </div>
              ) : null}

              {!parentStep ? (
                <form onSubmit={(event) => void submitDateOfBirth(event)} className="space-y-5">
                  <div>
                    <h2 className="text-[1.65rem] font-black leading-tight tracking-[-0.04em]">
                      Let’s make English practice feel a little less like homework.
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
                      First things first… when’s your birthday? This helps us choose the right privacy and consent experience.
                    </p>
                  </div>

                  <label className="block space-y-2 text-sm font-bold">
                    Your name <span className="font-normal text-[var(--muted)]">(optional)</span>
                    <input
                      value={displayName}
                      onChange={(event) => setDisplayName(event.target.value)}
                      maxLength={120}
                      placeholder="What should we call you?"
                      className="mt-1 w-full rounded-xl border border-[var(--ink)]/15 bg-[#f8f7f3] px-4 py-3.5 font-normal outline-none transition placeholder:text-slate-400 focus:border-[var(--purple)]"
                    />
                  </label>

                  <fieldset className="space-y-2">
                    <legend className="text-sm font-bold">When were you born?</legend>
                    <CustomDateOfBirth value={dateOfBirth} onChange={setDateOfBirth} />
                  </fieldset>

                  <button
                    disabled={busy || !dateOfBirth}
                    className="w-full rounded-xl bg-[var(--ink)] px-5 py-4 font-bold text-white shadow-[0_8px_20px_rgba(23,23,53,0.15)] transition hover:-translate-y-0.5 hover:bg-[var(--purple)] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {busy ? "Saving your space…" : "Continue"}
                    <span className="ml-2">→</span>
                  </button>

                  <p className="text-center text-xs leading-5 text-[var(--muted)]">
                    Private by design · Learn more in our{" "}
                    <Link href="/parent-info" className="font-bold text-[var(--purple)] underline underline-offset-2">
                      parent guide
                    </Link>
                  </p>
                </form>
              ) : (
                <form onSubmit={(event) => void submitParentConsent(event)} className="space-y-5">
                  <div>
                    <h2 className="text-[1.65rem] font-black leading-tight tracking-[-0.04em]">A grown-up joins this step</h2>
                    <p className="mt-2 text-sm leading-6 text-[var(--muted)]">For learners under 18, a parent or guardian needs to review the experience first.</p>
                  </div>

                  <div className="border-l-4 border-[var(--mint)] bg-[#eef8f4] p-4 text-sm leading-6 text-[#27594e]">
                    Demo mode is intentionally labelled. Real launch requires verified guardian consent.
                  </div>

                  <label className="block space-y-2 text-sm font-bold">
                    Parent or guardian name
                    <input
                      required
                      maxLength={120}
                      value={guardianName}
                      onChange={(event) => setGuardianName(event.target.value)}
                      className="mt-1 w-full rounded-xl border border-[var(--ink)]/15 bg-[#f8f7f3] px-4 py-3.5 font-normal outline-none focus:border-[var(--purple)]"
                    />
                  </label>

                  <label className="block space-y-2 text-sm font-bold">
                    Mobile number
                    <input
                      required
                      type="tel"
                      inputMode="numeric"
                      minLength={10}
                      maxLength={32}
                      value={guardianContact}
                      onChange={(event) => setGuardianContact(event.target.value)}
                      placeholder="10-digit mobile number"
                      aria-describedby="mobile-help"
                      className="mt-1 w-full rounded-xl border border-[var(--ink)]/15 bg-[#f8f7f3] px-4 py-3.5 font-normal outline-none focus:border-[var(--purple)]"
                    />
                    <span id="mobile-help" className={`block text-xs font-normal ${guardianContact && guardianContact.replace(/\D/g, "").length < 10 ? "text-[#b65343]" : "text-[var(--muted)]"}`}>
                      {guardianContact && guardianContact.replace(/\D/g, "").length < 10 ? "Invalid number — enter at least 10 digits." : "Use a reachable number with at least 10 digits."}
                    </span>
                  </label>

                  <button
                    disabled={busy || guardianContact.replace(/\D/g, "").length < 10}
                    className="w-full rounded-xl bg-[var(--ink)] px-5 py-4 font-bold text-white shadow-[0_8px_20px_rgba(23,23,53,0.15)] transition hover:-translate-y-0.5 hover:bg-[var(--purple)] disabled:opacity-50"
                  >
                    {busy ? "Recording…" : "Continue with consent →"}
                  </button>
                </form>
              )}
            </div>
          </section>
        </div>

        <footer className="relative flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ink)]/10 px-5 py-4 text-xs font-semibold text-[var(--muted)] sm:px-8">
          <span>Built for curious minds · Sahay.ai</span>
          <span>Thoughtful practice, one conversation at a time.</span>
        </footer>
      </div>
    </main>
  );
}
