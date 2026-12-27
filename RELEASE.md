# Public SDK release checklist

Track distribution in [issue #3](https://github.com/Vernt-app/vernt-sdk/issues/3). Version 0.2.0 targets public API v1, OpenAPI 0.3.2.

## Verify the candidate

1. Review the public SDK change, license, version, repository URL, examples and changelog. Scan the source history and extracted archive for secrets and private material. Use only public contracts and synthetic fixtures.
2. On Node.js 20, 22 and 24, run `npm ci --ignore-scripts`, `npm test`, `npm run typecheck` and `npm run check:pack`. The archive check verifies the file allowlist, package metadata, a clean offline installation and TypeScript usage.
3. From a clean checkout of the tested commit, run `npm pack --ignore-scripts --json`. Record its SHA-512 integrity and SHA-256 checksum. Verify the archive again before distribution.
4. Attach that exact archive to the GitHub release. Check the tag against the commit, download it anonymously and verify its checksum. List supported methods, limitations and verified installation options.

## First npm publication

1. Require maintainer approval and authenticated ownership of the npm scope. Check `npm whoami` and `npm org ls vernt-app --json` against `https://registry.npmjs.org/`. Stop if ownership is unconfirmed or the version already exists.
2. Keep 2FA enabled. Never publish from PR CI. Use `npm publish ./vernt-app-sdk-0.2.0.tgz --access public --ignore-scripts --registry=https://registry.npmjs.org/` with the verified release archive.
3. Compare `npm view @vernt-app/sdk@0.2.0 dist.integrity` with the recorded SHA-512. In a clean project install the exact version from npm, check the installed version and run the offline SDK examples.
4. Record the npm link and verification results in the release notes and tracking issue only after these checks pass.
