import { randomUUID } from "crypto";
import type { Attempt, Flat, Test } from "./types";

export function flatten(test: Test): Flat[] {
  let n = 0;
  return test.sections.flatMap((s) =>
    s.questions.map(([stem, options, answer, p, explanation]) => ({
      n: ++n,
      section: s.name,
      stem,
      options,
      answer,
      passage: p ? test.passages?.[p] : undefined,
      explanation,
    }))
  );
}

type Body = { answers?: unknown[]; times?: unknown[]; startedAt?: unknown };

export function buildAttempt(test: Test, username: string, b: Body): Attempt {
  const qs = flatten(test);
  const answers = qs.map((q, i) => {
    const a = b.answers?.[i];
    return typeof a === "number" && Number.isInteger(a) && a >= 0 && a < q.options.length
      ? a
      : null;
  });
  const times = qs.map((_, i) =>
    Math.max(0, Math.min(7200, Math.round(Number(b.times?.[i]) || 0)))
  );
  const sections = test.sections.map((s) => {
    const idx = qs.flatMap((q, i) => (q.section === s.name ? [i] : []));
    return {
      name: s.name,
      total: idx.length,
      attempted: idx.filter((i) => answers[i] !== null).length,
      correct: idx.filter((i) => answers[i] === qs[i].answer).length,
      timeSec: idx.reduce((sum, i) => sum + times[i], 0),
    };
  });
  const submittedAt = Date.now();
  const startedAt = Number(b.startedAt) || submittedAt;
  return {
    id: randomUUID(),
    username,
    testId: test.id,
    testTitle: test.title,
    startedAt,
    submittedAt,
    durationSec: Math.max(0, Math.round((submittedAt - startedAt) / 1000)),
    answers,
    times,
    score: sections.reduce((s, x) => s + x.correct, 0),
    total: qs.length,
    sections,
  };
}
