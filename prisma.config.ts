import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Migrations need a direct connection (Supabase: port 5432). The app itself
    // uses DATABASE_URL, which in production is the pooled one (port 6543).
    url: process.env.DIRECT_URL || env("DATABASE_URL"),
  },
});
