# Changelog

Public SDK changes are recorded here. Versions are intended to follow semantic versioning once the public API contract is stabilized.

## 0.2.0

- Added ten typed, anonymous public reads for the catalog, gift media, traits, market observations, models, sales and TON activity.
- Added field validation, source and coverage information, local pagination and optional per-client request budgets.
- Added typed errors, shared rate-limit cooldown and bounded opt-in retries. Timers cover body reads.
- Restricted the generic request helper to custom origins. Use named methods on VERNT.
- Added a package allowlist and clean archive installation checks for Node.js 20, 22 and 24.

See [v0.2.0 release notes](https://github.com/Vernt-app/vernt-sdk/releases/tag/v0.2.0) for the verified archive, integrity and distribution channels. Requires Node.js 20+ and ESM.

## 0.1.0 — early developer preview

- Public JavaScript module and TypeScript declarations.
- URL helper for VERNT gift collections.
- Read-only HTTPS JSON client with explicit origin, timeout, same-origin paths and no redirects or cookies.
- Offline tests with synthetic responses.
- MIT license for the public SDK source.

**Distribution:** source repository only. This version is not available on npm. Illustrative endpoints are not production API contracts.

## Unreleased

See [public roadmap](https://github.com/Vernt-app/vernt-docs/blob/main/ROADMAP.md) and [SDK issues](https://github.com/Vernt-app/vernt-sdk/issues).
