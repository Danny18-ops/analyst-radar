// Edge-safe session verification (no Prisma / next/headers imports).
import { jwtVerify } from "jose";

export const SESSION_COOKIE = "radar_session";
const secret = () => new TextEncoder().encode(process.env.AUTH_SECRET || "dev-only-change-me-0123456789abcdef0123456789");

export async function verifySession(token: string | undefined): Promise<{ uid: string; role: "ADMIN" | "USER" } | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return { uid: String(payload.uid), role: payload.role === "ADMIN" ? "ADMIN" : "USER" };
  } catch {
    return null;
  }
}
