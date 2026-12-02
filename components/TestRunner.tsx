"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { Flat, Saved, Test } from "@/lib/types";

const LETTERS = ["A", "B", "C", "D", "E"];

const fmt = (s: number) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
};

export default function TestRunner({ test, username }: { test: Test; username: string }) {
  const qs = useMemo<Flat[]>(() => {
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
  }, [test]);

  const key = `gat:${username}:${test.id}`;
  const [times, setTimes] = useState<number[]>(() => qs.map(() => 0));
  const prev = useRef({ i: 0, t: Date.now() });
  const [ready, setReady] = useState(false);
  const [answers, setAnswers] = useState<(number | null)[]>(() =>
    qs.map(() => null)
  );
  const [flagged, setFlagged] = useState<number[]>([]);
  const [endAt, setEndAt] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [i, setI] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  // Load saved progress (or start the clock)
  useEffect(() => {
    const raw = localStorage.getItem(key);
    if (raw) {
      const s: Saved = JSON.parse(raw);
      if (s.answers.length === qs.length) {
        setAnswers(s.answers);
        setTimes(s.times?.length === qs.length ? s.times : qs.map(() => 0));
        setFlagged(s.flagged);
        setEndAt(s.endAt);
        setSubmitted(s.submitted);
        setReady(true);
        return;
      }
    }
    setEndAt(Date.now() + test.durationMin * 60000);
    setReady(true);
  }, [key, qs.length, test.durationMin]);

  // Persist progress
  useEffect(() => {
    if (!ready) return;
    const s: Saved = { answers, flagged, endAt, submitted, times };
    localStorage.setItem(key, JSON.stringify(s));
  }, [ready, key, answers, flagged, endAt, submitted, times]);

  // Clock
  useEffect(() => {
    if (!ready || submitted) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [ready, submitted]);

  // time tracker
  useEffect(() => {
    if (!ready || submitted) return;
    const p = prev.current;
    if (p.i === i) return;
    const dt = Math.round((Date.now() - p.t) / 1000);
    setTimes((t) => t.map((v, k) => (k === p.i ? v + dt : v)));
    prev.current = { i, t: Date.now() };
  }, [i, ready, submitted]);

  const left = Math.max(0, Math.round((endAt - now) / 1000));
  const score = answers.reduce<number>(
    (s, a, idx) => s + (a === qs[idx].answer ? 1 : 0),
    0
  );
  const answered = answers.filter((a) => a !== null).length;

  async function submit() {
    const flushed = times.map((v, k) =>
      k === i ? v + Math.round((Date.now() - prev.current.t) / 1000) : v
    );
    setTimes(flushed);
    setSubmitted(true);
    try {
      const res = await fetch("/api/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          testId: test.id,
          answers,
          times: flushed,
          startedAt: endAt - test.durationMin * 60000,
        }),
      });
      if (!res.ok) throw new Error();
    } catch {
      alert("Your answers are shown below, but the result could not be saved for the evaluator.");
    }
  }

  function confirmSubmit() {
    const unanswered = qs.length - answered;
    const msg = unanswered
      ? `You have ${unanswered} unanswered question(s). Submit anyway?`
      : "Submit your test?";
    if (window.confirm(msg)) submit();
  }

  function reset() {
    localStorage.removeItem(key);
    // localStorage.removeItem(`gat:result:${test.id}`);
    setTimes(qs.map(() => 0));
    prev.current = { i: 0, t: Date.now() };
    setAnswers(qs.map(() => null));
    setFlagged([]);
    setSubmitted(false);
    setI(0);
    setEndAt(Date.now() + test.durationMin * 60000);
    setNow(Date.now());
  }

  // Auto-submit when time runs out
  useEffect(() => {
    if (ready && !submitted && endAt > 0 && left === 0) submit();
  });

  // Keyboard: arrows to move, 1-5 / A-E to answer
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!ready) return;
      if (e.key === "ArrowRight") setI((x) => Math.min(qs.length - 1, x + 1));
      if (e.key === "ArrowLeft") setI((x) => Math.max(0, x - 1));
      if (submitted) return;
      const k = e.key.toLowerCase();
      const idx = "abcde".indexOf(k) >= 0 ? "abcde".indexOf(k) : Number(k) - 1;
      if (idx >= 0 && idx < qs[i].options.length) pick(idx);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function pick(o: number) {
    if (submitted) return;
    setAnswers((a) => a.map((v, idx) => (idx === i ? (v === o ? null : o) : v)));
  }

  function toggleFlag() {
    setFlagged((f) => (f.includes(i) ? f.filter((x) => x !== i) : [...f, i]));
  }

  if (!ready) return <div className="p-10 text-slate-500">Loading…</div>;

  const q = qs[i];
  const sections = test.sections.map((s) => s.name);

  const paletteCls = (idx: number) => {
    const a = answers[idx];
    let c = "bg-white border-slate-300 text-slate-700";
    if (submitted) {
      c =
        a === null
          ? "bg-slate-100 border-slate-300 text-slate-500"
          : a === qs[idx].answer
          ? "bg-emerald-500 border-emerald-500 text-white"
          : "bg-rose-500 border-rose-500 text-white";
    } else if (a !== null) c = "bg-indigo-600 border-indigo-600 text-white";
    if (flagged.includes(idx)) c += " ring-2 ring-amber-400";
    if (idx === i) c += " outline outline-2 outline-offset-1 outline-slate-900";
    return c;
  };

  const optCls = (o: number) => {
    const chosen = answers[i] === o;
    if (!submitted)
      return chosen
        ? "border-indigo-600 bg-indigo-50"
        : "border-slate-200 bg-white hover:border-indigo-300";
    if (o === q.answer) return "border-emerald-500 bg-emerald-50";
    if (chosen) return "border-rose-500 bg-rose-50";
    return "border-slate-200 bg-white opacity-70";
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="text-sm text-slate-500 hover:text-slate-900">
            ← Tests
          </Link>
          <div className="truncate font-semibold">{test.title}</div>
          {submitted ? (
            <button
              onClick={reset}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100"
            >
              Retake
            </button>
          ) : (
            <div className="flex items-center gap-3">
              <span
                className={`font-mono text-sm ${
                  left < 300 ? "font-bold text-rose-600" : "text-slate-700"
                }`}
              >
                {fmt(left)}
              </span>
              <button
                onClick={confirmSubmit}
                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700"
              >
                Submit
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {submitted && (
          <section className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="text-sm text-slate-500">Your score</div>
            <div className="text-4xl font-bold">
              {score} <span className="text-xl text-slate-400">/ {qs.length}</span>
              <span className="ml-3 text-xl text-indigo-600">
                {Math.round((score / qs.length) * 100)}%
              </span>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              {sections.map((name) => {
                const idxs = qs.flatMap((x, k) => (x.section === name ? [k] : []));
                const c = idxs.filter((k) => answers[k] === qs[k].answer).length;
                return (
                  <div key={name} className="rounded-lg bg-slate-50 p-3">
                    <div className="text-xs text-slate-500">{name}</div>
                    <div className="font-semibold">
                      {c} / {idxs.length}
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="mt-3 text-sm text-slate-500">
              Browse every question below. Green is correct, red is your wrong answer.
            </p>
          </section>
        )}

        <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between text-sm text-slate-500">
              <span>{q.section}</span>
              <span>
                Question {q.n} of {qs.length}
              </span>
            </div>

            {q.passage && (
              <p className="mb-4 rounded-lg bg-slate-50 p-4 text-[15px] leading-relaxed text-slate-700">
                {q.passage}
              </p>
            )}

            <h2 className="whitespace-pre-line text-lg font-medium leading-snug">
              {q.stem}
            </h2>

            <div className="mt-4 space-y-2">
              {q.options.map((o, k) => (
                <button
                  key={k}
                  onClick={() => pick(k)}
                  disabled={submitted}
                  className={`flex w-full items-start gap-3 rounded-lg border p-3 text-left transition ${optCls(k)}`}
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current text-xs font-semibold">
                    {LETTERS[k]}
                  </span>
                  <span>{o}</span>
                </button>
              ))}
            </div>

            {submitted && (
              <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm">
                <b>Correct answer: {LETTERS[q.answer]}.</b>{" "}
                {answers[i] === null && "You did not answer this one. "}
                {q.explanation}
              </div>
            )}

            <div className="mt-6 flex items-center justify-between">
              <button
                onClick={() => setI(Math.max(0, i - 1))}
                disabled={i === 0}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm disabled:opacity-40"
              >
                Previous
              </button>
              {!submitted && (
                <button
                  onClick={toggleFlag}
                  className={`rounded-lg border px-4 py-2 text-sm ${
                    flagged.includes(i)
                      ? "border-amber-400 bg-amber-50 text-amber-700"
                      : "border-slate-300"
                  }`}
                >
                  {flagged.includes(i) ? "Flagged" : "Flag for review"}
                </button>
              )}
              <button
                onClick={() => setI(Math.min(qs.length - 1, i + 1))}
                disabled={i === qs.length - 1}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm text-white disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </section>

          <aside className="h-fit rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:sticky lg:top-20">
            <div className="mb-3 text-sm text-slate-500">
              {answered} of {qs.length} answered
            </div>
            {sections.map((name) => (
              <div key={name} className="mb-3">
                <div className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-400">
                  {name}
                </div>
                <div className="grid grid-cols-10 gap-1">
                  {qs.map((x, k) =>
                    x.section === name ? (
                      <button
                        key={k}
                        onClick={() => setI(k)}
                        className={`aspect-square rounded border text-[11px] ${paletteCls(k)}`}
                      >
                        {x.n}
                      </button>
                    ) : null
                  )}
                </div>
              </div>
            ))}
          </aside>
        </div>
      </main>
    </div>
  );
}
