import Link from "next/link";

const dataRows = [
  ["Date of birth", "Choose the right age and consent experience."],
  ["Conversation transcript", "Keep the tutor helpful and give feedback."],
  ["Corrections + practice", "Build a small, useful practice loop."],
  ["Consent record", "Remember what was agreed and when."],
];

export default function ParentInfoPage() {
  return (
    <main className="min-h-screen px-5 py-5 text-[var(--ink)] sm:px-8 lg:px-12">
      <div className="mx-auto max-w-6xl rounded-[2rem] bg-white/65 p-5 shadow-[0_24px_80px_rgba(57,48,120,0.12)] backdrop-blur sm:p-9">
        <nav className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 font-black text-xl tracking-[-0.06em]">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-[var(--purple)] text-white">S</span>
            sahay<span className="text-[var(--coral)]">.</span>
          </Link>
          <Link href="/" className="rounded-full bg-[var(--ink)] px-4 py-2 text-sm font-bold text-white">Back to practice</Link>
        </nav>
        <header className="grid gap-8 py-14 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
          <div>
            <p className="mb-5 inline-flex rounded-full bg-[var(--yellow)] px-3 py-1.5 text-xs font-bold uppercase tracking-[0.18em]">For parents + guardians</p>
            <h1 className="max-w-3xl text-5xl font-black leading-[0.98] tracking-[-0.07em] sm:text-7xl">A clear, kind look at <span className="text-[var(--purple)]">learning data.</span></h1>
          </div>
          <p className="max-w-md text-lg leading-8 text-[var(--muted)]">Sahay is designed to make language practice feel safe, encouraging, and easy to understand. Here is the plain-language version of what the demo stores and why.</p>
        </header>
        <div className="grid gap-5 sm:grid-cols-3">
          <div className="rounded-3xl bg-[var(--purple)] p-6 text-white"><p className="text-4xl">01</p><h2 className="mt-8 text-xl font-black">Small by default</h2><p className="mt-2 text-sm leading-6 text-white/75">We collect only what the practice loop needs.</p></div>
          <div className="rounded-3xl bg-[var(--mint)] p-6 text-[#27594e]"><p className="text-4xl">02</p><h2 className="mt-8 text-xl font-black">No secret scoring</h2><p className="mt-2 text-sm leading-6 opacity-75">The experience is about helpful feedback, not surveillance.</p></div>
          <div className="rounded-3xl bg-[var(--coral)] p-6 text-white"><p className="text-4xl">03</p><h2 className="mt-8 text-xl font-black">You stay informed</h2><p className="mt-2 text-sm leading-6 text-white/75">The demo labels its consent limitations clearly.</p></div>
        </div>
        <section className="mt-8 rounded-[2rem] bg-white p-6 shadow-sm sm:p-9">
          <h2 className="text-3xl font-black tracking-tight">What the demo collects</h2>
          <div className="mt-6 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="border-b border-[var(--line)] text-xs uppercase tracking-[0.16em] text-[var(--muted)]"><tr><th className="px-3 py-4">Data</th><th className="px-3 py-4">Why it exists</th></tr></thead><tbody className="divide-y divide-[var(--line)]">{dataRows.map(([data, why]) => <tr key={data}><td className="px-3 py-5 font-bold">{data}</td><td className="px-3 py-5 text-[var(--muted)]">{why}</td></tr>)}</tbody></table></div>
        </section>
        <section className="mt-5 grid gap-5 lg:grid-cols-2">
          <div className="rounded-[2rem] bg-[#f1efff] p-7"><p className="text-xs font-black uppercase tracking-[0.18em] text-[var(--purple)]">Under 18</p><h2 className="mt-4 text-2xl font-black">A guardian step comes first</h2><p className="mt-3 leading-7 text-[var(--muted)]">Tracking events are disabled for minor profiles until the consent state is eligible. A production deployment still needs a real verified guardian flow; the current demo stub stays off by default.</p></div>
          <div className="rounded-[2rem] bg-[#fff1ed] p-7"><p className="text-xs font-black uppercase tracking-[0.18em] text-[#b65343]">Important context</p><h2 className="mt-4 text-2xl font-black">Designed thoughtfully, not legally certified</h2><p className="mt-3 leading-7 text-[var(--muted)]">This page describes the hackathon design. It is not a claim of full DPDP compliance or a substitute for legal, security, or operational review.</p></div>
        </section>
      </div>
    </main>
  );
}
