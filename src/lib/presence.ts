import "server-only";
import { db } from "@/lib/db";

/** Seen within this long counts as "online". Presence is refreshed about once a minute. */
export const ONLINE_MS = 2 * 60_000;
const TOUCH_EVERY_MS = 60_000;

export type Presence = { lastSeenAt: string | null; timeZone: string | null };

let zones: Set<string> | null = null;
const validZone = (tz: unknown): tz is string => {
  if (typeof tz !== "string" || tz.length > 64) return false;
  zones ??= new Set(Intl.supportedValuesOf("timeZone"));
  return zones.has(tz) || tz === "UTC";
};

/** Record that the user has the site open (and their browser time zone). Cheap: at most one write a minute. */
export async function touchPresence(userId: string, timeZone?: unknown) {
  const now = new Date();
  try {
    await db.user.updateMany({
      where: {
        id: userId,
        OR: [
          { lastSeenAt: null },
          { lastSeenAt: { lt: new Date(now.getTime() - TOUCH_EVERY_MS) } },
          // A new time zone (travel, new device) is saved straight away.
          ...(validZone(timeZone) ? [{ timeZone: null }, { timeZone: { not: timeZone } }] : []),
        ],
      },
      data: { lastSeenAt: now, ...(validZone(timeZone) && { timeZone }) },
    });
  } catch (err) {
    console.error("[presence]", err);
  }
}

export async function presenceOf(userId: string): Promise<Presence> {
  const u = await db.user.findUnique({
    where: { id: userId },
    select: { lastSeenAt: true, timeZone: true },
  });
  return { lastSeenAt: u?.lastSeenAt?.toISOString() ?? null, timeZone: u?.timeZone ?? null };
}

/** What a client sees for "Victor": the studio admin. */
export async function studioPresence(): Promise<Presence> {
  const admin = await db.user.findFirst({
    where: { role: "ADMIN" },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });
  return admin ? presenceOf(admin.id) : { lastSeenAt: null, timeZone: null };
}
