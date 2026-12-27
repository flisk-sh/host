import { expect, test } from 'bun:test';
import { cabinetPage, docsPage } from '../src/console.js';

test('the signed-in cabinet asks for the Flisk side menu, the public docs do not', () => {
  expect(cabinetPage({ origin: 'https://host.flisk.si', login: 'sample-user' })).toContain('window.fliskMenu=');
  expect(docsPage('https://host.flisk.si')).not.toContain('window.fliskMenu');
});
