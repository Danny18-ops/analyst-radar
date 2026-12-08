import type { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { alertSchema } from "@/lib/schemas";

export const GET = route(async ({ user }) => (await prisma.alert.findMany({ where: { userId: user.id } })).map((a) => ({ ...a, target: a.target ? "•••" : null })));

export const POST = route(async ({ user, req }) => {
  try {
    const d = alertSchema.parse(await req.json());
    const a = await prisma.alert.create({ data: { userId: user.id, name: d.name, channel: d.channel, target: d.channel === "BROWSER" ? null : d.target, criteria: d.criteria as Prisma.InputJsonValue } });
    await audit(user.id, "alert.create", "Alert", a.id, { channel: d.channel, criteria: d.criteria });
    return { id: a.id };
  } catch (e) {
    if (e instanceof ZodError) return NextResponse.json({ error: e.issues[0]?.message ?? "Invalid alert" }, { status: 400 });
    throw e;
  }
}, { limit: 30 });
