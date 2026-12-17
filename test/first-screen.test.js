import { describe, expect, test } from 'bun:test';
import { cabinetPage, messagePage } from '../src/console.js';
import { HOSTS } from '../src/hosts.js';
import { handle } from '../src/index.js';

const get = async (path) => (await handle(new Request(`https://host.flisk.si${path}`), { SESSION_SECRET: 's3cret' })).text();
const noCard = HOSTS.filter((h) => h.card === false && h.status !== 'paid');

describe.each(['/', '/zh/'])('first screen of %s', (path) => {
  test('the picture is the start of the real list, and every row leads to its entry', async () => {
    const html = await get(path);
    const short = html.match(/<div class="short">[\s\S]*?<\/ul>/)[0];
    const ids = [...short.matchAll(/<a href="#([^"]+)">/g)].map((m) => m[1]);
    expect(ids).toEqual(noCard.slice(0, 4).map((h) => h.id));
    for (const id of ids) expect(html).toContain(`<article class="h" id="${id}">`);
  });

  test('the quiet link reaches the full list', async () => {
    const html = await get(path);
    expect(html).toContain('<a class="quiet" href="#where">');
    expect(html).toContain('<h2 id="where">');
  });

  test('the numbers under the first screen are counted from the list', async () => {
    const proof = (await get(path)).match(/<div class="proof">[\s\S]*?<\/div>/)[0];
    expect([...proof.matchAll(/<b>(\d+)<\/b>/g)].map((m) => Number(m[1]))).toEqual([HOSTS.length, noCard.length]);
    expect(proof).not.toContain('{checked}');
  });
});

test('no page asks for the removed serif font variable', async () => {
  const pages = [
    await get('/'), await get('/rating'), await get('/docs'),
    cabinetPage({ origin: 'https://host.flisk.si', login: 'demo' }), messagePage('Title', 'Text'),
  ];
  for (const html of pages) expect(html).not.toContain('var(--serif)');
});
