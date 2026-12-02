import { promises as fs } from "fs";
import path from "path";
import type { Attempt } from "./types";

const FILE = path.join(process.cwd(), ".data", "attempts.json");

export async function readAttempts(): Promise<Attempt[]> {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8"));
  } catch {
    return [];
  }
}

async function write(all: Attempt[]) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(all, null, 2));
}

export async function addAttempt(a: Attempt) {
  const all = await readAttempts();
  all.push(a);
  await write(all);
}

export async function updateAttempt(id: string, patch: Partial<Attempt>) {
  const all = await readAttempts();
  const i = all.findIndex((x) => x.id === id);
  if (i >= 0) all[i] = { ...all[i], ...patch };
  await write(all);
}
