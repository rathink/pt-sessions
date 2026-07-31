import { createClient } from "@/lib/supabase/server";
import SessionsClient from "./SessionsClient";

export default async function SessionsPage() {
  const supabase = createClient();
  const { data: sessions } = await supabase
    .from("training_sessions")
    .select("*")
    .order("session_date", { ascending: false });

  return (
    <div>
      <h1 className="mb-4 text-xl font-bold">Sessions</h1>
      <SessionsClient initialSessions={sessions ?? []} />
    </div>
  );
}
