import { createClient } from "@/lib/supabase/server";
import BillingClient from "./BillingClient";

export default async function BillingPage() {
  const supabase = createClient();

  const [{ data: students }, { data: sessions }, { data: attendance }, { data: payments }] = await Promise.all([
    supabase.from("students").select("*").order("name"),
    supabase.from("training_sessions").select("*").order("session_date"),
    supabase.from("attendance").select("*"),
    supabase.from("payments").select("*").order("paid_date", { ascending: false }),
  ]);

  return (
    <div>
      <h1 className="mb-4 text-xl font-bold">Billing</h1>
      <BillingClient
        students={students ?? []}
        sessions={sessions ?? []}
        attendance={attendance ?? []}
        initialPayments={payments ?? []}
      />
    </div>
  );
}
