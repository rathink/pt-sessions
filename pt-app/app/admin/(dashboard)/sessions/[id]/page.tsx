import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import SessionDetailClient from "./SessionDetailClient";

export default async function SessionDetailPage({ params }: { params: { id: string } }) {
  const supabase = createClient();

  const [{ data: session }, { data: exercises }, { data: students }, { data: attendance }, { data: repEntries }] =
    await Promise.all([
      supabase.from("training_sessions").select("*").eq("id", params.id).single(),
      supabase.from("exercises").select("*").eq("session_id", params.id).order("order_index"),
      supabase.from("students").select("*").eq("active", true).order("name"),
      supabase.from("attendance").select("*").eq("session_id", params.id),
      supabase.from("rep_entries").select("*").eq("session_id", params.id),
    ]);

  if (!session) notFound();

  return (
    <SessionDetailClient
      session={session}
      initialExercises={exercises ?? []}
      students={students ?? []}
      initialAttendance={attendance ?? []}
      initialRepEntries={repEntries ?? []}
    />
  );
}
