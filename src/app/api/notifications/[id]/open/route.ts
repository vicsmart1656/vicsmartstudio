import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";

/** Mark one notification read, then go where it points (same-site paths only). */
export async function GET(req: Request, ctx: RouteContext<"/api/notifications/[id]/open">) {
  const { id } = await ctx.params;
  const session = await getSession();
  if (!session) return NextResponse.redirect(new URL("/login", req.url));

  const n = await db.notification.findFirst({ where: { id, userId: session.user.id } });
  if (n && !n.readAt) {
    await db.notification.update({ where: { id: n.id }, data: { readAt: new Date() } });
  }
  const fallback = session.user.role === "ADMIN" ? "/admin/notifications" : "/portal/notifications";
  const target = n?.href && n.href.startsWith("/") && !n.href.startsWith("//") ? n.href : fallback;
  return NextResponse.redirect(new URL(target, req.url));
}
