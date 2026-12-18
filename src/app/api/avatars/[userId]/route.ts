import { avatarType } from "@/lib/account";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { getObject } from "@/lib/storage";

/**
 * A user's uploaded profile photo. Signed-in only: you can see your own photo,
 * the studio's, and (as an admin) any client's. Never public (PRD §7.12).
 * The URL carries ?v=<version>, so the response can be cached until it changes.
 */
export async function GET(_req: Request, ctx: RouteContext<"/api/avatars/[userId]">) {
  const session = await getSession();
  if (!session) return new Response("Sign in to view photos", { status: 401 });
  const { userId } = await ctx.params;

  const target = await db.user.findUnique({
    where: { id: userId },
    select: { role: true, avatarKey: true },
  });
  const viewer = session.user;
  const allowed =
    target && (viewer.id === userId || viewer.role === "ADMIN" || target.role === "ADMIN");
  if (!allowed || !target.avatarKey) return new Response("Not found", { status: 404 });

  const bytes = await getObject(target.avatarKey);
  if (!bytes) return new Response("Not found", { status: 404 });
  return new Response(bytes as BodyInit, {
    headers: {
      "Content-Type": avatarType(target.avatarKey),
      "Content-Length": String(bytes.byteLength),
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "sandbox",
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
}
