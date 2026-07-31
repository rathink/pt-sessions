"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Exercise, RepEntry, TrainingSession } from "@/lib/types";

type RosterEntry = { id: string; name: string };

export default function JoinClient({
  session,
  initialExercises,
  roster,
}: {
  session: TrainingSession;
  initialExercises: Exercise[];
  roster: RosterEntry[];
}) {
  const supabase = useMemo(() => createClient(), []);
  const storageKey = `pt-app:student:${session.join_code}`;

  const [studentId, setStudentId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [exercises] = useState<Exercise[]>(initialExercises);
  const [myReps, setMyReps] = useState<Record<string, number>>({});
  const [checkedIn, setCheckedIn] = useState(false);
  const [saved, setSaved] = useState<Record<string, boolean>>({});

  // Restore who this browser is, if they've joined before.
  useEffect(() => {
    const stored = window.localStorage.getItem(storageKey);
    if (stored) setStudentId(stored);
    setReady(true);
  }, [storageKey]);

  const student = useMemo(() => roster.find((r) => r.id === studentId) ?? null, [roster, studentId]);

  // Once identified, check in (mark attendance) and load/subscribe to my own reps.
  useEffect(() => {
    if (!studentId) return;

    (async () => {
      await supabase
        .from("attendance")
        .upsert(
          { session_id: session.id, student_id: studentId, present: true },
          { onConflict: "session_id,student_id" }
        );
      setCheckedIn(true);

      const { data } = await supabase
        .from("rep_entries")
        .select("*")
        .eq("session_id", session.id)
        .eq("student_id", studentId);

      const map: Record<string, number> = {};
      (data ?? []).forEach((r: RepEntry) => (map[r.exercise_id] = r.reps));
      setMyReps(map);
    })();
  }, [studentId, session.id, supabase]);

  function pickStudent(id: string) {
    window.localStorage.setItem(storageKey, id);
    setStudentId(id);
  }

  function switchStudent() {
    window.localStorage.removeItem(storageKey);
    setStudentId(null);
    setCheckedIn(false);
    setMyReps({});
  }

  async function submitReps(exerciseId: string, reps: number) {
    if (!studentId) return;
    setMyReps((prev) => ({ ...prev, [exerciseId]: reps }));
    const { error } = await supabase
      .from("rep_entries")
      .upsert(
        { session_id: session.id, exercise_id: exerciseId, student_id: studentId, reps },
        { onConflict: "exercise_id,student_id" }
      );
    setSaved((prev) => ({ ...prev, [exerciseId]: !error }));
  }

  const totalReps = Object.values(myReps).reduce((a, b) => a + b, 0);

  if (!ready) return null;

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-6 px-4 py-8">
      <div>
        <h1 className="text-xl font-bold">{session.name}</h1>
        <p className="text-sm text-slate-500">
          {session.session_date} {session.start_time ?? ""}
        </p>
        {!session.is_open && (
          <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
            This session is closed. You can still view it, but changes may no longer be tracked by your trainer.
          </p>
        )}
      </div>

      {!student ? (
        <div>
          <h2 className="mb-2 font-semibold">Who are you?</h2>
          {!roster.length && (
            <p className="text-sm text-slate-500">
              No roster found yet — ask your trainer to add you as a student.
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            {roster.map((r) => (
              <button
                key={r.id}
                onClick={() => pickStudent(r.id)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-3 text-sm font-medium hover:border-brand"
              >
                {r.name}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between rounded-lg bg-white p-3">
            <div>
              <p className="text-sm text-slate-500">Logging reps as</p>
              <p className="font-semibold">{student.name}</p>
            </div>
            <button onClick={switchStudent} className="text-xs text-slate-500 underline">
              Not you?
            </button>
          </div>

          <a href={`/progress/${student.id}`} className="text-center text-sm text-brand underline">
            View my progress over time
          </a>

          {checkedIn && (
            <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">You're checked in ✓</p>
          )}

          {!exercises.length ? (
            <p className="text-sm text-slate-500">Your trainer hasn't added exercises for this session yet.</p>
          ) : (
            <div className="flex flex-col gap-3">
              {exercises.map((ex) => (
                <div key={ex.id} className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <div>
                      <p className="font-semibold">{ex.name}</p>
                      {ex.target_note && <p className="text-xs text-slate-500">{ex.target_note}</p>}
                    </div>
                    {saved[ex.id] && <span className="text-xs text-green-600">Saved</span>}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => submitReps(ex.id, Math.max(0, (myReps[ex.id] ?? 0) - 1))}
                      className="h-10 w-10 rounded-lg border border-slate-300 text-lg font-bold hover:border-brand"
                    >
                      −
                    </button>
                    <input
                      type="number"
                      min={0}
                      value={myReps[ex.id] ?? 0}
                      onChange={(e) => submitReps(ex.id, Number(e.target.value) || 0)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-center text-lg font-semibold"
                    />
                    <button
                      onClick={() => submitReps(ex.id, (myReps[ex.id] ?? 0) + 1)}
                      className="h-10 w-10 rounded-lg border border-slate-300 text-lg font-bold hover:border-brand"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
              <div className="rounded-xl bg-slate-900 p-4 text-center text-white">
                <p className="text-xs uppercase tracking-wide text-slate-300">Total reps this session</p>
                <p className="text-2xl font-bold">{totalReps}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
