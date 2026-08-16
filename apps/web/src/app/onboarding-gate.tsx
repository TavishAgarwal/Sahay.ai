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
};

const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";
const profileKey = "sahay-learner-profile";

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
    const stored = window.localStorage.getItem(profileKey);
    if (!stored) return;
    try {
      const saved = JSON.parse(stored) as ComplianceProfile;
      if (!saved.is_minor || saved.consent_status === "demo_verified" || saved.consent_status === "not_required") {
        setProfile(saved);
        setStep("ready");
      }
    } catch {
      window.localStorage.removeItem(profileKey);
    }
  }, []);

  async function submitDateOfBirth(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetchWithTimeout(`${apiBaseUrl}/api/compliance/onboarding`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ learner_id: "demo-learner", display_name: displayName, date_of_birth: dateOfBirth, target_language: "English" }),
      });
      const payload = (await response.json()) as ComplianceProfile & { detail?: string };
      if (!response.ok) throw new Error(payload.detail ?? "We could not save the date of birth.");
      setProfile(payload);
      if (payload.is_minor) setStep("parent");
      else {
        window.localStorage.setItem(profileKey, JSON.stringify(payload));
        setStep("ready");
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to complete onboarding.");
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
        body: JSON.stringify({ learner_id: profile.learner_id, guardian_name: guardianName, guardian_contact: guardianContact }),
      });
      const payload = (await response.json()) as { consent_status: "demo_verified"; demo_notice?: string; detail?: string };
      if (!response.ok) throw new Error(payload.detail ?? "We could not record the demo consent step.");
      const updated = { ...profile, consent_status: payload.consent_status };
      window.localStorage.setItem(profileKey, JSON.stringify(updated));
      setProfile(updated);
      setStep("ready");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to complete the demo consent step.");
    } finally {
      setBusy(false);
    }
  }

  if (step === "ready" && profile) return <ConversationScreen />;

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-12 text-slate-100 sm:px-10">
      <div className="mx-auto max-w-2xl space-y-8">
        <header><p className="text-sm font-semibold uppercase tracking-[0.28em] text-amber-300">Sahay.ai</p><h1 className="mt-5 text-4xl font-semibold tracking-tight">A thoughtful start to language practice</h1><p className="mt-4 leading-7 text-slate-400">Before the first session, we ask for a date of birth so the experience can branch appropriately for younger learners.</p></header>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 text-sm leading-6 text-slate-300"><p><strong className="text-slate-100">Designed with DPDP Section 9 in mind.</strong> This hackathon demo is not a statement of full legal compliance and has not received legal review.</p><p className="mt-3">We use the date of birth only to compute an age band for this consent flow. See the <Link href="/parent-info" className="text-amber-200 underline underline-offset-4">parent and guardian data explanation</Link> for a plain-language summary.</p></div>
        {error ? <div className="rounded-2xl border border-rose-300/20 bg-rose-300/5 p-4 text-sm text-rose-200" role="alert">{error}</div> : null}
        {step === "age" ? <form onSubmit={(event) => void submitDateOfBirth(event)} className="space-y-5 rounded-3xl border border-slate-800 bg-slate-900/70 p-6 sm:p-8"><h2 className="text-xl font-semibold">Age check</h2><label className="block space-y-2"><span className="text-sm text-slate-300">Your name <span className="text-slate-500">(optional)</span></span><input value={displayName} onChange={(event) => setDisplayName(event.target.value)} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:ring-2 focus:ring-amber-300/50" /></label><label className="block space-y-2"><span className="text-sm text-slate-300">Date of birth</span><input required type="date" value={dateOfBirth} onChange={(event) => setDateOfBirth(event.target.value)} max={new Date().toISOString().slice(0, 10)} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:ring-2 focus:ring-amber-300/50" /></label><button disabled={busy || !dateOfBirth} className="w-full rounded-2xl bg-amber-300 px-5 py-3.5 font-semibold text-slate-950 disabled:opacity-40">{busy ? "Saving…" : "Continue"}</button></form> : null}
        {step === "parent" && profile ? <form onSubmit={(event) => void submitParentConsent(event)} className="space-y-5 rounded-3xl border border-amber-300/20 bg-amber-300/5 p-6 sm:p-8"><p className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-200">Parent or guardian step</p><h2 className="text-2xl font-semibold">Verifiable Parental Consent</h2><p className="leading-7 text-slate-300">Because this profile is under 18, a parent or guardian needs to review the learning-data scope before the demo session can continue.</p><div className="rounded-2xl border border-amber-300/20 bg-slate-950/50 p-4 text-sm leading-6 text-amber-100"><strong>Demo stub — not real verification.</strong> In production this step verifies a parent/guardian via DigiLocker or OTP; for this demo we simulate that verification.</div><label className="block space-y-2"><span className="text-sm text-slate-300">Parent or guardian name</span><input required value={guardianName} onChange={(event) => setGuardianName(event.target.value)} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:ring-2 focus:ring-amber-300/50" /></label><label className="block space-y-2"><span className="text-sm text-slate-300">Contact for the demo record</span><input required value={guardianContact} onChange={(event) => setGuardianContact(event.target.value)} placeholder="email or phone" className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:ring-2 focus:ring-amber-300/50" /></label><button disabled={busy} className="w-full rounded-2xl bg-amber-300 px-5 py-3.5 font-semibold text-slate-950 disabled:opacity-40">{busy ? "Recording demo consent…" : "Simulate parent/guardian verification"}</button></form> : null}
      </div>
    </main>
  );
}
