import {
  createClient,
  HttpError,
  NetworkError,
  TimeoutError,
  ResponseError,
  QuotaError,
  paginate,
  type Gift,
  type Sale,
  type Transaction,
  type MarketActivity,
} from '@vernt-app/sdk';

const client = createClient({ maxRequests: 2, maxRetries: 0 });
const catalog: Gift[] = await client.listGifts();
const entry = paginate(catalog).items[0];
if (entry) {
  const gift = await client.getGift(entry.slug);
  const event: 'GIFT_UPGRADE_AVAILABLE' | undefined = gift.discovery.upgradeEvent?.type;
  const image: Blob = await client.getGiftAsset(entry.slug, 'image');
  const collection = await client.getCollection(entry.slug);
  const model = collection.metadata?.models?.[0];
  if (model) {
    const partial: boolean = (await client.getModel(entry.slug, model.id)).partial;
  }
  const observations = await client.getPriceHistory(entry.slug);
  const ask: number | null | undefined = observations.points[0]?.floor;
  const market = await client.getMarketSnapshot();
  const amount: string | undefined = market.collections[0]?.floor?.amount;
}
const stats: MarketActivity = await client.getMarketActivity('7d');
const sale: Sale | undefined = stats.recent[0];
const address = '0:' + '0'.repeat(64);
const wallet = await client.getWalletActivity(address, { network: 'testnet' });
const transaction: Transaction | undefined = (await client.getTransactions(address)).entries[0];
const attempts: number = wallet.coverage.operationsChecked;
const errors = [HttpError, NetworkError, TimeoutError, ResponseError, QuotaError];
// @ts-expect-error no key-bearing SDK option
createClient({ apiKey: 'unsupported' });
// @ts-expect-error server range must be documented
client.getMarketActivity('2y');
// @ts-expect-error transaction messages are not exposed
transaction?.messages;
// @ts-expect-error no cursor request on this contract
client.listGifts({ cursor: 'next' });
// @ts-expect-error not all observations have a floor
const guaranteed: number = (await client.getPriceHistory('demo')).points[0]!.floor;
