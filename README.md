# GAT Prep

A timed mock-test platform for GAT-style graduate admission exams. Candidates sign in, take a full 100-question paper in the browser, and get instant scoring. Evaluators get a dashboard to track performance and leave feedback.

Built with **Next.js (App Router)**, **TypeScript** and **Tailwind CSS v4**.

## Features

### For candidates

- Full-length tests: 100 MCQs in three sections (Verbal Ability, Analytical Reasoning, Quantitative Reasoning), 120-minute timer
- Question palette, flag-for-review, and keyboard shortcuts (`A`–`D` to answer, arrow keys to move)
- Progress, flags and the clock survive a page refresh
- Auto-submit when time runs out
- Instant results with a per-section breakdown and a full answer review (correct answer in green, wrong pick in red)
- Personal history and accuracy by section on the home page

### For evaluators (admin)

- Dashboard with attempts, average and best score, and average time
- Accuracy by section, plus a score trend over time
- Filter by user, with a per-user summary that shows their weakest section
- Attempt detail: time per section, the five slowest questions, and every missed or skipped question
- Grade and written feedback on each attempt

### Integrity

- Scores are recomputed on the server from the test data, so a client can't submit a fake score
- Signed, HTTP-only session cookie; admin and user routes are role-protected on the server

## Getting started

```bash
git clone <your-repo-url>
cd gat-prep
npm install
```

Create `.env.local`:

```env
AUTH_SECRET=replace-with-a-long-random-string
```

Run the dev server:

```bash
npm run dev
```

Open <http://localhost:3000>.

### Default accounts

| Role  | Username | Password   |
|-------|----------|------------|
| User  | `user`   | `123`      |
<!-- | Admin | `admin`  | `admin123` | -->

> These are development credentials stored in `lib/auth.ts`. Change them, or move to a real user store, before any public deployment.

## Project structure

```tree
app/
  page.tsx                       User home: tests list, history, section accuracy
  login/                         Sign-in page and server actions
  test/[id]/page.tsx             Test page
  admin/page.tsx                 Evaluator dashboard
  admin/attempts/[id]/           Attempt review and feedback
  api/attempts/route.ts          Saves a submitted attempt (server-scored)
components/
  TestRunner.tsx                 Timer, navigation, answering, results/review
  Bar.tsx, Trend.tsx, ScoreBadge.tsx
data/tests/
  index.ts                       Test registry
  test1.ts, test2.ts, test3.ts   Question banks
lib/
  auth.ts                        Users, signed sessions, role guards
  db.ts                          JSON-file attempt storage
  score.ts                       Flattening and server-side scoring
  stats.ts, format.ts, types.ts
```

## Adding a test

Each question is a tuple: `[stem, options, correctIndex, passageKey?, explanation?]`, where `correctIndex` is 0 for A, 1 for B, and so on.

1. Create `data/tests/test4.ts`:

   ```ts
   import type { Test } from "@/lib/types";

   export const test4: Test = {
     id: "test-4",
     title: "GAT Practice Test 4",
     durationMin: 120,
     passages: { demo: "Passage text shared by several questions…" },
     sections: [
       {
         name: "Verbal Ability",
         questions: [
           ["Choose the synonym of RAPID.", ["Slow", "Swift", "Late", "Weak"], 1],
           ["According to the passage…", ["…", "…", "…", "…"], 0, "demo"],
         ],
       },
       // Analytical Reasoning, Quantitative Reasoning…
     ],
   };
   ```

2. Register it in `data/tests/index.ts`:

   ```ts
   import { test4 } from "./test4";
   export const tests: Test[] = [test1, test2, test3, test4];
   ```

Section names must match across tests for the dashboard's section stats to combine correctly.

## Data storage

Attempts are stored in `.data/attempts.json` (git-ignored). This is fine for local use or a server with a persistent disk. On serverless hosts such as Vercel the filesystem isn't persistent, so replace `lib/db.ts` with a database (for example Supabase). The rest of the app only uses `readAttempts`, `addAttempt` and `updateAttempt`.

## Roadmap

- Tests 4–10
- Database-backed users and attempts (Supabase)
- Registration and password hashing
- Per-question explanations
- Exportable evaluator reports (CSV/PDF)

## License

Add your license here.
