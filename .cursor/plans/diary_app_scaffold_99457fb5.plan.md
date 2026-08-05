---
name: Diary App Scaffold
overview: Build a Next.js diary app with Supabase auth/storage, day-centric logging for thoughts, todos, expenses, and media (photo/video/voice), styled in a pure dark black theme.
todos:
  - id: scaffold
    content: Scaffold Next.js + Tailwind + Supabase clients, middleware, env example
    status: completed
  - id: schema
    content: "Write Supabase SQL migration: tables, RLS, storage policies, profile trigger"
    status: completed
  - id: auth
    content: Build login/signup pages and protected app shell
    status: completed
  - id: day-hub
    content: Build day hub with date navigation and four panels
    status: completed
  - id: media
    content: Implement image/video upload, camera snap, and voice recorder → Storage
    status: completed
  - id: theme
    content: Apply black theme, fonts, and light motion polish
    status: completed
isProject: false
---

# Daylogue — Next.js + Supabase Diary App

## Product shape

A personal daily log organized around **one selected day**. Each day can hold:

- Thoughts (text diary entries)
- Todos (per-day checklist)
- Expenses (amount, note, optional category)
- Media logs (image snap/upload, video upload, voice recording)

**Defaults locked in:**
- Auth: email + password (Supabase Auth)
- Currency: USD (stored as numeric amount; symbol in UI only)
- App name: **Daylogue**
- Stack: Next.js 15 (App Router) + TypeScript + Tailwind + Supabase SSR

## Architecture

```mermaid
flowchart TB
  subgraph client [Next.js App]
    AuthUI[Login / Signup]
    DayView[Day Hub]
    Modules[Thoughts / Todos / Expenses / Media]
  end
  subgraph supabase [Supabase]
    Auth[Auth]
    DB[(Postgres + RLS)]
    Storage[Storage buckets]
  end
  AuthUI --> Auth
  DayView --> DB
  Modules --> DB
  Modules -->|photo video voice| Storage
```

Day hub is the main screen: date picker + four sections for that date. Media files go to private Storage; metadata rows live in Postgres with RLS so users only see their own data.

## Supabase schema

SQL migration in `supabase/migrations/001_init.sql`:

- `profiles` — `id` (FK auth.users), `display_name`, timestamps
- `entries` — diary thoughts: `user_id`, `entry_date`, `content`, timestamps
- `todos` — `user_id`, `entry_date`, `title`, `done`, `position`, timestamps
- `expenses` — `user_id`, `entry_date`, `amount`, `note`, `category` (food/travel/bills/other), timestamps
- `media_logs` — `user_id`, `entry_date`, `type` (image|video|audio), `storage_path`, `caption`, timestamps

All tables: RLS enabled, policies `auth.uid() = user_id` for select/insert/update/delete.

Storage buckets (private):
- `media` — path `{user_id}/{date}/{uuid}.{ext}`
- Policies: owner read/write/delete only

Trigger: on signup, insert `profiles` row.

## App structure

```
app/
  (auth)/login/page.tsx
  (auth)/signup/page.tsx
  (app)/layout.tsx          # protected shell, nav, sign out
  (app)/page.tsx            # today redirect / day hub
  (app)/day/[date]/page.tsx
  auth/callback/route.ts
  layout.tsx
lib/supabase/
  client.ts                 # browser client
  server.ts                 # server client
  middleware.ts
middleware.ts               # session refresh + route guard
components/
  day-picker.tsx
  thoughts-panel.tsx
  todos-panel.tsx
  expenses-panel.tsx
  media-panel.tsx           # upload, camera capture, voice recorder
  ui/...                    # minimal primitives
supabase/migrations/001_init.sql
.env.local.example
```

## Auth flow

- Email/password signup + login via `@supabase/ssr`
- Middleware refreshes session; unauthenticated users → `/login`; authenticated → app
- `/auth/callback` handles email confirm if enabled

## UI / theme

Pure **black** theme (not generic purple dark mode):

- Background `#000`, surfaces `#0a0a0a` / `#111`, borders `#222`, text `#f5f5f5` / muted `#888`
- Accent: cool zinc/silver highlight (e.g. `#e5e5e5` buttons, subtle `#333` hover) — no purple glow
- Typography: distinctive stack (e.g. **Instrument Sans** + **Newsreader** for diary body)
- Day hub: one composition — large date, day total spend, then stacked sections (not a dashboard card grid)
- Motion: date change fade, todo complete strike-through, media appear

## Feature behavior (v1)

| Feature | Behavior |
|--------|----------|
| Thoughts | Multi-entry text log for the day; create/edit/delete |
| Todos | Add, toggle done, delete; scoped to selected date |
| Expenses | Add amount + note + category; list + day total |
| Images | File upload + `getUserMedia` camera snap (where supported) |
| Video | File upload (and camera capture when available) |
| Voice | Browser `MediaRecorder` → upload as audio blob |

Signed URLs for playback/preview after upload.

## Setup you will need

1. Create a Supabase project
2. Copy URL + anon key into `.env.local`
3. Run the SQL migration in the Supabase SQL editor (or CLI)
4. Create the `media` bucket + storage policies (included in migration notes)
5. `npm run dev`

## Out of scope for v1

- Sharing / multi-user collaboration
- Native mobile apps (PWA-friendly web only)
- OCR / AI summaries
- Recurring todos or budgets beyond day totals
- Google OAuth (easy add later)