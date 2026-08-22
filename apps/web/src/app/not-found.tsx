import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen px-5 py-5 text-[var(--ink)] sm:px-8 lg:px-12">
      <div className="sahay-surface mx-auto max-w-3xl rounded-[2rem] p-8 text-center sm:p-12">
        <p className="sahay-label text-[var(--purple)]">404 · Page Not Found</p>
        <h1 className="mt-4 text-4xl font-black tracking-[-0.05em] sm:text-5xl">
          We couldn’t find that page.
        </h1>
        <p className="mt-4 text-base text-[var(--muted)]">
          The page you are looking for does not exist or may have been moved.
        </p>
        <div className="mt-8 flex justify-center gap-4">
          <Link
            href="/"
            className="rounded-xl bg-[var(--purple)] px-5 py-3 font-semibold text-white shadow-lg shadow-indigo-200 transition hover:-translate-y-0.5"
          >
            Return to practice
          </Link>
        </div>
      </div>
    </main>
  );
}
