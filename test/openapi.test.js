import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { handle } from '../src/index.js';
import { openapi } from '../src/openapi.js';
import { createKey, listHosts } from '../src/store.js';
import { fakeD1 } from './d1.js';

const O = 'https://host.test';
const doc = openapi(O);
const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');

// Says where an answer differs from its description, or nothing.
function differs(value, schema, where) {
  const s = schema.$ref ? doc.components.schemas[schema.$ref.split('/').pop()] : schema;
  if (s.enum) return s.enum.includes(value) ? [] : [`${where}: ${value}`];
  const type = value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value;
  if (![s.type].flat().includes(type)) return [`${where} is ${type}`];
  if (type === 'array') return value.flatMap((v) => differs(v, s.items, `${where}[]`));
  if (type !== 'object') return [];
  const missing = s.required.filter((k) => !(k in value)).map((k) => `${where}.${k} is missing`);
  return [...missing, ...Object.entries(value).flatMap(([k, v]) => (s.properties[k] ? differs(v, s.properties[k], `${where}.${k}`) : [`${where}.${k} is not described`]))];
}

async function start() {
  const env = { DB: fakeD1(read('schema.sql')), SESSION_SECRET: 's'.repeat(32), PROVIDER_KEYS_SECRET: 'p'.repeat(40), PUBLIC_ORIGIN: O };
  const { key } = await createKey(env, 'tester', 'k');
  const call = async (method, path, { body, signedIn = true, template = path } = {}) => {
    const res = await handle(new Request(O + path, { method, headers: signedIn ? { authorization: `Bearer ${key}` } : {}, body: body && JSON.stringify(body) }), env);
    const said = doc.paths[template][method.toLowerCase()].responses[res.status];
    expect([method, path, res.status, Boolean(said)]).toEqual([method, path, res.status, true]);
    const answer = await res.json();
    expect(differs(answer, said.content['application/json'].schema, `${method} ${template}`)).toEqual([]);
    return { status: res.status, answer };
  };
  return { env, call };
}

test('/openapi.json is served as JSON and linked for people and models', async () => {
  const res = await handle(new Request(`${O}/openapi.json`));
  expect(res.headers.get('content-type')).toContain('application/json');
  expect(await res.json()).toEqual(JSON.parse(JSON.stringify(doc)));
  for (const page of ['/llms.txt', '/developers']) expect(await (await handle(new Request(O + page))).text()).toContain('/openapi.json');
});

test('it names every /v1 address in index.js, and no other', () => {
  const code = read('src/index.js');
  const plain = [...code.matchAll(/path === '(\/v1\/[^']+)'/g)].map((m) => m[1]);
  const withId = [...code.matchAll(/\^((?:\\\/[\w-]+)+)\\\/\(\[\^\/\]\+\)\$\/\.exec\(path\)/g)].map((m) => `${m[1].replaceAll('\\', '')}/{id}`).filter((p) => p.startsWith('/v1/'));
  expect([...new Set([...plain, ...withId])].sort()).toEqual(Object.keys(doc.paths).sort());
});

test('every call answers what it says', async () => {
  const { env, call } = await start();
  const open = { signedIn: false };
  expect((await call('GET', '/v1/hosts-catalog', open)).status).toBe(200);
  expect((await call('GET', '/v1/sandbox-rating', open)).status).toBe(200);
  expect((await call('GET', '/v1/hosts', open)).status).toBe(401);
  expect((await call('GET', '/v1/providers')).status).toBe(200);
  expect((await call('POST', '/v1/hosts', { body: { provider: 'nobody' } })).status).toBe(400);
  const { answer } = await call('POST', '/v1/hosts', { body: { provider: 'demo' } });
  expect((await call('GET', '/v1/hosts')).answer.hosts).toHaveLength(1);
  const one = `/v1/hosts/${answer.id}`;
  const template = '/v1/hosts/{id}';
  expect((await call('GET', one, { template })).answer.credential).toBe(answer.credential);
  expect((await call('DELETE', one, { template })).answer).toEqual({ ok: true });
  expect((await call('DELETE', one, { template })).answer).toEqual({ ok: true, alreadyGone: true });
  expect((await call('GET', '/v1/hosts/none', { template })).status).toBe(404);
  expect((await call('DELETE', '/v1/hosts/none', { template })).status).toBe(404);
  expect((await listHosts(env, 'tester'))[0].removed).toBeTruthy();
});

test('the 121st call in a minute says how long to wait', async () => {
  const { env } = await start();
  const { key } = await createKey(env, 'tester', 'fast');
  env.LIMIT_CACHE = { match: async () => new Response('120'), put: async () => {} };
  const res = await handle(new Request(`${O}/v1/hosts`, { headers: { authorization: `Bearer ${key}` } }), env);
  const wait = Number(res.headers.get('retry-after'));
  expect([res.status, wait > 0 && wait <= 60]).toEqual([429, true]);
  expect(Object.entries(doc.paths).flatMap(([path, methods]) => Object.entries(methods).filter(([, call]) => call.responses?.[429] && !call.responses[429].headers?.['Retry-After']).map(([method]) => `${method} ${path}`))).toEqual([]);
});
