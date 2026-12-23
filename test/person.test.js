import { describe, expect, spyOn, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { handle } from '../src/index.js';
import { signServiceJwt } from '../src/service-jwt.js';
import { recordHost } from '../src/store.js';
import { seal } from '../src/vault.js';
import { fakeD1 } from './d1.js';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const ORIGIN = 'https://host.flisk.si';
const SECRET = 'a-vault-secret-long-enough-for-the-test';
const KID = '202612231200';
const b64u = (b) => Buffer.from(b).toString('base64url');
const pair = await crypto.subtle.generateKey('Ed25519', true, ['sign', 'verify']);
const PRIVATE = b64u(await crypto.subtle.exportKey('pkcs8', pair.privateKey));
const PUBLIC = b64u(await crypto.subtle.exportKey('raw', pair.publicKey));

// What inference, voto and fleet keep in the same database.
const NEIGHBOURS = ['users', 'keys', 'provider_keys', 'account', 'fleet_keys'];
function newEnv() {
  const env = { DB: fakeD1(read('schema.sql')), PUBLIC_ORIGIN: ORIGIN, PROVIDER_KEYS_SECRET: SECRET, [`FS1_PUB_ACCOUNT_${KID}`]: PUBLIC };
  for (const t of NEIGHBOURS) env.DB.raw.exec(`CREATE TABLE ${t} (login TEXT, github_id INTEGER); INSERT INTO ${t} VALUES ('octo', 7)`);
  return env;
}
const sql = (env, q, ...p) => env.DB.raw.query(q).run(...p);
const count = (env, table, login) => env.DB.raw.query(`SELECT COUNT(*) AS n FROM ${table} WHERE login = ?`).get(login).n;
const TABLES = ['host_keys', 'host_provider_keys', 'host_hosts', 'host_prefs', 'host_people'];
const kept = (env, login) => TABLES.map((t) => count(env, t, login));

async function seed(env, login, id, { computers = 1 } = {}) {
  sql(env, 'INSERT INTO host_people (login, github_id, checked) VALUES (?, ?, ?)', login, id, 'x');
  sql(env, 'INSERT INTO host_keys (hash, id, login, name, hint, created) VALUES (?, ?, ?, ?, ?, ?)', `hash-${login}`, 'abc', login, 'laptop', 'host_abc…wxyz', '2026-01-01');
  sql(env, 'INSERT INTO host_provider_keys (login, provider, sealed, hint, created) VALUES (?, ?, ?, ?, ?)', login, 'render', await seal(SECRET, `rnd-key-of-${login}`), 'octo', '2026-01-01');
  sql(env, 'INSERT INTO host_prefs (login, default_provider, updated) VALUES (?, ?, ?)', login, 'render', '2026-01-01');
  for (let i = 0; i < computers; i++) await recordHost(env, login, { ref: `host_render_srv-${login}-${i}`, provider: 'render', url: 'https://x.example', token: 'fleetd-token' });
}

function providers(remove = async () => {}) {
  const stopped = [];
  return { stopped, render: { label: 'Render', remove: async (key, id) => { stopped.push([key, id]); await remove(id); } } };
}
async function ask(env, method, { login = 'octo', githubId = 7, action, path = '/person-data', why = 'person', ...opts } = {}) {
  const token = await signServiceJwt({ iss: 'account', kid: KID, aud: ORIGIN, login, githubId, action: action ?? (method === 'GET' ? 'person_read' : 'person_delete'), why }, PRIVATE, Date.now() / 1000);
  return handle(new Request(`${ORIGIN}${path}`, { method, headers: { authorization: `Bearer ${token}` } }), env, opts);
}
async function quiet(run) {
  const spies = ['log', 'warn', 'error'].map((l) => spyOn(console, l).mockImplementation(() => {}));
  try { return await run(); } finally { spies.forEach((s) => s.mockRestore()); }
}

describe('GET /person-data', () => {
  test('gives what host keeps about this GitHub id, and no secret', async () => {
    const env = newEnv();
    await seed(env, 'octo', 7);
    await seed(env, 'other', 8);
    const res = await ask(env, 'GET');
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.service).toBe('host');
    expect(body.data.github_names).toEqual(['octo']);
    expect(body.data.computers.map((c) => c.id)).toEqual(['host_render_srv-octo-0']);
    const text = JSON.stringify(body);
    for (const secret of ['rnd-key-of', 'fleetd-token', 'hash-octo', 'wxyz', 'other']) expect(text).not.toContain(secret);
  });

  test('a name that another GitHub account holds now gets nothing', async () => {
    const env = newEnv();
    await seed(env, 'octo', 7);
    expect((await (await ask(env, 'GET', { githubId: 9 })).json()).data).toEqual({});
  });

  test('asks GitHub for an id that is not filled yet', async () => {
    const env = newEnv();
    await seed(env, 'octo', 7);
    sql(env, 'UPDATE host_people SET github_id = NULL, checked = NULL');
    const fetchImpl = async () => Response.json({ id: 7, created_at: '2015-01-01T00:00:00Z' });
    expect((await (await ask(env, 'GET', { fetchImpl })).json()).data.github_names).toEqual(['octo']);
  });

  test('without a token, and with a token for another action, nothing is said', async () => {
    const env = newEnv();
    expect((await quiet(() => handle(new Request(`${ORIGIN}/person-data`), env))).status).toBe(401);
    expect((await quiet(() => ask(env, 'GET', { action: 'person_delete' }))).status).toBe(401);
  });

  test('a stranger learns only whether many were deleted', async () => {
    const res = await handle(new Request(`${ORIGIN}/person-data?check=limit`), newEnv());
    expect(await res.json()).toEqual({ service: 'host', many: false });
  });
});

describe('DELETE /person-data', () => {
  test('stops the computers with the person key, then deletes only their host_ rows', async () => {
    const env = newEnv();
    await seed(env, 'octo', 7, { computers: 2 });
    await seed(env, 'other', 8);
    const p = providers();
    const res = await quiet(() => ask(env, 'DELETE', { providers: p }));
    expect((await res.json()).status).toBe('completed');
    expect(p.stopped).toEqual([['rnd-key-of-octo', 'srv-octo-0'], ['rnd-key-of-octo', 'srv-octo-1']]);
    expect(kept(env, 'octo')).toEqual([0, 0, 0, 0, 0]);
    expect(kept(env, 'other')).toEqual([1, 1, 1, 1, 1]);
    // host shares its database with inference, voto and fleet.
    for (const t of NEIGHBOURS) expect(count(env, t, 'octo')).toBe(1);
    // Asked again, it has nothing left to do.
    expect((await (await quiet(() => ask(env, 'DELETE', { providers: p }))).json()).status).toBe('completed');
  });

  test('deletes nothing when a computer cannot be stopped', async () => {
    const env = newEnv();
    await seed(env, 'octo', 7);
    const p = providers(async () => { throw Object.assign(new Error('down'), { status: 500 }); });
    expect((await quiet(() => ask(env, 'DELETE', { providers: p }))).status).toBe(502);
    expect(kept(env, 'octo')).toEqual([1, 1, 1, 1, 1]);
  });

  test('deletes nothing when the hosting key of a running computer is gone', async () => {
    const env = newEnv();
    await seed(env, 'octo', 7);
    sql(env, 'DELETE FROM host_provider_keys');
    expect((await quiet(() => ask(env, 'DELETE', { providers: providers() }))).status).toBe(502);
    expect(kept(env, 'octo')).toEqual([1, 0, 1, 1, 1]);
  });

  test('a computer the company no longer has counts as stopped', async () => {
    const env = newEnv();
    await seed(env, 'octo', 7);
    const p = providers(async () => { throw Object.assign(new Error('gone'), { status: 404 }); });
    expect((await (await quiet(() => ask(env, 'DELETE', { providers: p }))).json()).status).toBe('completed');
  });

  test('many computers are stopped over several calls', async () => {
    const env = newEnv();
    await seed(env, 'octo', 7, { computers: 17 });
    const p = providers();
    expect((await (await quiet(() => ask(env, 'DELETE', { providers: p }))).json()).status).toBe('in_progress');
    expect(kept(env, 'octo')[0]).toBe(1);
    expect((await (await quiet(() => ask(env, 'DELETE', { providers: p }))).json()).status).toBe('completed');
    expect(p.stopped).toHaveLength(17);
  });
});

describe('GET /fs1/check', () => {
  test('accepts a key of account and nothing else', async () => {
    const env = newEnv();
    expect((await ask(env, 'GET', { path: '/fs1/check', action: 'check', why: 'cleanup' })).status).toBe(204);
    expect((await ask(env, 'GET', { path: '/fs1/check' })).status).toBe(401);
  });
});
