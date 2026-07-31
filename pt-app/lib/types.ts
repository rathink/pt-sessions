export type Student = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  default_rate: number;
  active: boolean;
  notes: string | null;
  created_at: string;
};

export type TrainingSession = {
  id: string;
  name: string;
  session_date: string; // YYYY-MM-DD
  start_time: string | null;
  duration_minutes: number | null;
  notes: string | null;
  price_override: number | null;
  join_code: string;
  is_open: boolean;
  created_at: string;
};

export type Exercise = {
  id: string;
  session_id: string;
  name: string;
  order_index: number;
  target_note: string | null;
  created_at: string;
};

export type Attendance = {
  session_id: string;
  student_id: string;
  present: boolean;
  checked_in_at: string;
};

export type RepEntry = {
  id: string;
  session_id: string;
  exercise_id: string;
  student_id: string;
  reps: number;
  recorded_at: string;
};

export type Payment = {
  id: string;
  student_id: string;
  amount: number;
  paid_date: string;
  note: string | null;
  created_at: string;
};
