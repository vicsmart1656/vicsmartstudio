import { isMediaKey } from "@/lib/service-media";
import { storageDriver, validMediaToken, writeLocal } from "@/lib/storage";

/**
 * Local-disk uploads of service gallery files (development only). With S3 the
 * browser PUTs straight to the bucket. The signed link names the key and size.
 */
export async function PUT(req: Request) {
  if (storageDriver() !== "local") return new Response("Not found", { status: 404 });
  const token = validMediaToken(new URL(req.url));
  if (!token || !isMediaKey(token.key) || !req.body) {
    return new Response("Upload link expired", { status: 403 });
  }
  try {
    await writeLocal(token.key, req.body, token.size);
  } catch (err) {
    const tooLarge = err instanceof Error && err.message === "TOO_LARGE";
    return new Response(tooLarge ? "File too large" : "Upload failed", {
      status: tooLarge ? 413 : 500,
    });
  }
  return new Response(null, { status: 204 });
}
