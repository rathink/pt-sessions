import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import JoinClient from "./JoinClient";

export default async function JoinSessionPage({ params }: { params: { code: string } }) {
  const supabase = createClient();

  const { data: session } = await supabase
    .from("training_sessions")
    .select("*")
    .eq("join_code", params.code)
    .single();

  if (!session) notFound();

  const [{ data: exercises }, { data: roster }] = await Promise.all([
    supabase.from("exercises").select("*").eq("session_id", session.id).order("order_index"),
    supabase.from("public_roster").select("*").order("name"),
  ]);

  return <JoinClient session={session} initialExercises={exercises ?? []} roster={roster ?? []} />;
}
