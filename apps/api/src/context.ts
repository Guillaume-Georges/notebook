import type { CreateFastifyContextOptions } from '@trpc/server/adapters/fastify';
import { createDb, type Db } from '@liaison/db';

// Created lazily on first request so the pool is built after env is loaded.
let db: Db | undefined;

export function createContext(_opts: CreateFastifyContextOptions): Context {
  db ??= createDb();
  return { db };
}

export interface Context {
  db: Db;
}
