import { cabinetPage } from '../src/console.js';
import { describe, expect, test } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { handle } from '../src/index.js';
import { fakeD1 } from './d1.js';
import { HOSTS } from '../src/hosts.js';
import { shell } from '../src/page.js';

const get = (p) => handle(new Request(`https://host.test${p}`));

async function headValues(url = 'https://host.flisk.si/', env = {}) {
  const values = {};
  const add = (key, value) => (values[key] ??= []).push(value);
  await new HTMLRewriter()
    .on('head link[rel="canonical"]', { element: (e) => add('canonical', e.getAttribute('href')) })
    .on('head meta[property]', { element: (e) => add(e.getAttribute('property'), e.getAttribute('content')) })
    .transform(await handle(new Request(url), env)).text();
  return values;
}

describe('host.flisk.si', () => {
  test.each([
    ['canonical', 'https://host.flisk.si/'],
    ['og:title', 'Flisk Host: free places to run your AI agent'],
    ['og:description', 'Your AI agent needs a computer that stays on. A list of free ones, with the catch for each: Hugging Face Spaces, Oracle Always Free, Render, Koyeb, Fly and Cloudflare.'],
    ['og:image', 'https://raw.githubusercontent.com/flisk-sh/flisk-emoji/main/apps/png/host-512.png'],
    ['og:url', 'https://host.flisk.si/'],
    ['og:type', 'website'],
  ])('the home head includes one %s value', async (key, value) => {
    expect((await headValues())[key]).toEqual([value]);
  });

  test.each(['https://public.test', 'https://public.test/'])('canonical and Open Graph URLs follow public origin %s', async (origin) => {
    const values = await headValues('https://preview.test/', { PUBLIC_ORIGIN: origin });
    expect(values.canonical).toEqual(['https://public.test/']);
    expect(values['og:url']).toEqual(['https://public.test/']);
  });

  test('shared head metadata escapes page text and canonical attributes', () => {
    const html = shell({ title: 'Host & "pods"', description: 'A <guide>', canonical: 'https://host.flisk.si/?a=1&b=2', body: '' });
    expect(html).toContain('<meta property="og:title" content="Host &amp; &quot;pods&quot;">');
    expect(html).toContain('<meta property="og:description" content="A &lt;guide&gt;">');
    expect(html).toContain('<link rel="canonical" href="https://host.flisk.si/?a=1&amp;b=2">');
  });

  test('the page lists every host, and GitHub Actions is not offered (its terms forbid it)', async () => {
    const html = await (await get('/')).text();
    for (const h of HOSTS) expect(html).toContain(h.name);
    expect(html).toContain('FLEETD_TOKEN');
    expect(html.toLowerCase()).not.toContain('github actions');
    expect(JSON.stringify(HOSTS).toLowerCase()).not.toContain('actions');
  });
  test('E2B is the only host a real run proved; Hugging Face is paid', () => {
    expect(HOSTS.filter((h) => h.status === 'use').map((h) => h.id)).toEqual(['e2b']);
    expect(HOSTS.find((h) => h.id === 'huggingface').status).toBe('paid');
  });
  test('/v1/hosts is JSON, other paths 404, writes are refused', async () => {
    expect((await (await get('/v1/hosts-catalog')).json()).hosts.length).toBe(HOSTS.length);
    expect((await get('/nope')).status).toBe(404);
    expect((await handle(new Request('https://host.test/', { method: 'POST' }))).status).toBe(405);
  });
  test('the page loads Flisk Analytics in <head>', async () => {
    const html = await (await get('/')).text();
    const head = html.slice(html.indexOf('<head>'), html.indexOf('</head>'));
    expect(head).toContain('<script defer data-domain="host.flisk.si" src="https://flisk.sh/a.js"></script>');
  });
  test('the home page makes no request to Google Fonts and loads one shared stylesheet for Flisk Sans and JetBrains Mono', async () => {
    const html = await (await get('/')).text();
    const head = html.slice(html.indexOf('<head>'), html.indexOf('</head>'));
    expect(html).not.toContain('fonts.googleapis.com');
    expect(html).not.toContain('fonts.gstatic.com');
    expect(head).toContain('<link rel="stylesheet" href="https://flisk.si/assets/fonts/flisk-sans.css?v=2">');
    expect(head).not.toContain('href="/fonts/');
    expect(html).not.toMatch(/jetbrainsmono|fonts-24b4e4e4/);
    expect(html).not.toContain('Inter Tight');
  });
  test('every page kind links Flisk Sans and no old text font is left', async () => {
    const { cabinetPage, messagePage } = await import('../src/console.js');
    const link = '<link rel="stylesheet" href="https://flisk.si/assets/fonts/flisk-sans.css?v=2">';
    const pages = [
      await (await get('/')).text(), await (await get('/zh')).text(), await (await get('/rating')).text(), await (await get('/developers')).text(),
      await (await get('/nope')).text(),
      messagePage('T', 'x'), cabinetPage({ origin: 'https://host.flisk.si', login: 'demo' }),
    ];
    for (const html of pages) { expect(html).toContain(link); expect(html).not.toContain('Inter Tight'); }
    expect(pages[0]).toContain("'Flisk Sans'");
    expect(existsSync(new URL('../public/fonts/', import.meta.url))).toBe(false);
  });
  test('the page runs only the shared Flisk scripts, its own /assets/home.js and the inline language pill', async () => {
    const html = await (await get('/')).text();
    expect([...html.matchAll(/<script[^>]*>/g)].map((m) => m[0])).toEqual(['<script defer data-domain="host.flisk.si" src="https://flisk.sh/a.js">', '<script src="https://flisk.si/assets/bar.js" data-product="Host" data-icon="host" data-accent="#2b54e0" data-free-key data-key-url="/keys" data-text="Free places to run your own agent pods." defer>', '<script src="https://flisk.si/assets/footer.js" defer>', '<script src="/assets/home.js" defer>', '<script>', '<script type="application/json" id="places">']);
  });
});

describe('standard header', () => {
  test('brand, nav and the call-to-action, same markup as fleet', async () => {
    const html = await (await get('/')).text();
    expect(html).toContain('<a class="brand" href="/"');
    // One logo only: the org bar above carries the icon, so the header keeps the wordmark and no icon.
    const brand = /<a class="brand"[^>]*>(.*?)<\/a>/.exec(html)[1];
    expect(brand).toBe('<b>Host</b>');
    expect(brand).not.toContain('<svg');
    expect(brand).not.toContain('class="tile"');
    expect(html).toContain('<a class="cta" href="/console">Console');
    expect(html).toContain('id="setup"');
    expect(html).toContain('id="bench"');
    expect(html).toContain('<a class="on" aria-current="true" href="/"><i></i>host</a>');
  });
});

describe('free key button', () => {
  test('hero has the standard primary button, proof line and short copy', async () => {
    const html = await (await get('/')).text();
    expect(html).toContain('href="/auth/start?next=%2Fkeys&utm_source=host&utm_medium=cta&utm_campaign=free-key">Get a free API key</a>');
    expect(html).toContain('No card. Sign in with GitHub.');
    const h1 = /<h1>(.*?)<\/h1>/.exec(html)[1];
    const lede = /<p class="lede">(.*?)<\/p>/.exec(html)[1];
    expect(h1.split(/\s+/).length).toBeLessThanOrEqual(12);
    expect(lede.split(/\s+/).length).toBeLessThanOrEqual(32);
    expect(h1 + lede).not.toMatch(/\b(pod|endpoint|MCP|inference|orchestration|daemon)\b/i);
  });
  test('the sign-in route ignores the utm params and returns to the keys page', async () => {
    const r = await handle(new Request('https://host.test/auth/start?next=%2Fconsole%3Fsection%3Dkeys&utm_source=host&utm_medium=cta&utm_campaign=free-key'), { DB: {}, SESSION_SECRET: 's', DEV_LOGIN: 'x' });
    expect(r.status).toBe(303);
    expect(r.headers.get('location')).toBe('/console?section=keys');
  });
});

describe('guide accuracy', () => {
  test('the Dockerfile on the page makes fleetd reachable and the image is named', async () => {
    const html = await (await handle(new Request('https://host.test/'))).text();
    expect(html).toContain('HOST=0.0.0.0');
    expect(html).toContain('ghcr.io/flisk-sh/fleetd:latest');
  });
  test('HEAD works like GET', async () => {
    const r = await handle(new Request('https://host.test/', { method: 'HEAD' }));
    expect(r.status).toBe(200);
    expect(await r.text()).toBe('');
  });
});

describe('machine-readable', () => {
  test('robots.txt points crawlers at the sitemap', async () => {
    const res = await handle(new Request('https://host.test/robots.txt'));
    expect(res.status).toBe(200);
    const body = await res.text();
    expect(body).toContain('Sitemap: https://host.test/sitemap.xml');
    expect(body).toContain('# content signals:');
  });

  test('the sitemap URL advertised in robots.txt returns XML', async () => {
    const robots = await (await handle(new Request('https://host.test/robots.txt'))).text();
    const url = /^Sitemap: (\S+)$/m.exec(robots)?.[1];
    expect(url).toBeTruthy();
    const res = await handle(new Request(url));
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('application/xml');
  });

  test('the Sitemap line follows PUBLIC_ORIGIN', async () => {
    const res = await handle(new Request('https://preview.test/robots.txt'), { PUBLIC_ORIGIN: 'https://public.test' });
    expect(await res.text()).toContain('Sitemap: https://public.test/sitemap.xml');
  });

  test('llms.txt and sitemap.xml are served', async () => {
    const l = await handle(new Request('https://host.test/llms.txt'));
    expect(l.status).toBe(200);
    expect(await l.text()).toContain('/v1/hosts-catalog');
    const m = await handle(new Request('https://host.test/sitemap.xml'));
    expect(await m.text()).toContain('<loc>https://host.test/</loc>');
  });
});

describe('public API docs', () => {
  test('the nav API link opens docs without sign-in', async () => {
    const home = await (await get('/')).text();
    expect(home).toContain('href="/developers"');
    expect(home).not.toContain('href="/docs"');
    expect(home).not.toContain('section=docs');
    const res = await get('/developers');
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('/v1/hosts');
    expect(html).toContain('<title>Host API docs</title>');
  });
});

describe('malformed percent escapes in host refs (#124)', () => {
  test('GET, DELETE and console stop answer 404 / no such host instead of throwing URIError', async () => {
    const env = {
      DB: fakeD1(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8')),
      SESSION_SECRET: 's'.repeat(32),
      PROVIDER_KEYS_SECRET: 'p'.repeat(40),
      DEV_LOGIN: 'tester',
      PUBLIC_ORIGIN: 'https://host.test',
    };
    const origin = 'https://host.test';
    const cookie = (await handle(new Request(`${origin}/auth/start?next=/console`), env)).headers.get('set-cookie').split(';')[0];
    const keyHtml = await (await handle(new Request(`${origin}/console/keys`, {
      method: 'POST',
      headers: { cookie, origin },
      body: new URLSearchParams({ name: 'k' }),
    }), env)).text();
    const key = /host_[A-Za-z0-9_-]+/.exec(keyHtml)[0];
    const auth = { authorization: `Bearer ${key}` };

    for (const bad of ['%', '%ZZ', '%E0%A4', 'host_demo_x%41']) {
      const getRes = await handle(new Request(`${origin}/v1/hosts/${bad}`, { headers: auth }), env);
      expect(getRes.status).toBe(404);
      expect(await getRes.json()).toEqual({ error: 'no such host' });

      const delRes = await handle(new Request(`${origin}/v1/hosts/${bad}`, { method: 'DELETE', headers: auth }), env);
      expect(delRes.status).toBe(404);
      expect(await delRes.json()).toEqual({ error: 'no such host' });

      const stopRes = await handle(new Request(`${origin}/console/hosts/${bad}/stop`, {
        method: 'POST',
        headers: { cookie, origin },
      }), env);
      expect(stopRes.status).toBe(200);
      expect(await stopRes.text()).toContain('no such host');
    }
  });
});

test('the title names Flisk, and a click on a host counts as open_host', async () => {
  for (const path of ['/', '/zh/']) {
    const html = await (await get(path)).text();
    expect(html).toMatch(/<title>[^<]*Flisk/);
    expect(html).toContain('rel="noopener" data-flisk-event="open_host">');
  }
});

test('a new account starts on the first steps, not on an empty overview', () => {
  const page = cabinetPage({ origin: 'https://host.flisk.si', login: 'ada' });
  expect(page).toContain('Start your first host');
  expect(page).toContain('name="provider" value="demo"');
  expect(cabinetPage({ origin: 'https://host.flisk.si', login: 'ada', keys: [{ id: 'a', name: 'n', hint: 'h' }] })).not.toContain('Start your first host');
});
