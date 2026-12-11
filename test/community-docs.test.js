import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dir, '..');

test('SECURITY.md provides private vulnerability reporting', () => {
  const security = readFileSync(join(root, 'SECURITY.md'), 'utf8');
  expect(security).toContain('security/advisories/new');
  expect(security.toLowerCase()).toContain('private');
});

test('CONTRIBUTING.md documents test command and sign-off', () => {
  const contributing = readFileSync(join(root, 'CONTRIBUTING.md'), 'utf8');
  expect(contributing).toContain('bun test');
  expect(contributing).toContain('git commit -s');
});
