import { NextResponse } from "next/server";
import { ZodError, type ZodSchema } from "zod";
import { apiUser } from "./auth";
import { captureError } from "./logger";
import { rateLimit } from "./ratelimit";

type Handler<T> = (ctx: { user: NonNullable<Awaited<ReturnType<typeof apiUser>>>; req: Request; params: T }) => Promise<Response | unknown>;

/** Wraps a route handler with auth, rate limiting and uniform error responses. */
export function route<T = Record<string, string>>(handler: Handler<T>, opts: { admin?: boolean; limit?: number } = {}) {
  return async (req: Request, ctx: { params: Promise<T> }) => {
    const user = await apiUser(opts.admin);
    if (!user) return NextResponse.json({ error: opts.admin ? "Forbidden" : "Unauthorized" }, { status: opts.admin ? 403 : 401 });
    const rl = rateLimit(`${user.id}:${new URL(req.url).pathname}:${req.method}`, opts.limit ?? 120, 60_000);
    if (!rl.ok) return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": String(rl.retryAfter) } });
    try {
      const out = await handler({ user, req, params: (await ctx?.params) ?? ({} as T) });
      return out instanceof Response ? out : NextResponse.json(out ?? { ok: true });
    } catch (e) {
      if (e instanceof ZodError) return NextResponse.json({ error: "Invalid input", issues: e.issues }, { status: 400 });
      captureError(e, { path: new URL(req.url).pathname });
      return NextResponse.json({ error: "Server error" }, { status: 500 });
    }
  };
}

export async function body<T>(req: Request, schema: ZodSchema<T>): Promise<T> {
  return schema.parse(await req.json());
}
