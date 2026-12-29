import { describe, expect, test } from 'bun:test';
import worker from '../src/index.js';

describe('http to https', () => {
  test('a plain http request gets a 301 to https with path and query kept', async () => {
    const res = await worker.fetch(new Request('http://host.flisk.si/developers?a=1&b=2', { redirect: 'manual' }), {});
    expect(res.status).toBe(301);
    expect(res.headers.get('location')).toBe('https://host.flisk.si/developers?a=1&b=2');
    expect(res.headers.get('strict-transport-security')).toContain('max-age=');
  });
  test('https is served as before', async () => {
    const res = await worker.fetch(new Request('https://host.flisk.si/'), {});
    expect(res.status).toBe(200);
  });
  test('localhost stays on http for local development', async () => {
    const res = await worker.fetch(new Request('http://localhost:8787/'), {});
    expect(res.status).toBe(200);
  });
});
