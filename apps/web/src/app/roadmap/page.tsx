import Link from "next/link";

const notBuilt = [
  ["Tier 2/3 languages", "English-first voice loop and code-mixed Hinglish demo only; broader regional-language rollout is not live.", "bg-[var(--purple)] text-white"],
  ["Phonetic learning scaffold", "Audio-priority corrections and a simple scaffold exist; a validated syllable engine is not built.", "bg-[var(--mint)] text-[#27594e]"],
  ["Legal DPDP review", "The product is designed with DPDP Section 9 in mind; formal legal review and production consent verification are not complete.", "bg-[var(--yellow)] text-[var(--ink)]"],
  ["On-device execution", "The demo depends on the server-side Pipecat pipeline and external speech and language providers.", "bg-[var(--coral)] text-white"],
];

export default function RoadmapPage() {
  return (
    <main className="min-h-screen bg-[#f8f7f3] px-4 py-4 text-[var(--ink)] sm:px-8 lg:px-12">
      <div className="sahay-surface mx-auto max-w-5xl rounded-[2.25rem] p-6 shadow-[0_12px_40px_rgba(23,23,53,0.08)] sm:p-10">
        <nav className="flex items-center justify-between border-b border-[var(--line)] pb-6">
          <Link href="/" className="flex items-center gap-3 text-xl font-black tracking-[-0.06em]">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-[var(--purple)] text-white">S</span>
            sahay<span className="text-[var(--coral)]">.</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/dashboard" className="rounded-full border border-[var(--line)] bg-white px-4 py-2 text-xs font-bold text-[var(--ink)] shadow-sm hover:bg-slate-50">
              Dashboard
            </Link>
            <Link href="/" className="rounded-full bg-[var(--ink)] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[var(--purple)]">
              Back to home
            </Link>
          </div>
        </nav>

        <header className="max-w-3xl py-12">
          <p className="sahay-label mb-4 inline-flex rounded-full bg-[var(--yellow)] px-3 py-1.5 text-[var(--ink)]">
            A Transparent Build
          </p>
          <h1 className="text-4xl font-black leading-[1.02] tracking-[-0.07em] sm:text-6xl">
            What is next for <span className="text-[var(--purple)]">Sahay?</span>
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--muted)] sm:text-lg">
            A clear view of the edges of this hackathon demo—and the work still needed to make it production-ready.
          </p>
        </header>

        <section className="grid gap-4 sm:grid-cols-2">
          {notBuilt.map(([title, copy, color], index) => (
            <article key={title} className={`rounded-[1.75rem] p-7 shadow-sm ${color}`}>
              <p className="text-sm font-black opacity-60">0{index + 1}</p>
              <h2 className="mt-8 text-xl font-black tracking-tight">{title}</h2>
              <p className="mt-2 text-xs leading-relaxed opacity-85">{copy}</p>
            </article>
          ))}
        </section>

        <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-[var(--line)] pt-8">
          <Link href="/" className="rounded-full bg-[#6657e8] px-6 py-3 text-xs font-black text-white shadow-md transition hover:bg-[#5546d6]">
            Back to practice →
          </Link>
          <Link href="/dashboard" className="rounded-full border border-[var(--line)] bg-white px-5 py-3 text-xs font-bold text-[var(--ink)] shadow-sm hover:bg-slate-50">
            Open Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
