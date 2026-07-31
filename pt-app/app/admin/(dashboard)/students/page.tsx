import { createClient } from "@/lib/supabase/server";
import StudentsClient from "./StudentsClient";

export default async function StudentsPage() {
  const supabase = createClient();
  const { data: students } = await supabase
    .from("students")
    .select("*")
    .order("active", { ascending: false })
    .order("name", { ascending: true });

  return (
    <div>
      <h1 className="mb-4 text-xl font-bold">Students</h1>
      <StudentsClient initialStudents={students ?? []} />
    </div>
  );
}
