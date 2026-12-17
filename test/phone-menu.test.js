import { expect, test } from 'bun:test';
import { CSS } from '../src/page.js';

test('phones keep the header menu as its own row', () => {
  const phone = CSS.split('\n').find((l) => l.startsWith('@media (max-width:600px){') && l.includes('.top .swp'));
  expect(phone).not.toContain('.top nav{display:none}');
  expect(phone).toMatch(/\.top nav\{[^}]*width:100%[^}]*overflow-x:auto/);
});
