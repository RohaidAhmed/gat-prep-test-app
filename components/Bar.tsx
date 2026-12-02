// components/Bar.tsx
export default function Bar({ value }: { value: number }) {
  const c = value >= 70 ? "bg-emerald-500" : value >= 40 ? "bg-amber-500" : "bg-rose-500";
  return (
    <div className="h-2 w-full rounded bg-slate-100">
      <div className={`h-2 rounded ${c}`} style={{ width: `${value}%` }} />
    </div>
  );
}
