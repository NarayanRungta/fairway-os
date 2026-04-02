# Fairway OS

Beginner-friendly golf operations platform (subscription + charity + draws) built with real backend systems.

## 1) What this project does (simple view)

This app has two big sides:

1. **Player side**
   - Sign in / sign up
   - Book tee times and track scorecards
   - Join a subscription plan
   - Add stableford scores (last 5 kept)
   - Participate in monthly draw
   - Upload winner proof if they win
   - Donate to charities

2. **Admin side**
   - Manage weekly pool simulation
   - Manage monthly draw (ensure/simulate/publish)
   - Review winner proof and mark payouts
   - Create charities and charity events
   - View user + subscription overview

## 2) Tech stack (what each tool is doing)

- **Next.js 16 (App Router)**: frontend pages + backend API routes in one project
- **Better Auth**: login, sessions, OAuth (Google)
- **Drizzle ORM**: typed database queries and schema
- **Neon PostgreSQL**: cloud Postgres database
- **Tailwind CSS**: UI styling
- **React Hook Form + Zod**: form handling and validation
- **Sonner**: toast notifications

## 3) High-level request flow

Example: user clicks "Subscribe now"

1. UI component sends `POST /api/subscriptions`
2. Route validates payload using Zod
3. Route calls service (`subscribeUser`)
4. Service writes `user_subscription`, `subscription_payment`, `charity_contribution`
5. API returns JSON
6. UI shows success toast and refreshes

Most features follow the same pattern.

## 4) Project structure (beginner map)

- `src/app/*`: pages and API routes
- `src/components/*`: reusable UI and feature components
- `src/server/services/*`: main business logic
- `src/server/validation/*`: Zod schemas
- `src/db/schema/*`: Drizzle table definitions
- `drizzle/*`: SQL migrations
- `scripts/seed.ts`: seed/demo data

## 5) Database model (basic mental model)

### Auth tables
- `user`, `session`, `account`, `verification`, `rate_limit`

### Golf domain tables
- `golf_course`, `tee_time`, `tee_booking`, `scorecard`, `hole_score`, `leaderboard_entry`, `player_membership`, `weekly_pool*`

### Business tables
- `charity`, `charity_event`
- `subscription_plan`, `user_subscription`, `subscription_payment`
- `charity_contribution`, `independent_donation`
- `stableford_score`
- `monthly_draw`, `draw_entry`, `draw_winner`

## 6) Main pages and what they show

- `/` landing page
- `/dashboard` player center:
  - subscription card
  - stableford submit + last 5 scores
  - draw participation and winnings
  - donation widget
- `/admin` admin center:
  - weekly pool controls
  - monthly draw controls
  - winner verification/payout
  - charity/event management
  - user overview
- `/charities` and `/charities/[slug]` charity browsing + direct donation
- `/leaderboard` course and weekly pool standings

## 7) API endpoints (quick list)

- Auth: `src/app/api/auth/[...all]/route.ts`
- Core: `/api/courses`, `/api/tee-times`, `/api/bookings`, `/api/leaderboard/[slug]`, `/api/pool`
- Business:
  - `/api/subscriptions`
  - `/api/scores`
  - `/api/charities`
  - `/api/donations`
  - `/api/draws`
  - `/api/winners`
- Admin:
  - `/api/admin/pool/simulate`
  - `/api/admin/pool/status`
  - `/api/admin/draws`
  - `/api/admin/winners`
  - `/api/admin/charities/events`

## 8) Authentication and protection

- Better Auth session check is used in API routes and server pages
- `src/proxy.ts` protects page paths like `/dashboard`, `/bookings`, `/admin`
- Admin-only routes check `session.user.role === "admin"`

## 9) Setup and run

1. Install deps

```bash
npm install
```

2. Create env

```bash
cp .env.example .env
```

3. Add required env values
- `DATABASE_URL`
- `BETTER_AUTH_SECRET`
- `BETTER_AUTH_URL`

Optional:
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`

4. Run DB migrations

```bash
npm run db:migrate
```

5. Seed demo data

```bash
npm run db:seed
```

6. Start app

```bash
npm run dev
```

## 10) Demo credentials

- Email: `admin@fairwayos.app`
- Password: `DemoPass123!`

## 11) Useful scripts

- `npm run dev`
- `npm run build`
- `npm run typecheck`
- `npm run lint`
- `npm run db:generate`
- `npm run db:migrate`
- `npm run db:seed`
- `npm run db:studio`

## 12) Notes for beginners

- Start by reading service files in `src/server/services`.
- If UI is broken, first check browser console and API response body.
- If DB errors appear, ensure migrations ran and `DATABASE_URL` is correct.
- Rotate secrets before production.
