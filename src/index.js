import { transport } from './transport.js';
import * as contract from './contract.js';
export { HttpError, NetworkError, TimeoutError, ResponseError, QuotaError } from './transport.js';

const publicOrigin = 'https://vernt.app';

function slug(value) {
  if (typeof value !== 'string') throw new TypeError('Expected a collection slug');
  const normalized = value.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(normalized)) throw new TypeError('Invalid collection slug');
  return normalized;
}

function address(value) {
  if (typeof value !== 'string' || !/^(?:(?:-1|0):[a-fA-F0-9]{64}|[a-zA-Z0-9_-]{48})$/.test(value)) {
    throw new TypeError('Expected a raw or URL-safe TON address');
  }
  return value;
}

function oneOf(value, allowed) {
  if (!allowed.includes(value)) throw new TypeError('Unsupported request option');
  return value;
}

export function giftCollectionUrl(value) {
  return publicOrigin + '/explore/' + slug(value);
}

export function paginate(items, { page = 1, pageSize = 20 } = {}) {
  if (!Array.isArray(items)) throw new TypeError('Expected an array');
  if (![page, pageSize].every((n) => Number.isSafeInteger(n) && n > 0))
    throw new RangeError('Invalid page');
  const end = page * pageSize;
  return {
    items: items.slice((page - 1) * pageSize, end),
    page,
    pageSize,
    total: items.length,
    hasNext: end < items.length,
  };
}

export function createClient(options = {}) {
  const base = new URL(options.baseUrl ?? publicOrigin);
  if (
    base.protocol !== 'https:' ||
    base.username ||
    base.password ||
    base.pathname !== '/' ||
    base.search ||
    base.hash
  ) {
    throw new TypeError('baseUrl must be an HTTPS origin without credentials or path');
  }
  const request = transport(options);
  const api = base.origin + '/api/v1';
  const networkName = (value) => oneOf(value, ['mainnet', 'testnet']);
  return Object.freeze({
    async listGifts() {
      return contract.catalog(await request(api + '/developer/gifts'));
    },
    async getGift(value) {
      return contract.detail(await request(api + '/developer/gifts/' + slug(value)));
    },
    async getGiftAsset(value, asset) {
      oneOf(asset, ['image', 'animation']);
      return request(api + '/developer/gifts/' + slug(value) + '/' + asset, asset);
    },
    async getPriceHistory(value) {
      return contract.priceHistory(await request(api + '/market/gifts/' + slug(value)));
    },
    async getCollection(value) {
      return contract.collectionView(await request(api + '/market/gift-intelligence/' + slug(value)));
    },
    async getModel(value, id) {
      if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(id))
        throw new TypeError('Expected a model ID');
      return contract.modelView(
        await request(api + '/market/gift-intelligence/' + slug(value) + '/models/' + id),
      );
    },
    async getMarketSnapshot() {
      return contract.snapshot(await request(api + '/market/gift-intelligence/snapshot'));
    },
    async getMarketActivity(range = '24h') {
      oneOf(range, ['24h', '7d', '30d', '90d', '1y', 'all']);
      return contract.activity(await request(api + '/market/gift-intelligence/activity?range=' + range));
    },
    async getWalletActivity(value, { network = 'mainnet' } = {}) {
      return contract.wallet(
        await request(
          api + '/chain-risk/' + address(value) + '?kind=wallet&network=' + networkName(network),
        ),
      );
    },
    async getTransactions(value, { network = 'mainnet' } = {}) {
      return contract.transactions(
        await request(
          api +
            '/assets/' +
            address(value) +
            '/history?view=transactions&network=' +
            networkName(network),
        ),
      );
    },
    // Retain the preview transport for integrators' own HTTPS origins only.
    async get(path, { query } = {}) {
      if (base.origin === publicOrigin) throw new TypeError('Use a named public method');
      if (
        typeof path !== 'string' ||
        !path.startsWith('/') ||
        path.startsWith('//') ||
        /[\\\u0000-\u0020\u007f#?]/.test(path)
      ) {
        throw new TypeError('Expected a same-origin absolute path without query or fragment');
      }
      const url = new URL(path, base.origin);
      if (url.origin !== base.origin) throw new TypeError('Cross-origin path rejected');
      if (query !== undefined) url.search = new URLSearchParams(query).toString();
      return request(url.toString());
    },
  });
}
