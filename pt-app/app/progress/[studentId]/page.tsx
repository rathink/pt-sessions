import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function ProgressPage({ params }: { params: { studentId: string } }) {
  const supabase = createClient();

  const { data: student } = await supabase
    .from("public_roster")
    .select("*")
    .eq("id", params.studentId)
    .single();

  if (!student) notFound();

  const { data: repEntries } = await supabase
    .from("rep_entries")
    .select("reps, exercise_id, session_id")
    .eq("student_id", params.studentId);

  const { data: sessions } = await supabase
    .from("training_sessions")
    .select("id, name, session_date")
    .order("session_date", { ascending: true });

  const sessionMap = new Map((sessions ?? []).map((s) => [s.id, s]));

  const bySession = new Map<string, number>();
  (repEntries ?? []).forEach((r) => {
    bySession.set(r.session_id, (bySession.get(r.session_id) ?? 0) + r.reps);
  });

  const rows = Array.from(bySession.entries())
    .map(([sessionId, total]) => ({ session: sessionMap.get(sessionId), total }))
    .filter((r) => r.session)
    .sort((a, b) => (a.session!.session_date < b.session!.session_date ? -1 : 1));

  const maxTotal = Math.max(1, ...rows.map((r) => r.total));

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-6 px-4 py-8">
      <div>
        <h1 className="text-xl font-bold">{student.name}'s progress</h1>
        <p className="text-sm text-slate-500">Total reps logged per session, across all workouts.</p>
      </div>

      {!rows.length ? (
        <p className="text-sm text-slate-500">No sessions logged yet — get moving!</p>
      ) : (
        <div className="flex flex-col gap-3">
          {rows.map((r) => (
            <div key={r.session!.id} className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="mb-1 flex items-center justify-between text-sm">
                <span className="font-medium">{r.session!.name}</span>
                <span className="text-slate-500">{r.session!.session_date}</span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-3 rounded-full bg-brand"
                  style={{ width: `${(r.total / maxTotal) * 100}%` }}
                />
              </div>
              <div className="mt-1 text-right text-sm font-semibold">{r.total} reps</div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
