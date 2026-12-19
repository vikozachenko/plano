# Plano — персональний планер

Next.js 16 + Supabase + Vercel. Інтерфейс UA/EN, світла й темна тема.

## Запуск
1. `npm install`
2. Скопіюй `.env.example` у `.env.local` і встав URL та publishable key зі Supabase.
3. У Supabase → SQL Editor виконай по черзі `supabase/migrations/0001_init.sql` і `0002_priorities_time_color.sql`.
4. Supabase → Authentication → Providers: увімкни Email (і Google, коли будеш готова).
5. `npm run dev`

Без бази можна глянути інтерфейс з демо-даними: `NEXT_PUBLIC_DEMO=1 npm run dev`.

## Деплой на Vercel
Add New → Project → імпортуй цей репозиторій → додай змінні `NEXT_PUBLIC_SUPABASE_URL` і `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` → Deploy.
Потім у Supabase → Authentication → URL Configuration вкажи Site URL (адреса Vercel) і Redirect URL `https://ТВІЙ-ДОМЕН/auth/callback`.
