export class HttpError extends Error {
  readonly status: number;
  readonly retryAfterMs: number | undefined;
  constructor(status: number, retryAfterMs?: number);
}
export class ResponseError extends TypeError {}
export class TimeoutError extends Error {}
export class QuotaError extends Error {}
export class NetworkError extends Error {}

export interface GiftEvent<T extends 'NEW_GIFT_DISCOVERED' | 'GIFT_UPGRADE_AVAILABLE'> {
  id: string;
  type: T;
  occurredAt: string;
}
export interface Gift {
  id: string;
  slug: string;
  kind: string;
  name: string;
  aliases: string[];
  firstSeen: string;
  observedAt: string;
  sources?: string[];
  imageUrl?: string | null;
  animationUrl?: string | null;
  tonAddress?: string | null;
  releasedAt?: number | null;
  upgradedAt?: number | null;
  upgradeStars?: number | null;
  event?: GiftEvent<'NEW_GIFT_DISCOVERED'> | null;
  upgradeEvent?: GiftEvent<'GIFT_UPGRADE_AVAILABLE'> | null;
  preview?: { total?: number | null; issued?: number | null; observedAt?: string } | null;
}
export interface Trait {
  name: string;
  rarityPermille?: number | null;
}
export interface Model extends Trait {
  id: string;
  imageUrl?: string | null;
  animationUrl?: string | null;
  crafted?: boolean;
}
export interface GiftDetail {
  discovery: Gift;
  models?: Model[];
  symbols?: Trait[];
  backdrops?: (Trait & { backdropId?: number })[];
  upgradeStars?: number | null;
  launch?: {
    stars?: number | null;
    initialSupply?: number | null;
    releasedOn?: string | null;
    upgradedOn?: string | null;
  } | null;
}
export interface PriceHistory {
  collection: string;
  unit: string;
  points: { date: string; floor: number | null }[];
  fetchedAt: string;
  sourceUrl: string;
}
export interface MarketTotals {
  marketCap?: string | null;
  volume24h?: string | null;
  sales24h?: number | null;
}
export interface MarketCollection extends MarketTotals {
  slug: string;
  name: string;
  floor?: {
    amount: string;
    currency: string;
    marketplace: string;
    observedAt: string;
    basis: string;
  } | null;
  change24h?: number | null;
}
export interface MarketSnapshot extends MarketTotals {
  source: string;
  observedAt: string;
  stale: boolean;
  collections: MarketCollection[];
}
export interface Sale {
  id: string;
  slug: string;
  gift: string;
  amount: string;
  currency: string;
  soldAt: string;
  marketplace: string;
  source: string;
  kind?: string;
  model?: string | null;
  backdrop?: string | null;
  symbol?: string | null;
  sourceUrl?: string | null;
}
export interface CollectionView {
  source: string;
  observedAt: string | null;
  stale: boolean;
  collection: MarketCollection;
  metadata?: Partial<GiftDetail> | null;
  history: { date: string; amount: string; currency: string; marketplace: string }[];
  sales: Sale[];
}
export interface ModelView {
  name: string;
  observedAt: string | null;
  archiveAt?: string | null;
  partial: boolean;
  thin: boolean;
  floor: string | null;
  listings: number | null;
  days: { date: string; amount: string | null; listings: number | null; source: string }[];
  sales: { gift: string; amount: string; soldAt: string }[];
}
export interface MarketActivity {
  asOf: string;
  from?: string | null;
  sales: number | null;
  volume: string | null;
  mean?: string | null;
  median?: string | null;
  sources?: string[];
  recent: Sale[];
  page?: { total: number; nextCursor?: string | null };
  collections?: { slug: string; sales: number; gifts?: number; volume?: string | null }[];
  venues?: { marketplace: string; sales: number; volume: string | null }[];
  coverage?: { status?: string; gaps?: number; gramSales?: number; syncedAt?: string | null };
}
export type MarketRange = '24h' | '7d' | '30d' | '90d' | '1y' | 'all';
export interface WalletOptions {
  network?: 'mainnet' | 'testnet';
}
export interface WalletActivity {
  address: string;
  network: string;
  status: string;
  observedAt: string;
  coverage: {
    operationsChecked: number;
    maxOperations?: number;
    from?: string | null;
    to?: string | null;
  };
  sources?: string[];
}
export interface Transaction {
  hash: string;
  at: string;
  operation: string | null;
  feeNano: string | null;
}
export interface TransactionHistory {
  subject: string;
  network: string;
  view: 'transactions';
  observedAt: string;
  entries: Transaction[];
  sourceUrl?: string | null;
}
export interface ClientOptions {
  baseUrl?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  maxRequests?: number;
  maxRetries?: number;
}
export interface Client {
  listGifts(): Promise<Gift[]>;
  getGift(slug: string): Promise<GiftDetail>;
  getGiftAsset(slug: string, asset: 'image' | 'animation'): Promise<Blob>;
  getPriceHistory(slug: string): Promise<PriceHistory>;
  getCollection(slug: string): Promise<CollectionView>;
  getModel(slug: string, modelId: string): Promise<ModelView>;
  getMarketSnapshot(): Promise<MarketSnapshot>;
  getMarketActivity(range?: MarketRange): Promise<MarketActivity>;
  getWalletActivity(address: string, options?: WalletOptions): Promise<WalletActivity>;
  getTransactions(address: string, options?: WalletOptions): Promise<TransactionHistory>;
  /** Only for a custom HTTPS origin. Use named methods for VERNT. */
  get<T = unknown>(
    path: string,
    options?: { query?: Record<string, string> | URLSearchParams },
  ): Promise<T>;
}
export function createClient(options?: ClientOptions): Readonly<Client>;
export function giftCollectionUrl(slug: string): string;
export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasNext: boolean;
}
export function paginate<T>(
  items: readonly T[],
  options?: { page?: number; pageSize?: number },
): Page<T>;
