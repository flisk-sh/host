import { expect, test } from 'bun:test';
import worker from '../src/index.js';

for (const path of ['/', '/zh/', '/rating', '/developers']) {
  test(`skip link is the first focusable anchor and targets #main on ${path}`, async () => {
    const res = await worker.fetch(new Request(`https://host.flisk.si${path}`), {});
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('<body><a class="skip" href="#main">Skip to content</a>');
    expect(html).toContain('id="main"');
    expect(html).toContain('.skip:focus{');
  });
}
