import './env'; // must come first — loads env before db/context modules evaluate
import cors from '@fastify/cors';
import { fastifyTRPCPlugin } from '@trpc/server/adapters/fastify';
import Fastify from 'fastify';
import { createContext } from './context';
import { appRouter } from './router';

const port = Number(process.env.PORT ?? 3000);

async function main() {
  const app = Fastify({ logger: true });

  // `credentials: true` is required so the admin console can send its session
  // cookie cross-origin (Vite dev server → API). `origin: true` reflects the
  // request origin, which is necessary when credentials are allowed.
  await app.register(cors, { origin: true, credentials: true });
  await app.register(fastifyTRPCPlugin, {
    prefix: '/trpc',
    trpcOptions: { router: appRouter, createContext },
  });

  app.get('/health', async () => ({ ok: true, time: new Date().toISOString() }));

  await app.listen({ port, host: '0.0.0.0' });
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
