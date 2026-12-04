import Link from "next/link";
import { requireSession } from "@/lib/auth";
import { readAttempts } from "@/lib/db";
import { sectionStats } from "@/lib/stats";
import { fmtDate, fmtDur, pct } from "@/lib/format";
import { logout } from "@/app/login/actions";
import Bar from "@/components/Bar";
import Trend from "@/components/Trend";
import type { Attempt } from "@/lib/types";
import { tests } from "@/data/tests";

export const instant = false;

const percent = (a: Attempt) => pct(a.score, a.total);

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ user?: string }>;
}) {
  await requireSession("admin");
  const { user } = await searchParams;
  const all = (await readAttempts()).sort((a, b) => b.submittedAt - a.submittedAt);
  const users = [...new Set(all.map((a) => a.username))];
  const rows = user ? all.filter((a) => a.username === user) : all;

  const avg = rows.length ? Math.round(rows.reduce((s, a) => s + percent(a), 0) / rows.length) : 0;
  const best = rows.length ? Math.max(...rows.map(percent)) : 0;
  const avgTime = rows.length ? Math.round(rows.reduce((s, a) => s + a.durationSec, 0) / rows.length) : 0;
  const secs = sectionStats(rows);
  const trend = [...rows].reverse().map(percent);

  const byTest = tests
    .map((t) => {
      const r = rows.filter((a) => a.testId === t.id);
      const ps = r.map(percent);
      return {
        t,
        n: r.length,
        avg: r.length ? Math.round(ps.reduce((s, x) => s + x, 0) / r.length) : 0,
        best: r.length ? Math.max(...ps) : 0,
        low: r.length ? Math.min(...ps) : 0,
        time: r.length ? Math.round(r.reduce((s, a) => s + a.durationSec, 0) / r.length) : 0,
      };
    })
    .filter((x) => x.n > 0);

  const chip = (active: boolean) =>
    `rounded-full border px-3 py-1 text-sm ${active ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300 bg-white"
    }`;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Evaluator dashboard</h1>
        <form action={logout}>
          <button className="text-sm text-slate-500 hover:text-slate-900">Log out</button>
        </form>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Link href="/admin" className={chip(!user)}>All users</Link>
        {users.map((u) => (
          <Link key={u} href={`/admin?user=${encodeURIComponent(u)}`} className={chip(user === u)}>
            {u}
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-4">
        {[
          ["Attempts", String(rows.length)],
          ["Average score", `${avg}%`],
          ["Best score", `${best}%`],
          ["Average time", fmtDur(avgTime)],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="text-sm text-slate-500">{k}</div>
            <div className="text-2xl font-bold">{v}</div>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold">Accuracy by section</h2>
          <div className="mt-4 space-y-4">
            {secs.length === 0 && <p className="text-sm text-slate-400">No attempts yet.</p>}
            {secs.map((x) => (
              <div key={x.name}>
                <div className="mb-1 flex justify-between text-sm">
                  <span>{x.name}</span>
                  <span className="text-slate-500">
                    {pct(x.correct, x.total)}% correct · {pct(x.attempted, x.total)}% attempted
                  </span>
                </div>
                <Bar value={pct(x.correct, x.total)} />
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold">Score trend (oldest to newest)</h2>
          <div className="mt-4">
            <Trend values={trend} />
          </div>
        </section>
      </div>

      {!user && users.length > 0 && (
        <section className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <h2 className="p-4 font-semibold">Users</h2>
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="p-3">User</th>
                <th className="p-3">Attempts</th>
                <th className="p-3">Average</th>
                <th className="p-3">Best</th>
                <th className="p-3">Weakest section</th>
                <th className="p-3">Last attempt</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const r = all.filter((a) => a.username === u);
                const st = sectionStats(r).sort(
                  (a, b) => pct(a.correct, a.total) - pct(b.correct, b.total)
                )[0];
                return (
                  <tr key={u} className="border-t border-slate-100">
                    <td className="p-3">
                      <Link href={`/admin?user=${u}`} className="font-medium text-indigo-600">{u}</Link>
                    </td>
                    <td className="p-3">{r.length}</td>
                    <td className="p-3">{Math.round(r.reduce((s, a) => s + percent(a), 0) / r.length)}%</td>
                    <td className="p-3">{Math.max(...r.map(percent))}%</td>
                    <td className="p-3">{st ? `${st.name} (${pct(st.correct, st.total)}%)` : "-"}</td>
                    <td className="p-3">{fmtDate(r[0].submittedAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}

      <section className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <h2 className="p-4 font-semibold">Results by test</h2>
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="p-3">Test</th>
              <th className="p-3">Attempts</th>
              <th className="p-3">Average</th>
              <th className="p-3">Best</th>
              <th className="p-3">Lowest</th>
              <th className="p-3">Avg time</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {byTest.map((x) => (
              <tr key={x.t.id} className="border-t border-slate-100">
                <td className="p-3">{x.t.title}</td>
                <td className="p-3">{x.n}</td>
                <td className="p-3">{x.avg}%</td>
                <td className="p-3">{x.best}%</td>
                <td className="p-3">{x.low}%</td>
                <td className="p-3">{fmtDur(x.time)}</td>
                <td className="p-3">
                  <Link
                    href={`/admin/tests/${x.t.id}${user ? `?user=${user}` : ""}`}
                    className="text-indigo-600"
                  >
                    Analyse
                  </Link>
                </td>
              </tr>
            ))}
            {byTest.length === 0 && (
              <tr><td className="p-4 text-slate-400" colSpan={7}>No attempts yet.</td></tr>
            )}
          </tbody>
        </table>
      </section>

      <section className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <h2 className="p-4 font-semibold">Attempts</h2>
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="p-3">User</th>
              <th className="p-3">Test</th>
              <th className="p-3">Score</th>
              <th className="p-3">Time</th>
              <th className="p-3">Date</th>
              <th className="p-3">Grade</th>
              <th className="p-3">Wrong</th>
              <th className="p-3">Skipped</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.id} className="border-t border-slate-100">
                <td className="p-3">{a.username}</td>
                <td className="p-3">{a.testTitle}</td>
                <td className="p-3">{a.score}/{a.total} ({percent(a)}%)</td>
                <td className="p-3">{fmtDur(a.durationSec)}</td>
                <td className="p-3">{fmtDate(a.submittedAt)}</td>
                {(() => {
                  const att = a.sections.reduce((s, x) => s + x.attempted, 0);
                  return (
                    <>
                      <td className="p-3 text-rose-600">{att - a.score}</td>
                      <td className="p-3 text-slate-500">{a.total - att}</td>
                    </>
                  );
                })()}
                <td className="p-3">{a.grade || "-"}</td>
                <td className="p-3">
                  <Link href={`/admin/attempts/${a.id}`} className="text-indigo-600">Review</Link>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td className="p-4 text-slate-400" colSpan={7}>No attempts yet.</td></tr>
            )}
          </tbody>
        </table>
      </section>
    </main>
  );
}
