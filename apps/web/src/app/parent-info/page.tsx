import Link from "next/link";

const dataRows = [
  ["Date of birth", "Choose the right age and consent experience."],
  ["Conversation transcript", "Keep the tutor helpful and give feedback."],
  ["Corrections + practice", "Build a small, useful practice loop."],
  ["Consent record", "Remember what was agreed and when."],
];

export default function ParentInfoPage() {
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

        <header className="grid gap-8 py-12 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
          <div>
            <p className="sahay-label mb-4 inline-flex rounded-full bg-[var(--yellow)] px-3 py-1.5 text-[var(--ink)]">
              For Parents + Guardians
            </p>
            <h1 className="max-w-3xl text-4xl font-black leading-[1.02] tracking-[-0.07em] sm:text-6xl">
              A clear, kind look at <span className="text-[var(--purple)]">learning data.</span>
            </h1>
          </div>
          <p className="max-w-md text-base leading-relaxed text-[var(--muted)] sm:text-lg">
            Sahay is designed to make language practice feel safe, encouraging, and easy to understand. Here is the plain-language version of what the demo stores and why.
          </p>
        </header>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-[1.5rem] bg-[var(--purple)] p-6 text-white shadow-sm">
            <p className="text-3xl font-black">01</p>
            <h2 className="mt-6 text-xl font-black">Small by default</h2>
            <p className="mt-2 text-xs leading-relaxed text-white/80">We collect only what the practice loop needs to adapt.</p>
          </div>
          <div className="rounded-[1.5rem] bg-[var(--mint)] p-6 text-[#27594e] shadow-sm">
            <p className="text-3xl font-black">02</p>
            <h2 className="mt-6 text-xl font-black">No secret scoring</h2>
            <p className="mt-2 text-xs leading-relaxed opacity-80">The experience is about constructive feedback, not surveillance.</p>
          </div>
          <div className="rounded-[1.5rem] bg-[var(--coral)] p-6 text-white shadow-sm">
            <p className="text-3xl font-black">03</p>
            <h2 className="mt-6 text-xl font-black">You stay informed</h2>
            <p className="mt-2 text-xs leading-relaxed text-white/80">The demo labels its consent limitations transparently.</p>
          </div>
        </div>

        <section className="sahay-lift mt-8 rounded-[1.75rem] border border-[var(--line)] bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-2xl font-black tracking-tight">What the demo collects</h2>
          <div className="mt-6 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-[var(--line)] text-xs uppercase tracking-[0.16em] text-[var(--muted)]">
                <tr>
                  <th className="px-3 py-3">Data Category</th>
                  <th className="px-3 py-3">Why it exists</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {dataRows.map(([data, why]) => (
                  <tr key={data}>
                    <td className="px-3 py-4 font-bold text-[var(--ink)]">{data}</td>
                    <td className="px-3 py-4 text-sm text-[var(--muted)]">{why}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-6 grid gap-4 lg:grid-cols-2">
          <div className="sahay-lift rounded-[1.75rem] border border-[var(--purple)]/15 bg-[#f1efff] p-7">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-[var(--purple)]">Under 18</p>
            <h2 className="mt-3 text-xl font-black">A guardian step comes first</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
              Tracking events are disabled for minor profiles until the consent state is eligible. A production deployment still needs a real verified guardian flow; the current demo stub stays off by default.
            </p>
          </div>
          <div className="sahay-lift rounded-[1.75rem] border border-[var(--coral)]/15 bg-[#fff1ed] p-7">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-[#b65343]">Important Context</p>
            <h2 className="mt-3 text-xl font-black">Designed thoughtfully, not legally certified</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
              This page describes the hackathon design. It is not a claim of full DPDP compliance or a substitute for legal, security, or operational review.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
