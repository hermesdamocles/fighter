# Popcat Clone - Realtime Global Clicker Game

A premium, highly responsive Popcat clone built with **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS v4**, and **Framer Motion**, backed by **Supabase** for PostgreSQL storage and Realtime WebSockets synchronization.

---

## Features
- **Optimistic UI**: Instant sound play, mouth-open animation, and "+1" particle bursts on click with zero delay.
- **WebSocket Synchronization**: All visitor click counts sync globally in real-time using Supabase Realtime Broadcast.
- **Client Buffering**: Clicks are batched and written every 1.5 seconds to prevent database overloading and rate-limiting blocks.
- **Geo-Location Leaderboard**: Detects visitor region (country flags and rankings) using Vercel IP headers (falls back to browser locale locally).
- **Periodic Rankings**: Tracks All-Time, Weekly, and Daily click counts.
- **Robust Spam Protection**: Token-bucket-style IP rate limiting (max 60 clicks/batch, 1.0s cooldown).
- **Responsive design**: Native Dark/Light mode support and PWA configuration for installing on mobile/desktop.

---

## Supabase Database Setup

Follow these steps to set up your database backend in Supabase:

1. **Create a Supabase Project**: Go to [Supabase](https://supabase.com) and create a new project.
2. **Execute Database Schema**:
   - Navigate to the **SQL Editor** in the left menu.
   - Click **New Query**.
   - Copy the entire contents of [supabase_schema.sql](file:///c:/Users/ADMIN/Desktop/fight/supabase_schema.sql) and paste it into the editor.
   - Click **Run**.
3. **Enable Supabase Realtime**:
   - Go to **Database** -> **Replication** in the left menu.
   - Under the `supabase_realtime` publication, click **Source**.
   - Toggle **on** replication for the following tables:
     - `global_stats`
     - `country_stats`
   - *Note: Our application broadcasts click data using Supabase Realtime Broadcast, but enabling table replication serves as an automatic fallback for new connections.*

---

## Environment Variables

Copy the `.env.local.example` file to `.env.local`:

```bash
cp .env.local.example .env.local
```

Fill in the credentials from your Supabase Dashboard (**Settings** -> **API**):

- `NEXT_PUBLIC_SUPABASE_URL`: Your Supabase Project URL.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: The public anonymous key (`anon`, `public`).
- `SUPABASE_SERVICE_ROLE_KEY`: The server-only service role key (`service_role`, bypasses RLS policies). **Keep this secret!**
- `CRON_SECRET`: Generate a random secure string (used to authenticate daily/weekly stats resets).

---

## Local Development

Install the project dependencies and launch the dev server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to play!

---

## Vercel Deployment Guide

To deploy this production-ready application to Vercel:

1. Push your code repository to GitHub, GitLab, or Bitbucket.
2. Import the project into **Vercel**.
3. Add the following **Environment Variables** in the Vercel project settings:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `CRON_SECRET`
4. Click **Deploy**.

### Setting Up Leaderboard Resets (Vercel Cron)

To automate the daily and weekly rankings reset, we have prepared the endpoint `/api/cron/reset`. You can trigger this endpoint automatically using Vercel Cron Jobs:

1. Create a `vercel.json` file in the root of your project:
   ```json
   {
     "crons": [
       {
         "path": "/api/cron/reset?type=daily",
         "schedule": "0 0 * * *"
       },
       {
         "path": "/api/cron/reset?type=weekly",
         "schedule": "0 0 * * 0"
       }
     ]
   }
   ```
2. When deploying to Vercel, it will automatically register these cron schedules.
3. The cron requests will be secured automatically using your `CRON_SECRET`. In Vercel, you can pass the authorization header `Authorization: Bearer <CRON_SECRET>` or attach it as a query parameter (Vercel cron calls will automatically pass the secret if you append `&secret=your-cron-secret` in the path).
