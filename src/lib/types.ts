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
  notify_tasks?: boolean;
  notify_morning_checkin?: boolean;
  notify_daily_summary?: boolean;
  yearly_book_goal?: number;
  weekly_learning_goal_hours?: number;
  daily_workout_goal_min?: number;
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

export type Quote = { id: string; text: string; author: string | null; image_url?: string | null };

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

export type LifeArea = { id: string; name: string; emoji: string | null; color: string | null; position: number };

export type Goal = {
  id: string;
  area_id: string | null;
  year: number;
  title: string;
  description: string | null;
  status: "planned" | "active" | "paused" | "done" | "dropped";
  priority: number;
  target_value: number | null;
  current_value: number;
  unit: string | null;
  target_date: string | null;
};

export type Milestone = { id: string; goal_id: string; title: string; done: boolean; due_date: string | null; position: number };

export type WheelSnapshot = { id: string; taken_on: string; note: string | null };
export type WheelScore = { id: string; snapshot_id: string; area_id: string; score: number };

export type VisionBoard = { id: string; year: number; title: string };
export type VisionItem = {
  id: string; board_id: string; type: "image" | "text" | "sticker";
  image_url: string | null; text: string | null; style: Record<string, unknown>;
  x: number; y: number; width: number; height: number; rotation: number; z_index: number;
};

export type Project = {
  id: string; title: string; description: string | null; emoji: string | null; cover_url: string | null;
  color: string | null; category: string | null; status: "idea" | "active" | "paused" | "done" | "archived";
  start_date: string | null; deadline: string | null; position: number;
};
export type ProjectTask = { id: string; project_id: string; title: string; done: boolean; due_date: string | null; position: number };
export type LinkRow = { id: string; entity_type: string; entity_id: string | null; title: string; url: string };

export type Challenge = {
  id: string; title: string; description: string | null; emoji: string | null; image_url: string | null;
  start_date: string; duration_days: number; target_value: number | null; unit: string | null;
  status: "planned" | "active" | "done" | "failed";
};
export type ChallengeLog = { id: string; challenge_id: string; date: string; done: boolean; value: number | null };

export type BucketCategory = { id: string; name: string; emoji: string | null; color: string | null; position: number };
export type BucketStatus = "wanted" | "dream" | "planned" | "saving" | "buy_now" | "in_progress" | "done";
export type BucketItem = {
  id: string; category_id: string | null; kind: "bucket" | "wish"; title: string; description: string | null;
  image_url: string | null; status: BucketStatus; priority: number; price: number | null; currency: string | null;
  url: string | null; target_date: string | null; done_at: string | null; created_at: string;
};

export type Book = {
  id: string; title: string; author: string | null; cover_url: string | null; status: "want" | "reading" | "finished" | "dropped";
  format: "paper" | "ebook" | "audio" | null; rating: number | null; pages: number | null; current_page: number;
  started_on: string | null; target_finish_on: string | null; finished_on: string | null; genre: string | null;
  spine_color: string | null; summary: string | null; created_at: string;
};
export type ReadingLog = { id: string; book_id: string; date: string; pages: number | null; minutes: number | null };

export type LearningTopic = {
  id: string; title: string; description: string | null; emoji: string | null; cover_url: string | null; color: string | null;
  status: "planned" | "learning" | "paused" | "done"; goal_hours: number | null; progress: number;
};
export type LearningSession = {
  id: string; topic_id: string; date: string; minutes: number; what: string | null;
  category: "course" | "practice" | "book" | "video" | "other" | null; created_at?: string;
};
export type LearningResource = {
  id: string; topic_id: string; type: "link" | "course" | "book" | "video" | "article"; title: string; url: string | null;
  status: "todo" | "doing" | "done"; progress: number;
};

export type Workout = {
  id: string; date: string; type: string; title: string | null; duration_min: number | null; calories: number | null;
  avg_heart_rate: number | null; status: "planned" | "done"; note: string | null;
};
export type WorkoutExercise = { id: string; workout_id: string; name: string; duration_min: number | null; done: boolean; position: number };
export type Task = {
  id: string; title: string; notes: string | null; status: "todo" | "doing" | "done"; priority: number; category: string | null;
  due_date: string | null; project_id: string | null; position: number; done_at: string | null; created_at: string;
};

export type CalEvent = {
  id: string; title: string; description: string | null; start_at: string; end_at: string | null; all_day: boolean;
  category: "event" | "deadline" | "personal"; color: string | null; location: string | null;
  google_event_id?: string | null; source?: "local" | "google";
};
export type NoteRow = {
  id: string; title: string; emoji: string | null; content: { html?: string; images?: string[] } | null;
  kind: "note" | "plan" | "journal"; tags: string[]; pinned: boolean; created_at: string; updated_at: string;
};

export type MediaItem = {
  id: string; url: string; platform: string | null; kind: "video" | "audio" | "social" | "link";
  title: string | null; author: string | null; thumb: string | null; collection: string | null; note: string | null;
  favorite: boolean; seen: boolean; created_at: string;
};
