import test from 'node:test';
import assert from 'node:assert/strict';
import * as sdk from '../src/index.js';

const origin = 'https://vernt.app/api/v1';
const at = '2026-01-02T00:00:00Z';
const item = {
  id: '100',
  slug: 'sundae',
  name: 'Sundae',
  kind: 'collectible',
  aliases: ['gift100'],
  firstSeen: at,
  observedAt: at,
  tonAddress: null,
};
const upgradeEvent = { id: 'e2', type: 'GIFT_UPGRADE_AVAILABLE', occurredAt: at };
const raw = '0:' + '0'.repeat(64);

function clientFor(path, body) {
  return sdk.createClient({
    fetchImpl: async (url, init) => {
      assert.equal(url, origin + path);
      assert.equal(init.method, 'GET');
      assert.equal(init.redirect, 'error');
      assert.equal(init.credentials, 'omit');
      assert.deepEqual(Object.keys(init.headers), ['Accept']);
      return body instanceof Response ? body : Response.json(body);
    },
  });
}

test('catalog projects approved fields and does not infer a past upgrade', async () => {
  const c = clientFor('/developer/gifts', [
    { ...item, extra: true },
    { ...item, id: '101', upgradeEvent },
  ]);
  assert.deepEqual(await c.listGifts(), [item, { ...item, id: '101', upgradeEvent }]);
});

test('gift alias resolves to a renamed gift, with separate discovery and upgrade events', async () => {
  const detail = {
    discovery: {
      ...item,
      event: { id: 'e1', type: 'NEW_GIFT_DISCOVERED', occurredAt: at },
      upgradeEvent,
      upgradeStars: 25,
    },
    launch: { stars: 45, releasedOn: '2026-01-01' },
    models: [{ id: '1', name: 'Vanilla', rarityPermille: null }],
    symbols: [{ name: 'Dots' }],
    backdrops: [{ name: 'Pink', backdropId: 7 }],
  };
  assert.deepEqual(await clientFor('/developer/gifts/gift100', detail).getGift(' Gift100 '), detail);
});

test('only observed traits and events are returned for regular gifts', async () => {
  const detail = { discovery: { ...item, kind: 'regular' }, models: [], symbols: [], backdrops: [] };
  assert.deepEqual(await clientFor('/developer/gifts/sundae', detail).getGift('sundae'), detail);
});

test('asset retrieval uses the expected MIME type, never follows response links', async () => {
  const path = '/developer/gifts/sundae/image';
  const image = new Response('sample', { headers: { 'content-type': 'image/webp' } });
  assert.equal((await clientFor(path, image).getGiftAsset('sundae', 'image')).type, 'image/webp');
  await assert.rejects(
    clientFor(path, new Response('html')).getGiftAsset('sundae', 'image'),
    sdk.ResponseError,
  );
  const tgs = new Response('data', { headers: { 'content-type': 'application/x-tgsticker' } });
  assert.equal(
    (await clientFor('/developer/gifts/sundae/animation', tgs).getGiftAsset('sundae', 'animation')).size,
    4,
  );
});

test('price points preserve unavailable vs zero and source attribution', async () => {
  const history = {
    collection: 'sundae',
    unit: 'GRAM',
    points: [
      { date: '2026-01-01', floor: null },
      { date: '2026-01-02', floor: 0 },
    ],
    fetchedAt: at,
    sourceUrl: 'https://example.org',
  };
  assert.deepEqual(await clientFor('/market/gifts/sundae', history).getPriceHistory('sundae'), history);
});

test('snapshot preserves venue, currency and stale observations', async () => {
  const snapshot = {
    source: 'Example',
    observedAt: at,
    stale: true,
    collections: [
      { slug: 'one', name: 'One', floor: null },
      {
        slug: 'two',
        name: 'Two',
        floor: {
          amount: '2.25',
          currency: 'GRAM',
          marketplace: 'example',
          observedAt: at,
          basis: 'ask',
        },
      },
    ],
  };
  assert.deepEqual(
    await clientFor('/market/gift-intelligence/snapshot', snapshot).getMarketSnapshot(),
    snapshot,
  );
});

test('activity keeps decimal strings and supports only documented ranges', async () => {
  const activity = {
    asOf: at,
    sales: 1,
    volume: '2.00',
    recent: [
      {
        id: '1',
        slug: 'one',
        gift: 'one-1',
        currency: 'GRAM',
        amount: '2.00',
        soldAt: at,
        source: 'demo',
        marketplace: 'example',
      },
    ],
    page: { total: 1, nextCursor: null },
  };
  for (const range of [undefined, '7d', '30d', '90d', '1y', 'all']) {
    const c = clientFor('/market/gift-intelligence/activity?range=' + (range ?? '24h'), activity);
    assert.deepEqual(await c.getMarketActivity(range), activity);
  }
});

test('wallet summary retains coverage, transaction history omits message bodies', async () => {
  const activity = {
    address: raw,
    network: 'testnet',
    status: 'sample',
    observedAt: at,
    coverage: { operationsChecked: 4 },
  };
  const c = clientFor('/chain-risk/' + raw + '?kind=wallet&network=testnet', activity);
  assert.deepEqual(await c.getWalletActivity(raw, { network: 'testnet' }), activity);
  const tx = { hash: 'sample', operation: 'test', feeNano: '123', at };
  const history = { subject: raw, observedAt: at, network: 'mainnet', view: 'transactions' };
  const h = clientFor('/assets/' + raw + '/history?view=transactions&network=mainnet', {
    ...history,
    entries: [{ ...tx, messages: ['excluded'] }],
  });
  assert.deepEqual(await h.getTransactions(raw), { ...history, entries: [tx] });
});

test('collection attributes and sales are available independently of a catalog entry', async () => {
  const view = {
    source: 'example',
    observedAt: null,
    stale: true,
    collection: { slug: 'demo', name: 'Demo', floor: null },
    metadata: { models: [{ id: 'one', name: 'Sample' }] },
    history: [{ date: '2026-01-02', amount: '2.1', currency: 'GRAM', marketplace: 'sample' }],
    sales: [],
  };
  const c = clientFor('/market/gift-intelligence/demo', { ...view, offers: ['ignored'] });
  assert.deepEqual(await c.getCollection('demo'), view);
});

test('model history stays scoped to the requested collection and retains coverage flags', async () => {
  const view = {
    name: 'Sample',
    observedAt: at,
    partial: true,
    thin: true,
    floor: null,
    listings: null,
    days: [],
    sales: [{ gift: 'demo-1', amount: '1.00', soldAt: at }],
  };
  const c = clientFor('/market/gift-intelligence/demo/models/m01', view);
  assert.deepEqual(await c.getModel('demo', 'm01'), view);
  await assert.rejects(c.getModel('demo', '..'), TypeError);
});

test('invalid input never reaches transport', async () => {
  let calls = 0;
  const c = sdk.createClient({
    fetchImpl: async () => {
      calls++;
      return Response.json([]);
    },
  });
  for (const run of [
    () => c.getGift('../x'),
    () => c.getPriceHistory('x?'),
    () => c.getGiftAsset('a', '../media'),
    () => c.getMarketActivity('2y'),
    () => c.getWalletActivity(raw, { network: 'other' }),
    () => c.getTransactions('not-a-wallet'),
    () => c.get('/other'),
  ]) {
    await assert.rejects(run, TypeError);
  }
  assert.equal(calls, 0);
});

test('invalid fields in success responses fail closed', async () => {
  for (const bad of [
    { items: [] },
    [{ ...item, id: 1 }],
    [{ ...item, upgradeEvent: { ...upgradeEvent, type: 'other' } }],
  ]) {
    await assert.rejects(clientFor('/developer/gifts', bad).listGifts(), sdk.ResponseError);
  }
});

test('local pages never call an undocumented cursor or fetch repeatedly', async () => {
  const list = await clientFor('/developer/gifts', [item, { ...item, id: '101' }]).listGifts();
  assert.deepEqual(sdk.paginate(list, { page: 2, pageSize: 1 }), {
    items: [list[1]],
    page: 2,
    pageSize: 1,
    total: 2,
    hasNext: false,
  });
  assert.equal(sdk.paginate(list, { pageSize: 1 }).hasNext, true);
  assert.deepEqual(sdk.paginate([]).items, []);
  for (const args of [{ page: 0 }, { pageSize: -1 }, { page: 1.5 }])
    assert.throws(() => sdk.paginate(list, args), RangeError);
});
