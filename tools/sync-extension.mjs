#!/usr/bin/env node
// Copies the shared core files into extension/js, so the extension folder loads on its own (an extension can't read files
// outside its folder). The copies must stay byte-for-byte the same as js/: tools/validate.mjs fails when they differ.
//   node tools/sync-extension.mjs
import { copyFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

export const SHARED = ['phi-core.js', 'golden.js', 'overlay.js', 'measure.js', 'magnifier.js', 'reach.js'];
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await mkdir(join(root, 'extension', 'js'), { recursive: true });
  for (const f of SHARED) await copyFile(join(root, 'js', f), join(root, 'extension', 'js', f));
  console.log('Copied ' + SHARED.length + ' files into extension/js.');
}
