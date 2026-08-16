"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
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

function metric(value: number | null, digits = 2): string {
  return value === null ? "—" : value.toFixed(digits);
}

export default function DashboardScreen() {
  const [items, setItems] = useState<PracticeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadItems = useCallback(async () => {
    try {
      const response = await fetchWithTimeout(`${apiBaseUrl}/api/practice/items`, { cache: "no-store" });
      if (!response.ok) throw new Error("Practice database is unavailable.");
      const payload = (await response.json()) as { items: PracticeItem[] };
      setItems(payload.items);
      setUpdatedAt(new Date());
      setError(null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load FSRS items.");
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

  return (
    <main className="min-h-screen bg-transparent px-5 py-5 text-[var(--ink)] sm:px-8 lg:px-12">
      <div className="mx-auto max-w-6xl space-y-8 rounded-[2rem] bg-white/65 p-5 shadow-[0_24px_80px_rgba(57,48,120,0.12)] sm:p-9">
        <header className="flex flex-wrap items-end justify-between gap-5">
        <div><Link href="/" className="text-sm font-semibold uppercase tracking-[0.28em] text-[var(--purple)]">Sahay.ai</Link><h1 className="mt-4 text-4xl font-semibold tracking-tight">FSRS review dashboard</h1><p className="mt-3 max-w-2xl text-[var(--muted)]">Internal demo view: raw scheduler variables update after each practice submission.</p></div>
          <div className="flex gap-3"><Link href="/practice" className="rounded-xl bg-[var(--purple)] px-4 py-2 text-sm font-semibold text-white">Open practice set</Link><button type="button" onClick={() => void loadItems()} className="rounded-xl border border-[var(--line)] px-4 py-2 text-sm text-[var(--muted)] hover:bg-white">Refresh</button></div>
        </header>
        {updatedAt ? <p className="text-xs text-[#9898ae]">Last updated {updatedAt.toLocaleTimeString()} · polling every 5 seconds</p> : null}
        {error ? <div className="rounded-2xl border border-rose-300/20 bg-rose-300/5 p-4 text-sm text-rose-200" role="alert">{error}</div> : null}
        {loading ? <p className="text-[var(--muted)]">Loading FSRS items…</p> : items.length === 0 ? <section className="rounded-2xl border border-[var(--line)] bg-white/80 p-8 text-[var(--muted)]">No practice items yet. Start a conversation with a detected correction, then return here to inspect its schedule.</section> : (
          <section className="overflow-hidden rounded-2xl border border-[var(--line)] bg-white/80">
            <div className="overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="border-b border-[var(--line)] bg-white/70 text-xs uppercase tracking-wide text-[#9898ae]"><tr><th className="px-5 py-4">Item</th><th className="px-5 py-4">Error</th><th className="px-5 py-4">State</th><th className="px-5 py-4">Difficulty</th><th className="px-5 py-4">Stability</th><th className="px-5 py-4">Retrievability</th><th className="px-5 py-4">Due</th><th className="px-5 py-4">Reviews</th></tr></thead><tbody className="divide-y divide-[var(--line)]">{items.map((item) => <tr key={item.id} className="hover:bg-[var(--purple)]/5"><td className="max-w-xs px-5 py-5"><p className="font-medium text-[var(--ink)]">#{item.id} · {item.originalText}</p><p className="mt-1 text-xs text-[var(--purple-dark)]">Correct: {item.correctAnswer}</p></td><td className="px-5 py-5 text-[var(--muted)]">{item.errorType}</td><td className="px-5 py-5"><span className="rounded-full border border-[var(--line)] px-2.5 py-1 text-xs text-[var(--muted)]">{item.state}</span></td><td className="px-5 py-5 font-mono text-lg text-[var(--purple-dark)]">{metric(item.difficulty)}</td><td className="px-5 py-5 font-mono text-lg text-emerald-600">{metric(item.stability)}</td><td className="px-5 py-5 font-mono text-lg text-sky-600">{(item.retrievability * 100).toFixed(1)}%</td><td className="px-5 py-5 text-[var(--muted)]">{new Date(item.dueDate).toLocaleString()}</td><td className="px-5 py-5 font-mono text-[var(--muted)]">{item.reviewCount}</td></tr>)}</tbody></table></div>
          </section>
        )}
      </div>
    </main>
  );
}
