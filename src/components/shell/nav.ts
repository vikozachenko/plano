import {
  BarChart3, BookOpen, CalendarDays, CheckCircle2, ClipboardList, Dumbbell, FolderKanban,
  GraduationCap, Heart, Home, Settings, StickyNote, Target, Trophy, Gem, Flower2, PiggyBank, type LucideIcon,
} from "lucide-react";
import type { Key } from "@/i18n/dict";

export type NavItem = { href: string; key: Key; icon: LucideIcon };

export const NAV: NavItem[] = [
  { href: "/", key: "nav.home", icon: Home },
  { href: "/plan", key: "nav.plan", icon: ClipboardList },
  { href: "/tasks", key: "nav.tasks", icon: CheckCircle2 },
  { href: "/habits", key: "nav.habits", icon: Heart },
  { href: "/projects", key: "nav.projects", icon: FolderKanban },
  { href: "/goals", key: "nav.goals", icon: Target },
  { href: "/bucket", key: "nav.bucket", icon: Gem },
  { href: "/boards", key: "nav.boards", icon: Flower2 },
  { href: "/media", key: "nav.media", icon: PiggyBank },
  { href: "/challenges", key: "nav.challenges", icon: Trophy },
  { href: "/workouts", key: "nav.workouts", icon: Dumbbell },
  { href: "/library", key: "nav.library", icon: BookOpen },
  { href: "/learning", key: "nav.learning", icon: GraduationCap },
  { href: "/calendar", key: "nav.calendar", icon: CalendarDays },
  { href: "/notes", key: "nav.notes", icon: StickyNote },
  { href: "/analytics", key: "nav.analytics", icon: BarChart3 },
  { href: "/settings", key: "nav.settings", icon: Settings },
];

/** Bottom bar on phones shows these; everything else is under "More". */
export const MOBILE_MAIN = ["/", "/plan", "/habits", "/goals"];

/** Sidebar sections. `null` title = no header (top of the list). */
export const GROUPS: { key: Key | null; items: string[] }[] = [
  { key: null, items: ["/"] },
  { key: "nav.g.plan", items: ["/plan", "/tasks", "/projects", "/goals", "/challenges"] },
  { key: "nav.g.daily", items: ["/habits", "/notes", "/calendar"] },
  { key: "nav.g.me", items: ["/learning", "/library", "/workouts", "/bucket", "/boards", "/media"] },
  { key: "nav.g.overview", items: ["/analytics", "/settings"] },
];
