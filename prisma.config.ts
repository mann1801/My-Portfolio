import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

// Prisma does not read .env files when a config file is present. Locally the
// connection string lives in .env.local (gitignored); on Vercel it is injected
// into the environment and the file does not exist.
if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env["DATABASE_URL"] || "",
  },
});
