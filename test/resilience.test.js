import test from 'node:test';
import assert from 'node:assert/strict';
import * as sdk from '../src/index.js';

function scripted(responses, options) {
  let count = 0;
  const client = sdk.createClient({
    baseUrl: 'https://demo.invalid',
    ...options,
    fetchImpl: async () => {
      count++;
      return responses.shift();
    },
  });
  return { run: () => client.get('/test'), count: () => count };
}

test('rate limit is surfaced by default and respected across calls', async () => {
  const { run, count } = scripted([
    new Response('excluded', { status: 429, headers: { 'retry-after': '60' } }),
  ]);
  for (let i = 0; i < 2; ++i) {
    await assert.rejects(
      run,
      (e) =>
        e instanceof sdk.HttpError &&
        e.status === 429 &&
        e.retryAfterMs > 50000 &&
        !JSON.stringify(e).includes('excluded'),
    );
  }
  assert.equal(count(), 1);
});

test('rate limit without a valid delay never triggers an automatic retry', async () => {
  for (const header of [null, '-1', '1.2', 'bad']) {
    const headers = header ? { 'retry-after': header } : {};
    const { run, count } = scripted([new Response(null, { status: 429, headers }), Response.json([])], {
      maxRetries: 2,
    });
    await assert.rejects(run, (e) => e.status === 429 && e.retryAfterMs === undefined);
    assert.equal(count(), 1);
  }
});

test('retry-after dates beyond the retry window are not shortened', async () => {
  const date = new Date(Date.now() + 60000).toUTCString();
  const { run, count } = scripted(
    [new Response(null, { status: 429, headers: { 'retry-after': date } })],
    { maxRetries: 2 },
  );
  await assert.rejects(run, (e) => e.status === 429 && e.retryAfterMs > 50000);
  assert.equal(count(), 1);
});

test('bounded opt-in retry recovers once, does not retry application errors', async () => {
  const { run, count } = scripted(
    [
      new Response(null, { status: 429, headers: { 'retry-after': '0' } }),
      Response.json([]),
      new Response(null, { status: 404 }),
    ],
    { maxRetries: 1 },
  );
  assert.deepEqual(await run(), []);
  await assert.rejects(run, (e) => e.status === 404);
  assert.equal(count(), 3);
});

test('transient failures stop at retry cap', async () => {
  const { run, count } = scripted(
    [503, 502, 504].map((status) => new Response(null, { status })),
    { maxRetries: 1 },
  );
  await assert.rejects(run, (e) => e.status === 502);
  assert.equal(count(), 2);
});

test('each attempt spends a request, even with concurrent callers', async () => {
  const { run, count } = scripted([Response.json([])], { maxRequests: 1 });
  const result = await Promise.allSettled([run(), run()]);
  assert.equal(count(), 1);
  assert.ok(result.some((r) => r.reason instanceof sdk.QuotaError));
  const limited = scripted([new Response(null, { status: 503 })], { maxRequests: 1, maxRetries: 1 });
  await assert.rejects(limited.run, sdk.QuotaError);
  assert.equal(limited.count(), 1);
});

test('timeouts cover fetch and body reading and do not retry', async () => {
  const pend = () => new Promise(() => {});
  for (const fetchImpl of [
    pend,
    async () =>
      new Response(new ReadableStream({}), { headers: { 'content-type': 'application/json' } }),
  ]) {
    const client = sdk.createClient({ fetchImpl, timeoutMs: 25, maxRetries: 2 });
    await assert.rejects(client.listGifts(), sdk.TimeoutError);
  }
});

test('no URL, body or cause leaked for network and malformed JSON errors', async () => {
  const origin = 'https://demo.invalid';
  const c = sdk.createClient({
    baseUrl: origin,
    fetchImpl: async () => {
      throw new Error('excluded');
    },
  });
  const safe = (e) =>
    !String(e).includes('excluded') && !JSON.stringify(e).includes('excluded') && !e.cause;
  await assert.rejects(c.get('/excluded'), (e) => e instanceof sdk.NetworkError && safe(e));
  const { run } = scripted([
    new Response('excluded', { headers: { 'content-type': 'application/json' } }),
  ]);
  await assert.rejects(run, (e) => e instanceof sdk.ResponseError && safe(e));
});

test('configuration never allows unbounded retry or invalid budgets', () => {
  for (const options of [
    { maxRetries: -1 },
    { maxRetries: 3 },
    { maxRequests: 0 },
    { maxRequests: Infinity },
  ]) {
    assert.throws(() => sdk.createClient({ baseUrl: 'https://demo.invalid', ...options }), RangeError);
  }
});
