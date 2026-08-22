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
      if (response.status === 401) {
        setItems([]);
        setCurrentIndex(0);
        setLastResult(null);
        setMessage("Start a conversation to create practice items.");
        return;
      }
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

  if (loading) return (
    <main className="min-h-screen bg-[#f8f7f3] p-8 text-[var(--ink)]">
      <div className="sahay-surface mx-auto max-w-4xl rounded-[2rem] p-10 text-center">
        <p className="text-[var(--muted)]">Loading today’s practice moments…</p>
      </div>
    </main>
  );

  return (
    <main className="min-h-screen bg-[#f8f7f3] px-4 py-4 text-[var(--ink)] sm:px-8 lg:px-12">
      <div className="sahay-surface mx-auto max-w-4xl space-y-8 rounded-[2.25rem] p-6 shadow-[0_12px_40px_rgba(23,23,53,0.08)] sm:p-10">
        <header className="flex flex-col justify-between gap-4 border-b border-[var(--line)] pb-6 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <Link
                href="/"
                aria-label="Go to Sahay.ai home"
                title="Go to Sahay.ai home"
                className="sahay-label text-[var(--purple)] transition-colors hover:text-[var(--purple-dark)] focus-visible:underline"
              >
                Sahay.ai
              </Link>
              <span className="text-xs text-[var(--muted)]">·</span>
              <p className="sahay-label text-[var(--ink)]">Memory Space</p>
            </div>
            <h1 className="mt-3 text-3xl font-black tracking-[-0.05em] sm:text-4xl">
              A few things worth revisiting today<span className="text-[var(--coral)]">.</span>
            </h1>
            <p className="mt-1 text-sm leading-relaxed text-[var(--muted)] sm:text-base">
              One useful correction at a time, with plenty of room to try again.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="rounded-full border border-[var(--line)] bg-white px-4 py-2 text-xs font-bold text-[var(--ink)] shadow-sm transition hover:bg-slate-50"
            >
              Dashboard
            </Link>
            <Link
              href="/conversation"
              className="rounded-full bg-[var(--ink)] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#6657e8]"
            >
              Live Voice
            </Link>
          </div>
        </header>

        {message ? (
          <div className="rounded-2xl border border-[var(--purple)]/20 bg-[var(--lavender)]/20 p-4 text-sm font-medium text-[var(--purple-dark)]" role="status">
            {message}
          </div>
        ) : null}

        {currentItem && !lastResult ? (
          <section className="sahay-lift rounded-[2rem] border border-[var(--line)] bg-white p-6 shadow-[0_8px_30px_rgba(23,23,53,0.06)] sm:p-10">
            <div className="flex items-center justify-between gap-4 text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
              <span className="rounded-full bg-slate-100 px-3 py-1 text-[10px] text-[var(--ink)]">
                {currentItem.errorType} · {currentItem.state}
              </span>
              <span>{currentIndex + 1} of {items.length}</span>
            </div>

            <h2 className="mt-6 text-2xl font-black leading-tight text-[var(--ink)] sm:text-3xl">
              Worth another try ✦
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Your meaning was clear. Let’s practice making the phrasing feel natural.
            </p>

            <div className="mt-6 rounded-2xl border border-[var(--line)] bg-[#fffdf5] p-6 text-lg font-bold leading-relaxed text-[var(--ink)] sm:text-xl">
              “{currentItem.originalText}”
            </div>

            <div className="mt-6 flex gap-2 rounded-2xl bg-slate-100 p-1.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => setInputMode("text")}
                className={`flex-1 rounded-xl py-2.5 transition ${
                  inputMode === "text" ? "bg-white text-[var(--ink)] shadow-sm" : "text-[var(--muted)] hover:text-[var(--ink)]"
                }`}
              >
                Type answer
              </button>
              <button
                type="button"
                onClick={() => {
                  setInputMode("voice");
                  startVoiceAnswer();
                }}
                className={`flex-1 rounded-xl py-2.5 transition ${
                  inputMode === "voice" ? "bg-[var(--purple)] text-white shadow-sm" : "text-[var(--muted)] hover:text-[var(--ink)]"
                }`}
              >
                {listening ? "Listening to your voice…" : "Answer by voice 🎙"}
              </button>
            </div>

            <textarea
              value={answer}
              onChange={(event) => {
                setAnswer(event.target.value);
                setInputMode("text");
              }}
              placeholder="Your natural sentence answer…"
              rows={3}
              className="mt-4 w-full resize-none rounded-2xl border border-[var(--line)] bg-slate-50 p-4 text-base font-normal text-[var(--ink)] outline-none transition placeholder:text-slate-400 focus:border-[var(--purple)] focus:bg-white"
            />

            <button
              type="button"
              disabled={!answer.trim() || submitting}
              onClick={() => void submitAnswer()}
              className="mt-6 w-full rounded-2xl bg-[#6657e8] py-4 text-sm font-black text-white shadow-lg shadow-indigo-200 transition hover:-translate-y-0.5 hover:bg-[#5546d6] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {submitting ? "Saving review to FSRS…" : "Submit answer →"}
            </button>
          </section>
        ) : lastResult ? (
          <section className="sahay-surface rounded-[2rem] p-6 sm:p-10">
            <p className="sahay-label text-[#8de1c1]">Review Recorded ✦</p>
            <h2 className="mt-2 text-2xl font-black sm:text-3xl">Memory schedule updated</h2>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-[var(--line)] bg-white p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Difficulty</p>
                <p className="mt-2 text-2xl font-black text-[var(--ink)]">{lastResult.difficulty?.toFixed(2) ?? "—"}</p>
              </div>
              <div className="rounded-2xl border border-[var(--line)] bg-white p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Stability</p>
                <p className="mt-2 text-2xl font-black text-[var(--ink)]">{lastResult.stability?.toFixed(2) ?? "—"}</p>
              </div>
              <div className="rounded-2xl border border-[var(--line)] bg-white p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Next Due</p>
                <p className="mt-2 text-sm font-bold text-[var(--ink)]">{new Date(lastResult.dueDate).toLocaleDateString()}</p>
              </div>
            </div>

            <p className="mt-6 text-sm leading-relaxed text-[var(--muted)]">{lastResult.explanation}</p>

            <button
              type="button"
              onClick={nextItem}
              className="mt-8 w-full rounded-2xl bg-[var(--ink)] py-4 text-sm font-black text-white shadow-md transition hover:-translate-y-0.5 hover:bg-[var(--purple)]"
            >
              {currentIndex + 1 < items.length ? "Next item →" : "Finish practice session"}
            </button>
          </section>
        ) : (
          <section className="rounded-[2rem] border border-[var(--line)] bg-white/90 p-10 text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-[#cbe8df] text-2xl text-[#27594e]">
              ✓
            </div>
            <h2 className="mt-6 text-2xl font-black text-[var(--ink)]">Practice set complete</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-[var(--muted)]">
              You reviewed {items.length} item(s). Check the dashboard to inspect your updated scheduling and progress stats.
            </p>
            <div className="mt-8 flex justify-center gap-4">
              <button
                type="button"
                onClick={() => void loadDueItems()}
                className="rounded-xl border border-[var(--line)] bg-white px-5 py-3 text-xs font-bold text-[var(--ink)] shadow-sm transition hover:bg-slate-50"
              >
                Refresh due items
              </button>
              <Link
                href="/dashboard"
                className="rounded-xl bg-[var(--ink)] px-5 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-[var(--purple)]"
              >
                Open Dashboard →
              </Link>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
