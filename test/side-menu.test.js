import { expect, test } from 'bun:test';
import { cabinetPage, docsPage, sideMenu } from '../src/console.js';

test('the signed-in cabinet asks for the Flisk side menu, the public docs do not', () => {
  expect(cabinetPage({ origin: 'https://host.flisk.si', login: 'sample-user' })).toContain('window.fliskMenu=');
  expect(docsPage('https://host.flisk.si')).not.toContain('window.fliskMenu');
});
test('the menu says how many hosts run, and nothing it does not know', () => {
  const menu = sideMenu({ sec: 'hosts', hosts: [{ id: 'a' }, { id: 'b', removed: '2026-12-01' }], keys: [], connections: { e2b: {} } });
  expect(menu.rows.map((r) => [r.label, r.signal, r.current])).toEqual([['Overview', '1 provider', false], ['Hosts', '1 running', true], ['API keys', undefined, false], ['Docs', undefined, false]]);
});
test('its own column goes only while the side menu stands beside the page', () => {
  const page = cabinetPage({ origin: 'https://host.flisk.si', login: 'sample-user' });
  expect(page).toContain('[data-flisk-side=column] .cab aside{display:none}');
  expect(page).toContain('<aside><a href="/console?section=overview"');
});
