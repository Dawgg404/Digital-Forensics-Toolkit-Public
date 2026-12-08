// SPDX-License-Identifier: Apache-2.0

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const target = 'x86_64-pc-windows-msvc';
const lock = JSON.parse(readFileSync(new URL('package-lock.json', root), 'utf8'));
const installedNpm = Object.entries(lock.packages)
  .filter(([path]) => path && existsSync(new URL(`${path}/package.json`, root)))
  .map(([path, entry]) => {
    const manifest = JSON.parse(readFileSync(new URL(`${path}/package.json`, root), 'utf8'));
    if (manifest.version !== entry.version) {
      throw new Error(`Version mismatch for ${path}. Run npm ci before exporting.`);
    }
    return {
      name: manifest.name,
      version: entry.version,
      path,
      development: entry.dev === true,
      source: entry.resolved,
      integrity: entry.integrity,
      license: manifest.license ?? null,
    };
  });

if (installedNpm.length === 0) throw new Error('Run npm ci before exporting dependencies.');

const metadata = JSON.parse(execFileSync('cargo', [
  'metadata', '--manifest-path', 'backend/src-tauri/Cargo.toml', '--format-version', '1',
  '--filter-platform', target, '--features', 'custom-protocol', '--locked', '--offline',
], { cwd: root, encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }));

const cargo = metadata.packages
  .filter((entry) => entry.source)
  .map((entry) => ({
    name: entry.name,
    version: entry.version,
    source: entry.source,
    repository: entry.repository,
    license: entry.license,
    licenseFile: entry.license_file,
  }));

writeFileSync(new URL('dependency-inventory.json', root), `${JSON.stringify({
  target,
  scope: 'Installed npm packages and Windows-filtered Cargo build graph',
  npm: installedNpm,
  cargo,
}, null, 2)}\n`);

console.log(`Recorded ${installedNpm.length} npm packages and ${cargo.length} Rust packages.`);
