// One address for one kind of page on every Flisk site (flisk-sh/.github docs/adr/0019).
import { expect, test } from 'bun:test';
import { handle } from '../src/index.js';

const get = (path) => handle(new Request('https://host.flisk.si' + path), {}, { providers: {} });

test('the old addresses of a console page lead to its path (.github ADR-0024)', async () => {
  const to = async (path) => { const res = await get(path); return [res.status, res.headers.get('location')]; };
  expect(await to('/console/keys')).toEqual([303, '/keys']);
  expect(await to('/console?section=keys')).toEqual([303, '/keys']);
  expect(await to('/console?section=providers')).toEqual([303, '/hosts']);
  expect(await to('/providers')).toEqual([303, '/hosts']);
  expect(await to('/console?section=docs')).toEqual([303, '/developers']);
  expect(await to('/console/hosts/h1/stop')).toEqual([303, '/hosts']);
  expect(await to('/console?section=nothing')).toEqual([303, '/console']);
});

test('the API is described at /developers, and the old address /docs goes there', async () => {
  expect((await get('/developers')).status).toBe(200);
  expect((await get('/docs')).headers.get('location')).toBe('/developers');
});
