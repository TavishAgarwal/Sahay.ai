"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ConversationScreen from "./conversation-screen";
import { fetchWithTimeout } from "../lib/fetch-with-timeout";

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

function apiError(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== "object") return fallback;
  const detail = (payload as { detail?: unknown }).detail;
  if (typeof detail === "string") {
    if (detail.includes("demo consent stub is disabled")) {
      return "Local demo consent is disabled on the API. Restart the server with ALLOW_DEMO_CONSENT=true.";
    }
    return detail;
  }
  if (Array.isArray(detail)) {
    const messages = detail.map((item) => {
      if (item && typeof item === "object" && "msg" in item) {
        return String((item as { msg: unknown }).msg);
      }
      return String(item);
    });
    return messages.join(" ");
  }
  return fallback;
}

export default function OnboardingGate() {
  const [profile, setProfile] = useState<ComplianceProfile | null>(null);
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianContact, setGuardianContact] = useState("");
  const [step, setStep] = useState<"age" | "parent" | "ready">("age");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadProfile() {
      try {
        const response = await fetchWithTimeout(
          `${apiBaseUrl}/api/compliance/profile`,
          { cache: "no-store" },
        );
        if (!response.ok) return;
        const saved = (await response.json()) as ComplianceProfile;
        setProfile(saved);
        setDateOfBirth(saved.date_of_birth);
        setDisplayName(saved.display_name);
        setStep(
          saved.is_minor && saved.consent_status === "pending_parental_consent"
            ? "parent"
            : "ready",
        );
      } catch {
        // The first screen remains usable when the session has not been created.
      }
    }
    void loadProfile();
  }, []);

  async function submitDateOfBirth(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetchWithTimeout(
        `${apiBaseUrl}/api/compliance/onboarding`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            display_name: displayName,
            date_of_birth: dateOfBirth,
            target_language: "English",
          }),
        },
      );
      const payload = (await response.json()) as ComplianceProfile & {
        detail?: string;
      };
      if (!response.ok) {
        throw new Error(apiError(payload, "We could not save your details."));
      }
      setProfile(payload);
      setStep(
        payload.is_minor && payload.consent_status === "pending_parental_consent"
          ? "parent"
          : "ready",
      );
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "The local tutor service is not reachable.",
      );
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
      const response = await fetchWithTimeout(
        `${apiBaseUrl}/api/compliance/parental-consent/demo`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            guardian_name: guardianName,
            guardian_contact: guardianContact,
          }),
        },
      );
      const payload = (await response.json()) as {
        consent_status?: "demo_verified";
        detail?: string;
      };
      if (!response.ok) {
        throw new Error(apiError(payload, "Verified consent is required."));
      }
      setProfile({
        ...profile,
        consent_status: payload.consent_status ?? profile.consent_status,
      });
      setStep("ready");
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Unable to complete the consent step.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (step === "ready" && profile) {
    return <ConversationScreen learnerProfile={profile} />;
  }

  const stepLabel = step === "parent" ? "02" : "01";
  return (
    <main className="min-h-screen overflow-hidden px-5 py-5 text-[var(--ink)] sm:px-8 lg:px-12">
      <div className="mx-auto flex min-h-[calc(100vh-2.5rem)] max-w-7xl flex-col rounded-[2rem] bg-white/55 p-4 shadow-[0_24px_80px_rgba(57,48,120,0.12)] backdrop-blur sm:p-7 lg:p-10">
        <nav className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 font-black tracking-[-0.06em] text-xl">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-[var(--purple)] text-white shadow-lg shadow-indigo-200">S</span>
            sahay<span className="text-[var(--coral)]">.</span>
          </Link>
          <Link href="/parent-info" className="rounded-full px-4 py-2 text-sm font-semibold text-[var(--muted)] transition hover:bg-white hover:text-[var(--ink)]">
            For parents ↗
          </Link>
        </nav>

        <div className="grid flex-1 items-center gap-10 py-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20 lg:py-12">
          <section className="relative px-2 lg:px-6" style={{ animation: "float-in 500ms var(--ease-out) both" }}>
            <div className="absolute -left-8 -top-12 h-24 w-24 rounded-full bg-[var(--yellow)] opacity-70 blur-xl" />
            <p className="relative mb-6 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-[var(--purple)] shadow-sm">
              <span className="h-2 w-2 rounded-full bg-[var(--coral)]" /> Your calm corner to grow
            </p>
            <h1 className="relative max-w-xl text-5xl font-black leading-[0.98] tracking-[-0.07em] sm:text-6xl lg:text-[5.2rem]">
              Find your <span className="text-[var(--purple)]">voice.</span><br />
              Keep your <span className="text-[var(--coral)]">spark.</span>
            </h1>
            <p className="mt-7 max-w-md text-lg leading-8 text-[var(--muted)]">
              Sahay is a gentle AI language buddy that makes practice feel more like a good conversation than homework.
            </p>
            <div className="mt-10 flex flex-wrap gap-3 text-sm font-semibold text-[var(--ink)]">
              <span className="rounded-full bg-[var(--mint)]/70 px-4 py-2">Speak freely</span>
              <span className="rounded-full bg-[var(--yellow)]/80 px-4 py-2">Learn your way</span>
              <span className="rounded-full bg-[var(--coral)]/15 px-4 py-2">No judgement</span>
            </div>
          </section>

          <section className="relative" style={{ animation: "float-in 600ms 80ms var(--ease-out) both" }}>
            <div className="absolute -right-4 -top-8 hidden h-20 w-20 rotate-12 rounded-[1.5rem] bg-[var(--coral)] lg:block" />
            <div className="relative rounded-[2rem] bg-white p-6 shadow-[0_20px_55px_rgba(57,48,120,0.14)] sm:p-9">
              <div className="mb-8 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--muted)]">Let’s make it yours</p>
                  <p className="mt-2 text-2xl font-black tracking-tight">A tiny first step</p>
                </div>
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[var(--purple)] text-lg font-black text-white">{stepLabel}</div>
              </div>
              <div className="mb-8 flex gap-2" aria-label="Onboarding progress">
                <span className="h-2 flex-1 rounded-full bg-[var(--purple)]" />
                <span className={`h-2 flex-1 rounded-full ${step === "parent" ? "bg-[var(--coral)]" : "bg-slate-100"}`} />
                <span className="h-2 flex-1 rounded-full bg-slate-100" />
              </div>
              {error ? (
                <div className="mb-5 rounded-2xl border border-[var(--coral)]/25 bg-[var(--coral)]/10 p-4 text-sm leading-6 text-[#a94837]" role="alert">
                  <strong className="block">Almost there.</strong>{error}
                  <span className="mt-1 block text-xs opacity-80">Check that the Sahay API is running and your local API URL matches the server port.</span>
                </div>
              ) : null}
              {step === "age" ? (
                <form onSubmit={(event) => void submitDateOfBirth(event)} className="space-y-5">
                  <div>
                    <h2 className="text-2xl font-black tracking-tight">Tell us a little about you</h2>
                    <p className="mt-2 text-sm leading-6 text-[var(--muted)]">This helps us choose the right privacy and consent experience.</p>
                  </div>
                  <label className="block space-y-2 text-sm font-bold">
                    Your name <span className="font-normal text-[var(--muted)]">(optional)</span>
                    <input value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={120} placeholder="What should we call you?" className="mt-1 w-full rounded-2xl border-2 border-slate-100 bg-[#fbfbff] px-4 py-3.5 font-normal outline-none transition placeholder:text-slate-400 focus:border-[var(--purple)]" />
                  </label>
                  <label className="block space-y-2 text-sm font-bold">
                    Date of birth
                    <input required type="date" value={dateOfBirth} onChange={(event) => setDateOfBirth(event.target.value)} max={new Date().toISOString().slice(0, 10)} className="mt-1 w-full rounded-2xl border-2 border-slate-100 bg-[#fbfbff] px-4 py-3.5 font-normal outline-none transition focus:border-[var(--purple)]" />
                  </label>
                  <button disabled={busy || !dateOfBirth} className="w-full rounded-2xl bg-[var(--purple)] px-5 py-4 font-bold text-white shadow-lg shadow-indigo-200 hover:-translate-y-0.5 hover:bg-[var(--purple-dark)] disabled:cursor-not-allowed disabled:opacity-50">
                    {busy ? "Saving your space…" : "Continue →"}
                  </button>
                  <p className="text-center text-xs leading-5 text-[var(--muted)]">Private by design · Learn more in our <Link href="/parent-info" className="font-bold text-[var(--purple)] underline underline-offset-2">parent guide</Link></p>
                </form>
              ) : (
                <form onSubmit={(event) => void submitParentConsent(event)} className="space-y-5">
                  <div>
                    <h2 className="text-2xl font-black tracking-tight">A grown-up joins this step</h2>
                    <p className="mt-2 text-sm leading-6 text-[var(--muted)]">For learners under 18, a parent or guardian needs to review the experience first.</p>
                  </div>
                  <div className="rounded-2xl bg-[var(--mint)]/35 p-4 text-sm leading-6 text-[#27594e]">Demo mode is intentionally labelled. Real launch requires verified guardian consent.</div>
                  <label className="block space-y-2 text-sm font-bold">Parent or guardian name<input required maxLength={120} value={guardianName} onChange={(event) => setGuardianName(event.target.value)} className="mt-1 w-full rounded-2xl border-2 border-slate-100 bg-[#fbfbff] px-4 py-3.5 font-normal outline-none focus:border-[var(--purple)]" /></label>
                  <label className="block space-y-2 text-sm font-bold">Mobile number
                    <input required type="tel" inputMode="numeric" minLength={10} maxLength={32}
                      value={guardianContact}
                      onChange={(event) => setGuardianContact(event.target.value)}
                      placeholder="10-digit mobile number"
                      aria-describedby="mobile-help"
                      className="mt-1 w-full rounded-2xl border-2 border-slate-100 bg-[#fbfbff] px-4 py-3.5 font-normal outline-none focus:border-[var(--purple)]"
                    />
                    <span id="mobile-help" className={`block text-xs font-normal ${guardianContact && guardianContact.replace(/\D/g, "").length < 10 ? "text-[#b65343]" : "text-[var(--muted)]"}`}>
                      {guardianContact && guardianContact.replace(/\D/g, "").length < 10 ? "Invalid number — enter at least 10 digits." : "Use a reachable number with at least 10 digits."}
                    </span>
                  </label>
                  <button disabled={busy || guardianContact.replace(/\D/g, "").length < 10} className="w-full rounded-2xl bg-[var(--purple)] px-5 py-4 font-bold text-white shadow-lg shadow-indigo-200 hover:-translate-y-0.5 disabled:opacity-50">{busy ? "Recording…" : "Continue with consent →"}</button>
                </form>
              )}
            </div>
          </section>
        </div>
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-5 text-xs font-semibold text-[var(--muted)]">
          <span>Built for curious minds · Sahay.ai</span>
          <span>Thoughtful practice, one conversation at a time.</span>
        </footer>
      </div>
    </main>
  );
}
