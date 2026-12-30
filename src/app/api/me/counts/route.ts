import { unreadCounts } from "@/lib/notifications";
import { touchPresence } from "@/lib/presence";
import { getSession } from "@/lib/session";

/** Unread badges for the top bar (polled by the signed-in shell). */
export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return Response.json({ messages: 0, notifications: 0 }, { status: 401 });
  const tz = new URL(request.url).searchParams.get("tz");
  const [counts] = await Promise.all([
    unreadCounts(session.user),
    // Polled while the site is open: doubles as "last seen".
    touchPresence(session.user.id, tz),
  ]);
  return Response.json(counts, { headers: { "Cache-Control": "no-store" } });
}
