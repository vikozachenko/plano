import { addDays, subDays } from "date-fns";
import { iso, weekStartOf } from "@/lib/dates";

// Sample data for demo mode (NEXT_PUBLIC_DEMO=1). Never used with real Supabase.
type Row = Record<string, unknown>;

const BLUE = "#52a2ff";
const VIOLET = "#b885ff";
const PINK = "#ff7baf";
const CYAN = "#4be3e3";

export function buildSeed(): Record<string, Row[]> {
  const today = new Date();
  const t = iso(today);
  const ws = weekStartOf(today, 1);
  const day = (i: number) => iso(addDays(ws, i));
  let n = 0;
  const id = () => `demo-${++n}`;

  const blocks: Row[] = [
    ["08:30", "09:15", "Ранкова рутина & кава ☕", VIOLET, "personal", true],
    ["10:00", "11:15", "Командний дзвінок (Daily UI) 👥", BLUE, "work", true],
    ["11:30", "13:00", "Робота над дизайном планера 🎨", VIOLET, "work", true],
    ["13:00", "14:00", "Обід & прогулянка 🌿", CYAN, "health", true],
    ["14:30", "16:00", "Фокус-сесія: Plano UI 💻", BLUE, "work", false],
    ["16:30", "17:30", "Спорт / розтяжка 🧘", CYAN, "health", false],
    ["18:00", "19:15", "Вечірній чек-ін & планування", VIOLET, "personal", false],
    ["20:00", "21:30", "Відпочинок / книга 📖", PINK, "personal", false],
  ].map(([s, e, title, color, category, done]) => ({
    id: id(), date: t, start_time: `${s}:00`, end_time: `${e}:00`, title, color, category, done,
  }));

  // a lighter schedule for the other days of this week
  const weekTemplate: [number, string, string, string, string, string][] = [
    [0, "09:00", "10:00", "Кава & Фокус", BLUE, "work"],
    [0, "14:00", "15:30", "UI/UX Дизайн", VIOLET, "study"],
    [0, "18:00", "19:00", "Спорт", CYAN, "health"],
    [1, "09:30", "10:30", "Аналіз фідбеку", VIOLET, "work"],
    [1, "11:00", "12:30", "Дизайн-сесія", VIOLET, "work"],
    [1, "15:00", "16:30", "Рев'ю прототипу", BLUE, "work"],
    [1, "19:00", "20:00", "Англійська", BLUE, "study"],
    [2, "10:00", "11:00", "Стендап", BLUE, "work"],
    [2, "11:30", "13:00", "Робота над Plano", BLUE, "work"],
    [2, "16:00", "17:30", "Зустріч з клієнтом", CYAN, "work"],
    [3, "09:00", "11:00", "Фокус: Концепт", BLUE, "work"],
    [3, "13:00", "14:00", "Обід з колегою", BLUE, "personal"],
    [3, "15:30", "17:00", "Тестування UI", BLUE, "work"],
    [4, "10:00", "12:00", "Синк команди", BLUE, "work"],
    [4, "13:30", "14:30", "Ретроспектива", BLUE, "work"],
    [4, "17:00", "18:30", "Фіналізація тижня", VIOLET, "work"],
    [5, "10:00", "11:00", "Прогулянка", CYAN, "health"],
    [5, "14:00", "16:00", "Особистий час", PINK, "personal"],
    [5, "16:00", "17:00", "Вечеря", VIOLET, "personal"],
  ];
  weekTemplate.forEach(([d, s, e, title, color, category]) => {
    if (day(d) === t) return;
    blocks.push({
      id: id(), date: day(d), start_time: `${s}:00`, end_time: `${e}:00`, title, color, category,
      done: day(d) < t,
    });
  });
  blocks.push({ id: id(), date: day(6), start_time: "11:00:00", end_time: "13:00:00", title: "Йога & Релакс", color: VIOLET, category: "health", done: false });
  blocks.push({ id: id(), date: day(6), start_time: "16:00:00", end_time: "17:00:00", title: "Огляд тижня 📝", color: VIOLET, category: "personal", done: false });

  const priorities: Row[] = [
    { id: id(), date: t, title: "Фіналізувати дизайн Головної", done: true, position: 0, due_time: "11:00:00", color: VIOLET },
    { id: id(), date: t, title: "Підготувати презентацію для команди", done: false, position: 1, due_time: "15:30:00", color: PINK },
    { id: id(), date: t, title: "Затвердити структуру планера", done: false, position: 2, due_time: "18:30:00", color: CYAN },
  ];

  const habitDefs = [
    ["Вода", "💧", 2, "л", BLUE],
    ["Прогулянка", "👟", 8000, "кроків", CYAN],
    ["Читання", "📚", 20, "сторінок", PINK],
    ["Медитація", "🧘", 10, "хв", VIOLET],
    ["Англійська", "🇬🇧", 15, "хв", BLUE],
  ] as const;
  const habits: Row[] = habitDefs.map(([title, emoji, target, unit, color], i) => ({
    id: `habit-${i}`, title, emoji, image_url: null, color, schedule_days: [1, 2, 3, 4, 5, 6, 7],
    target_value: target, unit, start_date: iso(subDays(today, 400)), archived: false, position: i,
  }));
  const logs: Row[] = [];
  for (let back = 1; back <= 380; back++) {
    const d = iso(subDays(today, back));
    habits.forEach((h, i) => {
      if ((back * 3 + i * 5 + Math.floor(back / 9)) % 7 < 5 - (back > 200 ? 1 : 0)) logs.push({ id: id(), habit_id: h.id, date: d, done: true, value: i === 2 ? 12 + ((back * 7) % 14) : h.target_value });
    });
  }
  logs.push(
    { id: id(), habit_id: "habit-0", date: t, done: true, value: 1.6 },
    { id: id(), habit_id: "habit-1", date: t, done: true, value: 8200 },
    { id: id(), habit_id: "habit-2", date: t, done: true, value: 20 },
  );

  return {
    profiles: [{
      id: "demo", display_name: "Віка", locale: "uk", theme: "light", accent_color: "#52a2ff",
      week_starts_on: 1, avatar_url: null, timezone: "Europe/Kyiv",
    }],
    day_entries: [{
      id: id(), user_id: "demo", date: t, bedtime: "23:30:00", wake_time: "07:30:00", sleep_hours: 8,
      mood: 85, energy: 78, wellbeing: 92, day_rating: 80,
    }],
    day_blocks: blocks,
    day_priorities: priorities,
    habits,
    habit_logs: logs,
    life_areas: [
      ["Здоров'я", "🌿", "#4be3e3"], ["Кар'єра", "💼", "#52a2ff"], ["Фінанси", "💰", "#ff7baf"], ["Сім'я", "🏡", "#ffa36b"],
      ["Друзі", "🫶", "#b885ff"], ["Розвиток", "🌍", "#52a2ff"], ["Відпочинок", "🧘", "#4be3e3"], ["Оточення", "🛋️", "#ff7baf"],
    ].map(([name, emoji, color], i) => ({ id: `area-${i}`, name, emoji, color, position: i })),
    goals: [
      { id: "g-1", area_id: "area-1", year: today.getFullYear(), title: "Запустити онлайн-планер Plano UI", description: null, status: "active", priority: 1, target_value: null, current_value: 0, unit: null, target_date: `${today.getFullYear()}-12-31`, created_at: "2026-01-01" },
      { id: "g-2", area_id: "area-0", year: today.getFullYear(), title: "Регулярні тренування 3 рази на тиждень & гнучкість", description: null, status: "active", priority: 2, target_value: 100, current_value: 38, unit: "занять йоги", target_date: `${today.getFullYear()}-12-31`, created_at: "2026-01-02" },
      { id: "g-3", area_id: "area-2", year: today.getFullYear(), title: "Сформувати фінансову подушку", description: null, status: "active", priority: 2, target_value: null, current_value: 0, unit: null, target_date: `${today.getFullYear()}-12-31`, created_at: "2026-01-03" },
    ],
    goal_milestones: [
      ["g-1", "Розробити дизайн-систему", true], ["g-1", "Створити MVP та провести бета-тест", true], ["g-1", "Запустити маркетингову кампанію", false], ["g-1", "5 000 перших активних користувачів", false],
      ["g-3", "Закрити річні накопичення", true], ["g-3", "Відкрити інвест-рахунок", false],
    ].map(([goal_id, title, done], i) => ({ id: `gm-${i}`, goal_id, title, done, due_date: null, position: i })),
    wheel_snapshots: [{ id: "ws-2", taken_on: iso(subDays(today, 30)), note: null }, { id: "ws-1", taken_on: t, note: null }],
    wheel_scores: [
      ...[8, 7, 6, 8, 6, 7, 5, 7].map((score, i) => ({ id: `wsc-a${i}`, snapshot_id: "ws-1", area_id: `area-${i}`, score })),
      ...[6, 6, 5, 7, 6, 5, 4, 6].map((score, i) => ({ id: `wsc-b${i}`, snapshot_id: "ws-2", area_id: `area-${i}`, score })),
    ],
    vision_boards: [{ id: "vb-1", year: today.getFullYear(), title: "Борд бажань" }],
    vision_items: [
      { id: "vi-1", board_id: "vb-1", type: "text", image_url: null, text: "Спокій, фокус та гармонія ☕", style: {}, x: 6, y: 58, width: 30, height: 12, rotation: -3, z_index: 1 },
      { id: "vi-2", board_id: "vb-1", type: "text", image_url: null, text: "Подорожі ✨", style: {}, x: 40, y: 20, width: 26, height: 12, rotation: 2, z_index: 2 },
      { id: "vi-3", board_id: "vb-1", type: "text", image_url: null, text: "Just start", style: {}, x: 68, y: 66, width: 24, height: 12, rotation: 4, z_index: 3 },
    ],
    projects: [
      { id: "p-1", title: "Дизайн онлайн-планера Plano", description: "Розробка інтерфейсу веб-застосунку для онлайн-планера: головна сторінка, календар, проєкти та check-in модулі в Apple Liquid Glass стилі.", emoji: "🎨", cover_url: null, color: "#b885ff", category: "Дизайн", status: "active", start_date: null, deadline: `${today.getFullYear()}-12-25`, position: 0, created_at: "2026-01-01" },
      { id: "p-2", title: "Запуск маркетингової кампанії", description: null, emoji: "📣", cover_url: null, color: "#ff7baf", category: "Маркетинг", status: "active", start_date: null, deadline: `${today.getFullYear() + 1}-01-12`, position: 1, created_at: "2026-01-02" },
      { id: "p-3", title: "Курс UI/UX Design Pro", description: null, emoji: "📚", cover_url: null, color: "#4be3e3", category: "Навчання", status: "active", start_date: null, deadline: `${today.getFullYear() + 1}-01-20`, position: 2, created_at: "2026-01-03" },
      { id: "p-4", title: "Ребрендинг веб-сайту", description: null, emoji: "🌐", cover_url: null, color: "#52a2ff", category: "Дизайн", status: "idea", start_date: null, deadline: `${today.getFullYear() + 1}-02-05`, position: 3, created_at: "2026-01-04" },
    ],
    project_tasks: [
      ["p-1", "Створити UI-кіт та кольорову палітру", true], ["p-1", "Розробити головну сторінку (Dashboard)", true], ["p-1", "Прототипувати модуль Check-in", true],
      ["p-1", "Деталізувати екран «Проєкти»", false], ["p-1", "Підготувати екрани для темної теми", false], ["p-1", "Передати макети в розробку", false],
      ["p-2", "Написати контент-план", true], ["p-2", "Налаштувати рекламний кабінет", false], ["p-2", "Запустити перші креативи", false],
      ["p-3", "Модуль 1–6", true], ["p-3", "Фінальний проєкт", false],
    ].map(([project_id, title, done], i) => ({ id: `pt-${i}`, project_id, title, done, due_date: null, position: i })),
    links: [
      { id: "l-1", entity_type: "project", entity_id: "p-1", title: "Figma: Plano UI", url: "https://figma.com" },
    ],
    challenges: [
      { id: "c-1", title: "30 днів без цукру", description: "Жодного доданого цукру протягом місяця.", emoji: "🚫", image_url: null, start_date: iso(subDays(today, 21)), duration_days: 30, target_value: null, unit: null, status: "active", created_at: "2026-01-01" },
      { id: "c-2", title: "30 днів ранкової йоги", description: "Щоранку о 07:15 виконувати 20–30 хвилин йоги для енергії, гнучкості та спокою.", emoji: "🧘", image_url: null, start_date: iso(subDays(today, 17)), duration_days: 30, target_value: 25, unit: "хв", status: "active", created_at: "2026-01-02" },
      { id: "c-3", title: "30 днів читання (20 ст/день)", description: null, emoji: "📚", image_url: null, start_date: iso(subDays(today, 26)), duration_days: 30, target_value: 20, unit: "стор.", status: "active", created_at: "2026-01-03" },
    ],
    challenge_logs: [
      ...Array.from({ length: 18 }, (_, i) => ({ id: `cl-a${i}`, challenge_id: "c-2", date: iso(subDays(today, 17 - i)), done: i !== 5 && i !== 11, value: 25 })),
      ...Array.from({ length: 22 }, (_, i) => ({ id: `cl-b${i}`, challenge_id: "c-1", date: iso(subDays(today, 21 - i)), done: i % 7 !== 3, value: null })),
      ...Array.from({ length: 25 }, (_, i) => ({ id: `cl-c${i}`, challenge_id: "c-3", date: iso(subDays(today, 26 - i)), done: i % 6 !== 4, value: 20 })),
    ],
    routines: [
      { id: "r-morning", title: "Ранкова", kind: "morning", emoji: "🌅", position: 0 },
      { id: "r-evening", title: "Вечірня", kind: "evening", emoji: "🌙", position: 1 },
    ],
    routine_steps: [
      { id: "rs-1", routine_id: "r-morning", habit_id: "habit-0", title: "Склянка води з лимоном 💧", step_time: "07:15:00", position: 0 },
      { id: "rs-2", routine_id: "r-morning", habit_id: "habit-3", title: "Легка розминка & розтяжка 🧘", step_time: "07:25:00", position: 1 },
      { id: "rs-3", routine_id: "r-morning", habit_id: null, title: "Контрастний душ 🚿", step_time: "07:55:00", position: 2 },
      { id: "rs-4", routine_id: "r-morning", habit_id: null, title: "Сніданок та вітаміни ☕", step_time: "08:10:00", position: 3 },
      { id: "rs-5", routine_id: "r-morning", habit_id: null, title: "Планування дня в Plano 📝", step_time: "08:35:00", position: 4 },
      { id: "rs-6", routine_id: "r-evening", habit_id: "habit-2", title: "Читання перед сном 📚", step_time: "21:30:00", position: 0 },
    ],
    routine_logs: [
      { id: "rl-1", step_id: "rs-1", date: t, done: true },
      { id: "rl-2", step_id: "rs-2", date: t, done: true },
      { id: "rl-3", step_id: "rs-3", date: t, done: true },
    ],
    weekly_reviews: [{
      id: id(), user_id: "demo", week_start: iso(ws),
      wins: "Завершила головний дизайн Plano, провела 4 тренування, впровадила трекер звичок",
      lessons: "Краще планувати фокусні блоки до 12:00, робити короткі перерви між дзвінками",
      next_focus: "Тестування прототипів, запуск бета-версії планера", rating: 96,
    }],
    notes: [{
      id: id(), user_id: "demo", title: "Мій план", kind: "plan",
      content: {
        checklist: [
          { id: "c1", text: "Здати UI-макети розробникам", done: true },
          { id: "c2", text: "Підготувати презентацію концепту", done: true },
          { id: "c3", text: "Оновити спринт у Jira / Документи", done: false },
          { id: "c4", text: "Перевірити адаптивність дизайну", done: false },
        ],
        links: [
          { id: "l1", title: "Специфікація Plano UI", url: "https://example.com/spec" },
          { id: "l2", title: "Макети в Figma", url: "https://figma.com" },
        ],
      },
    }],
    quotes: [],
    tasks: [],
    focus_sessions: [],
  };
}
