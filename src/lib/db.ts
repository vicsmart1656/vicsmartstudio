import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

/**
 * One Prisma client per server process. In dev, hot reload re-runs modules,
 * so the instance is cached on globalThis to avoid exhausting connections.
 * After `prisma generate` the client class itself changes: a cached instance
 * of the old class is replaced (and disconnected), so no dev restart is needed.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
}

function getClient() {
  const cached = globalForPrisma.prisma;
  if (cached instanceof PrismaClient) return cached;
  if (cached) void (cached as { $disconnect?: () => Promise<void> }).$disconnect?.();
  return createClient();
}

export const db = getClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
