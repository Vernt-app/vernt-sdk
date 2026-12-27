import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const allowed = [
  'CHANGELOG.md',
  'LICENSE',
  'README.md',
  'package.json',
  'src/contract.js',
  'src/index.d.ts',
  'src/index.js',
  'src/transport.js',
].sort();
const tmp = mkdtempSync(join(tmpdir(), 'vernt-sdk-check-'));
const npm = (args, cwd) =>
  execFileSync(process.execPath, [process.env.npm_execpath, ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, npm_config_update_notifier: 'false' },
  });

try {
  for (const flags of [['--dry-run'], []]) {
    const [pack] = JSON.parse(
      npm(['pack', '--json', '--ignore-scripts', '--pack-destination', tmp, ...flags]),
    );
    assert.equal(pack.name, '@vernt-app/sdk');
    assert.deepEqual(pack.files.map((file) => file.path).sort(), allowed);
    if (flags.length) continue;
    const archive = join(tmp, pack.filename);
    const files = execFileSync('tar', ['-tzf', archive], { encoding: 'utf8' }).trim().split(/\r?\n/);
    assert.deepEqual(
      files.sort(),
      allowed.map((file) => 'package/' + file),
    );
    for (const file of allowed) {
      const bytes = execFileSync('tar', ['-xOzf', archive, 'package/' + file]);
      assert.deepEqual(bytes, readFileSync(file), file);
    }
    writeFileSync(
      join(tmp, 'package.json'),
      JSON.stringify({ name: 'offline-consumer', private: true, type: 'module' }),
    );
    npm(
      ['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', '--no-save', archive],
      tmp,
    );
    const pkg = JSON.parse(readFileSync(join(tmp, 'node_modules/@vernt-app/sdk/package.json')));
    assert.equal(pkg.license, 'MIT');
    assert.equal(pkg.version, pack.version);
    assert.equal(pkg.types, './src/index.d.ts');
    assert.equal(pkg.name, pack.name);
    assert.notEqual(pkg.private, true, 'Release archive must be installable and publishable');
    assert.equal(pkg.publishConfig.access, 'public');
    assert.equal(pkg.publishConfig.registry, 'https://registry.npmjs.org/');
    assert.deepEqual(Object.keys(pkg.dependencies ?? {}), []);
    assert.deepEqual(Object.keys(pkg.optionalDependencies ?? {}), []);
    const check = `
      import assert from 'node:assert/strict';
      import {createClient} from '@vernt-app/sdk';
      const client=createClient({fetchImpl:async()=>Response.json([])});
      assert.deepEqual(await client.listGifts(), []);
    `;
    execFileSync(process.execPath, ['--input-type=module', '-e', check], { cwd: tmp });
    writeFileSync(join(tmp, 'consumer.ts'), readFileSync('typecheck/consumer.ts'));
    execFileSync(
      process.execPath,
      [
        join(process.cwd(), 'node_modules/typescript/bin/tsc'),
        '--noEmit',
        '--strict',
        '--target',
        'ES2022',
        '--module',
        'NodeNext',
        'consumer.ts',
      ],
      { cwd: tmp, stdio: 'inherit' },
    );
    console.log(pack.name, pack.version, files.length, 'files, offline consumer passed', pack.integrity);
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
