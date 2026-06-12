import { defineConfig } from 'drizzle-kit';

// Migrations use the DIRECT (unpooled) connection. Env is provided at run time
// (local .env / Doppler); empty fallback keeps `drizzle-kit` importable without it.
export default defineConfig({
  schema: './src/schema/index.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? '',
  },
});
