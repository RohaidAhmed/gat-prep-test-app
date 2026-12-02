// lib/format.ts
export const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

export const fmtDur = (s: number) => {
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m ? `${m}m ${String(r).padStart(2, "0")}s` : `${r}s`;
};

export const fmtDate = (ms: number) =>
  new Date(ms).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
