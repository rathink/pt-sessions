"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Student } from "@/lib/types";

export default function StudentsClient({ initialStudents }: { initialStudents: Student[] }) {
  const supabase = createClient();
  const [students, setStudents] = useState<Student[]>(initialStudents);
  const [form, setForm] = useState({ name: "", email: "", phone: "", default_rate: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function addStudent(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    setError(null);
    const { data, error } = await supabase
      .from("students")
      .insert({
        name: form.name.trim(),
        email: form.email.trim() || null,
        phone: form.phone.trim() || null,
        default_rate: form.default_rate ? Number(form.default_rate) : 0,
      })
      .select()
      .single();
    setSaving(false);
    if (error) {
      setError(error.message);
      return;
    }
    setStudents((prev) => [...prev, data as Student].sort((a, b) => a.name.localeCompare(b.name)));
    setForm({ name: "", email: "", phone: "", default_rate: "" });
  }

  async function updateStudent(id: string, patch: Partial<Student>) {
    setStudents((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
    const { error } = await supabase.from("students").update(patch).eq("id", id);
    if (error) setError(error.message);
  }

  async function removeStudent(id: string) {
    if (!confirm("Remove this student? Their history stays on record but they'll be marked inactive.")) return;
    await updateStudent(id, { active: false });
  }

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={addStudent} className="grid gap-2 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-5">
        <input
          placeholder="Name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="rounded-lg border border-slate-300 px-3 py-2 sm:col-span-1"
          required
        />
        <input
          placeholder="Email (optional)"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className="rounded-lg border border-slate-300 px-3 py-2 sm:col-span-1"
        />
        <input
          placeholder="Phone (optional)"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
          className="rounded-lg border border-slate-300 px-3 py-2 sm:col-span-1"
        />
        <input
          placeholder="Rate per session ($)"
          type="number"
          step="0.01"
          value={form.default_rate}
          onChange={(e) => setForm({ ...form, default_rate: e.target.value })}
          className="rounded-lg border border-slate-300 px-3 py-2 sm:col-span-1"
        />
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-brand px-4 py-2 font-medium text-white hover:bg-brand-dark disabled:opacity-60 sm:col-span-1"
        >
          {saving ? "Adding..." : "Add student"}
        </button>
      </form>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-100 text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="px-3 py-2">Name</th>
              <th className="px-3 py-2">Email</th>
              <th className="px-3 py-2">Phone</th>
              <th className="px-3 py-2">Rate / session</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {students.map((s) => (
              <tr key={s.id} className={`border-t border-slate-100 ${!s.active ? "opacity-50" : ""}`}>
                <td className="px-3 py-2 font-medium">{s.name}</td>
                <td className="px-3 py-2">{s.email}</td>
                <td className="px-3 py-2">{s.phone}</td>
                <td className="px-3 py-2">
                  <input
                    type="number"
                    step="0.01"
                    defaultValue={s.default_rate}
                    onBlur={(e) => {
                      const val = Number(e.target.value);
                      if (val !== s.default_rate) updateStudent(s.id, { default_rate: val });
                    }}
                    className="w-24 rounded border border-slate-200 px-2 py-1"
                  />
                </td>
                <td className="px-3 py-2">{s.active ? "Active" : "Inactive"}</td>
                <td className="px-3 py-2 text-right">
                  {s.active ? (
                    <button onClick={() => removeStudent(s.id)} className="text-red-600 hover:underline">
                      Remove
                    </button>
                  ) : (
                    <button onClick={() => updateStudent(s.id, { active: true })} className="text-brand hover:underline">
                      Reactivate
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
