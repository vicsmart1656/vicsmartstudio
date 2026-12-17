import { db } from "@/lib/db";
import { maxUploadBytes, storageDriver, validUploadToken, writeLocal } from "@/lib/storage";

/**
 * Local-disk uploads (development only). With S3 storage the browser uploads
 * straight to the bucket instead and never calls this route.
 */
export async function PUT(req: Request, ctx: RouteContext<"/api/files/[id]/upload">) {
  if (storageDriver() !== "local") return new Response("Not found", { status: 404 });
  const { id } = await ctx.params;
  const url = new URL(req.url);
  if (!validUploadToken(id, url.searchParams.get("exp"), url.searchParams.get("sig"))) {
    return new Response("Upload link expired", { status: 403 });
  }
  const file = await db.fileAsset.findUnique({ where: { id } });
  if (!file || file.status !== "PENDING" || !req.body) {
    return new Response("Not found", { status: 404 });
  }
  try {
    const limit = Math.min(Number(file.sizeBytes), maxUploadBytes());
    await writeLocal(file.key, req.body, limit);
  } catch (err) {
    const tooLarge = err instanceof Error && err.message === "TOO_LARGE";
    return new Response(tooLarge ? "File too large" : "Upload failed", {
      status: tooLarge ? 413 : 500,
    });
  }
  return new Response(null, { status: 204 });
}
