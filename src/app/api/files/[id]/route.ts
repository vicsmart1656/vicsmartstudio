import { db } from "@/lib/db";
import { canAccess, INLINE_TYPES } from "@/lib/files";
import { getSession } from "@/lib/session";
import { downloadUrl, readLocal, storageDriver } from "@/lib/storage";

/**
 * Download (or view, with ?inline=1 for safe types) a stored file. Access is
 * checked on every request: the owning client and admins only.
 */
export async function GET(req: Request, ctx: RouteContext<"/api/files/[id]">) {
  const session = await getSession();
  if (!session) return new Response("Sign in to download files", { status: 401 });
  const { id } = await ctx.params;
  const file = await db.fileAsset.findUnique({ where: { id } });
  if (!file || file.status !== "READY" || !canAccess(file, session.user)) {
    return new Response("Not found", { status: 404 });
  }

  const inline = new URL(req.url).searchParams.has("inline") && INLINE_TYPES.has(file.contentType);
  const remote = await downloadUrl(file.key, file.name, inline);
  if (remote) return Response.redirect(remote, 302);
  if (storageDriver() !== "local") return new Response("Not found", { status: 404 });

  try {
    return new Response(readLocal(file.key), {
      headers: {
        "Content-Type": inline ? file.contentType : "application/octet-stream",
        "Content-Length": String(file.sizeBytes),
        "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(file.name)}`,
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "sandbox",
        "Cache-Control": "private, max-age=300",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
