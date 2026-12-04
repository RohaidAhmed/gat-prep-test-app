import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { readAttempts } from "@/lib/db";
import { getTest } from "@/data/tests";
import { flatten } from "@/lib/score";
import { fmtDate, fmtDur, pct } from "@/lib/format";
import Bar from "@/components/Bar";

export const instant = false;

export default async function AdminTestPage({
    params,
    searchParams,
}: {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ user?: string }>;
}) {
    await requireSession("admin");
    const { id } = await params;
    const { user } = await searchParams;
    const test = getTest(id);
    if (!test) notFound();
    const qs = flatten(test);
    const rows = (await readAttempts())
        .filter((a) => a.testId === id && (!user || a.username === user))
        .sort((a, b) => b.submittedAt - a.submittedAt);

    const per = qs.map((q, i) => {
        const right = rows.filter((a) => a.answers[i] === q.answer).length;
        const skipped = rows.filter((a) => a.answers[i] === null).length;
        const avgTime = rows.length
            ? Math.round(rows.reduce((s, a) => s + (a.times[i] ?? 0), 0) / rows.length)
            : 0;
        return { q, right, skipped, wrong: rows.length - right - skipped, avgTime };
    });
    const hardest = [...per]
        .sort((x, y) => x.right - y.right || y.wrong - x.wrong)
        .slice(0, 10);
    const avg = rows.length
        ? Math.round(rows.reduce((s, a) => s + pct(a.score, a.total), 0) / rows.length)
        : 0;

    return (
        <main className="mx-auto max-w-6xl px-4 py-8">
            <Link href="/admin" className="text-sm text-slate-500 hover:text-slate-900">← Dashboard</Link>
            <h1 className="mt-2 text-2xl font-bold">{test.title}</h1>
            <p className="text-slate-500">
                {rows.length} attempt(s){user ? ` by ${user}` : ""} · average {avg}%
            </p>

            <section className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
                <h2 className="p-4 font-semibold">Individual scores</h2>
                <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-slate-500">
                        <tr>
                            <th className="p-3">User</th>
                            <th className="p-3">Date</th>
                            <th className="p-3">Score</th>
                            {test.sections.map((s) => (
                                <th key={s.name} className="p-3">{s.name}</th>
                            ))}
                            <th className="p-3">Time</th>
                            <th className="p-3">Grade</th>
                            <th className="p-3"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((a) => (
                            <tr key={a.id} className="border-t border-slate-100">
                                <td className="p-3">{a.username}</td>
                                <td className="p-3">{fmtDate(a.submittedAt)}</td>
                                <td className="p-3 font-medium">{a.score}/{a.total} ({pct(a.score, a.total)}%)</td>
                                {test.sections.map((s) => {
                                    const x = a.sections.find((y) => y.name === s.name);
                                    return (
                                        <td key={s.name} className="p-3">
                                            {x ? `${x.correct}/${x.total}` : "-"}
                                        </td>
                                    );
                                })}
                                <td className="p-3">{fmtDur(a.durationSec)}</td>
                                <td className="p-3">{a.grade || "-"}</td>
                                <td className="p-3">
                                    <Link href={`/admin/attempts/${a.id}`} className="text-indigo-600">Review</Link>
                                </td>
                            </tr>
                        ))}
                        {rows.length === 0 && (
                            <tr><td className="p-4 text-slate-400" colSpan={7 + test.sections.length}>No attempts yet.</td></tr>
                        )}
                    </tbody>
                </table>
            </section>

            {rows.length > 0 && (
                <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="font-semibold">Ten hardest questions</h2>
                    <ul className="mt-4 space-y-4 text-sm">
                        {hardest.map(({ q, right, wrong, skipped, avgTime }) => (
                            <li key={q.n}>
                                <div className="flex justify-between gap-4">
                                    <span className="font-medium">
                                        Q{q.n} <span className="font-normal text-slate-500">({q.section})</span>
                                    </span>
                                    <span className="shrink-0 text-slate-500">
                                        {pct(right, rows.length)}% correct · {wrong} wrong · {skipped} skipped · {avgTime}s avg
                                    </span>
                                </div>
                                <div className="truncate text-slate-600">{q.stem.split("\n")[0]}</div>
                                <div className="mb-1 text-emerald-600">Answer: {q.options[q.answer]}</div>
                                <Bar value={pct(right, rows.length)} />
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </main>
    );
}
