import Link from "next/link";
import { requireSession } from "@/lib/auth";
import { logout } from "./login/actions";
import { tests } from "@/data/tests";
import { readAttempts } from "@/lib/db";
import { sectionStats } from "@/lib/stats";
import { fmtDate, fmtDur, pct } from "@/lib/format";
import ScoreBadge from "@/components/ScoreBadge";
import Bar from "@/components/Bar";

export const instant = false;

export default async function Home() {
  const s = await requireSession("user");
  const mine = (await readAttempts())
    .filter((a) => a.username === s.username)
    .sort((a, b) => b.submittedAt - a.submittedAt);
  const stats = sectionStats(mine);

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">GAT Practice Tests</h1>
        <form action={logout}>
          <button className="text-sm text-slate-500 hover:text-slate-900">
            Log out ({s.username})
          </button>
        </form>
      </div>

      <ul className="mt-8 space-y-3">
        {tests.map((t) => {
          const total = t.sections.reduce((n, x) => n + x.questions.length, 0);
          const best = Math.max(
            -1,
            ...mine.filter((a) => a.testId === t.id).map((a) => pct(a.score, a.total))
          );
          return (
            <li key={t.id}>
              <Link
                href={`/test/${t.id}`}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-indigo-400"
              >
                <div>
                  <div className="font-semibold">{t.title}</div>
                  <div className="text-sm text-slate-500">
                    {total} questions · {t.durationMin} min
                  </div>
                </div>
                <ScoreBadge id={t.id} username={s.username} best={best >= 0 ? `${best}%` : null} />
              </Link>
            </li>
          );
        })}
      </ul>

      {mine.length > 0 && (
        <>
          <h2 className="mt-10 text-xl font-semibold">Your accuracy by section</h2>
          <div className="mt-3 space-y-3 rounded-xl border border-slate-200 bg-white p-4">
            {stats.map((x) => (
              <div key={x.name}>
                <div className="mb-1 flex justify-between text-sm">
                  <span>{x.name}</span>
                  <span className="text-slate-500">{pct(x.correct, x.total)}%</span>
                </div>
                <Bar value={pct(x.correct, x.total)} />
              </div>
            ))}
          </div>

          <h2 className="mt-10 text-xl font-semibold">Your attempts</h2>
          <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="p-3">Test</th>
                  <th className="p-3">Score</th>
                  <th className="p-3">Time</th>
                  <th className="p-3">Date</th>
                </tr>
              </thead>
              <tbody>
                {mine.slice(0, 10).map((a) => (
                  <tr key={a.id} className="border-t border-slate-100">
                    <td className="p-3">{a.testTitle}</td>
                    <td className="p-3">
                      {a.score}/{a.total} ({pct(a.score, a.total)}%)
                    </td>
                    <td className="p-3">{fmtDur(a.durationSec)}</td>
                    <td className="p-3">{fmtDate(a.submittedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </main>
  );
}
