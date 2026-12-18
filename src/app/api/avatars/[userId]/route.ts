import { avatarType } from "@/lib/account";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { getObject } from "@/lib/storage";

/**
 * A user's uploaded profile photo. The studio's photo is public (shown on
 * service pages). A client's is private: only that client and admins (PRD §7.12).
 * The URL carries ?v=<version>, so the response can be cached until it changes.
 */
export async function GET(_req: Request, ctx: RouteContext<"/api/avatars/[userId]">) {
  const { userId } = await ctx.params;
  const target = await db.user.findUnique({
    where: { id: userId },
    select: { role: true, avatarKey: true },
  });
  // The studio's photo is public (it's on service pages); clients' photos are not.
  const isStudio = target?.role === "ADMIN";
  const session = isStudio ? null : await getSession();
  const viewer = session?.user;
  const allowed =
    target && (isStudio || (viewer && (viewer.id === userId || viewer.role === "ADMIN")));
  if (!allowed || !target.avatarKey) return new Response("Not found", { status: 404 });

  const bytes = await getObject(target.avatarKey);
  if (!bytes) return new Response("Not found", { status: 404 });
  return new Response(bytes as BodyInit, {
    headers: {
      "Content-Type": avatarType(target.avatarKey),
      "Content-Length": String(bytes.byteLength),
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "sandbox",
      "Cache-Control": `${isStudio ? "public" : "private"}, max-age=31536000, immutable`,
    },
  });
}
