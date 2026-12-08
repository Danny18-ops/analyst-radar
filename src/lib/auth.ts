import { SignJWT } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "./db";

import { SESSION_COOKIE, verifySession } from "./auth-edge";
export { SESSION_COOKIE, verifySession };
const secret = () => new TextEncoder().encode(process.env.AUTH_SECRET || "dev-only-change-me-0123456789abcdef0123456789");

export interface Session { uid: string; role: "ADMIN" | "USER" }

export async function signSession(s: Session): Promise<string> {
  return new SignJWT({ ...s }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("30d").sign(secret());
}


export async function getSession(): Promise<Session | null> {
  const c = await cookies();
  return verifySession(c.get(SESSION_COOKIE)?.value);
}

export async function requireUser() {
  const s = await getSession();
  if (!s) redirect("/login");
  const user = await prisma.user.findUnique({ where: { id: s.uid }, include: { preference: true } });
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin() {
  const u = await requireUser();
  if (u.role !== "ADMIN") redirect("/");
  return u;
}

/** For route handlers: returns the user or null (caller sends 401/403). */
export async function apiUser(adminOnly = false) {
  const s = await getSession();
  if (!s) return null;
  const user = await prisma.user.findUnique({ where: { id: s.uid }, include: { preference: true } });
  if (!user || (adminOnly && user.role !== "ADMIN")) return null;
  return user;
}
