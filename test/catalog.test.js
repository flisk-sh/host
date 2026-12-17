import { describe, expect, test } from 'bun:test';
import { CHECKED, HOSTS, LABEL } from '../src/hosts.js';
import { ZH_HOSTS } from '../src/zh.js';

describe('host catalog', () => {
  test('every entry has what the page shows, a known status, and an https link', () => {
    const ids = new Set();
    for (const h of HOSTS) {
      expect(ids.has(h.id)).toBe(false);
      ids.add(h.id);
      for (const k of ['id', 'name', 'status', 'size', 'why', 'catch', 'url']) expect(typeof h[k]).toBe('string');
      expect(typeof h.card).toBe('boolean');
      expect(Object.keys(LABEL)).toContain(h.status);
      expect(h.url).toMatch(/^https:\/\//);
    }
  });

  test('the check date is a real date', () => {
    expect(CHECKED).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(Number.isNaN(Date.parse(CHECKED))).toBe(false);
  });

  test('a host that needs a card is never marked as free of one', () => {
    for (const h of HOSTS) if (h.status === 'card') expect(h.card).toBe(true);
    expect(HOSTS.find((h) => h.id === 'northflank').card).toBe(true);
  });

  test('E2B is the entry a real run proved, with its free-tier catch', () => {
    const e2b = HOSTS.find((h) => h.id === 'e2b');
    expect(e2b.status).toBe('use');
    expect(e2b.card).toBe(false);
    expect(e2b.catch).toContain('$100');
    expect(e2b.why).toContain('2026-11-13');
    expect(e2b.why).toContain('not a Docker host');
  });

  test('Sevalla needs a card and says its credit runs out', () => {
    const s = HOSTS.find((h) => h.id === 'sevalla');
    expect(s.status).toBe('card');
    expect(s.card).toBe(true);
    expect(s.catch).toContain('$20');
    expect(s.catch).toContain('not tried');
  });

  test('the second pass entries are there with their catches', () => {
    const by = Object.fromEntries(HOSTS.map((h) => [h.id, h]));
    expect(by.railway.card).toBe(false);
    expect(by.railway.catch).toContain('sleeps');
    expect(by.deno.catch).toContain('JavaScript');
    expect(by.vercel.catch).toContain('45 minutes');
    expect(by.daytona.catch).toContain('15 idle minutes');
  });

  test('the 2026-12-17 entries say what the vendor pages say, and that none was tried', () => {
    const by = Object.fromEntries(HOSTS.map((h) => [h.id, h]));
    expect(by.railway.size).toContain('$5 of usage every month');
    for (const id of ['altare', 'vpsfree', 'gratisvps', 'vpswala', 'back4app']) {
      expect(by[id].card).toBe(false);
      expect(by[id].catch).toContain('not tried');
    }
    expect(by.vpsfree.catch).toContain('10 days');
    expect(by.gratisvps.catch).toContain('1 year');
  });

  test('every host has Chinese copy', () => {
    for (const h of HOSTS) expect(Object.keys(ZH_HOSTS[h.id] ?? {})).toEqual(['size', 'why', 'catch']);
  });
});
