// components/Trend.tsx
export default function Trend({ values }: { values: number[] }) {
  if (values.length < 2)
    return <p className="text-sm text-slate-400">A trend needs at least 2 attempts.</p>;
  const w = 300;
  const h = 80;
  const x = (i: number) => (i / (values.length - 1)) * w;
  const y = (v: number) => h - (v / 100) * h;
  return (
    <svg viewBox="-8 -8 316 96" className="h-28 w-full">
      <polyline
        points={values.map((v, i) => `${x(i)},${y(v)}`).join(" ")}
        fill="none"
        stroke="#4f46e5"
        strokeWidth="2"
      />
      {values.map((v, i) => (
        <circle key={i} cx={x(i)} cy={y(v)} r="3" fill="#4f46e5" />
      ))}
    </svg>
  );
}
