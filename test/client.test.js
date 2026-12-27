import test from 'node:test';
import assert from 'node:assert/strict';
import { createClient, giftCollectionUrl, HttpError } from '@vernt-app/sdk';
const origin = 'https://demo.invalid';
const mock = async () => Response.json({items: []});

test('public gift collection link', () => {
  assert.equal(giftCollectionUrl(' CreamyBowl '), 'https://vernt.app/explore/creamybowl');
});
test('reject unsafe collection slugs', () => {
  for (const slug of ['../foo', '/test', 'bad?query', '', 'x#y']) assert.throws(() => giftCollectionUrl(slug));
});
test('JSON request encodes query and omits credentials', async () => {
  const client = createClient({baseUrl: origin, fetchImpl: async (url, opts) => {
    assert.equal(url, origin + '/demo?q=a+b');
    assert.equal(opts.method, 'GET');
    assert.equal(opts.credentials, 'omit');
    assert.equal(opts.redirect, 'error');
    assert.ok(opts.signal instanceof AbortSignal);
    return Response.json({ok: true});
  }});
  assert.deepEqual(await client.get('/demo', {query: {q: 'a b'}}), {ok: true});
});
test('reject unsafe origins', () => {
  for (const baseUrl of ['http://demo.invalid', 'https://x:y@demo.invalid', 'https://demo.invalid/path']) {
    assert.throws(() => createClient({baseUrl, fetchImpl: mock}));
  }
});
test('reject cross-origin and malformed paths before fetching', async () => {
  const client = createClient({baseUrl: origin, fetchImpl: () => assert.fail('unexpected fetch')});
  for (const path of ['//evil.invalid', 'https://evil.invalid', '/\\evil.invalid', '/demo?x=1', '/demo#x']) {
    await assert.rejects(client.get(path), TypeError);
  }
});
test('report HTTP failures without response body', async () => {
  const c = createClient({baseUrl: origin, fetchImpl: async () => new Response('private', {status: 429})});
  await assert.rejects(c.get('/demo'), e => e instanceof HttpError && e.status === 429 && !e.message.includes('private'));
});
test('reject HTML in place of JSON', async () => {
  const c = createClient({baseUrl: origin, fetchImpl: async () => new Response('<html></html>')});
  await assert.rejects(c.get('/demo'), /Expected a JSON response/);
});
test('reject invalid timeout', () => {
  assert.throws(() => createClient({baseUrl: origin, timeoutMs: 30001, fetchImpl: mock}), RangeError);
});
