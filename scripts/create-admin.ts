/**
 * Provision (or promote) the studio admin. This is the ONLY way to create an admin:
 * public signup always creates CLIENT accounts (PRD §3.1).
 *
 *   pnpm admin:create --email victor@vicsmart.studio --name "Victor"
 *
 * Prompts for a password (min 12 chars). The admin must then sign in at /admin/login
 * and enrol an authenticator app before any admin page opens.
 */
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { stdin, stdout } from "node:process";
import { createInterface } from "node:readline/promises";
import { PrismaPg } from "@prisma/adapter-pg";
import { hashPassword } from "better-auth/crypto";
import { PrismaClient } from "../src/generated/prisma/client";

function arg(name: string) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

async function promptHidden(question: string): Promise<string> {
  const rl = createInterface({ input: stdin, output: stdout, terminal: true });
  // Mute echo while typing the password.
  const out = rl as unknown as { _writeToOutput: (s: string) => void };
  let muted = false;
  out._writeToOutput = (s: string) => {
    if (!muted) stdout.write(s);
  };
  const pending = rl.question(question);
  muted = true;
  const answer = await pending;
  rl.close();
  stdout.write("\n");
  return answer;
}

async function main() {
  const email = arg("email")?.trim().toLowerCase();
  const name = arg("name")?.trim() || "Victor";
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Usage: pnpm admin:create --email you@domain.com --name "Your Name"');
  }

  const db = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
  });
  try {
    const existing = await db.user.findUnique({ where: { email } });

    if (existing) {
      await db.user.update({
        where: { id: existing.id },
        data: { role: "ADMIN", emailVerified: true, accountStatus: "ACTIVE" },
      });
      await db.auditLog.create({
        data: {
          action: "admin.promoted",
          entityType: "User",
          entityId: existing.id,
          metadata: { via: "script" },
        },
      });
      console.log(`✔ ${email} is now an admin. Sign in at /admin/login to set up 2FA.`);
      return;
    }

    const password =
      process.env.ADMIN_PASSWORD ?? (await promptHidden("Admin password (min 12 chars): "));
    if (password.length < 12) throw new Error("Use at least 12 characters for the admin password.");

    const userId = randomUUID();
    await db.$transaction([
      db.user.create({
        data: {
          id: userId,
          name,
          email,
          emailVerified: true,
          role: "ADMIN",
          accountStatus: "ACTIVE",
        },
      }),
      db.account.create({
        data: {
          id: randomUUID(),
          accountId: userId,
          providerId: "credential",
          userId,
          password: await hashPassword(password),
        },
      }),
      db.auditLog.create({
        data: {
          action: "admin.created",
          entityType: "User",
          entityId: userId,
          metadata: { via: "script" },
        },
      }),
    ]);
    console.log(`✔ Admin ${email} created. Sign in at /admin/login and set up 2FA.`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((err) => {
  console.error(`✖ ${err instanceof Error ? err.message : err}`);
  process.exit(1);
});
