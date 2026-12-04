import type { Q, Test } from "@/lib/types";
import { SC, AN, ANT, SYN, ODD, GR, ID, PASSAGES, REL, CR } from "./pools";

type Rng = () => number;

function rng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const int = (r: Rng, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
const pick = <T>(r: Rng, a: T[]): T => a[Math.floor(r() * a.length)];
function shuffle<T>(r: Rng, a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;
const slice = <T>(a: T[], k: number, n: number): T[] =>
  Array.from({ length: n }, (_, i) => a[(k * n + i) % a.length]);
const sup = (n: number) =>
  String(n).split("").map((d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)]).join("");
const rs = (n: number) => `Rs. ${n.toLocaleString("en-US")}`;
const ord = (n: number) =>
  n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th"));

function mk(r: Rng, stem: string, correct: string, wrongs: string[], passage?: string): Q {
  const w = [...new Set(wrongs)].filter((x) => x !== correct).slice(0, 3);
  if (w.length < 3) throw new Error(`Not enough distractors: ${stem}`);
  const o = shuffle(r, [correct, ...w]);
  return passage ? [stem, o, o.indexOf(correct), passage] : [stem, o, o.indexOf(correct)];
}

function mkn(r: Rng, stem: string, correct: number, wrongs: number[], f: (n: number) => string = String): Q {
  const w = [...new Set(wrongs)].filter((x) => x !== correct && x >= 0);
  for (let d = 1; w.length < 3; d++)
    for (const x of [correct + d, correct - d])
      if (w.length < 3 && x >= 0 && x !== correct && !w.includes(x)) w.push(x);
  return mk(r, stem, f(correct), w.slice(0, 3).map(f));
}

/* ---------- Verbal (50) ---------- */
function verbal(k: number, r: Rng): Q[] {
  const out: Q[] = [];
  slice(SC, k, 5).forEach(([s, c, ...w]) => out.push(mk(r, s, c, w)));
  slice(AN, k, 8).forEach(([s, c, ...w]) => out.push(mk(r, `${s} ::`, c, w)));
  slice(ANT, k, 6).forEach(([s, c, ...w]) =>
    out.push(mk(r, `Choose the word most nearly OPPOSITE in meaning to ${s}.`, c, w)));
  slice(SYN, k, 6).forEach(([s, c, ...w]) =>
    out.push(mk(r, `Choose the word most similar in meaning to ${s}.`, c, w)));
  PASSAGES[k % PASSAGES.length].qs.forEach(([s, c, ...w]) => out.push(mk(r, s, c, w, `p${k}`)));
  slice(ODD, k, 5).forEach(([odd, ...rest]) =>
    out.push(mk(r, "Which word is different from the rest?", odd, rest)));
  slice(GR, k, 10).forEach(([s, c, ...w]) => out.push(mk(r, s, c, w)));
  slice(ID, k, 5).forEach(([s, c, ...w]) => out.push(mk(r, `“${s}” means:`, c, w)));
  return out;
}

/* ---------- Analytical (20) ---------- */
const NAMES = ["Ali", "Bilal", "Chand", "Danish", "Eman", "Farah", "Gul", "Hina", "Imran", "Jamil"];
const WORDS = ["CAT", "DOG", "SUN", "MAP", "PEN", "BAG", "CUP", "SKY", "FAN", "JAR"];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const NESTED = [
  ["puppies", "dogs", "animals"], ["roses", "flowers", "plants"], ["sedans", "cars", "vehicles"],
  ["sparrows", "birds", "animals"], ["squares", "rectangles", "shapes"], ["surgeons", "doctors", "professionals"],
];
const NONSENSE = [["glorps", "blits", "frems"], ["zips", "zaps", "zops"], ["quibs", "narfs", "plens"]];

function syl(r: Rng): Q {
  if (r() < 0.5) {
    const [a, b, c] = pick(r, NESTED);
    return mk(r, `All ${a} are ${b}. All ${b} are ${c}. Which conclusion follows?`, `All ${a} are ${c}`,
      [`All ${c} are ${a}`, `Some ${a} are not ${c}`, `No ${a} are ${c}`]);
  }
  const [a, b, c] = pick(r, NONSENSE);
  return mk(r, `No ${a} are ${b}. All ${c} are ${a}. Which conclusion follows?`, `No ${c} are ${b}`,
    [`Some ${c} are ${b}`, `All ${b} are ${c}`, `All ${c} are ${b}`]);
}
function rank(r: Rng): Q {
  const n = shuffle(r, NAMES).slice(0, 4);
  const tall = r() < 0.5;
  const stmts = shuffle(r, [0, 1, 2]).map((i) => `${n[i]} is taller than ${n[i + 1]}.`).join(" ");
  const ans = tall ? n[0] : n[3];
  return mk(r, `${stmts} Who is the ${tall ? "tallest" : "shortest"}?`, ans, n.filter((x) => x !== ans));
}
function queue(r: Rng): Q {
  const a = int(r, 8, 20), b = int(r, 6, 18), who = pick(r, NAMES), t = a + b - 1;
  return mkn(r, `${who} is ${ord(a)} from the front and ${ord(b)} from the back of a queue. How many people are in the queue?`, t, [t - 1, t + 1, t + 2]);
}
const shift = (w: string, k: number) =>
  [...w].map((c) => String.fromCharCode(((c.charCodeAt(0) - 65 + k + 26) % 26) + 65)).join("");
function coding(r: Rng): Q {
  const s = int(r, 1, 3);
  const [w1, w2] = shuffle(r, WORDS).slice(0, 2);
  return mk(r, `If ${w1} is coded as ${shift(w1, s)} (each letter moved ${s} step${s > 1 ? "s" : ""} forward), how is ${w2} coded?`,
    shift(w2, s), [shift(w2, s + 1), shift(w2, s === 1 ? 4 : s - 1), shift(w2, s + 2)]);
}
function clock(r: Rng): Q {
  const h = pick(r, [2, 3, 4, 5, 6, 8, 9, 10]);
  const a = Math.min(h * 30, 360 - h * 30);
  return mkn(r, `What is the angle between the clock hands at ${h}:00?`, a, shuffle(r, [30, 60, 90, 120, 150, 180]), (x) => `${x}°`);
}
function day(r: Rng, v: number): Q {
  const d = int(r, 0, 6);
  const n = int(r, 9, 40);
  const ans = v === 0 ? DAYS[(d + n) % 7] : DAYS[(d + 2) % 7];
  const stem = v === 0
    ? `If today is ${DAYS[d]}, what day will it be after ${n} days?`
    : `If the day before yesterday was ${DAYS[d]}, what day is it today?`;
  return mk(r, stem, ans, shuffle(r, DAYS.filter((x) => x !== ans)));
}
function direction(r: Rng): Q {
  const [a, b, c] = pick(r, [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [9, 12, 15], [12, 16, 20]]);
  const who = pick(r, NAMES);
  const [d1, d2] = pick(r, [["north", "east"], ["south", "west"], ["north", "west"], ["south", "east"]]);
  return mkn(r, `${who} walks ${a} km ${d1} and then ${b} km ${d2}. How far is ${who} from the start?`, c,
    [a + b, Math.abs(a - b), c + 1], (x) => `${x} km`);
}
function series(r: Rng, kind: number): Q {
  let t: number[];
  if (kind === 0) { const a = int(r, 2, 20), d = int(r, 3, 12); t = [0, 1, 2, 3, 4].map((i) => a + d * i); }
  else if (kind === 1) { const a = int(r, 2, 5), q = int(r, 2, 3); t = [0, 1, 2, 3, 4].map((i) => a * Math.pow(q, i)); }
  else { const c = int(r, 0, 5), s = int(r, 2, 5); t = [0, 1, 2, 3, 4].map((i) => Math.pow(s + i, 2) + c); }
  return mkn(r, `Find the next number: ${t.slice(0, 4).join(", ")}, ?`, t[4], [t[4] + 2, t[4] - 2, t[4] + 6]);
}
function letters(r: Rng): Q {
  const step = int(r, 2, 4), start = int(r, 0, 25 - step * 4);
  const L = (i: number) => String.fromCharCode(65 + start + step * i);
  const code = 65 + start + step * 4;
  const wrongs = [code - 1, code - 2, code + 1, code + 2, code - 3]
    .filter((c) => c >= 65 && c <= 90).map((c) => String.fromCharCode(c));
  return mk(r, `Find the next letter: ${[0, 1, 2, 3].map(L).join(", ")}, ?`, L(4), wrongs);
}
function allbut(r: Rng): Q {
  const total = int(r, 12, 30), keep = int(r, 3, 9), item = pick(r, ["pens", "marbles", "books", "coins"]);
  return mkn(r, `A drawer has ${total} ${item}. All but ${keep} are lost. How many remain?`, keep, [total - keep, total, 0]);
}
function pigeon(r: Rng): Q {
  const c = int(r, 2, 4);
  const cols = ["red", "green", "blue", "white"].slice(0, c);
  const desc = cols.map((col) => `${int(r, 5, 9)} ${col}`).join(", ");
  return mkn(r, `A bag holds ${desc} marbles. What is the minimum number drawn to be sure of two of the same colour?`, c + 1, [c, c + 2, c + 3]);
}
function analytical(k: number, r: Rng): Q[] {
  const qs: Q[] = [
    syl(r), rank(r), queue(r), coding(r), coding(r), clock(r), day(r, 0), day(r, 1), direction(r),
    series(r, 0), series(r, 1), series(r, 2), letters(r), allbut(r), pigeon(r),
    ...slice(REL, k, 2).map(([s, c, ...w]) => mk(r, s, c, w)),
    ...slice(CR, k, 3).map(([s, c, ...w]) => mk(r, s, c, w)),
  ];
  return shuffle(r, qs);
}

/* ---------- Quantitative (30) ---------- */
const PROB: P[] = [
  ["a number greater than 4 on a fair die", "1/3", "1/2", "1/6", "2/3"],
  ["a prime number on a fair die", "1/2", "1/3", "1/6", "2/3"],
  ["two heads in two tosses of a fair coin", "1/4", "1/2", "1/3", "1/8"],
  ["a multiple of 3 on a fair die", "1/3", "1/2", "1/6", "2/3"],
  ["a sum of 7 with two fair dice", "1/6", "1/12", "1/8", "1/36"],
  ["exactly one head in two tosses of a fair coin", "1/2", "1/4", "1/3", "3/4"],
  ["a red card from a standard 52-card deck", "1/2", "1/4", "1/13", "1/52"],
  ["an ace from a standard 52-card deck", "1/13", "1/4", "1/52", "4/13"],
];
const FRAC: P[] = [
  ["0.75", "3/4", "1/2", "2/3", "4/5"], ["0.6", "3/5", "1/2", "2/3", "4/5"],
  ["0.125", "1/8", "1/4", "1/5", "1/6"], ["0.4", "2/5", "1/4", "3/5", "4/5"],
  ["0.35", "7/20", "3/5", "1/3", "7/10"], ["0.05", "1/20", "1/5", "1/50", "1/10"],
  ["0.8", "4/5", "3/4", "2/25", "5/4"],
];
type P = [string, string, string, string, string];
const cm2 = (x: number) => `${x} cm²`;
const pc = (x: number) => `${x}%`;

const QT: ((r: Rng) => Q)[] = [
  (r) => { const p = pick(r, [10, 15, 20, 25, 30, 35, 40, 45, 60, 75]), n = int(r, 5, 30) * 20, a = (p * n) / 100; return mkn(r, `What is ${p}% of ${n}?`, a, [a + 10, a - 10, a + 20]); },
  (r) => { const a = int(r, 2, 6), b = a + int(r, 1, 5), k = int(r, 5, 30); return mkn(r, `Two numbers are in the ratio ${a} : ${b} and their sum is ${(a + b) * k}. What is the larger number?`, b * k, [a * k, ((a + b) * k) / 2, b * k + k]); },
  (r) => { const avg = int(r, 10, 40), s = int(r, 2, 5), nums = [-2, -1, 0, 1, 2].map((i) => avg + i * s); return mkn(r, `What is the average of ${shuffle(r, nums).join(", ")}?`, avg, [avg + s, avg - s, avg + 1]); },
  (r) => { const P = int(r, 2, 10) * 1000, R = pick(r, [5, 8, 10, 12]), T = int(r, 2, 4), si = (P * R * T) / 100; return mkn(r, `What is the simple interest on ${rs(P)} at ${R}% per year for ${T} years?`, si, [(P * R) / 100, si * 2, si + (P * R) / 100], rs); },
  (r) => { const v = pick(r, [40, 48, 60, 72, 80, 90]), t = pick(r, [1.5, 2.5, 3.5]), d = v * t; return mkn(r, `A car travels at ${v} km/h for ${t} hours. How far does it go?`, d, [d + 10, d - 10, d + 20], (x) => `${x} km`); },
  (r) => { const x = int(r, 2, 12), a = int(r, 2, 9), b = int(r, 1, 20); return mkn(r, `Solve for x: ${a}x + ${b} = ${a * x + b}`, x, [x + 1, x - 1, x + 2]); },
  (r) => {
    const s = int(r, 0, 2);
    if (s === 0) { const l = int(r, 8, 20), w = int(r, 4, 7); return mkn(r, `What is the area of a rectangle ${l} cm long and ${w} cm wide?`, l * w, [2 * (l + w), l * w + l, l * w - w], cm2); }
    if (s === 1) { const b = 2 * int(r, 4, 10), h = int(r, 5, 12); return mkn(r, `What is the area of a triangle with base ${b} cm and height ${h} cm?`, (b * h) / 2, [b * h, b + h, (b * h) / 2 + h], cm2); }
    const k = int(r, 1, 3); return mkn(r, `What is the area of a circle of radius ${7 * k} cm? (use π = 22/7)`, 154 * k * k, [44 * k, 308 * k * k, 154 * k * k + 22], cm2);
  },
  (r) => { const p = int(r, 4, 30) * 100, d = pick(r, [10, 15, 20, 25, 30, 40]), f = (p * (100 - d)) / 100; return mkn(r, `An item costs ${rs(p)}. What is its price after a ${d}% discount?`, f, [(p * d) / 100, f + p / 20, f - p / 20], rs); },
  (r) => { const [a, b] = pick(r, [[8, 12], [12, 18], [15, 20], [9, 12], [14, 21], [16, 24], [18, 24], [20, 30]]), L = lcm(a, b), G = gcd(a, b); return r() < 0.5 ? mkn(r, `What is the LCM of ${a} and ${b}?`, L, [G, a * b, L * 2]) : mkn(r, `What is the HCF of ${a} and ${b}?`, G, [L, G * 2, a * b]); },
  (r) => { const [s, c, a, b, e] = pick(r, PROB); return mk(r, `What is the probability of getting ${s}?`, c, [a, b, e]); },
  (r) => { const n = int(r, 5, 10), nm = ["", "", "", "", "", "pentagon", "hexagon", "heptagon", "octagon", "nonagon", "decagon"][n]; return mkn(r, `What is the sum of the interior angles of ${n === 8 ? "an" : "a"} ${nm}?`, (n - 2) * 180, [(n - 1) * 180, (n - 3) * 180, (n + 1) * 180], (x) => `${x}°`); },
  (r) => { const [a, b] = pick(r, [[10, 15], [12, 6], [20, 30], [12, 24], [18, 9], [24, 8], [30, 45], [40, 60]]), t = (a * b) / (a + b); return mkn(r, `A can finish a job in ${a} days and B in ${b} days. Working together, how many days do they need?`, t, [Math.min(a, b), a + b, t + 2], (x) => `${x} days`); },
  (r) => {
    const c = int(r, 5, 30) * 20;
    if (r() < 0.5) { const p = pick(r, [10, 20, 25, 40]); return mkn(r, `An article bought for ${rs(c)} is sold for ${rs((c * (100 + p)) / 100)}. What is the profit percentage?`, p, [p + 5, p - 5, p * 2], pc); }
    const l = pick(r, [10, 20, 25]); return mkn(r, `An article bought for ${rs(c)} is sold for ${rs((c * (100 - l)) / 100)}. What is the loss percentage?`, l, [l + 5, l - 5, l * 2], pc);
  },
  (r) => { const sq = [9, 16, 25, 36, 49, 64, 81, 100, 121, 144, 169, 196, 225], a = pick(r, sq); let b = pick(r, sq); while (b === a) b = pick(r, sq); const ans = Math.sqrt(a) + Math.sqrt(b); return mkn(r, `What is √${a} + √${b}?`, ans, [ans + 1, ans - 1, ans + 2]); },
  (r) => {
    const nums = shuffle(r, Array.from({ length: 20 }, (_, i) => i + 1)).slice(0, 5), s = [...nums].sort((x, y) => x - y);
    if (r() < 0.5) return mkn(r, `What is the median of ${nums.join(", ")}?`, s[2], [s[1], s[3], s[0], s[4]]);
    const rg = s[4] - s[0]; return mkn(r, `What is the range of ${nums.join(", ")}?`, rg, [s[4], rg + 1, rg - 1, s[0]]);
  },
  (r) => { const [a, b, c, d] = pick(r, [[2, 3, 4, 5], [3, 4, 2, 5], [5, 6, 3, 4], [1, 2, 3, 4], [2, 5, 3, 7], [4, 5, 10, 3]]), m = lcm(b, c), x = (a * m) / b, z = (d * m) / c; return mk(r, `If x : y = ${a} : ${b} and y : z = ${c} : ${d}, then x : y : z =`, `${x} : ${m} : ${z}`, [`${a} : ${b} : ${d}`, `${a} : ${m} : ${d}`, `${x} : ${m} : ${z + 1}`, `${x + 1} : ${m} : ${z}`]); },
  (r) => { const l = int(r, 8, 25), w = int(r, 4, l - 1); return mkn(r, `A rectangle is ${l} cm long and ${w} cm wide. What is its perimeter?`, 2 * (l + w), [l * w, l + w, 2 * l + w], (x) => `${x} cm`); },
  (r) => { const p1 = pick(r, [10, 15, 20, 25, 30]), A = int(r, 5, 20) * 20, p2 = pick(r, [10, 20, 25]), B = int(r, 2, 10) * 20, ans = (p1 * A) / 100 + (p2 * B) / 100; return mkn(r, `What is ${p1}% of ${A} plus ${p2}% of ${B}?`, ans, [ans + 5, ans - 5, ans + 10]); },
  (r) => { const [len, t, s] = pick(r, [[90, 9, 36], [150, 10, 54], [200, 10, 72], [250, 10, 90], [270, 9, 108], [180, 12, 54]]); return mkn(r, `A ${len} m long train passes a pole in ${t} seconds. What is its speed?`, s, [s + 18, s - 18, s + 9], (x) => `${x} km/h`); },
  (r) => { const a = int(r, 3, 12); return mk(r, `Simplify (x + ${a})(x − ${a}).`, `x² − ${a * a}`, [`x² + ${a * a}`, `x² − ${2 * a}`, `x² − ${a}`, `x² + ${2 * a}`]); },
  (r) => { const n = pick(r, [10, 12, 15, 20, 25, 30]), s = (n * (n + 1)) / 2; return mkn(r, `What is the sum of the first ${n} natural numbers?`, s, [(n * (n - 1)) / 2, s + n, s - n]); },
  (r) => { const [d, c, a, b, e] = pick(r, FRAC); return mk(r, `Express ${d} as a fraction.`, c, [a, b, e]); },
  (r) => { const n = int(r, 5, 12); return mkn(r, `How many diagonals does a polygon with ${n} sides have?`, (n * (n - 3)) / 2, [(n * (n - 1)) / 2, n - 3, n * (n - 3)]); },
  (r) => { const [m, w] = pick(r, [[15, 5], [20, 5], [30, 10], [40, 10], [45, 5], [30, 20], [35, 15], [60, 20]]), pm = (m * 100) / (m + w), milk = r() < 0.5, ans = milk ? pm : 100 - pm; return mkn(r, `A mixture has ${m} L of milk and ${w} L of water. What percentage of it is ${milk ? "milk" : "water"}?`, ans, [ans + 5, ans - 5, ans + 10], pc); },
  (r) => { for (;;) { const [a, b] = pick(r, [[2, 5], [3, 4], [2, 6], [5, 2], [4, 3], [3, 3]]), [c, d] = pick(r, [[3, 2], [2, 4], [4, 2], [5, 2]]), ans = Math.pow(a, b) - Math.pow(c, d); if (ans > 0) return mkn(r, `What is the value of ${a}${sup(b)} − ${c}${sup(d)}?`, ans, [ans + 1, ans - 1, ans + 2, ans - 2]); } },
  (r) => { const p = int(r, 5, 20) * 100, d1 = pick(r, [10, 20, 30, 40]), d2 = pick(r, [10, 20, 30, 40]), f = (p * (100 - d1) * (100 - d2)) / 10000; return mkn(r, `Two successive discounts of ${d1}% and ${d2}% are given on ${rs(p)}. What is the final price?`, f, [(p * (100 - d1 - d2)) / 100, f + p / 20, f - p / 20], rs); },
  (r) => { const [f, s, y] = pick(r, [[40, 10, 10], [36, 12, 12], [45, 15, 15], [32, 8, 8], [45, 5, 5], [36, 6, 6], [50, 10, 10], [48, 8, 8]]), sm = (a: number, b: number) => { const g = gcd(a, b); return `${a / g} : ${b / g}`; }; return mk(r, `A father is ${f} years old and his son is ${s}. What is the ratio of their ages after ${y} years?`, sm(f + y, s + y), [sm(f, s), sm(f + y, s), sm(f, s + y), sm(f + 2 * y, s + y)]); },
  (r) => { const [a, b] = pick(r, [[6, 12], [8, 24], [10, 15], [12, 36], [4, 12], [9, 18], [15, 30]]), t = (a * b) / (b - a); return mkn(r, `A tap fills a tank in ${a} hours and a leak empties it in ${b} hours. With both open, how long does the tank take to fill?`, t, [b - a, a + b, t + 4], (x) => `${x} hours`); },
  (r) => { const [m1, d1, m2] = pick(r, [[6, 12, 9], [8, 15, 10], [12, 10, 8], [10, 18, 15], [15, 8, 10], [6, 20, 8], [9, 16, 12]]), a = (m1 * d1) / m2; return mkn(r, `${m1} men build a wall in ${d1} days. How many days would ${m2} men take?`, a, [d1, a + 2, a - 2], (x) => `${x} days`); },
  (r) => { const base = int(r, 2, 15) * 20, inc = pick(r, [10, 20, 25, 50]); return mkn(r, `The price of an item rises from ${rs(base)} to ${rs((base * (100 + inc)) / 100)}. What is the percentage increase?`, inc, [inc + 5, inc - 5, inc * 2], pc); },
];

export function buildTest(k: number, seed = 1000 + k * 7919): Test {
  const r = rng(seed);
  return {
    id: `test-${k + 4}`,
    title: `GAT Practice Test ${k + 4}`,
    durationMin: 120,
    passages: { [`p${k}`]: PASSAGES[k % PASSAGES.length].text },
    sections: [
      { name: "Verbal Ability", questions: verbal(k, r) },
      { name: "Analytical Reasoning", questions: analytical(k, r) },
      { name: "Quantitative Reasoning", questions: QT.map((f) => f(r)) },
    ],
  };
}

export const generatedTests: Test[] = [0, 1, 2, 3, 4].map((k) => buildTest(k));
