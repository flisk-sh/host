import { readFileSync } from 'node:fs';
import { handle } from '../src/index.js';
import { fakeD1 } from '../test/d1.js';

const DB = fakeD1(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
const port = Number(process.env.PORT) || 8798;
const env = { DB, SESSION_SECRET: 'dev-only-secret', PROVIDER_KEYS_SECRET: 'dev-only-provider-keys-secret-0123456789', DEV_LOGIN: process.env.DEV_LOGIN || 'local-dev', PUBLIC_ORIGIN: `http://localhost:${port}` };
// In production Cloudflare answers public/ before the Worker; do the same here.
const asset = async (request) => {
  const { pathname } = new URL(request.url);
  if (!/^\/assets\/[\w/-]+(\.[\w-]+)+$/.test(pathname)) return null;
  const file = Bun.file(new URL(`../public${pathname}`, import.meta.url));
  return (await file.exists()) ? new Response(file) : null;
};
Bun.serve({ port, fetch: async (request) => (await asset(request)) || handle(request, env) });
console.log(`host on http://localhost:${port}`);
