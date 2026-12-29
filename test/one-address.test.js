// One address for one kind of page on every Flisk site (flisk-sh/.github docs/adr/0019).
import { expect, test } from 'bun:test';
import { handle } from '../src/index.js';

const get = (path) => handle(new Request('https://host.flisk.si' + path), {}, { providers: {} });

test('/keys and /console/keys open the keys', async () => {
  for (const path of ['/keys', '/console/keys']) {
    const res = await get(path);
    expect([res.status, res.headers.get('location')]).toEqual([303, '/console?section=keys']);
  }
});

test('the API is described at /developers, and the old address /docs goes there', async () => {
  expect((await get('/developers')).status).toBe(200);
  expect((await get('/docs')).headers.get('location')).toBe('/developers');
});
