import Link from "next/link";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-6 px-6 text-center">
      <h1 className="text-2xl font-bold">PT Sessions</h1>
      <p className="text-slate-600">
        Group training workouts, attendance and billing. Attendees join a
        session using the code or link their trainer shares with them.
      </p>
      <Link
        href="/admin"
        className="rounded-lg bg-brand px-5 py-2.5 font-medium text-white hover:bg-brand-dark"
      >
        Trainer login
      </Link>
    </main>
  );
}
