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

/** A transaction handle — same query API as Db, without connection management. */
export type DbTx = Parameters<Parameters<Db['transaction']>[0]>[0];

/** Helpers that run both standalone and inside a transaction take this. */
export type DbOrTx = Db | DbTx;

export { schema };
export { and, asc, desc, eq, gt, gte, inArray, isNull, lt, lte, or, sql } from 'drizzle-orm';
