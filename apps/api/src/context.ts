import type { CreateFastifyContextOptions } from '@trpc/server/adapters/fastify';
import { and, createDb, eq, gt, schema, type Db } from '@liaison/db';
import { ADMIN_SESSION_COOKIE } from '@liaison/shared';
import { parseCookies } from './auth/cookie';
import { verifyParentJwt } from './auth/jwt';
import { sha256 } from './auth/tokens';

// Created lazily on first request so the pool is built after env is loaded.
let db: Db | undefined;

export interface AdminPrincipal {
  id: string;
  fullName: string;
  email: string;
  role: 'admin' | 'member';
}

export interface ParentPrincipal {
  id: string;
  fullName: string;
  email: string;
}

export interface Context {
  db: Db;
  /** Raw Fastify reply — used to set/clear the admin session cookie. */
  res: CreateFastifyContextOptions['res'];
  /** Present when a valid admin session cookie was sent. */
  admin: AdminPrincipal | null;
  /** Id of the live admin session row (for logout). */
  adminSessionId: string | null;
  /** Present when a valid parent JWT bearer token was sent. */
  parent: ParentPrincipal | null;
}

async function resolveAdmin(
  db: Db,
  cookieHeader: string | undefined,
): Promise<{ admin: AdminPrincipal; sessionId: string } | null> {
  const token = parseCookies(cookieHeader)[ADMIN_SESSION_COOKIE];
  if (!token) return null;
  const [row] = await db
    .select({
      sessionId: schema.adminSessions.id,
      id: schema.admins.id,
      fullName: schema.admins.fullName,
      email: schema.admins.email,
      role: schema.admins.role,
    })
    .from(schema.adminSessions)
    .innerJoin(schema.admins, eq(schema.adminSessions.adminId, schema.admins.id))
    .where(
      and(
        eq(schema.adminSessions.tokenHash, sha256(token)),
        gt(schema.adminSessions.expiresAt, new Date()),
      ),
    )
    .limit(1);
  if (!row) return null;
  const { sessionId, ...admin } = row;
  return { admin, sessionId };
}

async function resolveParent(db: Db, authHeader: string | undefined): Promise<ParentPrincipal | null> {
  if (!authHeader?.startsWith('Bearer ')) return null;
  const parentId = verifyParentJwt(authHeader.slice('Bearer '.length));
  if (!parentId) return null;
  const [row] = await db
    .select({
      id: schema.parents.id,
      fullName: schema.parents.fullName,
      email: schema.parents.email,
    })
    .from(schema.parents)
    .where(eq(schema.parents.id, parentId))
    .limit(1);
  return row ?? null;
}

export async function createContext(opts: CreateFastifyContextOptions): Promise<Context> {
  db ??= createDb();
  const [adminResult, parent] = await Promise.all([
    resolveAdmin(db, opts.req.headers.cookie),
    resolveParent(db, opts.req.headers.authorization),
  ]);
  return {
    db,
    res: opts.res,
    admin: adminResult?.admin ?? null,
    adminSessionId: adminResult?.sessionId ?? null,
    parent,
  };
}
