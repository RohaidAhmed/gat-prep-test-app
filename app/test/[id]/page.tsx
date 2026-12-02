import { notFound } from "next/navigation";
import { getTest, tests } from "@/data/tests";
import { requireSession } from "@/lib/auth";
import TestRunner from "@/components/TestRunner";

export const instant = false;

export function generateStaticParams() {
  return tests.map((t) => ({ id: t.id }));
}

export default async function TestPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const s = await requireSession("user");
  const { id } = await params;
  const test = getTest(id);
  if (!test) notFound();
  return <TestRunner test={test} username={s.username} />;
}
