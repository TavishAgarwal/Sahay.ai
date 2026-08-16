import Link from "next/link";

const notBuilt = [
  ["Tier 2/3 languages", "English-first voice loop and code-mixed Hinglish demo only; broader regional-language rollout is not live.", "bg-[var(--purple)] text-white"],
  ["Phonetic learning scaffold", "Audio-priority corrections and a simple scaffold exist; a validated syllable engine is not built.", "bg-[var(--mint)] text-[#27594e]"],
  ["Legal DPDP review", "The product is designed with DPDP Section 9 in mind; formal legal review and production consent verification are not complete.", "bg-[var(--yellow)] text-[var(--ink)]"],
  ["On-device execution", "The demo depends on the server-side Pipecat pipeline and external speech and language providers.", "bg-[var(--coral)] text-white"],
];

export default function RoadmapPage() {
  return (
    <main className="min-h-screen px-5 py-5 text-[var(--ink)] sm:px-8 lg:px-12">
      <div className="mx-auto max-w-6xl rounded-[2rem] bg-white/65 p-5 shadow-[0_24px_80px_rgba(57,48,120,0.12)] backdrop-blur sm:p-9">
        <nav className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 text-xl font-black tracking-[-0.06em]"><span className="grid h-10 w-10 place-items-center rounded-2xl bg-[var(--purple)] text-white">S</span>sahay<span className="text-[var(--coral)]">.</span></Link>
          <Link href="/" className="rounded-full bg-[var(--ink)] px-4 py-2 text-sm font-bold text-white">Back to practice</Link>
        </nav>
        <header className="max-w-3xl py-14">
          <p className="mb-5 inline-flex rounded-full bg-[var(--yellow)] px-3 py-1.5 text-xs font-bold uppercase tracking-[0.18em]">A transparent build</p>
          <h1 className="text-5xl font-black leading-[0.98] tracking-[-0.07em] sm:text-7xl">What is next for <span className="text-[var(--purple)]">Sahay?</span></h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-[var(--muted)]">A clear view of the edges of this hackathon demo—and the work still needed to make it production-ready.</p>
        </header>
        <section className="grid gap-5 sm:grid-cols-2">
          {notBuilt.map(([title, copy, color], index) => (
            <article key={title} className={`rounded-[2rem] p-7 ${color}`}>
              <p className="text-sm font-black opacity-60">0{index + 1}</p>
              <h2 className="mt-12 text-2xl font-black tracking-tight">{title}</h2>
              <p className="mt-3 leading-7 opacity-80">{copy}</p>
            </article>
          ))}
        </section>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/" className="rounded-2xl bg-[var(--purple)] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-200">Back to conversation →</Link>
          <Link href="/dashboard" className="rounded-2xl border border-[var(--line)] bg-white px-5 py-3 text-sm font-bold hover:bg-[var(--purple)]/5">Open FSRS demo</Link>
        </div>
      </div>
    </main>
  );
}
