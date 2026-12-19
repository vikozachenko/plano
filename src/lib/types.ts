// Hand-written row types for the tables the UI uses (see supabase/migrations).

export type Locale = "uk" | "en";
export type ThemeMode = "light" | "dark" | "auto";

export type Profile = {
  id: string;
  display_name: string;
  locale: Locale;
  theme: ThemeMode;
  accent_color: string;
  week_starts_on: 0 | 1;
  avatar_url: string | null;
  timezone: string;
};

export type DayEntry = {
  id: string;
  user_id: string;
  date: string;
  bedtime: string | null;
  wake_time: string | null;
  sleep_hours: number | null;
  mood: number | null;
  energy: number | null;
  wellbeing: number | null;
  day_rating: number | null;
};

export type DayBlock = {
  id: string;
  date: string;
  start_time: string;
  end_time: string | null;
  title: string;
  color: string | null;
  category: string | null;
  done: boolean;
};

export type DayPriority = {
  id: string;
  date: string;
  title: string;
  done: boolean;
  position: number;
  due_time: string | null;
  color: string | null;
};

export type Habit = {
  id: string;
  title: string;
  description?: string | null;
  time_of_day?: string | null;
  emoji: string | null;
  image_url: string | null;
  color: string | null;
  schedule_days: number[];
  target_value: number | null;
  unit: string | null;
  start_date: string;
  archived: boolean;
  position: number;
};

export type HabitLog = {
  id: string;
  habit_id: string;
  date: string;
  done: boolean;
  value: number | null;
};

export type WeeklyReview = {
  id: string;
  user_id: string;
  week_start: string;
  wins: string | null;
  lessons: string | null;
  next_focus: string | null;
  rating: number | null;
};

export type PlanContent = {
  checklist: { id: string; text: string; done: boolean }[];
  links: { id: string; title: string; url: string }[];
};

export type Note = {
  id: string;
  title: string;
  kind: "note" | "plan" | "journal";
  content: PlanContent | Record<string, unknown>;
};

export type Quote = { id: string; text: string; author: string | null };

export type Routine = {
  id: string;
  title: string;
  kind: "morning" | "evening" | "custom";
  emoji: string | null;
  position: number;
};

export type RoutineStep = {
  id: string;
  routine_id: string;
  habit_id: string | null;
  title: string;
  step_time: string | null;
  duration_min: number | null;
  position: number;
};

export type RoutineLog = { id: string; step_id: string; date: string; done: boolean };
