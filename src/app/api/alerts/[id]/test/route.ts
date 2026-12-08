import { NextResponse } from "next/server";
import { route } from "@/lib/api";
import { sendTestAlert } from "@/lib/alerts";
import { prisma } from "@/lib/db";

export const POST = route<{ id: string }>(async ({ user, params }) => {
  const alert = await prisma.alert.findFirst({ where: { id: params.id, userId: user.id } });
  if (!alert) return NextResponse.json({ error: "Not found" }, { status: 404 });
  try {
    await sendTestAlert(alert);
    return { ok: true };
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Test failed" }, { status: 400 });
  }
}, { limit: 10 });
