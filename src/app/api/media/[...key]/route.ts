import { CONTENT_TYPES, isMediaKey } from "@/lib/service-media";
import { mediaUrl, readLocalRange, storageDriver, storedSize } from "@/lib/storage";

/**
 * Public service gallery files. S3: redirect to a short-lived bucket URL.
 * Local: stream from disk, with Range support so videos can seek.
 */
export async function GET(req: Request, ctx: RouteContext<"/api/media/[...key]">) {
  const key = (await ctx.params).key.join("/");
  if (!isMediaKey(key)) return new Response("Not found", { status: 404 });

  const remote = await mediaUrl(key);
  if (remote) {
    return new Response(null, {
      status: 302,
      headers: { Location: remote, "Cache-Control": "public, max-age=600" },
    });
  }
  if (storageDriver() !== "local") return new Response("Not found", { status: 404 });

  const size = await storedSize(key);
  if (size === null) return new Response("Not found", { status: 404 });
  const type = CONTENT_TYPES[key.split(".").pop() ?? ""] ?? "application/octet-stream";
  const base = {
    "Content-Type": type,
    "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff",
    // Keys are random and never reused, so the bytes never change.
    "Cache-Control": "public, max-age=31536000, immutable",
  };

  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");
  if (range) {
    let start = range[1] ? Number(range[1]) : NaN;
    let end = range[2] ? Number(range[2]) : size - 1;
    if (Number.isNaN(start)) {
      start = Math.max(0, size - end); // "bytes=-500" = last 500 bytes
      end = size - 1;
    }
    end = Math.min(end, size - 1);
    if (start > end || start >= size) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }
    return new Response(readLocalRange(key, start, end), {
      status: 206,
      headers: {
        ...base,
        "Content-Range": `bytes ${start}-${end}/${size}`,
        "Content-Length": String(end - start + 1),
      },
    });
  }
  return new Response(readLocalRange(key, 0, Math.max(0, size - 1)), {
    headers: { ...base, "Content-Length": String(size) },
  });
}
