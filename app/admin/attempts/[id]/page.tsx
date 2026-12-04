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
const badge = {
  correct: "bg-emerald-100 text-emerald-700",
  wrong: "bg-rose-100 text-rose-700",
  skipped: "bg-slate-100 text-slate-600",
} as const;

export default async function AttemptPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ show?: string }>;
}) {
  await requireSession("admin");
  const { id } = await params;
  const { show = "all" } = await searchParams;
  const a = (await readAttempts()).find((x) => x.id === id);
  if (!a) notFound();
  const test = getTest(a.testId);
  if (!test) notFound();
  const qs = flatten(test);

  const items = qs.map((q, i) => {
    const given = a.answers[i] ?? null;
    const status = given === null ? "skipped" : given === q.answer ? "correct" : "wrong";
    return { q, given, status: status as keyof typeof badge, t: a.times[i] ?? 0 };
  });
  const count = (s: string) => items.filter((x) => x.status === s).length;
  const correct = count("correct"), wrong = count("wrong"), skipped = count("skipped");
  const attempted = a.total - skipped;
  const shown = show === "all" ? items : items.filter((x) => x.status === show);
  const slowest = [...items].sort((x, y) => y.t - x.t).slice(0, 5);
  const allowed = test.durationMin * 60;
  const totalTime = a.times.reduce((s, x) => s + x, 0);

  const stats: [string, string][] = [
    ["Score", `${a.score}/${a.total} (${pct(a.score, a.total)}%)`],
    ["Correct / Wrong / Skipped", `${correct} / ${wrong} / ${skipped}`],
    ["Accuracy on attempted", `${pct(correct, attempted)}%`],
    ["Time used", `${fmtDur(a.durationSec)} of ${fmtDur(allowed)}`],
    ["Avg per question", `${Math.round(totalTime / a.total)}s`],
    ["Submitted", fmtDate(a.submittedAt)],
  ];

  const tab = (key: string, label: string) => (
    <Link
      href={`/admin/attempts/${a.id}?show=${key}`}
      className={`rounded-full border px-3 py-1 text-sm ${
        show === key ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300 bg-white"
      }`}
    >
      {label}
    </Link>
  );

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <Link href="/admin" className="text-sm text-slate-500 hover:text-slate-900">← Dashboard</Link>
      <h1 className="mt-2 text-2xl font-bold">{a.testTitle}</h1>
      <p className="text-slate-500">
        {a.username} · <Link href={`/admin/tests/${a.testId}`} className="text-indigo-600">all attempts on this test</Link>
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-sm text-slate-500">{k}</div>
            <div className="text-lg font-bold">{v}</div>
          </div>
        ))}
      </div>

      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold">Sections</h2>
        <div className="mt-3 space-y-4">
          {a.sections.map((s) => (
            <div key={s.name}>
              <div className="mb-1 flex flex-wrap justify-between gap-2 text-sm">
                <span>{s.name}</span>
                <span className="text-slate-500">
                  {s.correct} correct · {s.attempted - s.correct} wrong · {s.total - s.attempted} skipped ·{" "}
                  {fmtDur(s.timeSec)} ({Math.round(s.timeSec / s.total)}s per question)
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
          <select name="grade" defaultValue={a.grade ?? ""} className="rounded-lg border border-slate-300 px-3 py-2">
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
          {slowest.map(({ q, t, status }) => (
            <li key={q.n} className="flex justify-between gap-4">
              <span className="truncate">Q{q.n}. {q.stem.split("\n")[0]}</span>
              <span className="shrink-0">{t}s · {status}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-6">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="mr-2 font-semibold">Question review</h2>
          {tab("all", `All (${a.total})`)}
          {tab("wrong", `Wrong (${wrong})`)}
          {tab("skipped", `Skipped (${skipped})`)}
          {tab("correct", `Correct (${correct})`)}
        </div>

        <div className="mt-3 space-y-2">
          {shown.map(({ q, given, status, t }) => (
            <details key={q.n} className="rounded-xl border border-slate-200 bg-white p-4">
              <summary className="flex cursor-pointer items-center justify-between gap-3 text-sm">
                <span className="truncate">
                  <b>Q{q.n}</b> · {q.section} · {q.stem.split("\n")[0]}
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <span className="text-slate-500">{t}s</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${badge[status]}`}>
                    {status}
                  </span>
                </span>
              </summary>
              <div className="mt-3 text-sm">
                {q.passage && (
                  <p className="mb-3 rounded-lg bg-slate-50 p-3 leading-relaxed text-slate-700">{q.passage}</p>
                )}
                <p className="mb-2 whitespace-pre-line font-medium">{q.stem}</p>
                <ul className="space-y-1">
                  {q.options.map((o, k) => (
                    <li
                      key={k}
                      className={
                        k === q.answer
                          ? "text-emerald-700"
                          : k === given
                          ? "text-rose-700"
                          : "text-slate-600"
                      }
                    >
                      {L[k]}. {o}
                      {k === q.answer && "  ✓ correct"}
                      {k === given && k !== q.answer && "  ✗ chosen"}
                      {k === given && k === q.answer && "  (chosen)"}
                    </li>
                  ))}
                </ul>
                {given === null && <p className="mt-2 text-slate-500">Skipped by the candidate.</p>}
                {q.explanation && <p className="mt-2 text-slate-600">{q.explanation}</p>}
              </div>
            </details>
          ))}
          {shown.length === 0 && <p className="text-sm text-slate-400">Nothing in this view.</p>}
        </div>
      </section>
    </main>
  );
}
