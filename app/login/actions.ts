"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE, checkLogin, makeToken } from "@/lib/auth";

export async function login(
  _prev: string | undefined,
  fd: FormData
): Promise<string | undefined> {
  const s = checkLogin(
    String(fd.get("username") ?? "").trim(),
    String(fd.get("password") ?? "")
  );
  if (!s) return "Invalid username or password";
  (await cookies()).set(COOKIE, makeToken(s), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 12,
    secure: process.env.NODE_ENV === "production",
  });
  redirect(s.role === "admin" ? "/admin" : "/");
}

export async function logout() {
  (await cookies()).delete(COOKIE);
  redirect("/login");
}
