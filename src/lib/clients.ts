import "server-only";
import { db } from "@/lib/db";

/** Everything shown about a client on their profile (theirs and the studio's view). */
export async function clientProfile(clientId: string) {
  const [user, completed, reviews] = await Promise.all([
    db.user.findFirst({
      where: { id: clientId, role: "CLIENT" },
      select: { id: true, name: true, email: true, image: true, country: true, createdAt: true },
    }),
    db.order.count({ where: { clientId, status: "COMPLETED" } }),
    db.clientReview.findMany({
      where: { clientId },
      orderBy: { createdAt: "desc" },
      include: { order: { select: { orderCode: true, scopeSnapshot: true } } },
    }),
  ]);
  if (!user) return null;
  const average = reviews.length
    ? reviews.reduce((n, r) => n + r.rating, 0) / reviews.length
    : null;
  return { user, completed, reviews, average };
}

export type ClientProfileData = NonNullable<Awaited<ReturnType<typeof clientProfile>>>;
