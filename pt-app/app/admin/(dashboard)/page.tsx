import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function AdminDashboard() {
  const supabase = createClient();

  const today = new Date().toISOString().slice(0, 10);

  const [{ count: studentCount }, { data: upcoming }, { data: recent }] = await Promise.all([
    supabase.from("students").select("*", { count: "exact", head: true }).eq("active", true),
    supabase
      .from("training_sessions")
      .select("id, name, session_date, start_time, join_code")
      .gte("session_date", today)
      .order("session_date", { ascending: true })
      .limit(5),
    supabase
      .from("training_sessions")
      .select("id, name, session_date, start_time, join_code")
      .lt("session_date", today)
      .order("session_date", { ascending: false })
      .limit(5),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-xl font-bold">Dashboard</h1>
        <p className="text-sm text-slate-500">{studentCount ?? 0} active students</p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="mb-3 font-semibold">Upcoming sessions</h2>
          {!upcoming?.length && <p className="text-sm text-slate-500">Nothing scheduled yet.</p>}
          <ul className="flex flex-col gap-2">
            {upcoming?.map((s) => (
              <li key={s.id}>
                <Link href={`/admin/sessions/${s.id}`} className="block rounded-lg border border-slate-100 p-2 hover:border-brand">
                  <div className="font-medium">{s.name}</div>
                  <div className="text-xs text-slate-500">
                    {s.session_date} {s.start_time ?? ""} · code {s.join_code}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="mb-3 font-semibold">Recent sessions</h2>
          {!recent?.length && <p className="text-sm text-slate-500">No past sessions yet.</p>}
          <ul className="flex flex-col gap-2">
            {recent?.map((s) => (
              <li key={s.id}>
                <Link href={`/admin/sessions/${s.id}`} className="block rounded-lg border border-slate-100 p-2 hover:border-brand">
                  <div className="font-medium">{s.name}</div>
                  <div className="text-xs text-slate-500">{s.session_date} {s.start_time ?? ""}</div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="flex gap-3">
        <Link href="/admin/sessions" className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-dark">
          Create a session
        </Link>
        <Link href="/admin/students" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:border-brand">
          Manage students
        </Link>
      </div>
    </div>
  );
}
