import { ResponseError } from './transport.js';

// Project documented data to a small, explicit public surface. No passthrough of unknown keys.
function check(ok) {
  if (!ok) throw new ResponseError();
}
const string = (value) => {
  check(typeof value === 'string');
  return value;
};
const number = (value) => {
  check(Number.isFinite(value));
  return value;
};
const boolean = (value) => {
  check(typeof value === 'boolean');
  return value;
};
const array = (parse) => (value) => {
  check(Array.isArray(value));
  return value.map(parse);
};
const nullable = (parse) => (value) => (value === null ? null : parse(value));
const exactly = (expected) => (value) => {
  check(value === expected);
  return value;
};

function record(required, optional = {}) {
  return (value) => {
    check(value && typeof value === 'object' && !Array.isArray(value));
    const result = {};
    for (const [field, parse] of Object.entries(required)) result[field] = parse(value[field]);
    for (const [field, parse] of Object.entries(optional)) {
      if (Object.hasOwn(value, field)) result[field] = parse(value[field]);
    }
    return result;
  };
}

const event = (type) => record({ id: string, type: exactly(type), occurredAt: string });
const gift = record(
  {
    id: string,
    name: string,
    slug: string,
    kind: string,
    aliases: array(string),
    firstSeen: string,
    observedAt: string,
  },
  {
    sources: array(string),
    imageUrl: nullable(string),
    animationUrl: nullable(string),
    tonAddress: nullable(string),
    releasedAt: nullable(number),
    upgradedAt: nullable(number),
    upgradeStars: nullable(number),
    event: nullable(event('NEW_GIFT_DISCOVERED')),
    upgradeEvent: nullable(event('GIFT_UPGRADE_AVAILABLE')),
    preview: nullable(
      record({}, { total: nullable(number), issued: nullable(number), observedAt: string }),
    ),
  },
);
const trait = record({ name: string }, { rarityPermille: nullable(number) });
const model = record(
  { id: string, name: string },
  {
    imageUrl: nullable(string),
    animationUrl: nullable(string),
    crafted: boolean,
    rarityPermille: nullable(number),
  },
);
const backdrop = record({ name: string }, { backdropId: number, rarityPermille: nullable(number) });
const launch = record(
  {},
  {
    stars: nullable(number),
    initialSupply: nullable(number),
    releasedOn: nullable(string),
    upgradedOn: nullable(string),
  },
);

export const catalog = array(gift);
export const detail = record(
  { discovery: gift },
  {
    models: array(model),
    symbols: array(trait),
    backdrops: array(backdrop),
    launch: nullable(launch),
    upgradeStars: nullable(number),
  },
);
export const priceHistory = record({
  collection: string,
  unit: string,
  points: array(record({ date: string, floor: nullable(number) })),
  fetchedAt: string,
  sourceUrl: string,
});
const floor = record({
  amount: string,
  currency: string,
  marketplace: string,
  observedAt: string,
  basis: string,
});
const collection = record(
  { slug: string, name: string },
  {
    floor: nullable(floor),
    marketCap: nullable(string),
    volume24h: nullable(string),
    sales24h: nullable(number),
    change24h: nullable(number),
  },
);
export const snapshot = record(
  {
    source: string,
    observedAt: string,
    stale: boolean,
    collections: array(collection),
  },
  { marketCap: nullable(string), volume24h: nullable(string), sales24h: nullable(number) },
);
const sale = record(
  {
    id: string,
    slug: string,
    gift: string,
    currency: string,
    amount: string,
    soldAt: string,
    source: string,
    marketplace: string,
  },
  {
    model: nullable(string),
    backdrop: nullable(string),
    symbol: nullable(string),
    kind: string,
    sourceUrl: nullable(string),
  },
);
export const activity = record(
  {
    asOf: string,
    sales: nullable(number),
    volume: nullable(string),
    recent: array(sale),
  },
  {
    from: nullable(string),
    mean: nullable(string),
    median: nullable(string),
    sources: array(string),
    page: record({ total: number }, { nextCursor: nullable(string) }),
    collections: array(
      record({ slug: string, sales: number }, { gifts: number, volume: nullable(string) }),
    ),
    venues: array(record({ marketplace: string, sales: number, volume: nullable(string) })),
    coverage: record(
      {},
      { status: string, gaps: number, gramSales: number, syncedAt: nullable(string) },
    ),
  },
);
export const collectionView = record(
  {
    source: string,
    observedAt: nullable(string),
    stale: boolean,
    collection,
    history: array(record({ date: string, amount: string, currency: string, marketplace: string })),
    sales: array(sale),
  },
  {
    metadata: nullable(
      record(
        {},
        {
          models: array(model),
          symbols: array(trait),
          backdrops: array(backdrop),
          launch: nullable(launch),
          discovery: gift,
        },
      ),
    ),
  },
);
export const modelView = record(
  {
    name: string,
    observedAt: nullable(string),
    partial: boolean,
    thin: boolean,
    floor: nullable(string),
    listings: nullable(number),
    days: array(
      record({ date: string, amount: nullable(string), listings: nullable(number), source: string }),
    ),
    sales: array(record({ gift: string, amount: string, soldAt: string })),
  },
  { archiveAt: nullable(string) },
);
export const wallet = record(
  {
    status: string,
    address: string,
    network: string,
    observedAt: string,
    coverage: record(
      { operationsChecked: number },
      { maxOperations: number, from: nullable(string), to: nullable(string) },
    ),
  },
  { sources: array(string) },
);
export const transactions = record(
  {
    subject: string,
    view: exactly('transactions'),
    network: string,
    observedAt: string,
    entries: array(
      record({ hash: string, at: string, operation: nullable(string), feeNano: nullable(string) }),
    ),
  },
  { sourceUrl: nullable(string) },
);
