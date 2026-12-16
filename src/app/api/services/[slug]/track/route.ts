import { db } from "@/lib/db";
import { getSession } from "@/lib/session";

/**
 * Service stats for the studio list: page views and "Continue" clicks.
 * Plain counters only, no visitor data is stored. Bots and admins (who
 * preview their own pages) are not counted. Always answers 204 so the
 * beacon never surfaces errors to visitors.
 */
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit/i;

export async function POST(req: Request, ctx: RouteContext<"/api/services/[slug]/track">) {
  const { slug } = await ctx.params;
  const type = new URL(req.url).searchParams.get("type");
  const done = new Response(null, { status: 204 });

  if (type !== "view" && type !== "click") return done;
  if (BOT.test(req.headers.get("user-agent") ?? "")) return done;
  const session = await getSession().catch(() => null);
  if (session?.user.role === "ADMIN") return done;

  await db.service
    .updateMany({
      where: { slug, status: "ACTIVE" },
      data: type === "view" ? { viewCount: { increment: 1 } } : { clickCount: { increment: 1 } },
    })
    .catch(() => {});
  return done;
}
