import { defineConfig } from 'tsup';

// Bundle the server (workspace TS + deps) into a single self-contained ESM file,
// so the runtime image needs only node + dist/server.js — no node_modules.
export default defineConfig({
  entry: ['src/server.ts'],
  // CJS so Fastify/avvio's dynamic require() of node builtins works after bundling.
  // With "type": "module" in package.json, tsup emits dist/server.cjs.
  format: ['cjs'],
  platform: 'node',
  target: 'node22',
  bundle: true,
  noExternal: [/.*/], // inline everything…
  external: ['pg-native'], // …except pg's optional native binding (loaded via try/catch)
  clean: true,
  minify: false,
  sourcemap: true,
});
