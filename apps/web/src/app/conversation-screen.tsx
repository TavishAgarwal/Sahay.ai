"use client";

import Link from "next/link";
import { PipecatClient } from "@pipecat-ai/client-js";
import { SmallWebRTCTransport } from "@pipecat-ai/small-webrtc-transport";
import { useEffect, useRef, useState } from "react";
import TeacherAvatar from "../components/teacher-avatar";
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
  text?: string;
  full_text?: string;
};

function transcriptText(payload: TranscriptPayload | string): string {
  return typeof payload === "string" ? payload : payload.text ?? "";
}

function label(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export default function ConversationScreen({ learnerProfile }: { learnerProfile: ComplianceProfile }) {
  const clientRef = useRef<PipecatClient | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playbackRateRef = useRef(1);
  const modeRef = useRef<Mode>("standard");
  const learnerProfileRef = useRef<ComplianceProfile | null>(null);
  const transcriptionSeenRef = useRef(false);
  const emptyTurnTimerRef = useRef<number | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const transcriptContainerRef = useRef<HTMLDivElement | null>(null);
  const botTurnBufferRef = useRef("");
  const [connected, setConnected] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [showTranscript, setShowTranscript] = useState(true);
  const [interimUserText, setInterimUserText] = useState("");
  const [interimBotText, setInterimBotText] = useState("");
  const [status, setStatus] = useState("Ready when you are.");
  const [error, setError] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<TranscriptLine[]>([]);
  const [correction, setCorrection] = useState<Correction | null>(null);
  const [language, setLanguage] = useState<"English" | "Hindi">("English");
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
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [visualMode, setVisualMode] = useState<"avatar" | "orb">("avatar");

  function toggleMicMute() {
    setIsMicMuted((prev) => {
      const next = !prev;
      if (clientRef.current) {
        try {
          clientRef.current.enableMic(!next);
        } catch {
          // ignore
        }
        try {
          const audioTrack = clientRef.current.tracks()?.local?.audio;
          if (audioTrack) {
            audioTrack.enabled = !next;
          }
        } catch {
          // ignore
        }
      }
      if (next) {
        setListening(false);
        setInterimUserText("");
        setStatus("Mic muted 🔇. Sahay will speak freely in the background.");
      } else {
        setStatus("Mic unmuted 🎙️. Listening for your voice.");
      }
      return next;
    });
  }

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
    const onKeyShortcut = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (event.altKey && event.key.toLowerCase() === "j") {
        setJudgeMode((current) => !current);
      }
      if (connected && event.key.toLowerCase() === "m" && !event.metaKey && !event.ctrlKey && !event.altKey) {
        toggleMicMute();
      }
    };
    window.addEventListener("keydown", onKeyShortcut);
    return () => window.removeEventListener("keydown", onKeyShortcut);
  }, [connected]);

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
    if (!correction || mode !== "adhd-friendly") return;
    const timer = window.setTimeout(() => setCorrection(null), 5000);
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
    if (transcriptContainerRef.current) {
      transcriptContainerRef.current.scrollTop = transcriptContainerRef.current.scrollHeight;
    }
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [transcript, interimUserText, interimBotText]);

  function createPipecatClient(): PipecatClient {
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
          setIsMicMuted(false);
          setInterimUserText("");
          setInterimBotText("");
          setStatus("Connection ended. Tap to reconnect when ready.");
          clientRef.current = null;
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
          if (payload?.type === "sahay.bot_transcript") {
            const incoming = typeof payload.full_text === "string" ? payload.full_text : (typeof payload.text === "string" ? payload.text : "");
            if (incoming) {
              setInterimBotText(incoming);
              botTurnBufferRef.current = incoming;
            }
          }
          if (payload?.type === "sahay.bot_turn_finished") {
            const finishedText = (typeof payload.text === "string" && payload.text.trim()) ? payload.text.trim() : botTurnBufferRef.current.trim();
            if (finishedText) {
              setTranscript((current) => {
                const last = current[current.length - 1];
                if (last && last.role === "tutor" && last.text === finishedText) {
                  return current;
                }
                return [...current, { role: "tutor", text: finishedText }];
              });
              setInterimBotText("");
              botTurnBufferRef.current = "";
            }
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

          // Real-time interruption handling: if bot was speaking, mute old audio immediately & truncate transcript
          setSpeaking((wasSpeaking) => {
            if (wasSpeaking) {
              if (audioRef.current) {
                audioRef.current.muted = true;
              }
              if ("speechSynthesis" in window) {
                window.speechSynthesis.cancel();
              }
              const interrupted = botTurnBufferRef.current.trim();
              if (interrupted) {
                const cutText = interrupted + "…";
                setTranscript((current) => [...current, { role: "tutor", text: cutText }]);
              }
              botTurnBufferRef.current = "";
              setInterimBotText("");
              setStatus("You interrupted Sahay — listening to you…");
            } else {
              setStatus("Listening to you…");
            }
            return false;
          });

          setInterimUserText("");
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
          setListening(false);
          if (audioRef.current) {
            audioRef.current.muted = false;
            void audioRef.current.play().catch(() => {});
          }
          setStatus("Sahay is speaking…");
        },
        onBotStoppedSpeaking: () => {
          setSpeaking(false);
          const fullSpeech = botTurnBufferRef.current.trim();
          if (fullSpeech) {
            setTranscript((current) => {
              const last = current[current.length - 1];
              if (last && last.role === "tutor" && last.text === fullSpeech) {
                return current;
              }
              return [...current, { role: "tutor", text: fullSpeech }];
            });
          }
          botTurnBufferRef.current = "";
          setInterimBotText("");
          setStatus("Listening for your voice.");
        },
        onUserTranscript: (payload: TranscriptPayload | string) => {
          const text = transcriptText(payload);
          if (!text.trim()) return;
          transcriptionSeenRef.current = true;
          if (emptyTurnTimerRef.current !== null) {
            window.clearTimeout(emptyTurnTimerRef.current);
          }
          const isFinal = typeof payload === "object" ? payload.final ?? true : true;
          if (isFinal) {
            setInterimUserText("");
            setTranscript((current) => {
              const last = current[current.length - 1];
              if (last && last.role === "learner" && last.text === text) return current;
              return [...current, { role: "learner", text }];
            });
          } else {
            setInterimUserText(text);
          }
        },
        onBotTranscript: (payload: TranscriptPayload | string) => {
          const text = transcriptText(payload);
          if (!text.trim()) return;
          const incoming = text.trim();
          if (!botTurnBufferRef.current) {
            botTurnBufferRef.current = incoming;
          } else if (incoming.startsWith(botTurnBufferRef.current)) {
            botTurnBufferRef.current = incoming;
          } else if (!botTurnBufferRef.current.includes(incoming)) {
            botTurnBufferRef.current += " " + incoming;
          }
          setInterimBotText(botTurnBufferRef.current);
        },
        onTrackStarted: (track, participant) => {
          if (participant?.local || track.kind !== "audio") return;
          const audio = audioRef.current ?? (typeof document !== "undefined" ? (document.getElementById("sahay-voice-element") as HTMLAudioElement | null) : null) ?? new Audio();
          audio.autoplay = true;
          audio.muted = false;
          audio.playbackRate = playbackRateRef.current;
          audio.srcObject = new MediaStream([track]);
          audioRef.current = audio;
          void audio.play().catch((err) => {
            console.error("Audio play error:", err);
            setStatus("Click to allow audio playback.");
          });
        },
        onError: (message) => {
          const data = message.data as { message?: string } | undefined;
          const raw = data?.message?.toLowerCase() ?? "";
          const friendly = raw.includes("permission") || raw.includes("notallowed")
            ? "Microphone access was blocked. Allow microphone access in the browser and try again."
            : raw.includes("timeout") || raw.includes("timed out")
              ? "The voice service took too long to respond. Please try again."
              : (data?.message ?? "The voice connection needs attention. Please try again.");
          setError(friendly);
          setStatus("We can try reconnecting when you are ready.");
        },
      },
    });
    return client;
  }

  useEffect(() => {
    return () => {
      if (clientRef.current) {
        void clientRef.current.disconnect();
        clientRef.current = null;
      }
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  async function toggleConversation() {
    setError(null);
    if (connected && clientRef.current) {
      await clientRef.current.disconnect();
      clientRef.current = null;
      return;
    }
    try {
      if (audioRef.current) {
        audioRef.current.muted = false;
        void audioRef.current.play().catch(() => {});
      }
      if (clientRef.current) {
        try {
          await clientRef.current.disconnect();
        } catch {
          // ignore previous disconnect errors
        }
        clientRef.current = null;
      }

      const client = createPipecatClient();
      clientRef.current = client;

      setStatus("Requesting microphone access…");
      const timeout = new Promise<never>((_, reject) => {
        window.setTimeout(() => reject(new Error("VOICE_CONNECTION_TIMEOUT")), 15000);
      });
      await Promise.race([
        client.connect({
          webrtcRequestParams: {
            endpoint: voiceServerUrl,
            headers: new Headers({
              Authorization: `Bearer ${learnerProfileRef.current?.session_token ?? ""}`,
            }),
            requestData: {
              language: language === "Hindi" ? "Hindi" : "English with code-mixed Hinglish",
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
      if (clientRef.current) {
        void clientRef.current.disconnect();
        clientRef.current = null;
      }
      const message = connectionError instanceof Error ? connectionError.message : "";
      const friendly = message === "VOICE_CONNECTION_TIMEOUT"
        ? "The voice service took too long to respond. Please check your provider API keys and try again."
        : message.toLowerCase().includes("permission") || message.toLowerCase().includes("notallowed")
          ? "Microphone access was blocked. Allow it in the browser and try again."
          : message ? `Connection error: ${message}` : "We could not start the voice session. Please check the connection and try again.";
      setError(friendly);
      setStatus("Ready to try again.");
    }
  }

  const densityClasses = textDensity === "compact"
    ? "max-h-64 text-xs"
    : "max-h-[26rem] text-sm";
  const segmentDurationSeconds = sessionLength === "micro" ? 120 : 180;
  const segmentProgress = Math.min(100, (sessionElapsed / segmentDurationSeconds) * 100);

  return (
    <main className="min-h-screen bg-[#f8f7f3] px-4 py-4 text-[var(--ink)] sm:px-8 sm:py-8">
      <div className="sahay-surface mx-auto flex min-h-[calc(100vh-2rem)] max-w-5xl flex-col justify-between rounded-[2.25rem] p-6 shadow-[0_12px_40px_rgba(23,23,53,0.08)] sm:p-10">
        {/* Header */}
        <header className="flex flex-col gap-5 border-b border-[var(--line)] pb-6 sm:flex-row sm:items-start sm:justify-between">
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
              <p className="sahay-label flex items-center gap-1.5 text-[var(--ink)]">
                <span className={`h-2 w-2 rounded-full ${connected ? "bg-[#8de1c1] animate-pulse" : "bg-[var(--coral)]"}`} />
                {connected ? "Session in progress" : "Today’s voice space"}
              </p>
            </div>
            <h1 className="mt-3 text-3xl font-black tracking-[-0.06em] sm:text-5xl">
              Let’s practice together<span className="text-[var(--coral)]">.</span>
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--muted)] sm:text-base">
              A calm, patient conversation tailored to your pace. Speak naturally — {language === "Hindi" ? "Hindi (हिन्दी) is active." : "Hinglish is welcome."}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2.5 text-xs font-bold text-[var(--muted)]">
              {/* Interactive Language Switcher */}
              <div className="inline-flex items-center rounded-full bg-slate-200/90 p-0.5 shadow-inner" role="group" aria-label="Tutor voice language">
                <button
                  type="button"
                  onClick={() => setLanguage("English")}
                  aria-pressed={language === "English"}
                  className={`rounded-full px-3 py-1 text-xs font-black transition ${
                    language === "English"
                      ? "bg-white text-[var(--ink)] shadow-sm"
                      : "text-[var(--muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  🇬🇧 English
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage("Hindi")}
                  aria-pressed={language === "Hindi"}
                  className={`rounded-full px-3 py-1 text-xs font-black transition ${
                    language === "Hindi"
                      ? "bg-[var(--coral)] text-white shadow-sm"
                      : "text-[var(--muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  🇮🇳 हिन्दी (Hindi)
                </button>
              </div>

              {/* Visual Display Mode Toggle */}
              <div className="inline-flex items-center rounded-full bg-slate-200/90 p-0.5 shadow-inner" role="group" aria-label="Visual view mode">
                <button
                  type="button"
                  onClick={() => setVisualMode("avatar")}
                  aria-pressed={visualMode === "avatar"}
                  className={`rounded-full px-3 py-1 text-xs font-black transition ${
                    visualMode === "avatar"
                      ? "bg-white text-[var(--purple-dark)] shadow-sm"
                      : "text-[var(--muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  👩‍🏫 AI Teacher
                </button>
                <button
                  type="button"
                  onClick={() => setVisualMode("orb")}
                  aria-pressed={visualMode === "orb"}
                  className={`rounded-full px-3 py-1 text-xs font-black transition ${
                    visualMode === "orb"
                      ? "bg-white text-[var(--ink)] shadow-sm"
                      : "text-[var(--muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  🔮 Minimal Orb
                </button>
              </div>

              <span className="rounded-full bg-[var(--mint)] px-3 py-1 text-[#27594e]">{profile.overall_level}</span>
              <span className="rounded-full bg-[var(--lavender)]/50 px-3 py-1 text-[var(--purple-dark)]">Speak freely · No judgment</span>
            </div>
          </div>

          <div className="flex flex-col items-start gap-2 sm:items-end">
            <div className="flex items-center gap-2">
              <Link
                href="/dashboard"
                className="rounded-full border border-[var(--line)] bg-white px-3.5 py-1.5 text-xs font-bold text-[var(--ink)] shadow-sm transition hover:bg-slate-50"
              >
                Dashboard
              </Link>
              <Link
                href="/practice"
                className="rounded-full border border-[var(--line)] bg-white px-3.5 py-1.5 text-xs font-bold text-[var(--muted)] shadow-sm transition hover:text-[var(--ink)]"
              >
                Review Due
              </Link>
              <button
                type="button"
                onClick={() => setJudgeMode((current) => !current)}
                className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  judgeMode ? "bg-[#6657e8] text-white" : "text-[var(--muted)] hover:text-[var(--ink)]"
                }`}
                aria-pressed={judgeMode}
              >
                Judge
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowSettings((current) => !current)}
              className="text-xs font-bold text-[var(--purple-dark)] underline-offset-4 hover:underline"
            >
              {showSettings ? "Hide preferences" : "Learning preferences ⚙"}
            </button>
          </div>
        </header>

        {showSettings ? (
          <section className="rounded-2xl border border-[var(--line)] bg-white p-5 text-sm shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-bold text-[var(--ink)]">Conversation Settings</h2>
                <p className="mt-1 text-xs text-[var(--muted)]">Choose the style and language that feels most useful. Changes apply when you start the next session.</p>
              </div>
              <span className="text-xs font-bold text-[#9898ae]">Preferences</span>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-6">
              <label className="space-y-1.5">
                <span className="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Tutor Language</span>
                <select value={language} onChange={(event) => setLanguage(event.target.value as "English" | "Hindi")} className="w-full rounded-xl border border-[var(--line)] bg-slate-50 px-3 py-2 text-xs font-bold text-[var(--ink)]">
                  <option value="English">English (Hinglish)</option>
                  <option value="Hindi">हिन्दी (Hindi)</option>
                </select>
              </label>
              <label className="space-y-1.5">
                <span className="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">How you like to learn</span>
                <select value={mode} onChange={(event) => setMode(event.target.value as Mode)} className="w-full rounded-xl border border-[var(--line)] bg-slate-50 px-3 py-2 text-xs font-bold text-[var(--ink)]">
                  <option value="standard">Standard</option>
                  <option value="adhd-friendly">Short-step learning</option>
                  <option value="dyslexia-friendly">Audio-supported</option>
                </select>
              </label>
              <label className="space-y-1.5">
                <span className="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">TTS speed</span>
                <select value={playbackSpeed} onChange={(event) => setPlaybackSpeed(Number(event.target.value))} className="w-full rounded-xl border border-[var(--line)] bg-slate-50 px-3 py-2 text-xs font-bold text-[var(--ink)]">
                  <option value="0.8">0.8× slower</option>
                  <option value="0.9">0.9×</option>
                  <option value="1">1.0× natural</option>
                  <option value="1.1">1.1×</option>
                </select>
              </label>
              <label className="space-y-1.5">
                <span className="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Text density</span>
                <select value={textDensity} onChange={(event) => setTextDensity(event.target.value as TextDensity)} className="w-full rounded-xl border border-[var(--line)] bg-slate-50 px-3 py-2 text-xs font-bold text-[var(--ink)]">
                  <option value="comfortable">Comfortable</option>
                  <option value="compact">Compact</option>
                </select>
              </label>
              <label className="space-y-1.5">
                <span className="block text-xs font-bold uppercase tracking-wider text-[var(--muted)]">Session length</span>
                <select value={sessionLength} onChange={(event) => setSessionLength(event.target.value as SessionLength)} className="w-full rounded-xl border border-[var(--line)] bg-slate-50 px-3 py-2 text-xs font-bold text-[var(--ink)]">
                  <option value="micro">Micro · 2 min</option>
                  <option value="standard">Standard · 3+ min</option>
                </select>
              </label>
              <label className="flex items-center gap-2.5 pt-4 text-[var(--muted)]">
                <input type="checkbox" checked={spellingPenaltyEnabled} onChange={(event) => setSpellingPenaltyEnabled(event.target.checked)} className="h-4 w-4 rounded border-[var(--line)] accent-[var(--purple)]" />
                <span className="text-xs font-bold">Spelling scoring</span>
              </label>
            </div>
          </section>
        ) : null}

        {judgeMode ? (
          <section className="rounded-xl border border-sky-300/30 bg-sky-50 px-4 py-3 text-left text-xs text-[var(--ink)]/80" aria-label="Judge mode demo telemetry">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <strong>Judge mode active</strong>
              <span>Alt+J toggles this view</span>
            </div>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              <span>Last full-turn latency: <strong>{lastLatencyMs === null ? "waiting" : `${lastLatencyMs.toFixed(0)} ms`}</strong></span>
              <span>Hinglish bridge: <strong>active</strong></span>
              <span>Connection: <strong>WebRTC</strong></span>
            </div>
          </section>
        ) : null}

        {adaptationNotice ? (
          <div className="rounded-xl border border-[var(--line)] bg-white px-4 py-3 text-sm text-[var(--ink)]/80 shadow-sm" role="status">
            {adaptationNotice}
          </div>
        ) : null}

        {breakPrompt ? (
          <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--line)] bg-white px-4 py-3 text-sm text-[var(--muted)] shadow-sm" role="status">
            <span>{breakPrompt}</span>
            <button type="button" onClick={() => setBreakPrompt(null)} className="shrink-0 rounded-lg border border-[var(--line)] px-3 py-1.5 text-xs text-[var(--ink)] hover:bg-slate-50">Dismiss</button>
          </div>
        ) : null}

        {/* Central Interactive Presentation Section (AI Teacher Avatar or Minimal Orb) */}
        <section className="flex flex-1 flex-col items-center justify-center py-6 text-center sm:py-10">
          <p className="sahay-label mb-6 text-[var(--purple)]">
            {connected
              ? (speaking ? "Sahay is speaking to you…" : listening ? "Sahay is listening to you…" : "Voice session is live")
              : "Ready to practice with Sahay"}
          </p>

          {visualMode === "avatar" ? (
            <div className="flex flex-col items-center justify-center">
              <TeacherAvatar
                speaking={speaking}
                listening={listening}
                status={status}
                audioRef={audioRef}
              />
              <div className="mt-6">
                <button
                  type="button"
                  aria-label={connected ? "End conversation" : "Start conversation"}
                  onClick={toggleConversation}
                  className={`inline-flex items-center gap-2.5 rounded-full px-7 py-3 text-sm font-black transition duration-200 active:scale-95 shadow-xl ${
                    connected
                      ? "bg-[#6657e8] text-white shadow-[0_12px_32px_rgba(102,87,232,0.35)] hover:bg-[#5546d6]"
                      : "bg-[#ffd45a] text-[var(--ink)] shadow-[0_12px_32px_rgba(255,212,90,0.35)] hover:-translate-y-0.5 hover:bg-[#ffe17b]"
                  }`}
                >
                  <span className="text-xl">{connected ? "◼" : "✦"}</span>
                  <span>{connected ? "End Voice Session" : "✦ Start Speaking to Sahay"}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center">
              <div className="relative mb-6 flex h-64 w-64 items-center justify-center sm:h-72 sm:w-72">
                <div className={`absolute inset-0 rounded-full border-2 border-[var(--purple)]/20 ${listening || speaking ? "animate-ping opacity-25" : "bg-[var(--yellow)]/10"}`} />
                <div className={`absolute inset-4 rounded-full border border-[var(--coral)]/30 ${listening || speaking ? "scale-105" : ""} transition-transform duration-300`} />
                <div className="absolute inset-10 rounded-full bg-gradient-to-tr from-[#6657e8]/20 via-[#ffd45a]/20 to-[#ff806b]/20 blur-xl" />

                <button
                  type="button"
                  aria-label={connected ? "End conversation" : "Start conversation"}
                  onClick={toggleConversation}
                  className={`relative z-10 flex h-40 w-40 flex-col items-center justify-center rounded-full text-sm font-black transition duration-200 active:scale-95 sm:h-44 sm:w-44 ${
                    connected
                      ? "bg-[#6657e8] text-white shadow-[0_16px_40px_rgba(102,87,232,0.35)] hover:bg-[#5546d6]"
                      : "bg-[#ffd45a] text-[var(--ink)] shadow-[0_18px_42px_rgba(255,212,90,0.35)] hover:-translate-y-1 hover:bg-[#ffe17b]"
                  }`}
                >
                  <span className="text-3xl">{connected ? "◼" : "✦"}</span>
                  <span className="mt-1">{connected ? "End session" : "Start speaking"}</span>
                  <span className="mt-0.5 text-xs font-semibold opacity-80">{connected ? "Tap to finish" : "Speak freely →"}</span>
                </button>
              </div>

              {/* Sound wave bars */}
              <div className="flex h-12 items-end justify-center gap-1.5" aria-hidden="true">
                {[18, 32, 48, 26, 40, 58, 30, 44, 22, 36, 50, 28, 42].map((height, index) => (
                  <span
                    key={index}
                    className={`w-1.5 rounded-full bg-gradient-to-t from-[var(--purple)] to-[var(--coral)] transition-all duration-300 ${
                      listening || speaking ? "animate-pulse" : "opacity-30"
                    }`}
                    style={{ height: `${height}px`, animationDelay: `${index * 75}ms` }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Mic Mute / Unmute Button */}
          {connected ? (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={toggleMicMute}
                aria-label={isMicMuted ? "Unmute microphone" : "Mute microphone"}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-black transition-all shadow-sm ${
                  isMicMuted
                    ? "bg-[#ff806b] text-white ring-4 ring-[#ff806b]/20 animate-pulse"
                    : "border border-[var(--line)] bg-white text-[var(--ink)] hover:bg-slate-50"
                }`}
              >
                <span className="text-base">{isMicMuted ? "🔇" : "🎙️"}</span>
                <span>{isMicMuted ? "Mic Muted (Click to Unmute)" : "Mute My Mic"}</span>
              </button>
              <span className="text-[0.7rem] font-bold text-[var(--muted)]">Press [M] to toggle</span>
            </div>
          ) : null}

          <p className="mt-6 text-sm font-bold text-[var(--muted)]" aria-live="polite">{status}</p>
          {error ? <p className="mt-3 max-w-md text-sm font-semibold text-[#b65343]">{error}</p> : null}

          {/* Live speech preview while speaking or when bot is speaking */}
          {interimUserText && !isMicMuted ? (
            <div className="mt-4 w-full max-w-lg rounded-2xl border border-[var(--purple)]/40 bg-[var(--lavender)]/40 p-4 text-left shadow-sm animate-pulse">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--purple)] animate-ping" />
                <span className="text-xs font-black uppercase tracking-wider text-[var(--purple-dark)]">You are saying…</span>
              </div>
              <p className="text-sm font-semibold text-[var(--ink)] leading-relaxed">{interimUserText}</p>
            </div>
          ) : null}

          {interimBotText || (speaking && !interimUserText) ? (
            <div className="mt-4 w-full max-w-lg rounded-2xl border border-[#8de1c1]/60 bg-[var(--mint)]/40 p-4 text-left shadow-sm">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#27594e] animate-pulse" />
                <span className="text-xs font-black uppercase tracking-wider text-[#27594e]">Sahay is saying…</span>
              </div>
              <p className="text-sm font-semibold text-[var(--ink)] leading-relaxed">{interimBotText || "Speaking…"}</p>
            </div>
          ) : null}

          {mode === "adhd-friendly" && connected ? (
            <div className="mt-8 w-full max-w-sm" aria-label="Current practice segment progress">
              <div className="mb-2 flex justify-between text-xs font-bold text-[#9898ae]">
                <span>Practice Segment</span>
                <span>Break prompt around 3 min</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                <div className="h-full rounded-full bg-[var(--coral)] transition-all duration-300" style={{ width: `${segmentProgress}%` }} />
              </div>
            </div>
          ) : null}
        </section>

        {/* Footer & Feedback Cards */}
        <footer className="space-y-5 border-t border-[var(--line)] pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--purple)]" />
              <h2 className="text-xs font-black uppercase tracking-wider text-[var(--ink)]">Live Conversation Transcript</h2>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[0.65rem] font-bold text-[var(--muted)]">
                {transcript.length} {transcript.length === 1 ? "turn" : "turns"}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowTranscript((current) => !current)}
              aria-expanded={showTranscript}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-white px-4 py-1.5 text-xs font-bold text-[var(--ink)] shadow-sm transition hover:border-[var(--purple)]/40 hover:text-[var(--purple-dark)]"
            >
              <span>{showTranscript ? "Hide" : "Show"}</span>
              <span className={`transition-transform duration-200 ${showTranscript ? "rotate-180" : ""}`}>⌄</span>
            </button>
          </div>

          {showTranscript ? (
            <div
              ref={transcriptContainerRef}
              className={`sahay-surface space-y-3 overflow-y-auto rounded-2xl p-5 text-left ${densityClasses}`}
            >
              {transcript.length === 0 && !interimUserText && !interimBotText ? (
                <p className="text-xs text-[#9898ae]">Live transcript will appear here in real time as you speak with your tutor.</p>
              ) : (
                <>
                  {transcript.map((line, index) => (
                    <div
                      key={`${line.role}-${index}`}
                      className={`rounded-xl p-3 text-sm leading-relaxed ${
                        line.role === "learner"
                          ? "bg-[var(--lavender)]/25 border border-[var(--purple)]/15 mr-8"
                          : "bg-[var(--mint)]/25 border border-[#8de1c1]/25 ml-8"
                      }`}
                    >
                      <span className={`block text-xs font-black uppercase tracking-wider mb-1 ${
                        line.role === "learner" ? "text-[var(--purple)]" : "text-[#27594e]"
                      }`}>
                        {line.role === "learner" ? "You" : "Sahay"}:
                      </span>
                      <p className="text-[var(--ink)] font-medium">{line.text}</p>
                    </div>
                  ))}
                  {interimUserText ? (
                    <div className="rounded-xl p-3 text-sm leading-relaxed bg-[var(--lavender)]/40 border border-[var(--purple)]/30 mr-8 animate-pulse">
                      <span className="block text-xs font-black uppercase tracking-wider mb-1 text-[var(--purple)]">
                        You (speaking…):
                      </span>
                      <p className="text-[var(--ink)] font-medium">{interimUserText}</p>
                    </div>
                  ) : null}
                  {interimBotText ? (
                    <div className="rounded-xl p-3 text-sm leading-relaxed bg-[var(--mint)]/40 border border-[#8de1c1]/40 ml-8 animate-pulse">
                      <span className="block text-xs font-black uppercase tracking-wider mb-1 text-[#27594e]">
                        Sahay (speaking…):
                      </span>
                      <p className="text-[var(--ink)] font-medium">{interimBotText}</p>
                    </div>
                  ) : null}
                  <div ref={transcriptEndRef} />
                </>
              )}
            </div>
          ) : null}

          {correction ? (
            <div className="rounded-2xl border border-[#ffd45a]/60 bg-[#fffdf5] p-5 text-left shadow-sm">
              <div className="flex items-center justify-between">
                <p className="sahay-label text-[#946200]">✦ Tiny Improvement · {label(correction.error_type)}</p>
                <span className="text-xs font-bold text-[#946200]">Meaning was clear!</span>
              </div>
              <div className="mt-3 space-y-2 text-sm leading-relaxed">
                <p className="text-[var(--muted)]"><strong className="text-[var(--ink)]">You said:</strong> “{correction.original}”</p>
                <p className="text-[var(--purple-dark)]"><strong className="text-[var(--ink)]">Try:</strong> “{correction.corrected}”</p>
                <p className="text-xs text-[var(--muted)]">{correction.explanation}</p>
              </div>
            </div>
          ) : null}

          <p className="text-center text-xs text-[#9898ae]">
            Microphone is active only while the session is connected · Private by design
          </p>
        </footer>
      </div>
      {/* Background audio element for WebRTC speech playback */}
      <audio ref={audioRef} id="sahay-voice-element" autoPlay playsInline className="hidden" />
    </main>
  );
}
