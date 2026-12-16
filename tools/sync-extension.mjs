#!/usr/bin/env node
// Copies the shared core files into extension/js and desktop/app/js, so each folder loads on its own (an extension can't read
// files outside its folder, and the desktop app bundles only desktop/app). The copies must stay byte-for-byte the same as js/:
// tools/validate.mjs fails when they differ.
//   node tools/sync-extension.mjs
import { copyFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

export const SHARED = ['phi-core.js', 'golden.js', 'overlay.js', 'measure.js', 'magnifier.js', 'reach.js'];
// the desktop app has no tabs to check, so it leaves out reach.js
export const DESKTOP = ['phi-core.js', 'golden.js', 'overlay.js', 'measure.js', 'magnifier.js'];
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await mkdir(join(root, 'extension', 'js'), { recursive: true });
  for (const f of SHARED) await copyFile(join(root, 'js', f), join(root, 'extension', 'js', f));
  await mkdir(join(root, 'desktop', 'app', 'js'), { recursive: true });
  for (const f of DESKTOP) await copyFile(join(root, 'js', f), join(root, 'desktop', 'app', 'js', f));
  console.log('Copied ' + SHARED.length + ' files into extension/js and ' + DESKTOP.length + ' into desktop/app/js.');
}
