# Public SDK release checklist

This procedure covers only the independently maintained public SDK. It is not a procedure for the private VERNT product or production deployment.

The 0.2.0 release candidate uses public API v1, OpenAPI 0.3.2. Run `npm ci --ignore-scripts`, `npm test`, `npm run typecheck` and `npm run check:pack` at the candidate commit. The tests use synthetic responses and never require production credentials.

- [x] Confirm package name, version and published API contracts against the official developer interface.
- [x] Run offline unit and integration tests on supported Node.js versions and check TypeScript declarations.
- [x] Verify package metadata, license, repository URLs, examples and changelog.
- [x] Review the complete public Git history, source files and package contents for secrets, private data, proprietary code, internal routes and unlicensed assets.
- [x] Inspect the npm tarball with `npm pack --dry-run` and check its actual file allowlist.
- [ ] Confirm release tag matches the tested commit.
- [ ] Acquire authorized npm scope access; preserve 2FA and prefer trusted publishing.
- [ ] Publish to npm only after owner authorization and passing all checks. Until then keep `private: true` and do not claim package availability.
- [ ] Only after approval, remove the publication lock in a reviewed change. Rerun the release checks against that exact revision. Inspect the final archive, verify its integrity and publish that same file with public access and npm 2FA. Never publish from PR CI.
- [ ] Verify the installed published package in a clean environment and document supported calls.
- [ ] Describe limitations and known issues in GitHub release notes.

Never include production credentials, private repository history, backend implementation, real private user records or deployment infrastructure. Use synthetic fixtures; review public contract and data redistribution rights separately.

Track progress in [issue #3](https://github.com/Vernt-app/vernt-sdk/issues/3).
