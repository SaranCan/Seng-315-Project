import { defineConfig } from "prisma/config";

// Prisma does not read .env by itself anymore, so we load it here (built into Node).
try {
  process.loadEnvFile();
} catch {
  // no .env file (e.g. on the hosting platform, where env vars are set directly)
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env.DATABASE_URL,
  },
});
