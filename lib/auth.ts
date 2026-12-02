import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export type Role = "admin" | "user";
export type Session = { username: string; role: Role };

const USERS: { username: string; password: string; role: Role }[] = [
  { username: "admin", password: "admin123", role: "admin" },
  { username: "user", password: "123", role: "user" },
];

const SECRET = process.env.AUTH_SECRET ?? "dev-secret-change-me";
export const COOKIE = "gat_session";

const sign = (v: string) =>
  createHmac("sha256", SECRET).update(v).digest("base64url");

export function checkLogin(username: string, password: string): Session | null {
  const u = USERS.find((x) => x.username === username && x.password === password);
  return u ? { username: u.username, role: u.role } : null;
}

export function makeToken(s: Session) {
  const body = Buffer.from(JSON.stringify(s)).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function readToken(token?: string): Session | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = sign(body);
  if (
    sig.length !== expected.length ||
    !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))
  )
    return null;
  try {
    return JSON.parse(Buffer.from(body, "base64url").toString()) as Session;
  } catch {
    return null;
  }
}

export async function getSession() {
  return readToken((await cookies()).get(COOKIE)?.value);
}

export async function requireSession(role?: Role) {
  const s = await getSession();
  if (!s) redirect("/login");
  if (role && s.role !== role) redirect(s.role === "admin" ? "/admin" : "/");
  return s;
}
