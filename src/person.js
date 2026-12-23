// How host answers account.flisk.si when a person downloads or deletes their data (connectors ADR 0136 and 0145). The rules of
// the two calls are in person-data.js, which is shared. This file says what host keeps, and in which order it goes.
// The database is shared with inference, voto and fleet: only tables named host_ are read or written here.
import { personData } from './person-data.js';
import * as jwt from './service-jwt.js';
import { forgetNoted, loginsOf } from './people.js';
import { PROVIDERS, parseRef } from './providers/index.js';
import { providerKey } from './store.js';

const HOUR = 3600;
const BACKUP_DAYS = 30;
const STOPS_PER_CALL = 15; // a stop can take two calls to the provider and Cloudflare allows 50 a request; account asks again

const marks = (list) => list.map(() => '?').join(', ');
const rows = async (env, sql, logins) => (await env.DB.prepare(sql.replace('IN ()', `IN (${marks(logins)})`)).bind(...logins).all()).results;

async function read(env, person, fetchImpl) {
  const logins = await loginsOf(env, person, fetchImpl);
  if (!logins.length) return {};
  const [keys, providers, computers, prefs] = await Promise.all([
    rows(env, 'SELECT login, name, created, last_used FROM host_keys WHERE login IN () ORDER BY created', logins),
    rows(env, 'SELECT login, provider, created FROM host_provider_keys WHERE login IN () ORDER BY created', logins),
    rows(env, 'SELECT login, ref AS id, provider, url, created, removed FROM host_hosts WHERE login IN () ORDER BY n', logins),
    rows(env, 'SELECT login, default_provider, updated FROM host_prefs WHERE login IN () ORDER BY login', logins),
  ]);
  return {
    github_names: logins,
    host_keys: keys,
    hosting_providers_connected: providers,
    computers,
    preferences: prefs,
    not_in_this_file: ['The host keys, your keys at hosting companies and the tokens of your computers.'],
  };
}

// Stops one computer at the hosting company. Unlike the Stop button, a missing key is a failure: nothing may be forgotten while
// it can still run and cost money.
async function stop(env, computer, { fetchImpl, providers }) {
  const parsed = parseRef(computer.ref);
  const adapter = providers[parsed?.provider];
  const key = adapter?.demo ? 'demo' : adapter && (await providerKey(env, computer.login, parsed.provider));
  if (!key) throw new Error('a computer cannot be stopped without the hosting key');
  try {
    await adapter.remove(key, parsed.id, { fetchImpl });
  } catch (e) {
    if (e.status !== 404) throw new Error('a computer could not be stopped');
  }
  await env.DB.prepare('UPDATE host_hosts SET removed = ? WHERE n = ?').bind(new Date().toISOString(), computer.n).run();
}

async function remove(env, person, deps) {
  const logins = await loginsOf(env, person, deps.fetchImpl);
  const completed = { status: 'completed', stays: [] };
  if (!logins.length) return completed;

  // 1. Stop the computers. If one cannot be stopped, nothing is deleted.
  const running = () => rows(env, 'SELECT n, login, ref FROM host_hosts WHERE login IN () AND removed IS NULL ORDER BY n', logins);
  const first = (await running()).slice(0, STOPS_PER_CALL);
  for (const computer of first) await stop(env, computer, deps);
  if ((await running()).length) return { status: 'in_progress', stays: [] };

  // 2. The rows. host_people goes last: without it nobody knows whose the others are.
  const tables = ['host_keys', 'host_provider_keys', 'host_hosts', 'host_prefs', 'host_people'];
  await env.DB.batch(tables.map((t) => env.DB.prepare(`DELETE FROM ${t} WHERE login IN (${marks(logins)})`).bind(...logins)));
  forgetNoted(env, logins);
  return {
    status: 'completed',
    stays: [
      { what: 'Your keys at hosting companies', why: 'Host deleted its copy. Only you can end the key itself, where you made it.', until: null },
      { what: "Copies in our provider's backups", why: 'They cannot be deleted one by one. They expire by themselves.', until: new Date(deps.now + BACKUP_DAYS * 24 * HOUR * 1000).toISOString().slice(0, 10) },
    ],
  };
}

async function firstUse(env, { jti, exp }, now) {
  await env.DB.prepare('DELETE FROM host_once WHERE expires <= ?').bind(now).run();
  const res = await env.DB.prepare('INSERT OR IGNORE INTO host_once (state, expires) VALUES (?, ?)').bind(`fs1:${jti}`, exp).run();
  return (res.meta?.changes ?? 0) === 1;
}
const recent = async (env, now) => (await env.DB.prepare("SELECT COUNT(*) AS n FROM host_once WHERE state LIKE 'person:%' AND expires > ?").bind(now).first()).n;
async function countDelete(env, { githubId }, now) {
  await env.DB.prepare('INSERT INTO host_once (state, expires) VALUES (?, ?) ON CONFLICT(state) DO UPDATE SET expires = excluded.expires').bind(`person:${githubId}`, now + HOUR).run();
  return recent(env, now);
}

// GET /fs1/check, where flisk-sh/secrets tests a new key of account before account gets it.
async function checkKey(request, env, origin, now) {
  const callers = jwt.callersWithKeys({ account: { actions: ['check'], why: ['cleanup'] } }, env);
  try {
    await jwt.verifyServiceJwt(jwt.serviceJwtOf(request), { callers, aud: origin, action: 'check', now });
    return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
  } catch (err) {
    if (!(err instanceof jwt.ServiceJwtError)) throw err;
    return Response.json({ error: 'unauthorized' }, { status: 401, headers: { 'cache-control': 'no-store' } });
  }
}

/** The answer to /person-data and /fs1/check, or null for every other path. */
export async function personRoutes(request, env, { origin, fetchImpl = fetch, providers = PROVIDERS, now = Date.now() }) {
  const { pathname } = new URL(request.url);
  const seconds = Math.floor(now / 1000);
  if (request.method === 'GET' && pathname === '/fs1/check') return checkKey(request, env, origin, seconds);
  if (!env.DB) return null;
  return personData(request, {
    jwt, env, service: 'host', origin, now,
    read: (person) => read(env, person, fetchImpl),
    remove: (person) => remove(env, person, { fetchImpl, providers, now }),
    firstUse: (used) => firstUse(env, used, seconds),
    countDelete: (person) => countDelete(env, person, seconds),
    recent: () => recent(env, seconds),
  });
}
