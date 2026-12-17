import { unreadCounts } from "@/lib/notifications";
import { getSession } from "@/lib/session";

/** Unread badges for the top bar (polled by the signed-in shell). */
export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ messages: 0, notifications: 0 }, { status: 401 });
  const counts = await unreadCounts(session.user);
  return Response.json(counts, { headers: { "Cache-Control": "no-store" } });
}
