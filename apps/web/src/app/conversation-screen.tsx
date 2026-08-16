"use client";

import Link from "next/link";
import { PipecatClient } from "@pipecat-ai/client-js";
import { SmallWebRTCTransport } from "@pipecat-ai/small-webrtc-transport";
import { useEffect, useRef, useState } from "react";
import { fetchWithTimeout } from "../lib/fetch-with-timeout";

const voiceServerUrl =
  process.env.NEXT_PUBLIC_VOICE_SERVER_URL ?? "http://localhost:8000/api/offer";
const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

type Mode = "standard" | "adhd-friendly" | "dyslexia-friendly";
type SessionLength = "micro" | "standard";
type TextDensity = "comfortable" | "compact";
type TranscriptLine = { role: "learner" | "tutor"; text: string };
type TranscriptPayload = { text?: string; final?: boolean };
type Correction = {
  error_type: "grammar" | "vocab" | "pronunciation";
  original: string;
  corrected: string;
  explanation: string;
};
type ProficiencyProfile = {
  overall_level: "beginner" | "intermediate" | "advanced";
  vocab_level: string;
  grammar_level: string;
  listening_level: string;
  vocab_score: number;
  grammar_score: number;
  listening_score: number;
};
type ComplianceProfile = {
  learner_id: string;
  is_minor: boolean;
  consent_status: "not_required" | "pending_parental_consent" | "demo_verified";
  session_token?: string;
};
type ServerEvent = {
  type?: string;
  event_type?: string;
  reason?: string;
  mode?: Mode;
  correction?: Correction;
  profile?: ProficiencyProfile;
  message?: string;
  code?: string;
  latency_ms?: number;
};

function transcriptText(payload: TranscriptPayload | string): string {
  return typeof payload === "string" ? payload : payload.text ?? "";
}

export default function ConversationScreen({ learnerProfile }: { learnerProfile: ComplianceProfile }) {
  const clientRef = useRef<PipecatClient | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playbackRateRef = useRef(1);
  const modeRef = useRef<Mode>("standard");
  const learnerProfileRef = useRef<ComplianceProfile | null>(null);
  const transcriptionSeenRef = useRef(false);
  const emptyTurnTimerRef = useRef<number | null>(null);
  const [connected, setConnected] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [status, setStatus] = useState("Ready when you are.");
  const [error, setError] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<TranscriptLine[]>([]);
  const [correction, setCorrection] = useState<Correction | null>(null);
  const [correctionExpanded, setCorrectionExpanded] = useState(false);
  const [profile, setProfile] = useState<ProficiencyProfile>({
    overall_level: "intermediate",
    vocab_level: "intermediate",
    grammar_level: "intermediate",
    listening_level: "intermediate",
    vocab_score: 50,
    grammar_score: 50,
    listening_score: 50,
  });
  const [mode, setMode] = useState<Mode>("standard");
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [textDensity, setTextDensity] = useState<TextDensity>("comfortable");
  const [sessionLength, setSessionLength] = useState<SessionLength>("standard");
  const [spellingPenaltyEnabled, setSpellingPenaltyEnabled] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [adaptationNotice, setAdaptationNotice] = useState<string | null>(null);
  const [breakPrompt, setBreakPrompt] = useState<string | null>(null);
  const [sessionElapsed, setSessionElapsed] = useState(0);
  const [judgeMode, setJudgeMode] = useState(false);
  const [lastLatencyMs, setLastLatencyMs] = useState<number | null>(null);

  useEffect(() => {
    learnerProfileRef.current = learnerProfile;
  }, [learnerProfile]);

  // TRACKING: gated by is_minor
  function emitTrackingEvent(eventName: string, payload: Record<string, unknown>) {
    const learner = learnerProfileRef.current;
    if (!learner || learner.is_minor) return;
    void fetchWithTimeout(`${apiBaseUrl}/api/compliance/tracking`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event_name: eventName, payload }),
    }).catch(() => undefined);
  }

  useEffect(() => {
    const onJudgeShortcut = (event: KeyboardEvent) => {
      if (event.altKey && event.key.toLowerCase() === "j") {
        setJudgeMode((current) => !current);
      }
    };
    window.addEventListener("keydown", onJudgeShortcut);
    return () => window.removeEventListener("keydown", onJudgeShortcut);
  }, []);

  useEffect(() => {
    return () => {
      if (emptyTurnTimerRef.current !== null) {
        window.clearTimeout(emptyTurnTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    playbackRateRef.current = playbackSpeed;
    if (audioRef.current) audioRef.current.playbackRate = playbackSpeed;
  }, [playbackSpeed]);

  useEffect(() => {
    modeRef.current = mode;
    if (mode === "adhd-friendly") setShowTranscript(false);
    if (mode === "dyslexia-friendly") {
      setShowTranscript(true);
      setSpellingPenaltyEnabled(false);
    }
  }, [mode]);

  useEffect(() => {
    if (!correction) return;
    setCorrectionExpanded(mode === "adhd-friendly");
    if (mode !== "adhd-friendly") return;
    const timer = window.setTimeout(() => setCorrectionExpanded(false), 4500);
    return () => window.clearTimeout(timer);
  }, [correction, mode]);

  useEffect(() => {
    if (!connected) {
      setSessionElapsed(0);
      return;
    }
    const started = Date.now();
    const timer = window.setInterval(
      () => setSessionElapsed(Math.floor((Date.now() - started) / 1000)),
      1000,
    );
    return () => window.clearInterval(timer);
  }, [connected]);

  useEffect(() => {
    const client = new PipecatClient({
      transport: new SmallWebRTCTransport({
        iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
      }),
      enableCam: false,
      enableMic: true,
      callbacks: {
        onConnected: () => {
          setConnected(true);
          setError(null);
          setStatus("Connected. Start speaking.");
          emitTrackingEvent("voice_session_connected", { mode: modeRef.current });
        },
        onDisconnected: () => {
          setConnected(false);
          setListening(false);
          setSpeaking(false);
          setStatus("Connection ended. Tap to reconnect when ready.");
        },
        onBotReady: () => setStatus("Listening for your voice."),
        onServerMessage: (message) => {
          const envelope = message as { type?: string; data?: unknown };
          const payload = (envelope.type?.startsWith("sahay.")
            ? envelope
            : envelope.data) as ServerEvent;
          if (payload?.type === "sahay.error") {
            setError(payload.message ?? "The voice service needs attention. Please try again.");
            setStatus("We can try reconnecting when you are ready.");
            return;
          }
          if (payload?.type === "sahay.warning") {
            setAdaptationNotice(payload.message ?? "A supporting service is temporarily unavailable; the conversation can continue.");
          }
          if (payload?.type === "sahay.latency" && typeof payload.latency_ms === "number") {
            setLastLatencyMs(payload.latency_ms);
          }
          if (payload?.type === "sahay.correction" && payload.correction) {
            setCorrection(payload.correction);
            if (modeRef.current === "dyslexia-friendly" && "speechSynthesis" in window) {
              const spoken = new SpeechSynthesisUtterance(
                `Try: ${payload.correction.corrected}. ${payload.correction.explanation}`,
              );
              spoken.rate = playbackRateRef.current;
              window.speechSynthesis.cancel();
              window.speechSynthesis.speak(spoken);
            }
          }
          if (payload?.type === "sahay.proficiency" && payload.profile) {
            setProfile(payload.profile);
          }
          if (payload?.type === "sahay.adaptation") {
            if (payload.event_type === "pace_adjusted") {
              setPlaybackSpeed((current) => Math.min(current, 0.9));
            }
            const notice = payload.event_type === "pace_adjusted"
              ? "Pace adjusted to match your current session."
              : payload.event_type === "pace_restored"
                ? "Returning to your usual conversation pace."
                : "Your learning preference is active for this session.";
            setAdaptationNotice(notice);
          }
          if (payload?.type === "sahay.segment_break") {
            setBreakPrompt(payload.message ?? "Would you like to take a short break?");
          }
        },
        onUserStartedSpeaking: () => {
          if (emptyTurnTimerRef.current !== null) {
            window.clearTimeout(emptyTurnTimerRef.current);
          }
          transcriptionSeenRef.current = false;
          setCorrection(null);
          setListening(true);
          setSpeaking(false);
          setStatus("Listening…");
        },
        onUserStoppedSpeaking: () => {
          setListening(false);
          setStatus("Thinking…");
          emptyTurnTimerRef.current = window.setTimeout(() => {
            if (!transcriptionSeenRef.current) {
              setStatus("I didn’t catch that. Please try speaking a little closer to the microphone.");
            }
          }, 2500);
        },
        onBotStartedSpeaking: () => {
          setSpeaking(true);
          setStatus("Your tutor is speaking.");
        },
        onBotStoppedSpeaking: () => {
          setSpeaking(false);
          setStatus("Listening for your voice.");
        },
        onUserTranscript: (payload: TranscriptPayload | string) => {
          const text = transcriptText(payload);
          if (!text.trim()) return;
          transcriptionSeenRef.current = true;
          if (emptyTurnTimerRef.current !== null) {
            window.clearTimeout(emptyTurnTimerRef.current);
          }
          setTranscript((current) => [...current, { role: "learner", text }]);
        },
        onBotTranscript: (payload: TranscriptPayload | string) => {
          const text = transcriptText(payload);
          if (!text.trim()) return;
          setTranscript((current) => [...current, { role: "tutor", text }]);
        },
        onTrackStarted: (track, participant) => {
          if (participant?.local || track.kind !== "audio") return;
          const audio = audioRef.current ?? new Audio();
          audio.autoplay = true;
          audio.playbackRate = playbackRateRef.current;
          audio.srcObject = new MediaStream([track]);
          audioRef.current = audio;
          void audio.play().catch(() => {
            setStatus("Tap the browser audio permission prompt to hear your tutor.");
          });
        },
        onError: (message) => {
          const data = message.data as { message?: string } | undefined;
          const raw = data?.message?.toLowerCase() ?? "";
          const friendly = raw.includes("permission") || raw.includes("notallowed")
            ? "Microphone access was blocked. Allow microphone access in the browser and try again."
            : raw.includes("timeout") || raw.includes("timed out")
              ? "The voice service took too long to respond. Please try again."
              : "The voice connection needs attention. Please try again.";
          setError(friendly);
          setStatus("We can try reconnecting when you are ready.");
        },
      },
    });
    clientRef.current = client;
    return () => {
      void client.disconnect();
      audioRef.current?.pause();
      audioRef.current = null;
    };
  }, []);

  async function toggleConversation() {
    const client = clientRef.current;
    if (!client) return;
    setError(null);
    if (connected) {
      await client.disconnect();
      return;
    }
    try {
      setStatus("Requesting microphone access…");
      const timeout = new Promise<never>((_, reject) => {
        window.setTimeout(() => reject(new Error("VOICE_CONNECTION_TIMEOUT")), 12000);
      });
      await Promise.race([
        client.connect({
          webrtcRequestParams: {
            endpoint: voiceServerUrl,
            headers: {
              Authorization: `Bearer ${learnerProfileRef.current?.session_token ?? ""}`,
            },
            requestData: {
              language: "English with code-mixed Hinglish",
              level: profile.overall_level,
              mode,
              tts_speed: playbackSpeed,
              session_length: sessionLength,
              spelling_penalty_enabled: spellingPenaltyEnabled,
              session_token: learnerProfileRef.current?.session_token ?? "",
            },
          },
        }),
        timeout,
      ]);
    } catch (connectionError) {
      void client.disconnect();
      const message = connectionError instanceof Error ? connectionError.message : "";
      const friendly = message === "VOICE_CONNECTION_TIMEOUT"
        ? "The voice service took too long to respond. Please check your provider API keys and try again."
        : message.toLowerCase().includes("permission") || message.toLowerCase().includes("notallowed")
          ? "Microphone access was blocked. Allow it in the browser and try again."
          : "We could not start the voice session. Please check the connection and try again.";
      setError(friendly);
      setStatus("Ready to try again.");
    }
  }

  const densityClasses = textDensity === "compact"
    ? "max-h-32 text-xs"
    : "max-h-48 text-sm";
  const segmentDurationSeconds = sessionLength === "micro" ? 120 : 180;
  const segmentProgress = Math.min(100, (sessionElapsed / segmentDurationSeconds) * 100);

  return (
    <main className="min-h-screen bg-transparent px-5 py-5 text-[var(--ink)] sm:px-8 sm:py-8">
      <div className="mx-auto flex min-h-[calc(100vh-2.5rem)] max-w-6xl flex-col gap-6 rounded-[2rem] border border-[var(--line)] bg-white/70 p-5 shadow-[0_24px_80px_rgba(57,48,120,0.12)] sm:gap-8 sm:p-9">
        <header className="flex items-start justify-between gap-6">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-[var(--purple)]">Sahay.ai</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-6xl">Practice out loud.</h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-[var(--muted)]">
              A calm conversation with a patient language tutor, shaped around your learning preferences.
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <span className="rounded-full border border-[var(--line)] bg-white px-3 py-1.5 text-xs font-medium text-[var(--muted)]">
              English · {profile.overall_level}
            </span>
            <div className="flex items-center gap-3">
              <Link href="/practice" className="text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)]">Practice</Link>
              <Link href="/dashboard" className="text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)]">FSRS demo</Link>
              <button type="button" onClick={() => setJudgeMode((current) => !current)} className={`text-xs font-medium ${judgeMode ? "text-[var(--purple-dark)]" : "text-[var(--muted)] hover:text-[var(--muted)]"}`} aria-pressed={judgeMode}>Judge mode</button>
            </div>
            <button
              type="button"
              onClick={() => setShowSettings((current) => !current)}
              className="text-xs font-medium text-[var(--purple-dark)] underline-offset-4 hover:underline"
            >
              {showSettings ? "Hide preferences" : "Learning preferences"}
            </button>
          </div>
        </header>

        {showSettings ? (
          <section className="rounded-2xl border border-[var(--line)] bg-white p-5 text-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-semibold text-[var(--ink)]">Conversation settings</h2>
                <p className="mt-1 text-[var(--muted)]">Choose the style that feels most useful. Changes apply when you start the next session.</p>
              </div>
              <span className="text-xs text-[#9898ae]">Learning preferences</span>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-5">
              <label className="space-y-2">
                <span className="block text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">How you like to learn</span>
                <select value={mode} onChange={(event) => setMode(event.target.value as Mode)} className="w-full rounded-xl border border-[var(--line)] bg-transparent px-3 py-2 text-[var(--ink)]">
                  <option value="standard">Standard</option>
                  <option value="adhd-friendly">Short-step learning</option>
                  <option value="dyslexia-friendly">Audio-supported learning</option>
                </select>
              </label>
              <label className="space-y-2">
                <span className="block text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">TTS playback speed</span>
                <select value={playbackSpeed} onChange={(event) => setPlaybackSpeed(Number(event.target.value))} className="w-full rounded-xl border border-[var(--line)] bg-transparent px-3 py-2 text-[var(--ink)]">
                  <option value="0.8">0.8× slower</option>
                  <option value="0.9">0.9×</option>
                  <option value="1">1.0× natural</option>
                  <option value="1.1">1.1×</option>
                </select>
              </label>
              <label className="space-y-2">
                <span className="block text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Text density</span>
                <select value={textDensity} onChange={(event) => setTextDensity(event.target.value as TextDensity)} className="w-full rounded-xl border border-[var(--line)] bg-transparent px-3 py-2 text-[var(--ink)]">
                  <option value="comfortable">Comfortable</option>
                  <option value="compact">Compact</option>
                </select>
              </label>
              <label className="space-y-2">
                <span className="block text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Session length</span>
                <select value={sessionLength} onChange={(event) => setSessionLength(event.target.value as SessionLength)} className="w-full rounded-xl border border-[var(--line)] bg-transparent px-3 py-2 text-[var(--ink)]">
                  <option value="micro">Micro · 2 minutes</option>
                  <option value="standard">Standard · 3+ minutes</option>
                </select>
              </label>
              <label className="flex items-end gap-3 pb-2 text-[var(--muted)]">
                <input type="checkbox" checked={spellingPenaltyEnabled} onChange={(event) => setSpellingPenaltyEnabled(event.target.checked)} className="h-4 w-4 rounded border-[var(--line)] bg-white accent-[var(--purple)]" />
                <span>
                  <span className="block text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Spelling scoring</span>
                  <span className="block text-xs text-[#9898ae]">{spellingPenaltyEnabled ? "On" : "Off"} · spelling-only errors are {spellingPenaltyEnabled ? "considered" : "ignored"}</span>
                </span>
              </label>
            </div>
          </section>
        ) : null}

        {judgeMode ? (
          <section className="rounded-xl border border-sky-300/20 bg-sky-300/5 px-4 py-3 text-left text-xs text-[var(--ink)]/80" aria-label="Judge mode demo telemetry">
            <div className="flex flex-wrap items-center justify-between gap-3"><strong>Judge mode active</strong><span>Alt+J toggles this view</span></div>
            <div className="mt-2 grid gap-2 sm:grid-cols-3"><span>Last full-turn latency: <strong>{lastLatencyMs === null ? "waiting" : `${lastLatencyMs.toFixed(0)} ms`}</strong></span><span>Hinglish cue: <strong>enabled</strong></span><span>Network cue: <strong>reconnect-safe</strong></span></div>
            <p className="mt-2 text-[var(--ink)]/80/70">Demo cues: pause before speaking, add “uh… actually…” once, then open the FSRS demo. <Link href="/roadmap" className="underline underline-offset-2">Roadmap boundaries</Link></p>
          </section>
        ) : null}
        {adaptationNotice ? (
          <div className="rounded-xl border border-[var(--line)] bg-white px-4 py-3 text-sm text-[var(--ink)]/80" role="status">
            {adaptationNotice}
          </div>
        ) : null}

        {breakPrompt ? (
          <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--line)] bg-white px-4 py-3 text-sm text-[var(--muted)]" role="status">
            <span>{breakPrompt}</span>
            <button type="button" onClick={() => setBreakPrompt(null)} className="shrink-0 rounded-lg border border-[var(--line)] px-3 py-1.5 text-xs text-[var(--ink)] hover:bg-white">Dismiss</button>
          </div>
        ) : null}

        <section className="flex flex-1 flex-col items-center justify-center text-center">
          <div className="relative mb-8 flex h-64 w-64 items-center justify-center">
            <div className={`absolute inset-0 rounded-full border border-[var(--line)] ${listening || speaking ? "animate-pulse bg-white" : ""}`} />
            <div className="absolute inset-6 rounded-full border border-[var(--line)] bg-white" />
            <button type="button" aria-label={connected ? "End conversation" : "Start conversation"} onClick={toggleConversation} className={`relative z-10 flex h-36 w-36 items-center justify-center rounded-full text-sm font-semibold transition duration-200 active:scale-[0.97] ${connected ? "bg-[var(--purple)] text-[var(--ink)] shadow-[0_16px_36px_rgba(101,88,245,0.3)]" : "bg-[var(--yellow)] text-[var(--ink)] shadow-[0_0_70px_rgba(248,250,252,0.12)] hover:bg-white"}`}>
              {connected ? "End" : "Tap to talk"}
            </button>
          </div>
          <div className="flex h-12 items-end justify-center gap-1.5" aria-hidden="true">
            {[18, 30, 45, 24, 38, 56, 28, 42, 20, 34, 48, 26, 39].map((height, index) => (
              <span key={index} className={`w-1 rounded-full bg-[var(--coral)] transition-all duration-300 ${listening || speaking ? "animate-pulse" : "opacity-40"}`} style={{ height: `${height}px`, animationDelay: `${index * 80}ms` }} />
            ))}
          </div>
          <p className="mt-5 text-sm text-[var(--muted)]" aria-live="polite">{status}</p>
          {error ? <p className="mt-3 max-w-md text-sm text-[#b65343]">{error}</p> : null}
          {mode === "adhd-friendly" && connected ? (
            <div className="mt-8 w-full max-w-sm" aria-label="Current practice segment progress">
              <div className="mb-2 flex justify-between text-xs text-[#9898ae]"><span>Current practice segment</span><span>Short break prompt around three minutes</span></div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white"><div className="h-full rounded-full bg-[var(--coral)] transition-all" style={{ width: `${segmentProgress}%` }} /></div>
            </div>
          ) : null}
        </section>

        <footer className="space-y-5">
          <label className="flex items-center justify-center gap-3 text-sm text-[var(--muted)]">
            <input type="checkbox" checked={showTranscript} onChange={(event) => setShowTranscript(event.target.checked)} className="h-4 w-4 rounded border-[var(--line)] bg-white accent-[var(--purple)]" />
            Show text transcript
          </label>
          {showTranscript ? (
            <div className={`space-y-3 overflow-y-auto rounded-2xl border border-[var(--line)] bg-white p-5 text-left ${densityClasses}`}>
              {transcript.length === 0 ? <p className="text-[#9898ae]">Your conversation will appear here.</p> : transcript.map((line, index) => (
                <p key={`${line.role}-${index}`} className="leading-6 text-[var(--muted)]"><span className="mr-2 font-semibold text-[var(--purple)]">{line.role === "learner" ? "You" : "Tutor"}</span>{line.text}</p>
              ))}
            </div>
          ) : null}
          {correction ? (
            <details open={correctionExpanded} onToggle={(event) => setCorrectionExpanded(event.currentTarget.open)} className="rounded-2xl border border-[var(--line)] bg-white p-4 text-left text-sm">
              <summary className="cursor-pointer font-medium text-[var(--purple-dark)]">Gentle correction · {correction.error_type}</summary>
              <div className="mt-3 space-y-2 leading-6 text-[var(--muted)]">
                <p><span className="font-semibold text-[var(--muted)]">You said:</span> {correction.original}</p>
                <p><span className="font-semibold text-[var(--purple-dark)]">Try:</span> {correction.corrected}</p>
                <p className="text-[var(--muted)]">{correction.explanation}</p>
              </div>
            </details>
          ) : null}
          <p className="text-center text-xs leading-5 text-[#9898ae]">Your microphone is used only while the conversation is connected.</p>
        </footer>
      </div>
    </main>
  );
}
