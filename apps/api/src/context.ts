import type { CreateFastifyContextOptions } from '@trpc/server/adapters/fastify';
import { createDb, type Db } from '@liaison/db';

const db = createDb();

export function createContext(_opts: CreateFastifyContextOptions): Context {
  return { db };
}

export interface Context {
  db: Db;
}
