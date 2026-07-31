"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Attendance, Payment, Student, TrainingSession } from "@/lib/types";

function firstOfMonth() {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10);
}
function today() {
  return new Date().toISOString().slice(0, 10);
}

export default function BillingClient({
  students,
  sessions,
  attendance,
  initialPayments,
}: {
  students: Student[];
  sessions: TrainingSession[];
  attendance: Attendance[];
  initialPayments: Payment[];
}) {
  const supabase = createClient();
  const [from, setFrom] = useState(firstOfMonth());
  const [to, setTo] = useState(today());
  const [payments, setPayments] = useState<Payment[]>(initialPayments);
  const [paymentForm, setPaymentForm] = useState<{ studentId: string | null; amount: string; note: string }>({
    studentId: null,
    amount: "",
    note: "",
  });

  const sessionPrice = (s: TrainingSession, defaultRate: number) => s.price_override ?? defaultRate;

  const rows = useMemo(() => {
    return students
      .filter((s) => s.active)
      .map((student) => {
        const attendedSessionIds = new Set(
          attendance.filter((a) => a.student_id === student.id && a.present).map((a) => a.session_id)
        );

        const periodSessions = sessions.filter(
          (s) => attendedSessionIds.has(s.id) && s.session_date >= from && s.session_date <= to
        );
        const periodBilled = periodSessions.reduce((sum, s) => sum + sessionPrice(s, student.default_rate), 0);

        const allAttendedSessions = sessions.filter((s) => attendedSessionIds.has(s.id));
        const lifetimeBilled = allAttendedSessions.reduce((sum, s) => sum + sessionPrice(s, student.default_rate), 0);
        const lifetimePaid = payments.filter((p) => p.student_id === student.id).reduce((sum, p) => sum + Number(p.amount), 0);
        const balance = lifetimeBilled - lifetimePaid;

        return {
          student,
          sessionsAttendedInPeriod: periodSessions.length,
          periodBilled,
          lifetimePaid,
          balance,
        };
      });
  }, [students, sessions, attendance, payments, from, to]);

  async function recordPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!paymentForm.studentId || !paymentForm.amount) return;
    const { data, error } = await supabase
      .from("payments")
      .insert({
        student_id: paymentForm.studentId,
        amount: Number(paymentForm.amount),
        note: paymentForm.note || null,
      })
      .select()
      .single();
    if (!error && data) {
      setPayments((prev) => [data as Payment, ...prev]);
      setPaymentForm({ studentId: null, amount: "", note: "" });
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div>
          <label className="block text-xs text-slate-500">From</label>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2" />
        </div>
        <div>
          <label className="block text-xs text-slate-500">To</label>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2" />
        </div>
        <p className="text-xs text-slate-500">
          "Billed this period" counts attended sessions with a date in this range. "Balance" is lifetime billed minus lifetime paid.
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-100 text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="px-3 py-2">Student</th>
              <th className="px-3 py-2">Sessions (period)</th>
              <th className="px-3 py-2">Billed (period)</th>
              <th className="px-3 py-2">Paid (lifetime)</th>
              <th className="px-3 py-2">Balance</th>
              <th className="px-3 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.student.id} className="border-t border-slate-100">
                <td className="px-3 py-2 font-medium">{r.student.name}</td>
                <td className="px-3 py-2">{r.sessionsAttendedInPeriod}</td>
                <td className="px-3 py-2">${r.periodBilled.toFixed(2)}</td>
                <td className="px-3 py-2">${r.lifetimePaid.toFixed(2)}</td>
                <td className={`px-3 py-2 font-semibold ${r.balance > 0 ? "text-red-600" : "text-green-600"}`}>
                  ${r.balance.toFixed(2)}
                </td>
                <td className="px-3 py-2 text-right">
                  <button
                    onClick={() => setPaymentForm({ studentId: r.student.id, amount: "", note: "" })}
                    className="text-xs text-brand hover:underline"
                  >
                    Record payment
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {paymentForm.studentId && (
        <form onSubmit={recordPayment} className="flex flex-wrap items-end gap-2 rounded-xl border border-slate-200 bg-white p-4">
          <p className="w-full text-sm font-medium">
            Recording payment for {students.find((s) => s.id === paymentForm.studentId)?.name}
          </p>
          <input
            type="number"
            step="0.01"
            placeholder="Amount ($)"
            value={paymentForm.amount}
            onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2"
            required
          />
          <input
            placeholder="Note (optional)"
            value={paymentForm.note}
            onChange={(e) => setPaymentForm({ ...paymentForm, note: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-2"
          />
          <button type="submit" className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-dark">
            Save payment
          </button>
          <button
            type="button"
            onClick={() => setPaymentForm({ studentId: null, amount: "", note: "" })}
            className="text-sm text-slate-500"
          >
            Cancel
          </button>
        </form>
      )}
    </div>
  );
}
