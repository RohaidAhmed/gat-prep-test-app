import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getTest } from "@/data/tests";
import { addAttempt } from "@/lib/db";
import { buildAttempt } from "@/lib/score";

export async function POST(req: Request) {
  const s = await getSession();
  if (!s || s.role !== "user")
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    const body = await req.json();
    const test = getTest(String(body.testId));
    if (!test) return NextResponse.json({ error: "unknown test" }, { status: 404 });
    const attempt = buildAttempt(test, s.username, body);
    await addAttempt(attempt);
    return NextResponse.json({ id: attempt.id, score: attempt.score, total: attempt.total });
  } catch (e) {
    console.error("save attempt failed", e);
    return NextResponse.json({ error: "save failed" }, { status: 500 });
  }
}
