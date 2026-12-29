import { expect, test } from 'bun:test';
import { handle } from '../src/index.js';

test.each(['/developers', '/rating'])('%s names its own address for search engines', async (path) => {
  const res = await handle(new Request(`https://host.flisk.si${path}`), {});
  expect(await res.text()).toContain(`<link rel="canonical" href="https://host.flisk.si${path}">`);
});
