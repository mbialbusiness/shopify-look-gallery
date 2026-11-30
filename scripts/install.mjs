#!/usr/bin/env node
// Copies the Look Gallery files into a Shopify theme folder.
// Usage: node scripts/install.mjs "path/to/your-theme"
import { cpSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const target = resolve(process.argv[2] || '');
const src = join(dirname(fileURLToPath(import.meta.url)), '..', 'theme-files');

if (!process.argv[2]) { console.error('Usage: node scripts/install.mjs <theme-folder>'); process.exit(1); }
if (!existsSync(join(target, 'sections')) || !existsSync(join(target, 'layout', 'theme.liquid'))) {
  console.error(`"${target}" does not look like a Shopify theme (missing sections/ or layout/theme.liquid).`);
  process.exit(1);
}
for (const dir of ['sections', 'assets', 'templates']) {
  for (const f of readdirSync(join(src, dir))) {
    const dest = join(target, dir, f);
    if (existsSync(dest)) { console.log(`skip (already exists): ${dir}/${f}`); continue; }
    cpSync(join(src, dir, f), dest);
    console.log(`added: ${dir}/${f}`);
  }
}
console.log('\nDone. Next: create the "look" metaobject (docs/metaobject-setup.md), then preview with `shopify theme dev`.');
