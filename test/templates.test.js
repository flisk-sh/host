import { expect, test } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dir, '..');

test('issue templates include bug_report form and config', () => {
  const bugForm = readFileSync(join(root, '.github/ISSUE_TEMPLATE/bug_report.yml'), 'utf8');
  expect(bugForm).toContain('id: url');
  expect(bugForm).toContain('id: steps');
  expect(bugForm).toContain('id: expected');
  expect(existsSync(join(root, '.github/ISSUE_TEMPLATE/config.yml'))).toBe(true);
});

test('pull request template asks for summary and test command', () => {
  const prTemplate = readFileSync(join(root, '.github/PULL_REQUEST_TEMPLATE.md'), 'utf8');
  expect(prTemplate).toContain('Summary');
  expect(prTemplate).toContain('bun test');
});
