import Link from "next/link";

const notBuilt = [
  ["Tier 2/3 languages", "English-first voice loop and code-mixed Hinglish demo only; broader regional-language rollout is not live."],
  ["Full phonetic learning scaffold", "Audio-priority corrections and a simple scaffold exist; a validated syllable/phoneme engine is not built."],
  ["Legal DPDP review", "The product is designed with DPDP Section 9 in mind; formal legal review and production consent verification are not complete."],
  ["On-device execution", "The demo depends on the server-side Pipecat pipeline and external speech/LLM providers."],
];

export default function RoadmapPage() {
  return (
    <main className="min-h-screen bg-slate-950 px-6 py-12 text-slate-100 sm:px-10">
      <article className="mx-auto max-w-3xl space-y-8">
        <header><Link href="/" className="text-sm font-semibold uppercase tracking-[0.28em] text-amber-300">Sahay.ai</Link><h1 className="mt-5 text-4xl font-semibold tracking-tight">Roadmap and boundaries</h1><p className="mt-4 text-lg leading-8 text-slate-400">What this hackathon demo deliberately does not claim to have built.</p></header>
        <section className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6 sm:p-8"><div className="space-y-5">{notBuilt.map(([title, copy]) => <div key={title} className="border-b border-slate-800 pb-5 last:border-0 last:pb-0"><h2 className="text-lg font-semibold text-slate-100">{title}</h2><p className="mt-2 leading-7 text-slate-400">{copy}</p></div>)}</div></section>
        <div className="flex flex-wrap gap-3"><Link href="/" className="rounded-xl bg-amber-300 px-4 py-2 text-sm font-semibold text-slate-950">Back to conversation</Link><Link href="/dashboard" className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-200 hover:bg-slate-900">Open FSRS demo</Link></div>
      </article>
    </main>
  );
}
