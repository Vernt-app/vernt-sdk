<p align="center"><a href="https://vernt.app/"><img src="https://github.com/user-attachments/assets/c7a5f28f-8450-4229-99a0-88124ebddf4e" alt="VERNT — Trust Through Proof" width="100%"></a></p>

# VERNT SDK

**Trust through proof.** An open, independently maintained JavaScript/TypeScript starter for developers integrating with the public VERNT ecosystem.

[Website](https://vernt.app/) · [Documentation](https://github.com/Vernt-app/vernt-docs) · [Examples](https://github.com/Vernt-app/vernt-examples)

## Install 0.2.0

Requires Node.js 20+ and ESM. The SDK has no runtime dependencies. The source and examples are MIT licensed. Service data and media have separate terms.

Check the [release notes](https://github.com/Vernt-app/vernt-sdk/releases/tag/v0.2.0) for verified distribution channels and checksums. Once the npm distribution is listed there, install the exact version with `npm install --save-exact @vernt-app/sdk@0.2.0`. The GitHub archive can be installed directly with the commands below.

## Quick start

```bash
mkdir vernt-demo
cd vernt-demo
npm init -y
npm install --ignore-scripts https://github.com/Vernt-app/vernt-sdk/releases/download/v0.2.0/vernt-app-sdk-0.2.0.tgz
```

Save as `catalog.mjs`, then run `node catalog.mjs`. This makes one public read. See the [offline walkthrough](https://github.com/Vernt-app/vernt-docs/blob/main/guides/developer-quickstart.md) for a synthetic alternative.

```js
import { createClient, paginate, giftCollectionUrl, HttpError } from '@vernt-app/sdk';

const client = createClient({ maxRequests: 1, timeoutMs: 5000 });
try {
  const page = paginate(await client.listGifts(), { pageSize: 5 });
  for (const gift of page.items) {
    console.log(gift.name, gift.observedAt, giftCollectionUrl(gift.slug));
  }
} catch (error) {
  console.error(error instanceof HttpError ? error.status : 'Catalog unavailable');
}
```

## Supported reads

The client targets the [public API v1](https://vernt.app/api/v1/openapi.json) on `https://vernt.app`. All ten methods use anonymous HTTPS GET with redirects and credentials disabled. There is no telemetry, background polling, payment, account or key management. Keep any credentials for other services in your server environment.

| Task | Methods |
| --- | --- |
| Discover new gifts and upgrades | `listGifts()`, `getGift(slug)`. Check event IDs and timestamps when present. |
| Read traits and media | `getGift(slug)` for models, symbols and backdrops. `getGiftAsset(slug, 'image')` or `'animation'` for a Blob. |
| Look up a collection or model | `getCollection(slug)`, `getModel(slug, modelId)`. Use a returned model ID. Check partial and thin coverage. |
| Observe prices and sales | `getMarketSnapshot()`, `getPriceHistory(slug)`, `getMarketActivity('24h')`. A floor is an asking price. A sale is a distinct observation. |
| Read public TON activity | `getWalletActivity(address)`, `getTransactions(address)`. Defaults to mainnet. Pass `{ network: 'testnet' }` as a second argument for testnet. |

TypeScript declarations include nullable fields and decimal strings. Import types directly, for example `import type { Gift, MarketActivity } from '@vernt-app/sdk'`. Missing observations stay missing. A 404 for a gift can reflect different catalog and market coverage. Wallet coverage is bounded and does not establish identity or safety. Transaction results include up to 20 entries.

`paginate(array, { page, pageSize })` slices a returned array locally. There is no documented cursor input for these methods. The SDK does not retrieve a complete archive or subscribe to events.

## Request policy

- Reuse one client. Each attempt counts against `maxRequests` when configured. No service quota is assumed. Per-attempt timeout defaults to 10 seconds and is capped at 30.
- Retries default to zero. Set `maxRetries` to 1 or 2 for HTTP 429, 502, 503 and 504. The client stops on a 429 without a usable Retry-After. If the required wait exceeds five seconds, it returns the error to the caller. A rate limit pauses other attempts on the same client.
- Handle `HttpError.status`, optional `retryAfterMs`, `QuotaError`, `TimeoutError`, `NetworkError` and `ResponseError`. Do not log addresses or raw responses.
- The legacy generic `get` helper is for your own explicit HTTPS origin only. Use named functions for VERNT. Inject `fetchImpl` for offline tests. See [field and error reference](https://github.com/Vernt-app/vernt-docs/blob/main/guides/public-api.md).

## Verify from source

```bash
npm ci --ignore-scripts
npm test
npm run typecheck
npm run check:pack
```

The package check compares dry-run and actual files, validates the extracted bytes, installs the local archive offline and checks JavaScript and TypeScript consumers.

## Contributing

Open an issue or pull request with a minimal reproduction, synthetic fixtures and relevant tests. No production secrets, private logs, personal data or proprietary code. See [SECURITY.md](SECURITY.md).

## Build with VERNT

- [Developer quick start](https://github.com/Vernt-app/vernt-docs/blob/main/guides/developer-quickstart.md) — run the offline example.
- [Official developer interface](https://vernt.app/developers) — authoritative source for available public API contracts, permissions and quotas.
- [Changelog](CHANGELOG.md) · [Release checklist](RELEASE.md) · [Public roadmap](https://github.com/Vernt-app/vernt-docs/blob/main/ROADMAP.md).

## Join the community

Have an integration idea? [Start a discussion](https://github.com/Vernt-app/vernt-sdk/discussions). [Good first issues](https://github.com/Vernt-app/vernt-sdk/labels/good%20first%20issue) are a great way to contribute. Star this repository if it is useful to you, or help improve the documentation and examples.


## License

MIT. This license applies only to files in this repository; it grants no access to the private VERNT product or its datasets.
