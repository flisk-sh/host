import { expect, test } from 'bun:test';
import { handle } from '../src/index.js';
import { ICON_SVG } from '../src/icon.js';

const request = (path, method = 'GET') => handle(new Request(`https://host.flisk.si${path}`, { method }), {});

test('the conventional favicon URL serves a cached image', async () => {
  const res = await request('/favicon.ico');
  expect(res.status).toBe(200);
  expect(res.headers.get('content-type')).toBe('image/svg+xml');
  expect(res.headers.get('cache-control')).toBe('public, max-age=86400');
  expect(await res.text()).toBe(ICON_SVG);
});

test('HEAD returns the favicon headers without a body', async () => {
  const res = await request('/favicon.ico', 'HEAD');
  expect(res.status).toBe(200);
  expect(res.headers.get('content-type')).toBe('image/svg+xml');
  expect(res.headers.get('cache-control')).toBe('public, max-age=86400');
  expect(await res.text()).toBe('');
});

test('the catalog and rating pages link to the conventional favicon URL', async () => {
  for (const path of ['/', '/zh/', '/rating']) {
    expect((await (await request(path)).text()).includes('<link rel="icon" href="/favicon.ico">')).toBe(true);
  }
});
