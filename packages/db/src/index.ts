import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

let pool: Pool | undefined;

/** Lazily-created pg pool against the (pooled) Neon connection string. */
export function getPool(): Pool {
  if (!pool) {
    pool = new Pool({ connectionString: process.env.DATABASE_URL });
  }
  return pool;
}

/** Drizzle client bound to the pool and schema. */
export function createDb() {
  return drizzle(getPool(), { schema });
}

export type Db = ReturnType<typeof createDb>;

export { schema };
export { sql } from 'drizzle-orm';
