# PT Sessions

A web app for running group personal training sessions: build a workout, have attendees log their own reps live on their phones, track attendance, and see what each student owes.

## What it does

- **Trainer (you)**: log in at `/admin`. Create a session, add exercises, share the join code or QR. Watch attendance and reps update live as the class enters them. Manage the student roster and rates. See a billing view of who owes what.
- **Attendees**: open the link/QR you share for that session, tap their name (no account needed), and enter reps for each exercise as they go. They can also view their own rep history over time at any point.

## Tech stack

Next.js (App Router) + Supabase (Postgres + Auth + Realtime), deployed to Vercel. Both Supabase and Vercel have free tiers that comfortably cover a personal training business.

## 1. Set up Supabase

1. Create a free project at [supabase.com](https://supabase.com).
2. In the Supabase dashboard, go to **SQL Editor → New query**, paste the entire contents of `supabase/schema.sql`, and run it. This creates all tables, security rules, and enables realtime.
3. Go to **Authentication → Users → Add user** and create yourself a trainer login (email + password). This is the only account — there's no public sign-up, which is intentional; students never need an account.
4. Go to **Project Settings → API** and copy the **Project URL** and **anon public key**.

## 2. Configure the app

Copy `.env.example` to `.env.local` and fill in the two values from step 1.4:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

## 3. Run it locally

```
npm install
npm run dev
```

Visit `http://localhost:3000`, click "Trainer login", sign in with the account you created in Supabase.

## 4. Deploy so attendees can reach it on their phones

1. Push this folder to a GitHub repo.
2. Go to [vercel.com](https://vercel.com), import the repo.
3. Add the same two environment variables from `.env.local` in Vercel's project settings.
4. Deploy. You'll get a URL like `https://your-app.vercel.app` — that's what attendees connect to.

## Using it day to day

1. **Add students** at `/admin/students` — name, optional email/phone, and their rate per session.
2. **Create a session** at `/admin/sessions` — name, date, time, duration. A join code is generated automatically (you can override the price per session if it's different from a student's usual rate — e.g. a one-off casual visitor).
3. Open the session and **add the exercises** for that workout.
4. Share the join code, the link, or the QR code shown on the session page with the group (print it, text it, or display it on a screen at the gym).
5. Attendees tap their name, and their reps sync back to your screen live as they train.
6. After the session, review `/admin/billing` to see what each student owes, filtered by date range, and record payments as they come in.

## Design notes & limitations (read before relying on this for real billing)

- **No student login.** Attendees identify themselves by tapping their name — there's no password. This keeps the join flow fast for a live class, but it relies on the group not entering reps for each other. Fine for a trusted small class; if that's a problem, you (the trainer) can always overwrite any entry from the session detail screen.
- **Billing tracks amounts owed, it doesn't move money.** The billing view calculates what's owed from attendance × rate, and lets you log payments you've received elsewhere (cash, bank transfer, etc.) so it can show an outstanding balance. It does not charge cards or process payments — if you want that, look at plugging Stripe Checkout in later.
- **Removing a student** marks them inactive rather than deleting them, so past attendance and billing history stays intact.

## Where things live in the code

```
supabase/schema.sql            All database tables, security rules, realtime setup
app/admin/                     Trainer-only area (protected by Supabase Auth)
  students/                    Roster + rates
  sessions/                    Create sessions, manage exercises, live attendance/reps
  billing/                     Amounts owed + payment log
app/session/[code]/            Public page attendees join with the session code
app/progress/[studentId]/      Public page showing one student's rep history over time
```
