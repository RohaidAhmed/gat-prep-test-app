import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { readAttempts } from "@/lib/db";
import { getTest } from "@/data/tests";
import { flatten } from "@/lib/score";
import { fmtDate, fmtDur, pct } from "@/lib/format";
import Bar from "@/components/Bar";
import { saveReview } from "./actions";

export const instant = false;

const L = ["A", "B", "C", "D", "E"];

export default async function AttemptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireSession("admin");
  const { id } = await params;
  const a = (await readAttempts()).find((x) => x.id === id);
  if (!a) notFound();
  const test = getTest(a.testId);
  const qs = test ? flatten(test) : [];

  const missed = qs.filter((q, i) => a.answers[i] !== q.answer);
  const slowest = qs
    .map((q, i) => ({ q, t: a.times[i] ?? 0, ok: a.answers[i] === q.answer }))
    .sort((x, y) => y.t - x.t)
    .slice(0, 5);
  const skipped = a.answers.filter((x) => x === null).length;

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <Link href="/admin" className="text-sm text-slate-500 hover:text-slate-900">← Dashboard</Link>
      <h1 className="mt-2 text-2xl font-bold">{a.testTitle}</h1>
      <p className="text-slate-500">
        {a.username} · {fmtDate(a.submittedAt)} · {fmtDur(a.durationSec)}
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-sm text-slate-500">Score</div>
          <div className="text-2xl font-bold">{a.score}/{a.total} ({pct(a.score, a.total)}%)</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-sm text-slate-500">Skipped</div>
          <div className="text-2xl font-bold">{skipped}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-sm text-slate-500">Avg time per question</div>
          <div className="text-2xl font-bold">{Math.round(a.times.reduce((s, x) => s + x, 0) / a.total)}s</div>
        </div>
      </div>

      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold">Sections</h2>
        <div className="mt-3 space-y-4">
          {a.sections.map((s) => (
            <div key={s.name}>
              <div className="mb-1 flex justify-between text-sm">
                <span>{s.name}</span>
                <span className="text-slate-500">
                  {s.correct}/{s.total} correct · {s.attempted} attempted · {fmtDur(s.timeSec)} ({Math.round(s.timeSec / s.total)}s per question)
                </span>
              </div>
              <Bar value={pct(s.correct, s.total)} />
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold">Evaluator review</h2>
        <form action={saveReview.bind(null, a.id)} className="mt-3 space-y-3">
          <select
            name="grade"
            defaultValue={a.grade ?? ""}
            className="rounded-lg border border-slate-300 px-3 py-2"
          >
            <option value="">No grade</option>
            <option>Excellent</option>
            <option>Good</option>
            <option>Average</option>
            <option>Needs improvement</option>
          </select>
          <textarea
            name="remark"
            defaultValue={a.remark ?? ""}
            rows={4}
            placeholder="Feedback for the candidate…"
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
          <button className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
            Save review
          </button>
        </form>
      </section>

      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold">Five slowest questions</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {slowest.map(({ q, t, ok }) => (
            <li key={q.n} className="flex justify-between gap-4">
              <span className="truncate">Q{q.n}. {q.stem.split("\n")[0]}</span>
              <span className={ok ? "text-emerald-600" : "text-rose-600"}>
                {t}s · {ok ? "correct" : "missed"}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold">Missed or skipped ({missed.length})</h2>
        <ul className="mt-3 space-y-4 text-sm">
          {missed.map((q) => {
            const ans = a.answers[q.n - 1];
            return (
              <li key={q.n}>
                <div className="font-medium">Q{q.n}. {q.stem.split("\n")[0]}</div>
                <div className="text-rose-600">
                  Chosen: {ans === null ? "skipped" : `${L[ans]}. ${q.options[ans]}`}
                </div>
                <div className="text-emerald-600">
                  Correct: {L[q.answer]}. {q.options[q.answer]}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
