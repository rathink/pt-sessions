"use client";

import Link from "next/link";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { TrainingSession } from "@/lib/types";

function generateJoinCode(name: string) {
  const prefix = name
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 6)
    .toUpperCase() || "SESH";
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${suffix}`;
}

export default function SessionsClient({ initialSessions }: { initialSessions: TrainingSession[] }) {
  const supabase = createClient();
  const [sessions, setSessions] = useState<TrainingSession[]>(initialSessions);
  const [form, setForm] = useState({
    name: "",
    session_date: new Date().toISOString().slice(0, 10),
    start_time: "",
    duration_minutes: "",
    price_override: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function createSession(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    setError(null);
    const { data, error } = await supabase
      .from("training_sessions")
      .insert({
        name: form.name.trim(),
        session_date: form.session_date,
        start_time: form.start_time || null,
        duration_minutes: form.duration_minutes ? Number(form.duration_minutes) : null,
        price_override: form.price_override ? Number(form.price_override) : null,
        join_code: generateJoinCode(form.name),
      })
      .select()
      .single();
    setSaving(false);
    if (error) {
      setError(error.message);
      return;
    }
    setSessions((prev) => [data as TrainingSession, ...prev]);
    setForm({ ...form, name: "", start_time: "", duration_minutes: "", price_override: "" });
  }

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={createSession} className="grid gap-2 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-6">
        <input
          placeholder="Session name (e.g. Tue 6am Bootcamp)"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="rounded-lg border border-slate-300 px-3 py-2 sm:col-span-2"
          required
        />
        <input
          type="date"
          value={form.session_date}
          onChange={(e) => setForm({ ...form, session_date: e.target.value })}
          className="rounded-lg border border-slate-300 px-3 py-2"
          required
        />
        <input
          type="time"
          value={form.start_time}
          onChange={(e) => setForm({ ...form, start_time: e.target.value })}
          className="rounded-lg border border-slate-300 px-3 py-2"
        />
        <input
          type="number"
          placeholder="Duration (min)"
          value={form.duration_minutes}
          onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })}
          className="rounded-lg border border-slate-300 px-3 py-2"
        />
        <input
          type="number"
          step="0.01"
          placeholder="Price override ($)"
          value={form.price_override}
          onChange={(e) => setForm({ ...form, price_override: e.target.value })}
          className="rounded-lg border border-slate-300 px-3 py-2"
        />
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-brand px-4 py-2 font-medium text-white hover:bg-brand-dark disabled:opacity-60 sm:col-span-6"
        >
          {saving ? "Creating..." : "Create session"}
        </button>
      </form>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <ul className="flex flex-col gap-2">
        {sessions.map((s) => (
          <li key={s.id}>
            <Link
              href={`/admin/sessions/${s.id}`}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 hover:border-brand"
            >
              <div>
                <div className="font-medium">{s.name}</div>
                <div className="text-xs text-slate-500">
                  {s.session_date} {s.start_time ?? ""} {s.duration_minutes ? `· ${s.duration_minutes} min` : ""}
                </div>
              </div>
              <div className="text-right text-xs text-slate-500">
                join code
                <div className="font-mono text-sm font-semibold text-brand">{s.join_code}</div>
              </div>
            </Link>
          </li>
        ))}
        {!sessions.length && <p className="text-sm text-slate-500">No sessions yet — create your first one above.</p>}
      </ul>
    </div>
  );
}
