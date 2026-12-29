import { describe, expect, test } from 'bun:test';
import { cabinetPage, messagePage } from '../src/console.js';
import { GROUPS } from '../src/home.js';
import { HOSTS } from '../src/hosts.js';
import { handle } from '../src/index.js';

const get = async (path) => (await handle(new Request(`https://host.flisk.si${path}`), { SESSION_SECRET: 's3cret' })).text();
const noCard = HOSTS.filter((h) => h.card === false && h.status !== 'paid');

const text = (html) => html.split('<br>').map((line) => line.split(/<[^>]*>/).join('')).join('|');

describe.each(['/', '/zh/'])('first screen of %s', (path) => {
  test('it has one row for each group, with the real number of hosts in it', async () => {
    const kinds = (await get(path)).match(/<ul class="kinds"[\s\S]*?<\/ul>/)[0];
    const rows = [...kinds.matchAll(/data-group="(\w+)"[\s\S]*?<small>(\d+)\/(\d+)<\/small>/g)].map((m) => [m[1], Number(m[2]), Number(m[3])]);
    expect(rows).toEqual(GROUPS.map(([s]) => [s, HOSTS.filter((h) => h.status === s).length, HOSTS.length]));
    expect(rows.reduce((n, r) => n + r[1], 0)).toBe(HOSTS.length);
  });

  test('the headline breaks between phrases, not inside one', async () => {
    const h1 = (await get(path)).match(/<h1>([\s\S]*?)<\/h1>/)[1];
    expect(text(h1).split('|')).toEqual(path === '/' ? ['Run your AI agent', 'for free.'] : ['免费运行', '你的 AI 智能体。']);
  });

  test('the quiet link reaches the full list', async () => {
    const html = await get(path);
    expect(html).toContain('<a class="quiet" href="#where">');
    expect(html).toContain('<h2 id="where">');
    for (const h of HOSTS) expect(html).toContain(`<article class="h" id="${h.id}">`);
  });

  test('the numbers on the page are counted from the list', async () => {
    const proof = (await get(path)).match(/<div class="proof">[\s\S]*?<\/div>/)[0];
    expect([...proof.matchAll(/<b>(\d+)<\/b>/g)].map((m) => Number(m[1]))).toEqual([HOSTS.length, noCard.length]);
    expect(await get(path)).not.toMatch(/\{(checked|n|repo|rating|dockerfile)\}/);
  });
});

test('no page asks for the removed serif font variable', async () => {
  const pages = [
    await get('/'), await get('/rating'), await get('/developers'),
    cabinetPage({ origin: 'https://host.flisk.si', login: 'demo' }), messagePage('Title', 'Text'),
  ];
  for (const html of pages) expect(html).not.toContain('var(--serif)');
});
