// lib/stats.ts
import type { Attempt, SectionResult } from "./types";

export function sectionStats(rows: Attempt[]): SectionResult[] {
  const m = new Map<string, SectionResult>();
  for (const a of rows)
    for (const s of a.sections) {
      const x = m.get(s.name) ?? { name: s.name, correct: 0, total: 0, attempted: 0, timeSec: 0 };
      x.correct += s.correct;
      x.total += s.total;
      x.attempted += s.attempted;
      x.timeSec += s.timeSec;
      m.set(s.name, x);
    }
  return [...m.values()];
}
