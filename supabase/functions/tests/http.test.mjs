import test from 'node:test';
import assert from 'node:assert/strict';

import { edgeFetch, jsonBody } from '../_shared/http.js';
import * as submitHttp from '../_shared/submit-http.js';

test('cancels an unbounded request stream as soon as it exceeds maxBytes', async () => {
  let cancelled = false;
  let pulls = 0;
  const body = new ReadableStream({
    pull(controller) {
      pulls += 1;
      controller.enqueue(new Uint8Array(40));
      if (pulls === 3) controller.close();
    },
    cancel() {
      cancelled = true;
    },
  });
  const req = new Request('https://example.test', { method: 'POST', body, duplex: 'half' });

  assert.deepEqual(await jsonBody(req, 64), { tooLarge: true, byteLength: 80 });
  assert.equal(cancelled, true);
});

test('uses only a simple Cloudflare connecting IP and ignores X-Forwarded-For', () => {
  assert.equal(submitHttp.clientIp(new Headers({ 'x-forwarded-for': '203.0.113.8' })), 'unknown');
  assert.equal(submitHttp.clientIp(new Headers({ 'cf-connecting-ip': '2001:db8::1', 'x-forwarded-for': '203.0.113.8' })), '2001:db8::1');
  assert.equal(submitHttp.clientIp(new Headers({ 'cf-connecting-ip': '203.0.113.8, 10.0.0.1' })), 'unknown');
});

test('normalizes Supabase middleware authentication failures without leaking its payload', async () => {
  const fetch = edgeFetch(async () => Response.json(
    { code: 'MISSING_DEFAULT_PUBLISHABLE_KEY', message: 'SUPABASE_PUBLISHABLE_KEY is missing' },
    { status: 500, headers: { 'access-control-allow-origin': 'https://example.test' } },
  ));

  const response = await fetch(new Request('https://functions.test'));

  assert.equal(response.status, 500);
  assert.equal(response.headers.get('access-control-allow-origin'), 'https://example.test');
  assert.deepEqual(await response.json(), {
    error: { code: 'authentication_error', message: 'Autenticação inválida.' },
  });
});

test('normalizes non-JSON middleware failures too', async () => {
  const fetch = edgeFetch(async () => new Response('internal middleware detail', { status: 401 }));

  const response = await fetch(new Request('https://functions.test'));

  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), {
    error: { code: 'authentication_error', message: 'Autenticação inválida.' },
  });
});

test('preserves public handler errors and their CORS headers', async () => {
  const fetch = edgeFetch(async () => Response.json(
    { error: { code: 'invalid_request', message: 'Pedido inválido.' } },
    { status: 400, headers: { 'access-control-allow-origin': 'https://example.test' } },
  ));

  const response = await fetch(new Request('https://functions.test'));

  assert.equal(response.status, 400);
  assert.equal(response.headers.get('access-control-allow-origin'), 'https://example.test');
  assert.deepEqual(await response.json(), {
    error: { code: 'invalid_request', message: 'Pedido inválido.' },
  });
});
