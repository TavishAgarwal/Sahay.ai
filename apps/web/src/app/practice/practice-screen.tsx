"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { fetchWithTimeout } from "../../lib/fetch-with-timeout";

type PracticeItem = {
  id: number;
  learnerId: string;
  errorType: "grammar" | "vocab" | "pronunciation";
  originalText: string;
  correctAnswer: string;
  explanation: string;
  state: "learning" | "review" | "relearning";
  difficulty: number | null;
  stability: number | null;
  lastReview: string | null;
  dueDate: string;
  retrievability: number;
  reviewCount: number;
};
type RecognitionResult = { [index: number]: { transcript: string } };
type RecognitionEvent = { results: ArrayLike<RecognitionResult> };
type Recognition = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type RecognitionConstructor = new () => Recognition;

const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

function normalise(value: string): string {
  return value.toLocaleLowerCase().replace(/[^\p{L}\p{N} ]/gu, "").replace(/\s+/g, " ").trim();
}

export default function PracticeScreen() {
  const [items, setItems] = useState<PracticeItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [inputMode, setInputMode] = useState<"text" | "voice">("text");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [listening, setListening] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<PracticeItem | null>(null);
  const recognitionRef = useRef<Recognition | null>(null);
  const currentItem = items[currentIndex];

  async function loadDueItems() {
    setLoading(true);
    try {
      const response = await fetchWithTimeout(`${apiBaseUrl}/api/practice/due`);
      if (!response.ok) throw new Error("Practice database is unavailable.");
      const payload = (await response.json()) as { items: PracticeItem[] };
      setItems(payload.items);
      setCurrentIndex(0);
      setLastResult(null);
      setMessage(payload.items.length ? null : "No items are due today. Keep your next conversation going to add more.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to load today’s practice set.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDueItems();
    return () => recognitionRef.current?.stop();
  }, []);

  function startVoiceAnswer() {
    const speechWindow = window as unknown as {
      SpeechRecognition?: RecognitionConstructor;
      webkitSpeechRecognition?: RecognitionConstructor;
    };
    const RecognitionAPI = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!RecognitionAPI) {
      setMessage("Voice answers are not available in this browser. You can answer by text instead.");
      return;
    }
    const recognition = new RecognitionAPI();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? "";
      setAnswer(transcript);
      setInputMode("voice");
      setListening(false);
    };
    recognition.onerror = () => {
      setListening(false);
      setMessage("I could not hear that answer. Please try again or use text.");
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    setMessage(null);
    setListening(true);
    recognition.start();
  }

  async function submitAnswer() {
    if (!currentItem || !answer.trim() || submitting) return;
    setSubmitting(true);
    const isCorrect = normalise(answer) === normalise(currentItem.correctAnswer);
    try {
      const response = await fetchWithTimeout(`${apiBaseUrl}/api/practice/items/${currentItem.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer_text: answer, is_correct: isCorrect, rating: isCorrect ? 3 : 1, input_mode: inputMode, session_id: "practice-screen" }),
      });
      if (!response.ok) throw new Error("The review could not be saved.");
      const updated = (await response.json()) as PracticeItem;
      setLastResult(updated);
      setItems((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setAnswer("");
      setMessage(isCorrect ? "Nice work. This item has been scheduled further out." : "That one will return sooner for another try.");
      window.dispatchEvent(new Event("sahay-practice-updated"));
      window.localStorage.setItem("sahay-practice-updated", Date.now().toString());
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save the review.");
    } finally {
      setSubmitting(false);
    }
  }

  function nextItem() {
    setLastResult(null);
    setMessage(null);
    setCurrentIndex((index) => Math.min(index + 1, items.length));
  }

  if (loading) return <main className="min-h-screen bg-transparent p-8 text-[var(--ink)]"><p>Loading today’s practice…</p></main>;

  return (
    <main className="min-h-screen bg-transparent px-5 py-5 text-[var(--ink)] sm:px-8 lg:px-12">
      <div className="mx-auto max-w-4xl space-y-8 rounded-[2rem] bg-white/65 p-5 shadow-[0_24px_80px_rgba(57,48,120,0.12)] sm:p-9">
        <header className="flex items-start justify-between gap-6">
          <div><Link href="/" className="text-sm font-semibold uppercase tracking-[0.28em] text-[var(--purple)]">Sahay.ai</Link><h1 className="mt-4 text-4xl font-semibold tracking-tight">Today’s practice</h1><p className="mt-3 text-[var(--muted)]">Review one useful correction at a time.</p></div>
          <Link href="/dashboard" className="rounded-xl border border-[var(--line)] px-4 py-2 text-sm text-[var(--muted)] hover:bg-white">FSRS demo</Link>
        </header>
        {message ? <div className="rounded-2xl border border-amber-300/20 bg-[var(--purple)]/5 p-4 text-sm text-amber-100" role="status">{message}</div> : null}
        {currentItem && !lastResult ? (
          <section className="rounded-3xl border border-[var(--line)] bg-white/80 p-6 shadow-2xl sm:p-10">
            <div className="flex items-center justify-between gap-4 text-xs uppercase tracking-[0.2em] text-[#9898ae]"><span>{currentItem.errorType} · {currentItem.state}</span><span>{currentIndex + 1} / {items.length}</span></div>
            <h2 className="mt-8 text-2xl font-medium leading-9 text-[var(--ink)]">How would you say this correctly?</h2>
            <p className="mt-5 rounded-2xl border border-[var(--line)] bg-white/70 p-5 text-lg leading-8 text-[var(--muted)]">“{currentItem.originalText}”</p>
            <div className="mt-6 flex gap-2 rounded-xl bg-transparent p-1 text-sm"><button type="button" onClick={() => setInputMode("text")} className={`flex-1 rounded-lg px-3 py-2 ${inputMode === "text" ? "bg-[var(--purple)] text-white" : "text-[#9898ae]"}`}>Type answer</button><button type="button" onClick={() => { setInputMode("voice"); startVoiceAnswer(); }} className={`flex-1 rounded-lg px-3 py-2 ${inputMode === "voice" ? "bg-[var(--purple)] text-white" : "text-[#9898ae]"}`}>{listening ? "Listening…" : "Answer by voice"}</button></div>
            <textarea value={answer} onChange={(event) => { setAnswer(event.target.value); setInputMode("text"); }} placeholder="Your answer" rows={3} className="mt-4 w-full resize-none rounded-2xl border border-[var(--line)] bg-transparent p-4 text-base text-[var(--ink)] outline-none ring-amber-300/50 placeholder:text-slate-600 focus:ring-2" />
            <button type="button" disabled={!answer.trim() || submitting} onClick={() => void submitAnswer()} className="mt-5 w-full rounded-2xl bg-[var(--purple)] px-5 py-3.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40">{submitting ? "Saving review…" : "Submit answer"}</button>
          </section>
        ) : lastResult ? (
          <section className="rounded-3xl border border-[var(--line)] bg-white/80 p-6 sm:p-10">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[var(--purple)]">Review saved</p><h2 className="mt-4 text-2xl font-semibold">FSRS updated this item</h2>
            <div className="mt-6 grid gap-3 sm:grid-cols-3"><div className="rounded-xl bg-transparent p-4"><p className="text-xs text-[#9898ae]">Difficulty</p><p className="mt-2 text-2xl font-semibold">{lastResult.difficulty?.toFixed(2) ?? "—"}</p></div><div className="rounded-xl bg-transparent p-4"><p className="text-xs text-[#9898ae]">Stability</p><p className="mt-2 text-2xl font-semibold">{lastResult.stability?.toFixed(2) ?? "—"}</p></div><div className="rounded-xl bg-transparent p-4"><p className="text-xs text-[#9898ae]">Next due</p><p className="mt-2 text-sm font-semibold">{new Date(lastResult.dueDate).toLocaleString()}</p></div></div>
            <p className="mt-6 text-sm leading-6 text-[var(--muted)]">{lastResult.explanation}</p><button type="button" onClick={nextItem} className="mt-7 w-full rounded-2xl bg-[var(--purple)] px-5 py-3.5 text-sm font-semibold text-white">{currentIndex + 1 < items.length ? "Next item" : "Finish practice"}</button>
          </section>
        ) : (
          <section className="rounded-3xl border border-[var(--line)] bg-white/80 p-8 text-center"><h2 className="text-2xl font-semibold">Practice set complete</h2><p className="mt-3 text-[var(--muted)]">You reviewed {items.length} item(s). Check the FSRS demo to inspect the updated scheduling values.</p><button type="button" onClick={() => void loadDueItems()} className="mt-6 rounded-xl border border-[var(--line)] px-4 py-2 text-sm text-[var(--ink)] hover:bg-[var(--purple)]/5">Refresh due items</button></section>
        )}
      </div>
    </main>
  );
}
