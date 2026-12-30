import { FAVICON_PATH } from './favicon.js';
import { HOSTS, CHECKED } from './hosts.js';
import { ranked, RATED } from './rating.js';
import { hostsPage } from './home.js';
import { openapi } from './openapi.js';
import { esc, ratingPage } from './page.js';
import { cabinetPage, docsPage, messagePage } from './console.js';
import { PROVIDERS, hostRef, parseRef } from './providers/index.js';
import { bearer, newToken } from './auth.js';
import { fliskSession } from './flisk-session.js';
import { forAccount, isOldTab } from './old-tab.js';
import { fillLater, noteLogin, ownsName, recordSignIn } from './people.js';
import { personRoutes } from './person.js';
import { vaultReady } from './vault.js';
import { getDefaultProvider, setDefaultProvider, connectProvider, createKey, disconnectProvider, getHost, listConnections, listHosts, listKeys, loginForKey, markHostRemoved, providerKey, recordHost, revokeKey } from './store.js';
import { overMinuteLimit } from './limit.js';
import { withSecurityHeaders } from './security-headers.js';
import { ICON_SVG, TOUCH_PNG_BASE64 } from './icon.js';

const TOUCH_ICON_PNG = Uint8Array.from(atob(TOUCH_PNG_BASE64), (c) => c.charCodeAt(0));

// Sign-in by someone whose GitHub name another account had when host's rows were made (src/people.js).
const OTHER_ACCOUNT = ['This name has data from another account', 'Host already holds data under your GitHub name for a different GitHub account, so it cannot sign you in. Write to us privately: github.com/flisk-sh/host/security/advisories/new'];

const auth = fliskSession({ slug: 'host', days: 7 });

function safeDecode(value) {
  try { return decodeURIComponent(value); } catch { return null; }
}

// RFC 9116 asks the file to carry an Expires no more than a year out, so compute it per request: a fixed date
// goes stale and, once it is under six months, the test below (and a reader) sees an expiring contact.
const securityTxt = (now = new Date()) => `Contact: https://github.com/flisk-sh/host/security/advisories/new
Expires: ${new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000).toISOString()}
Preferred-Languages: en
Canonical: https://host.flisk.si/.well-known/security.txt
`;

const LLMS = (o) => `# Host

Free places to run your own agent pods, and a cabinet that starts a pod host (fleetd) with your own hosting-provider key. No money moves through Flisk.

- Catalog of hosts and the catch for each (checked ${CHECKED}): ${o}/ and ${o}/v1/hosts-catalog (JSON)
- Cabinet (GitHub sign-in): ${o}/console
- Description of the API: ${o}/openapi.json (OpenAPI 3.1)
- API (Bearer host_ key): GET /v1/providers, GET|POST /v1/hosts {"provider": "..."}, GET|DELETE /v1/hosts/:id
- Result: a credential token@https://address for the Fleet pod provider on https://fleet.flisk.si
- Pods on these hosts are not sandboxes: trusted code only.
`;
// Cloudflare's zone-level content-signals notice is what host.flisk.si serves for /robots.txt today.
// Keep it verbatim and append the Sitemap directive so crawlers that only read robots.txt find /sitemap.xml.
const CONTENT_SIGNALS = `# As a condition of accessing this website, you agree to abide by the following
# content signals:

# (a)  If a content-signal = yes, you may collect content for the corresponding
#      use.
# (b)  If a content-signal = no, you may not collect content for the
#      corresponding use.
# (c)  If the website operator does not include a content signal for a
#      corresponding use, the website operator neither grants nor restricts
#      permission via content signal with respect to the corresponding use.

# The content signals and their meanings are:

# search:   building a search index and providing search results (e.g., returning
#           hyperlinks and short excerpts from your website's contents). Search does not
#           include providing AI-generated search summaries.
# ai-input: inputting content into one or more AI models (e.g., retrieval
#           augmented generation, grounding, or other real-time taking of content for
#           generative AI search answers).
# ai-train: training or fine-tuning AI models.

# ANY RESTRICTIONS EXPRESSED VIA CONTENT SIGNALS ARE EXPRESS RESERVATIONS OF
# RIGHTS UNDER ARTICLE 4 OF THE EUROPEAN UNION DIRECTIVE 2019/790 ON COPYRIGHT
# AND RELATED RIGHTS IN THE DIGITAL SINGLE MARKET.

`;
const HEADERS = { 'content-type': 'text/html; charset=utf-8' };
const html = (body, status = 200, extra = {}) => new Response(body, { status, headers: { ...HEADERS, ...extra } });
const NOT_FOUND_HTML = '<!doctype html>\n<meta charset="utf-8">\n<title>Page not found</title><script src="https://flisk.si/assets/bar.js" defer></script><script src="https://flisk.si/assets/footer.js" defer></script>\n<link rel="stylesheet" href="https://flisk.si/assets/fonts/flisk-sans.css?v=2">\n<style>body{font:400 16px/1.5 "Flisk Sans",system-ui,sans-serif}</style>\n<p>Nothing lives at this address. <a href="/">Go home</a>.</p>\n';
const notFound = () => html(NOT_FOUND_HTML, 404, { 'cache-control': 'public, max-age=300' });
const json = (status, body, extra = {}) => Response.json(body, { status, headers: { 'cache-control': 'no-store', ...extra } });
const redirect = (to, extra = {}) => new Response(null, { status: 303, headers: { location: to, ...extra } });
// The console's pages: each has its own path (flisk-sh/.github ADR-0024). /console shows the overview.
const PAGES = ['overview', 'hosts', 'keys'];
const safeNext = (n) => (new RegExp(`^/(console|${PAGES.join('|')})(\\?[\\w=&%.-]*)?$`).test(n || '') ? n : '/console');
// "providers" is the older name of the Hosts page, and the console's Docs row is the public /developers.
const pageNamed = (name) => (name === 'providers' ? 'hosts' : name === 'docs' ? 'developers' : PAGES.includes(name) ? name : 'console');

/** The path of an address these pages had before, `/console?section=x` or `/console/x`; null when it is not one. */
function oldPage(url) {
  const under = /^\/console\/(overview|hosts|providers|keys|docs)$/.exec(url.pathname)?.[1];
  if (url.pathname === '/providers') return `/hosts${url.search}`;
  // Same for the result page of Stop, which sits at /console/hosts/<id>/stop.
  if (/^\/console\/hosts\/[^/]+\/stop$/.test(url.pathname)) return '/hosts';
  const asked = under ?? (url.pathname === '/console' ? url.searchParams.get('section') : null);
  if (asked === null) return null;
  const query = new URLSearchParams(url.searchParams);
  query.delete('section');
  return `/${pageNamed(asked)}${query.size ? `?${query}` : ''}`;
}

// Start a pod host on `provider` with the user's own provider key. Returns { host } or { status, error }.
export async function startHost(env, login, provider, { fetchImpl = fetch, providers = PROVIDERS } = {}) {
  const adapter = providers[provider];
  if (!adapter) return { status: 400, error: `unknown provider "${provider}". Known: ${Object.keys(providers).join(', ')}` };
  const key = adapter.demo ? 'demo' : await providerKey(env, login, provider);
  if (!key) return { status: 400, error: `connect ${adapter.label} on the Hosts page first` };
  const token = newToken();
  const name = `fleetd-${newToken().slice(0, 8)}`;
  let made;
  try {
    made = await adapter.create(key, { name, token }, { fetchImpl });
  } catch (e) {
    return { status: 502, error: `${adapter.label} refused: ${String(e?.message || e).slice(0, 200)}` };
  }
  const ref = hostRef(provider, made.id);
  await recordHost(env, login, { ref, provider, url: made.url, token });
  return { host: { id: ref, provider, url: made.url, token, credential: `${token}@${made.url}` } };
}

export async function stopHost(env, login, ref, { fetchImpl = fetch, providers = PROVIDERS } = {}) {
  const parsed = parseRef(ref);
  const host = parsed && (await getHost(env, login, ref));
  if (!host) return { status: 404, error: 'no such host' };
  if (host.removed) return { ok: true, alreadyGone: true };
  const adapter = providers[parsed.provider];
  const key = adapter?.demo ? 'demo' : await providerKey(env, login, parsed.provider);
  if (adapter && !adapter.demo && !key) {
    return { status: 400, error: `connect ${adapter.label} first or delete ${parsed.id} directly in ${adapter.label}` };
  }
  if (adapter && key) {
    try {
      await adapter.remove(key, parsed.id, { fetchImpl });
    } catch (e) {
      if (e.status !== 404) return { status: 502, error: `${adapter.label} refused: ${String(e?.message || e).slice(0, 200)}` };
    }
  }
  await markHostRemoved(env, login, ref);
  return { ok: true };
}

async function route(request, env = {}, opts = {}) {
  // HEAD is GET without the body.
  if (request.method === 'HEAD') {
    const r = await handle(new Request(request.url, { method: 'GET', headers: request.headers }), env, opts);
    return new Response(null, { status: r.status, headers: r.headers });
  }
  const { providers = PROVIDERS, fetchImpl = fetch } = opts;
  const url = new URL(request.url);
  const path = url.pathname;
  const origin = env.PUBLIC_ORIGIN || url.origin;
  const site = { ...env, PUBLIC_ORIGIN: origin };

  // ---- account.flisk.si: a person downloads or deletes their data (src/person.js)
  const person = await personRoutes(request, env, { origin, fetchImpl, providers });
  if (person) return person;

  // ---- public
  if (request.method === 'GET' && path === '/') return html(hostsPage(origin), 200, { 'cache-control': 'public, max-age=300' });
  if (request.method === 'GET' && (path === '/zh' || path === '/zh/')) return html(hostsPage(origin, 'zh'), 200, { 'cache-control': 'public, max-age=300' });
  if (request.method === 'GET' && path === '/docs') return redirect('/developers'); // the old address
  if (request.method === 'GET' && path === '/developers') return html(docsPage(origin), 200, { 'cache-control': 'public, max-age=300' });
  if (request.method === 'GET' && (path === '/rating' || path === '/rating/')) return html(ratingPage(ranked(), RATED), 200, { 'cache-control': 'public, max-age=300' });
  if (request.method === 'GET' && path === '/v1/sandbox-rating') return Response.json({ rated: RATED, sandboxes: ranked() }, { headers: { 'access-control-allow-origin': '*', 'cache-control': 'public, max-age=300' } });
  if (request.method === 'GET' && path === '/openapi.json') return Response.json(openapi(origin), { headers: { 'access-control-allow-origin': '*', 'cache-control': 'public, max-age=300' } });
  if (request.method === 'GET' && path === '/v1/hosts-catalog') return Response.json({ checked: CHECKED, hosts: HOSTS }, { headers: { 'access-control-allow-origin': '*', 'cache-control': 'public, max-age=300' } });

  if (request.method === 'GET' && path === FAVICON_PATH) return new Response(ICON_SVG, { headers: { 'content-type': 'image/svg+xml', 'cache-control': 'public, max-age=86400' } });
  if (request.method === 'GET' && path === '/apple-touch-icon.png') return new Response(TOUCH_ICON_PNG, { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' } });
  if (request.method === 'GET' && path === '/.well-known/security.txt') return new Response(securityTxt(), { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=86400' } });
  if (request.method === 'GET' && path === '/robots.txt') return new Response(`${CONTENT_SIGNALS}Sitemap: ${origin}/sitemap.xml\n`, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
  const ALT = `<xhtml:link rel="alternate" hreflang="en" href="${origin}/"/><xhtml:link rel="alternate" hreflang="zh" href="${origin}/zh/"/><xhtml:link rel="alternate" hreflang="x-default" href="${origin}/"/>`;
  if (request.method === 'GET' && path === '/sitemap.xml') return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml"><url><loc>${origin}/</loc>${ALT}</url><url><loc>${origin}/zh/</loc>${ALT}</url><url><loc>${origin}/developers</loc></url><url><loc>${origin}/rating</loc></url></urlset>\n`, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
  if (request.method === 'GET' && path === '/llms.txt') return new Response(LLMS(origin), { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' } });

  // ---- sign-in
  if (request.method === 'GET' && path === '/auth/start') {
    if (!env.DB || !env.SESSION_SECRET) return html(messagePage('Sign-in is not set up', 'This copy of host has no key store or session secret yet.'), 503);
    const next = safeNext(url.searchParams.get('next'));
    const switching = url.searchParams.get('switch') === '1';
    if (!switching && (await auth.read(request, site))) return redirect(next);
    if (env.DEV_LOGIN) return redirect(next, { 'set-cookie': await auth.cookie(site, { login: env.DEV_LOGIN, id: 1 }) });
    if (!auth.ready(env)) return html(messagePage('Sign-in is not set up', 'This copy of host does not know the key of login.flisk.si yet.'), 503);
    return auth.start(request, site, { next });
  }
  if (request.method === 'GET' && path === '/auth/done') {
    const { user, next } = await auth.done(request, site);
    if (!env.DB || !user) return html(messagePage('Sign-in failed', 'The sign-in link expired. Start again.'), 400, { 'set-cookie': auth.clearState(site) });
    if (!(await recordSignIn(env, user))) return html(messagePage(...OTHER_ACCOUNT), 403, { 'set-cookie': auth.clearState(site) });
    // A new account has no key to manage yet, so it starts on the first steps, not on the key list.
    const to = safeNext(next);
    const first = to === '/keys' && !(await listKeys(env, user.login)).length && !(await listHosts(env, user.login)).length;
    return auth.finish(site, user, first ? '/console' : to);
  }
  if (request.method === 'POST' && path === '/auth/signout') {
    if (!auth.fromOurPages(request, site)) return html(messagePage('Not allowed', 'This form only works from host itself.'), 403);
    return redirect('/', { 'set-cookie': auth.signOut(site) });
  }

  const moved = request.method === 'GET' && oldPage(url);
  if (moved) return redirect(moved);

  // ---- cabinet
  const pageName = request.method === 'GET' ? path.slice(1) : '';
  if (path === '/console' || path.startsWith('/console/') || PAGES.includes(pageName)) {
    if (!env.DB) return html(messagePage('Sign-in is not set up', 'This copy of host has no key store yet.'), 503);
    const session = await auth.read(request, site);
    if (!session) return request.method === 'GET' ? redirect(`/auth/start?next=${encodeURIComponent(path + url.search)}`) : html(messagePage('Signed out', 'Sign in again.'), 401);
    const { login } = session;
    if (!(await ownsName(env, login, session.id))) return html(messagePage(...OTHER_ACCOUNT), 403, { 'set-cookie': auth.signOut(site) });
    await noteLogin(env, login);
    const canConnect = vaultReady(env);
    const page = async (section, extra = {}) =>
      html(cabinetPage({ origin, login, section, canConnect, hosts: await listHosts(env, login), defaultProvider: await getDefaultProvider(env, login), keys: await listKeys(env, login), connections: await listConnections(env, login), ...extra }), 200, { 'cache-control': 'no-store' });
    if (request.method === 'GET' && path === '/console') return page('overview');
    if (PAGES.includes(pageName)) return page(pageName);
    if (request.method === 'POST') {
      if (!auth.fromOurPages(request, site)) return html(messagePage('Not allowed', 'This form only works from host itself.'), 403);
      const form = await request.formData().catch(() => null);
      if (path === '/console/keys') {
        const made = await createKey(env, login, form?.get('name'));
        return page('keys', { newKey: made.key, error: made.error });
      }
      let m = /^\/console\/keys\/([a-f0-9]{12})\/revoke$/.exec(path);
      if (m) return page('keys', { error: (await revokeKey(env, login, m[1])).error });
      m = /^\/console\/providers\/([a-z0-9]+)\/(connect|disconnect)$/.exec(path);
      if (m) {
        const [, provider, action] = m;
        if (!providers[provider] || providers[provider].demo) return page('hosts', { error: 'No such provider.' });
        if (!canConnect) return page('hosts', { error: 'Connecting providers is not set up on this copy of host.' });
        if (action === 'disconnect') {
          await disconnectProvider(env, login, provider);
          return page('hosts', { notice: `${providers[provider].label} disconnected. Host no longer has that key.` });
        }
        const done = await connectProvider(env, login, provider, form?.get('key'));
        return page('hosts', done.error ? { error: done.error } : { notice: `${providers[provider].label} connected.` });
      }
      if (path === '/console/default') {
        const provider = String(form?.get('provider') || '');
        const usable = providers[provider] && (providers[provider].demo || (await listConnections(env, login))[provider]);
        if (!usable) return page('hosts', { error: 'Connect that provider first, then make it your default.' });
        await setDefaultProvider(env, login, provider);
        return page('hosts', { notice: `${providers[provider].label} is now your default.` });
      }
      if (path === '/console/hosts') {
        const provider = String(form?.get('provider') || '');
        const made = await startHost(env, login, provider, { fetchImpl, providers });
        if (!made.error) await setDefaultProvider(env, login, provider);
        return page('hosts', made.error ? { error: made.error } : { fresh: made.host });
      }
      m = /^\/console\/hosts\/([^/]+)\/stop$/.exec(path);
      if (m) {
        const ref = safeDecode(m[1]);
        const done = ref === null ? { error: 'no such host' } : await stopHost(env, login, ref, { fetchImpl, providers });
        return page('hosts', done.error ? { error: done.error } : { notice: 'Host stopped.' });
      }
    }
    return notFound();
  }

  // ---- API (Bearer host key)
  if (path.startsWith('/v1/')) {
    const login = await loginForKey(env, bearer(request));
    if (!login) return json(401, { error: `missing, revoked or unknown host key. Create one at ${origin}/keys and send it as "Authorization: Bearer host_..."` });
    if (await overMinuteLimit(login, { cache: env.LIMIT_CACHE })) return json(429, { error: 'too many requests for this account: at most 120 a minute' }, { 'retry-after': String(Math.ceil((60_000 - (Date.now() % 60_000)) / 1000)) });
    if (path === '/v1/providers' && request.method === 'GET') {
      const conn = await listConnections(env, login);
      return json(200, { providers: Object.entries(providers).map(([id, p]) => ({ id, label: p.label, connected: !!p.demo || !!conn[id], untested: !!p.untested })) });
    }
    if (path === '/v1/hosts' && request.method === 'GET') return json(200, { hosts: await listHosts(env, login) });
    if (path === '/v1/hosts' && request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const made = await startHost(env, login, String(body?.provider || ''), { fetchImpl, providers });
      return made.error ? json(made.status, { error: made.error }) : json(201, made.host);
    }
    const m = /^\/v1\/hosts\/([^/]+)$/.exec(path);
    if (m) {
      const ref = safeDecode(m[1]);
      if (ref === null) return json(404, { error: 'no such host' });
      if (request.method === 'GET') {
        const h = await getHost(env, login, ref);
        return h ? json(200, { id: h.id, provider: h.provider, url: h.url, created: h.created, removed: h.removed, credential: h.token ? `${h.token}@${h.url}` : null }) : json(404, { error: 'no such host' });
      }
      if (request.method === 'DELETE') {
        const done = await stopHost(env, login, ref, { fetchImpl, providers });
        return done.error ? json(done.status, { error: done.error }) : json(200, done);
      }
    }
    return json(404, { error: 'not found' });
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('method not allowed', { status: 405, headers: { allow: 'GET' } });
  return notFound();
}

// The second-level header carries an empty [data-flisk-login] element; for a signed-in visitor it is filled with the login, so the
// org bar's profile icon can read it. data-flisk-as is the account the page was drawn for: the bar sends it as ?as= with its Log out,
// so an old tab cannot sign out an account that was switched to later (src/old-tab.js).
// Those responses are per-visitor, so they are private and never cached. Signed-out pages are untouched.
const LOGIN_HOOK = '<span data-flisk-login hidden></span>';
const OLD_TAB = 'You switched to another account in another tab. Nothing was changed.';
const namedForms = async (res, id) => ((res.headers.get('content-type') || '').startsWith('text/html') ? new Response(forAccount(await res.text(), id), res) : res);
export async function handle(request, env = {}, opts = {}) {
  const url = new URL(request.url);
  const own = new RegExp(`^/(console|auth/signout|${PAGES.join('|')})(/|$)`).test(url.pathname) ? await auth.read(request, { ...env, PUBLIC_ORIGIN: env.PUBLIC_ORIGIN || url.origin }) : null;
  if (request.method === 'POST' && isOldTab(url, own)) {
    return html(messagePage('You switched account', `${OLD_TAB} You are signed in as ${own.login}.`), 409);
  }
  const res = own ? await namedForms(await route(request, env, opts), own.id) : await route(request, env, opts);
  if (request.method !== 'GET' || !/flisk_host=/.test(request.headers.get('cookie') || '') || !(res.headers.get('content-type') || '').startsWith('text/html')) return res;
  const person = own || (await auth.read(request, { ...env, PUBLIC_ORIGIN: env.PUBLIC_ORIGIN || new URL(request.url).origin }));
  if (!person?.login) return res;
  const body = await res.text();
  if (!body.includes(LOGIN_HOOK)) return new Response(body, res);
  const out = new Response(body.replace(LOGIN_HOOK, `<span data-flisk-login data-flisk-as="${esc(person.id)}" hidden>${esc(person.login)}</span>`), res);
  out.headers.set('cache-control', 'private, no-store');
  out.headers.append('vary', 'Cookie');
  return out;
}

// Plain HTTP goes to HTTPS with a 301 that keeps path and query. Localhost stays HTTP for `bun scripts/dev.mjs`.
export function httpsRedirect(request) {
  const url = new URL(request.url);
  if (url.protocol !== 'http:' || ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) return null;
  url.protocol = 'https:';
  return new Response(null, { status: 301, headers: { location: url.toString() } });
}

export default {
  fetch: async (request, env, ectx) => {
    fillLater(env, ectx?.waitUntil ? (p) => ectx.waitUntil(p) : null);
    return withSecurityHeaders(httpsRedirect(request) || await handle(request, env));
  },
};
