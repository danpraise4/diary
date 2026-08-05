# Daylogue

A personal daily log built with Next.js and Supabase — thoughts, todos, expenses, and photo/video/voice media on a pure black theme.

## Setup

1. Create a project at [supabase.com](https://supabase.com).
2. Copy env vars:

```bash
cp .env.local.example .env.local
```

Fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

3. In the Supabase SQL Editor, run [`supabase/migrations/001_init.sql`](supabase/migrations/001_init.sql). This creates tables, RLS, the profile trigger, the private `media` bucket, and storage policies.

4. Install and run:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Features

- Email/password auth
- Day hub with date navigation
- Diary thoughts, daily todos, USD expenses
- Image upload + camera snap, video upload, voice recording
- Private Supabase Storage with signed URLs

## Auth note

If email confirmation is enabled in Supabase Auth settings, new users must confirm before signing in. Disable “Confirm email” in Auth → Providers for local testing if you want instant access.
# diary
