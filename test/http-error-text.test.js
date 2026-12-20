import { expect, test } from 'bun:test';
import { call } from '../src/providers/http.js';

const fail = (body) => async () => new Response(body, { status: 400, headers: { 'content-type': 'text/plain' } });
const message = async (body) => {
  try {
    await call(fail(body), 'https://provider.test/x');
  } catch (e) {
    return e.message;
  }
  throw new Error('call() did not throw');
};

test('a plain-text error keeps every less-than sign that is not part of a tag', async () => {
  expect(await message('quota < 10')).toBe('HTTP 400: quota < 10');
  expect(await message('x<limit')).toBe('HTTP 400: x<limit');
  expect(await message('abc<')).toBe('HTTP 400: abc<');
});

test("an HTML error page's tags are removed", async () => {
  expect(await message('<html><body><h1>Bad</h1><p>no quota</p></body></html>')).toBe('HTTP 400: Bad  no quota');
  expect(await message('<scr<script>ipt>x')).not.toMatch(/<script/i);
});

test('the message is cut at 160 characters', async () => {
  expect(await message('a'.repeat(400))).toBe(`HTTP 400: ${'a'.repeat(160)}`);
});
