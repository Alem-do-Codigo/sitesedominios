/* global Deno */
import { CloudflareClient } from '../_shared/cloudflare.js';
import { cloudflareAssetHash } from '../_shared/publication.js';
import { hashFiles, preparePublicationFiles } from '../_shared/publish-core.js';

const MiB = 1024 * 1024;
const scenario = Deno.args[0];
const samples = [];
let peakRss = 0;
let peakHeap = 0;
const startedAt = performance.now();
const sample = (phase, keep = true) => {
  const memory = Deno.memoryUsage();
  peakRss = Math.max(peakRss, memory.rss);
  peakHeap = Math.max(peakHeap, memory.heapUsed);
  if (keep) samples.push({ phase, elapsedMs: Math.round(performance.now() - startedAt), ...memory });
};
const bytes = (size) => {
  const value = new Uint8Array(size);
  for (let offset = 0; offset < size; offset += 4096) value[offset] = (offset / 4096) & 255;
  return value;
};

const generated = scenario === '50'
  ? [{ path: 'index.html', bytes: bytes(1 * MiB), contentType: 'text/html' }]
  : [];
const media = scenario === '50'
  ? [
      { file_path: 'project/video.mp4', mime_type: 'video/mp4', size: 25 * MiB },
      { file_path: 'project/image.webp', mime_type: 'image/webp', size: 24 * MiB },
    ]
  : [{ file_path: 'project/video.mp4', mime_type: 'video/mp4', size: 25 * MiB }];

sample('start');
const files = await preparePublicationFiles({
  generated,
  media,
  download: async (item) => ({ path: item.file_path, bytes: bytes(item.size), contentType: item.mime_type }),
});
sample('downloaded');
for (const file of files) file.hash = await cloudflareAssetHash(file);
sample('asset-hashed');
await hashFiles(files);
sample('content-hashed');

const hashes = files.map((file) => file.hash);
const cloudflare = new CloudflareClient({
  accountId: 'memory-test',
  apiToken: 'memory-test',
  fetch: async (url, init) => {
    if (url.endsWith('/upload')) {
      const request = new Request(url, init);
      sample('upload-request');
      const reader = request.body.getReader();
      let read = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        read += value.byteLength;
        sample('upload-chunk', false);
      }
      if (!read) throw new Error('Missing upload body');
      sample('upload-consumed');
    }
    return new Response(JSON.stringify({
      success: true,
      result: url.endsWith('/upload-token') ? { jwt: 'memory-test' } : url.endsWith('/check-missing') ? hashes : null,
    }));
  },
});
await cloudflare.uploadAssets('memory-test', files);
sample('uploaded');

console.log(JSON.stringify({
  scenarioMiB: scenario,
  bytes: files.reduce((total, file) => total + file.bytes.byteLength, 0),
  samples,
  peakRss,
  peakHeap,
  elapsedMs: Math.round(performance.now() - startedAt),
}));
