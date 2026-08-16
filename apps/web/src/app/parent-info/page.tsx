import Link from "next/link";

export default function ParentInfoPage() {
  return (
    <main className="min-h-screen bg-slate-950 px-6 py-12 text-slate-100 sm:px-10">
      <article className="mx-auto max-w-3xl space-y-8">
        <header>
          <Link href="/" className="text-sm font-semibold uppercase tracking-[0.28em] text-amber-300">Sahay.ai</Link>
          <h1 className="mt-5 text-4xl font-semibold tracking-tight">How Sahay.ai uses learning data</h1>
          <p className="mt-4 text-lg leading-8 text-slate-400">A plain-language explanation for parents and guardians.</p>
        </header>
        <section className="rounded-2xl border border-amber-300/20 bg-amber-300/5 p-5 text-sm leading-6 text-amber-100">
          <strong>Demo framing:</strong> Sahay.ai is designed with DPDP Section 9 in mind. This page describes the hackathon design and is not a claim of full DPDP compliance or a substitute for legal review.
        </section>
        <section className="space-y-5 rounded-3xl border border-slate-800 bg-slate-900/70 p-6 sm:p-8">
          <h2 className="text-2xl font-semibold">What we collect</h2>
          <div className="overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="border-b border-slate-800 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-3 py-3">Data</th><th className="px-3 py-3">Why</th></tr></thead><tbody className="divide-y divide-slate-800"><tr><td className="px-3 py-4 text-slate-200">Date of birth</td><td className="px-3 py-4 text-slate-400">To compute an age band for the consent branch.</td></tr><tr><td className="px-3 py-4 text-slate-200">Voice transcript and tutor response</td><td className="px-3 py-4 text-slate-400">To operate the language-practice conversation.</td></tr><tr><td className="px-3 py-4 text-slate-200">Corrections and practice state</td><td className="px-3 py-4 text-slate-400">To show feedback and schedule future practice.</td></tr><tr><td className="px-3 py-4 text-slate-200">Consent record</td><td className="px-3 py-4 text-slate-400">To preserve the scope, timestamp, and demo verification method separately from learner data.</td></tr></tbody></table></div>
          <h2 className="pt-4 text-2xl font-semibold">What we do not do for under-18 profiles</h2>
          <p className="leading-7 text-slate-400">Tracking events are gated by the learner profile’s minor flag and no-op for an under-18 profile. The product does not use behavioral tracking, profiling, or targeted advertising for those profiles.</p>
          <h2 className="pt-4 text-2xl font-semibold">Consent in this demo</h2>
          <p className="leading-7 text-slate-400">Under-18 profiles branch to a clearly labeled demo consent step. The real deployment would need a verified parent or guardian flow, such as an approved DigiLocker or OTP process, plus legal and operational review. This hackathon implementation deliberately simulates that step instead of presenting it as complete.</p>
        </section>
        <Link href="/" className="inline-block rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-200 hover:bg-slate-900">Back to Sahay.ai</Link>
      </article>
    </main>
  );
}
