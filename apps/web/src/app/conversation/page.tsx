"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { fetchWithTimeout } from "../../lib/fetch-with-timeout";

const ConversationScreen = dynamic(() => import("../conversation-screen"), {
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

export default function ConversationPage() {
  const [profile, setProfile] = useState<ComplianceProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetchWithTimeout(`${apiBaseUrl}/api/compliance/profile`, { cache: "no-store" });
        if (res.ok) {
          const data = (await res.json()) as ComplianceProfile;
          setProfile(data);
        } else {
          // If no active session, provision demo onboarding so we have a valid session token & cookie
          const onbRes = await fetchWithTimeout(`${apiBaseUrl}/api/compliance/onboarding`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              display_name: "Learner",
              date_of_birth: "2000-01-01",
              target_language: "English",
            }),
          });
          if (onbRes.ok) {
            const data = (await onbRes.json()) as ComplianceProfile;
            setProfile(data);
          } else {
            setProfile({
              learner_id: "demo-learner",
              display_name: "Learner",
              date_of_birth: "2000-01-01",
              age: 25,
              is_minor: false,
              target_language: "English",
              consent_status: "not_required",
            });
          }
        }
      } catch {
        setProfile({
          learner_id: "demo-learner",
          display_name: "Learner",
          date_of_birth: "2000-01-01",
          age: 25,
          is_minor: false,
          target_language: "English",
          consent_status: "not_required",
        });
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  if (loading || !profile) {
    return (
      <main className="min-h-screen bg-[#f8f7f3] p-8 text-[var(--ink)]">
        <div className="sahay-surface mx-auto max-w-4xl rounded-[2rem] p-8 text-center">
          <p className="text-[var(--muted)]">Loading your voice conversation space…</p>
        </div>
      </main>
    );
  }

  return <ConversationScreen learnerProfile={profile} />;
}
