"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

interface TeacherAvatarProps {
  speaking: boolean;
  listening: boolean;
  status: string;
  audioRef?: React.RefObject<HTMLAudioElement | null>;
}

export default function TeacherAvatar({
  speaking,
  listening,
  status,
  audioRef,
}: TeacherAvatarProps) {
  const [mouthOpen, setMouthOpen] = useState(0); // 0 (closed) to 1 (wide open)
  const [isBlinking, setIsBlinking] = useState(false);
  const [visemeShape, setVisemeShape] = useState<"a" | "o" | "e" | "smile">("smile");
  const animationFrameRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);

  // Periodic natural eye blinking
  useEffect(() => {
    const blinkInterval = setInterval(() => {
      setIsBlinking(true);
      setTimeout(() => setIsBlinking(false), 180);
    }, Math.random() * 2000 + 3500);

    return () => clearInterval(blinkInterval);
  }, []);

  // Web Audio API amplitude analyzer for real-time lip-sync
  useEffect(() => {
    let active = true;

    function setupAudioAnalyzer() {
      if (!audioRef?.current || audioContextRef.current) return;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtx();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.6;

        try {
          const source = ctx.createMediaElementSource(audioRef.current);
          source.connect(analyser);
          analyser.connect(ctx.destination);
          sourceRef.current = source;
        } catch {
          // MediaElementSource already connected or cross-origin stream
        }

        audioContextRef.current = ctx;
        analyserRef.current = analyser;
      } catch (err) {
        console.warn("AudioAnalyzer setup skipped:", err);
      }
    }

    if (speaking) {
      setupAudioAnalyzer();
      if (audioContextRef.current?.state === "suspended") {
        void audioContextRef.current.resume();
      }
    }

    const dataArray = new Uint8Array(64);

    function trackAudioCadence() {
      if (!active) return;

      if (speaking) {
        let volume = 0;
        if (analyserRef.current) {
          analyserRef.current.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < 32; i++) {
            sum += dataArray[i];
          }
          const average = sum / 32;
          volume = Math.min(1, average / 60);
        } else {
          // Fallback simulation when Analyser cannot attach to WebRTC directly
          const now = Date.now() / 90;
          volume = Math.abs(Math.sin(now) * 0.7 + Math.sin(now * 1.5) * 0.3);
        }

        if (volume > 0.15) {
          setMouthOpen(volume);
          // Alternate viseme shapes based on frequency cadence
          const cycle = Math.floor((Date.now() / 150) % 3);
          setVisemeShape(cycle === 0 ? "a" : cycle === 1 ? "o" : "e");
        } else {
          setMouthOpen(0.05);
          setVisemeShape("smile");
        }
      } else {
        setMouthOpen(0);
        setVisemeShape("smile");
      }

      animationFrameRef.current = requestAnimationFrame(trackAudioCadence);
    }

    animationFrameRef.current = requestAnimationFrame(trackAudioCadence);

    return () => {
      active = false;
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [speaking, audioRef]);

  // Compute mouth SVG geometry based on mouthOpen and visemeShape
  const mouthHeight = Math.max(4, Math.round(mouthOpen * 24));
  const mouthWidth = visemeShape === "o" ? 18 : 28 + Math.round(mouthOpen * 6);
  const lipCurve = mouthOpen > 0.3 ? 8 : 4;

  return (
    <div className="relative flex flex-col items-center justify-center">
      {/* Dynamic Soundwave Halo around the Teacher */}
      <div
        className={`absolute -inset-4 sm:-inset-6 rounded-full transition-all duration-500 ${
          speaking
            ? "bg-gradient-to-tr from-[#6657e8]/30 via-[#ffd45a]/30 to-[#ff806b]/30 blur-2xl animate-pulse scale-105"
            : listening
            ? "bg-[#8de1c1]/25 blur-xl animate-pulse"
            : "bg-slate-200/40 blur-lg"
        }`}
      />

      {/* Main Avatar Container with breathing/idle micro-movement */}
      <div
        className={`relative h-60 w-60 sm:h-72 sm:w-72 overflow-hidden rounded-full border-4 shadow-2xl transition-all duration-300 ${
          speaking
            ? "border-[var(--purple)] shadow-[0_16px_50px_rgba(102,87,232,0.35)] scale-102"
            : listening
            ? "border-[#27594e] ring-4 ring-[#8de1c1]/40"
            : "border-white shadow-lg"
        }`}
      >
        {/* Base Teacher Portrait */}
        <Image
          src="/teacher-avatar.jpg"
          alt="Sahay AI English Teacher"
          width={512}
          height={512}
          priority
          className={`h-full w-full object-cover object-top transition-transform duration-700 ${
            status === "Thinking…" ? "rotate-1 scale-105" : ""
          }`}
        />

        {/* Animated Lip-Sync Layer positioned over the teacher's mouth */}
        <div
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 transition-all duration-75"
          style={{
            top: "28.5%",
            width: "36px",
            height: "26px",
          }}
        >
          <svg
            viewBox="0 0 40 30"
            className="h-full w-full drop-shadow-sm transition-all duration-75"
          >
            {/* Upper & Lower Lips */}
            <path
              d={`M ${20 - mouthWidth / 2} 12 Q 20 ${12 - lipCurve / 2} ${20 + mouthWidth / 2} 12 Q 20 ${12 + mouthHeight} ${20 - mouthWidth / 2} 12`}
              fill="#9e3b3b"
              stroke="#732424"
              strokeWidth="1.2"
            />
            {/* Teeth / Inner Mouth when speaking */}
            {mouthOpen > 0.25 ? (
              <>
                {/* Upper Teeth */}
                <ellipse cx="20" cy="11.5" rx={mouthWidth / 3} ry="2" fill="#fffef7" />
                {/* Tongue when wide open */}
                {mouthOpen > 0.5 ? (
                  <ellipse cx="20" cy={12 + mouthHeight / 2} rx={mouthWidth / 4} ry="3" fill="#cf6767" />
                ) : null}
              </>
            ) : (
              /* Soft resting smile crease */
              <path
                d="M 12 12 Q 20 16 28 12"
                fill="none"
                stroke="#6b2727"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            )}
          </svg>
        </div>

        {/* Natural Eye Blink Overlay */}
        {isBlinking ? (
          <div
            className="pointer-events-none absolute left-1/2 -translate-x-1/2 transition-opacity duration-100"
            style={{
              top: "21.5%",
              width: "82px",
              height: "24px",
            }}
          >
            <div className="flex justify-between px-1">
              <div className="h-1.5 w-6 rounded-full bg-[#3d271e] opacity-90 shadow-sm" />
              <div className="h-1.5 w-6 rounded-full bg-[#3d271e] opacity-90 shadow-sm" />
            </div>
          </div>
        ) : null}

        {/* Live Status Badge on Bottom of Avatar */}
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[0.7rem] font-black shadow-md backdrop-blur-md transition-colors ${
              speaking
                ? "bg-[var(--purple)] text-white animate-pulse"
                : listening
                ? "bg-[#27594e] text-white ring-2 ring-[#8de1c1]"
                : "bg-black/60 text-white"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                speaking
                  ? "bg-[var(--yellow)] animate-ping"
                  : listening
                  ? "bg-[#8de1c1] animate-pulse"
                  : "bg-emerald-400"
              }`}
            />
            {speaking ? "Sahay Speaking" : listening ? "Listening…" : "Sahay Ready"}
          </span>
        </div>
      </div>
    </div>
  );
}
