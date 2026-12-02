// components/ScoreBadge.tsx (replace)
"use client";
import { useEffect, useState } from "react";

export default function ScoreBadge({
  id,
  username,
  best,
}: {
  id: string;
  username: string;
  best: string | null;
}) {
  const [inProgress, setInProgress] = useState(false);
  useEffect(() => {
    const raw = localStorage.getItem(`gat:${username}:${id}`);
    setInProgress(!!raw && !JSON.parse(raw).submitted);
  }, [id, username]);

  const label = inProgress ? "Resume" : best ? `Best ${best}` : "Start";
  return (
    <span className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-700">
      {label}
    </span>
  );
}
