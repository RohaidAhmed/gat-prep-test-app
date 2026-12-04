import { neon } from "@neondatabase/serverless";
import type { Attempt, SectionResult } from "./types";

// Created lazily so a missing env var can't break the build step
const sql = () => neon(process.env.DATABASE_URL!);

type Row = {
  id: string;
  username: string;
  test_id: string;
  test_title: string;
  started_at: string | number;
  submitted_at: string | number;
  duration_sec: number;
  answers: (number | null)[];
  times: number[];
  score: number;
  total: number;
  sections: SectionResult[];
  grade: string | null;
  remark: string | null;
};

const fromRow = (r: Row): Attempt => ({
  id: r.id,
  username: r.username,
  testId: r.test_id,
  testTitle: r.test_title,
  startedAt: Number(r.started_at), // bigint comes back as a string
  submittedAt: Number(r.submitted_at),
  durationSec: r.duration_sec,
  answers: r.answers,
  times: r.times,
  score: r.score,
  total: r.total,
  sections: r.sections,
  grade: r.grade ?? undefined,
  remark: r.remark ?? undefined,
});

export async function readAttempts(): Promise<Attempt[]> {
  const rows = (await sql()`
    select * from attempts order by submitted_at desc
  `) as Row[];
  return rows.map(fromRow);
}

export async function addAttempt(a: Attempt) {
  await sql()`
    insert into attempts (
      id, username, test_id, test_title, started_at, submitted_at,
      duration_sec, answers, times, score, total, sections
    ) values (
      ${a.id}, ${a.username}, ${a.testId}, ${a.testTitle},
      ${a.startedAt}, ${a.submittedAt}, ${a.durationSec},
      ${JSON.stringify(a.answers)}::jsonb,
      ${JSON.stringify(a.times)}::jsonb,
      ${a.score}, ${a.total},
      ${JSON.stringify(a.sections)}::jsonb
    )
  `;
}

export async function updateAttempt(
  id: string,
  patch: { grade?: string; remark?: string }
) {
  await sql()`
    update attempts
    set grade = ${patch.grade ?? null}, remark = ${patch.remark ?? null}
    where id = ${id}
  `;
}
