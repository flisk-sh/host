import { describe, expect, test } from 'bun:test';
import { messagePage } from '../src/console.js';
import { handle } from '../src/index.js';

const get = async (path) => (await handle(new Request(`https://host.flisk.si${path}`), { SESSION_SECRET: 's3cret' })).text();
const mains = (html) => html.match(/<main[\s>]/g) || [];

describe.each(['/', '/zh/', '/developers', '/rating'])('main landmark of %s', (path) => {
  test('has exactly one <main> that holds the <h1>', async () => {
    const html = await get(path);
    expect(mains(html)).toHaveLength(1);
    const inner = html.match(/<main[\s>][\s\S]*<\/main>/)[0];
    expect(inner).toContain('<h1');
  });

  test('the top bar and the closing frame sit outside <main>', async () => {
    const html = await get(path);
    const [before, rest] = [html.slice(0, html.indexOf('<main')), html.slice(html.indexOf('</main>'))];
    expect(before).toContain('<nav');
    expect(rest).not.toContain('<h1');
    expect(html.match(/<main/g).length).toBe(html.match(/<\/main>/g).length);
  });
});

test('a message page has one <main>', () => {
  expect(mains(messagePage('Oops', 'text'))).toHaveLength(1);
});
