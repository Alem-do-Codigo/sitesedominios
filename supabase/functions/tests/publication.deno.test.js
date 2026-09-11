/* global Deno */
import * as publication from '../_shared/publication.js';
import { hashFiles } from '../_shared/publish-core.js';

Deno.test('keeps the Cloudflare BLAKE3 base64 plus extension hash stable', async () => {
  if (typeof publication.cloudflareAssetHash !== 'function') throw new Error('cloudflareAssetHash must be exported');
  const actual = await publication.cloudflareAssetHash({ path: 'video.mp4', bytes: new TextEncoder().encode('video') });
  if (actual !== '6bb09539efc14efe5e33fda084997adc') throw new Error(`Unexpected Cloudflare hash: ${actual}`);
});

Deno.test('keeps Cloudflare hashes stable across base64 chunk boundaries', async () => {
  for (const [length, expected] of [
    [24576, '1ab8e2871f1743f9cb8bc16dfb518f00'],
    [24577, '67d0e6419361308d0b8f0c48c4732691'],
    [24578, 'fef990a7d42834545771c6fe745bad15'],
  ]) {
    const bytes = new Uint8Array(length);
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = (i * 31 + 7) & 255;
    const actual = await publication.cloudflareAssetHash({ path: 'video.mp4', bytes });
    if (actual !== expected) throw new Error(`Unexpected ${length}-byte Cloudflare hash: ${actual}`);
  }
});

Deno.test('runs the stable global SHA-256 hash in Deno', async () => {
  const encoder = new TextEncoder();
  const files = [
    { path: 'b.txt', bytes: encoder.encode('two') },
    { path: 'a.txt', bytes: encoder.encode('one') },
  ];
  const actual = await hashFiles(files);
  if (actual !== 'fc68fd20426e1afb9503b1d4bbfe33460f23529060b8104fb3945ae0cd8de3ad') {
    throw new Error(`Unexpected global SHA-256 hash: ${actual}`);
  }
});
