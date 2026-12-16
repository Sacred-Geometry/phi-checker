#!/usr/bin/env node
// Packs extension/ into dist/phi-checker-extension-<version>.zip, for loading unpacked or sending to the stores. No dependencies:
// a small zip writer over node:zlib. The same zip serves Chromium browsers and Firefox (D2). Run sync-extension first.
//   node tools/pack-extension.mjs
import { readFile, readdir, stat, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative } from 'node:path';
import { deflateRawSync } from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ext = join(root, 'extension');
const SKIP = new Set(['README.md']);

async function walk(dir) {
  const out = [];
  for (const name of (await readdir(dir)).sort()) {
    const p = join(dir, name);
    if ((await stat(p)).isDirectory()) out.push(...await walk(p)); else if (!SKIP.has(name)) out.push(p);
  }
  return out;
}
const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (b) => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

const manifest = JSON.parse(await readFile(join(ext, 'manifest.json'), 'utf8'));
const parts = [], central = [];
let offset = 0;
const DOS_TIME = 0, DOS_DATE = (2026 - 1980) << 9 | 1 << 5 | 1;   // a fixed date, so the same files make the same zip
for (const f of await walk(ext)) {
  const name = Buffer.from(relative(ext, f).split('\\').join('/'));
  const data = await readFile(f), z = deflateRawSync(data, { level: 9 }), crc = crc32(data);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6); local.writeUInt16LE(8, 8);
  local.writeUInt16LE(DOS_TIME, 10); local.writeUInt16LE(DOS_DATE, 12); local.writeUInt32LE(crc, 14);
  local.writeUInt32LE(z.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(name.length, 26); local.writeUInt16LE(0, 28);
  parts.push(local, name, z);
  const cen = Buffer.alloc(46);
  cen.writeUInt32LE(0x02014b50, 0); cen.writeUInt16LE(20, 4); cen.writeUInt16LE(20, 6); cen.writeUInt16LE(0x0800, 8); cen.writeUInt16LE(8, 10);
  cen.writeUInt16LE(DOS_TIME, 12); cen.writeUInt16LE(DOS_DATE, 14); cen.writeUInt32LE(crc, 16); cen.writeUInt32LE(z.length, 20);
  cen.writeUInt32LE(data.length, 24); cen.writeUInt16LE(name.length, 28); cen.writeUInt32LE(offset, 42);
  central.push(cen, name);
  offset += 30 + name.length + z.length;
}
const cdir = Buffer.concat(central), end = Buffer.alloc(22), count = central.length / 2;
end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(count, 8); end.writeUInt16LE(count, 10); end.writeUInt32LE(cdir.length, 12); end.writeUInt32LE(offset, 16);
await mkdir(join(root, 'dist'), { recursive: true });
const out = join(root, 'dist', 'phi-checker-extension-' + manifest.version + '.zip');
await writeFile(out, Buffer.concat([...parts, cdir, end]));
console.log('Wrote ' + relative(root, out) + ' (' + count + ' files).');
