"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Attendance, Exercise, RepEntry, Student, TrainingSession } from "@/lib/types";

export default function SessionDetailClient({
  session,
  initialExercises,
  students,
  initialAttendance,
  initialRepEntries,
}: {
  session: TrainingSession;
  initialExercises: Exercise[];
  students: Student[];
  initialAttendance: Attendance[];
  initialRepEntries: RepEntry[];
}) {
  const supabase = useMemo(() => createClient(), []);
  const [isOpen, setIsOpen] = useState(session.is_open);
  const [exercises, setExercises] = useState<Exercise[]>(initialExercises);
  const [attendance, setAttendance] = useState<Attendance[]>(initialAttendance);
  const [repEntries, setRepEntries] = useState<RepEntry[]>(initialRepEntries);
  const [newExercise, setNewExercise] = useState({ name: "", target_note: "" });
  const [joinUrl, setJoinUrl] = useState("");

  useEffect(() => {
    setJoinUrl(`${window.location.origin}/session/${session.join_code}`);
  }, [session.join_code]);

  // Live sync: reflect reps/attendance students enter on their own phones.
  useEffect(() => {
    const channel = supabase
      .channel(`session-${session.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "rep_entries", filter: `session_id=eq.${session.id}` },
        (payload) => {
          if (payload.eventType === "DELETE") {
            setRepEntries((prev) => prev.filter((r) => r.id !== (payload.old as RepEntry).id));
            return;
          }
          const row = payload.new as RepEntry;
          setRepEntries((prev) => {
            const exists = prev.find((r) => r.id === row.id);
            return exists ? prev.map((r) => (r.id === row.id ? row : r)) : [...prev, row];
          });
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "attendance", filter: `session_id=eq.${session.id}` },
        (payload) => {
          const row = payload.new as Attendance;
          setAttendance((prev) => {
            const exists = prev.find((a) => a.student_id === row.student_id);
            return exists
              ? prev.map((a) => (a.student_id === row.student_id ? row : a))
              : [...prev, row];
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session.id, supabase]);

  const repMap = useMemo(() => {
    const map = new Map<string, number>();
    repEntries.forEach((r) => map.set(`${r.exercise_id}:${r.student_id}`, r.reps));
    return map;
  }, [repEntries]);

  const attendanceMap = useMemo(() => {
    const map = new Map<string, boolean>();
    attendance.forEach((a) => map.set(a.student_id, a.present));
    return map;
  }, [attendance]);

  async function addExercise(e: React.FormEvent) {
    e.preventDefault();
    if (!newExercise.name.trim()) return;
    const { data, error } = await supabase
      .from("exercises")
      .insert({
        session_id: session.id,
        name: newExercise.name.trim(),
        target_note: newExercise.target_note.trim() || null,
        order_index: exercises.length,
      })
      .select()
      .single();
    if (!error && data) {
      setExercises((prev) => [...prev, data as Exercise]);
      setNewExercise({ name: "", target_note: "" });
    }
  }

  async function removeExercise(id: string) {
    if (!confirm("Remove this exercise? Any reps logged against it will be deleted too.")) return;
    await supabase.from("exercises").delete().eq("id", id);
    setExercises((prev) => prev.filter((e) => e.id !== id));
    setRepEntries((prev) => prev.filter((r) => r.exercise_id !== id));
  }

  async function toggleAttendance(studentId: string, present: boolean) {
    setAttendance((prev) => {
      const exists = prev.find((a) => a.student_id === studentId);
      return exists
        ? prev.map((a) => (a.student_id === studentId ? { ...a, present } : a))
        : [...prev, { session_id: session.id, student_id: studentId, present, checked_in_at: new Date().toISOString() }];
    });
    await supabase
      .from("attendance")
      .upsert({ session_id: session.id, student_id: studentId, present }, { onConflict: "session_id,student_id" });
  }

  async function setReps(exerciseId: string, studentId: string, reps: number) {
    setRepEntries((prev) => {
      const exists = prev.find((r) => r.exercise_id === exerciseId && r.student_id === studentId);
      return exists
        ? prev.map((r) => (r.exercise_id === exerciseId && r.student_id === studentId ? { ...r, reps } : r))
        : [
            ...prev,
            {
              id: `temp-${exerciseId}-${studentId}`,
              session_id: session.id,
              exercise_id: exerciseId,
              student_id: studentId,
              reps,
              recorded_at: new Date().toISOString(),
            },
          ];
    });
    await supabase
      .from("rep_entries")
      .upsert(
        { session_id: session.id, exercise_id: exerciseId, student_id: studentId, reps },
        { onConflict: "exercise_id,student_id" }
      );
  }

  async function toggleOpen() {
    const next = !isOpen;
    setIsOpen(next);
    await supabase.from("training_sessions").update({ is_open: next }).eq("id", session.id);
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
        <div>
          <h1 className="text-xl font-bold">{session.name}</h1>
          <p className="text-sm text-slate-500">
            {session.session_date} {session.start_time ?? ""}
            {session.duration_minutes ? ` · ${session.duration_minutes} min` : ""}
          </p>
          <span
            className={`mt-2 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
              isOpen ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-500"
            }`}
          >
            {isOpen ? "Open for check-in" : "Closed"}
          </span>
          <button onClick={toggleOpen} className="ml-2 text-xs text-brand hover:underline">
            {isOpen ? "Close session" : "Reopen session"}
          </button>
        </div>

        <div className="text-center">
          <p className="text-xs text-slate-500">Attendees join with</p>
          <p className="font-mono text-lg font-bold text-brand">{session.join_code}</p>
          {joinUrl && (
            <>
              <img
                alt="QR code to join session"
                className="mx-auto mt-1"
                width={120}
                height={120}
                src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(joinUrl)}`}
              />
              <a href={joinUrl} target="_blank" className="text-xs text-slate-500 underline">
                {joinUrl}
              </a>
            </>
          )}
        </div>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <h2 className="mb-3 font-semibold">Exercises</h2>
        <form onSubmit={addExercise} className="mb-3 flex flex-wrap gap-2">
          <input
            placeholder="Exercise name"
            value={newExercise.name}
            onChange={(e) => setNewExercise({ ...newExercise, name: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2"
            required
          />
          <input
            placeholder="Target (e.g. AMRAP 60s)"
            value={newExercise.target_note}
            onChange={(e) => setNewExercise({ ...newExercise, target_note: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2"
          />
          <button type="submit" className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-dark">
            Add exercise
          </button>
        </form>
        <ul className="flex flex-col gap-1">
          {exercises.map((ex) => (
            <li key={ex.id} className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-sm">
              <span>
                <span className="font-medium">{ex.name}</span>
                {ex.target_note && <span className="ml-2 text-slate-500">{ex.target_note}</span>}
              </span>
              <button onClick={() => removeExercise(ex.id)} className="text-xs text-red-600 hover:underline">
                Remove
              </button>
            </li>
          ))}
          {!exercises.length && <p className="text-sm text-slate-500">No exercises yet — add the workout above.</p>}
        </ul>
      </section>

      <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-4">
        <h2 className="mb-3 font-semibold">Attendance &amp; reps (updates live)</h2>
        {!exercises.length ? (
          <p className="text-sm text-slate-500">Add exercises above to start tracking reps.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-100 text-left text-xs uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2">Student</th>
                <th className="px-3 py-2">Present</th>
                {exercises.map((ex) => (
                  <th key={ex.id} className="px-3 py-2">
                    {ex.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id} className="border-t border-slate-100">
                  <td className="px-3 py-2 font-medium">{s.name}</td>
                  <td className="px-3 py-2">
                    <input
                      type="checkbox"
                      checked={attendanceMap.get(s.id) ?? false}
                      onChange={(e) => toggleAttendance(s.id, e.target.checked)}
                      className="h-4 w-4"
                    />
                  </td>
                  {exercises.map((ex) => (
                    <td key={ex.id} className="px-3 py-2">
                      <input
                        type="number"
                        min={0}
                        defaultValue={repMap.get(`${ex.id}:${s.id}`) ?? ""}
                        key={repMap.get(`${ex.id}:${s.id}`)}
                        onBlur={(e) => {
                          const val = e.target.value === "" ? 0 : Number(e.target.value);
                          if (val !== (repMap.get(`${ex.id}:${s.id}`) ?? 0)) setReps(ex.id, s.id, val);
                        }}
                        className="w-16 rounded border border-slate-200 px-2 py-1"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
