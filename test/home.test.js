import { describe, expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { GROUPS, LOGOS, MEMORY, firstSentence, hostsPage } from '../src/home.js';
import { HOSTS, LABEL } from '../src/hosts.js';
import { ZH_HOSTS } from '../src/zh.js';
import en from '../src/copy/en.json' with { type: 'json' };
import zh from '../src/copy/zh.json' with { type: 'json' };

const file = (path) => existsSync(new URL(`../public${path}`, import.meta.url));
const shape = (v) => (Array.isArray(v) ? v.map(shape) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, shape(x)])) : typeof v);

describe('home page', () => {
  test('every status has a group, so no host is left out', () => {
    expect(GROUPS.map(([s]) => s).sort()).toEqual(Object.keys(LABEL).sort());
  });

  test('every memory figure in the chart is quoted from the host entry', () => {
    for (const [id, mb, label] of MEMORY) {
      expect(HOSTS.find((h) => h.id === id).size).toContain(label);
      const [n, unit] = label.split(' ');
      expect(Number(n) * (unit === 'GB' ? 1024 : 1)).toBe(mb);
    }
  });

  test('the first sentence and the rest are the whole text, in both languages', () => {
    for (const t of [...HOSTS, ...Object.values(ZH_HOSTS)].map((h) => h.catch)) {
      const [first, rest] = firstSentence(t);
      expect(first.length).toBeGreaterThan(5);
      expect([first, rest].join('').replace(/\s/g, '')).toBe(t.replace(/\s/g, ''));
    }
    expect(firstSentence('It pays $0.39 per 30 days. Then it stops.')).toEqual(['It pays $0.39 per 30 days.', 'Then it stops.']);
  });

  test('English and Chinese copy have the same parts, and name the same hosts', () => {
    expect(shape(zh)).toEqual(shape(en));
    expect(zh.duo.rows.map((r) => r[0])).toEqual(en.duo.rows.map((r) => r[0]));
    for (const [id] of en.duo.rows) expect(HOSTS.some((h) => h.id === id)).toBe(true);
  });

  test('every file the page asks this site for is in public/', () => {
    for (const lang of ['en', 'zh']) for (const [, path] of hostsPage(undefined, lang).matchAll(/["(](\/assets\/[^")]+)/g)) expect(file(path), path).toBe(true);
    for (const f of ['three-r128.min.js', 'rack.js']) expect(file(`/assets/${f}`)).toBe(true);
    for (const f of Object.values(LOGOS)) expect(file(`/assets/logos/${f}`)).toBe(true);
  });

  test('the footer is the shared one, and the page has none of its own', () => {
    const html = hostsPage();
    expect(html).toContain('https://flisk.si/assets/footer.js');
    expect(html).not.toContain('<footer');
  });
});
