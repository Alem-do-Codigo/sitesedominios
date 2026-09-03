import test from 'node:test';
import assert from 'node:assert/strict';

import { submitForm, validateSubmission } from '../_shared/form-core.js';
import { formCorsHeaders } from '../_shared/submit-http.js';
import { errorResponse, EdgeError } from '../_shared/errors.js';

test('validates scalar field types and configured options', () => {
  const form = { schema: [
    { id: 'email', type: 'email', required: true },
    { id: 'amount', type: 'number' },
    { id: 'date', type: 'date' },
    { id: 'plan', type: 'select', options: [{ value: 'pro' }] },
    { id: 'choice', type: 'radio', options: [{ value: 'yes' }] },
    { id: 'tags', type: 'checkbox', options: [{ value: 'a' }, { value: 'b' }] },
  ] };
  const input = { form, origin: 'https://example.pt', allowedOrigins: ['https://example.pt'], byteLength: 100 };
  assert.doesNotThrow(() => validateSubmission({ ...input, data: { email: 'a@example.pt', amount: 12.5, date: '2026-09-03', plan: 'pro', choice: 'yes', tags: ['a', 'b'] } }));
  for (const values of [
    { email: 'bad' }, { email: 'a@example.pt', amount: 'Infinity' }, { email: 'a@example.pt', date: '03/09/2026' },
    { email: 'a@example.pt', date: '2026-02-30' }, { email: 'a@example.pt', plan: 'enterprise' }, { email: 'a@example.pt', choice: 'no' }, { email: 'a@example.pt', tags: ['c'] },
    { email: 'a@example.pt', plan: { attachment: true } },
  ]) assert.throws(() => validateSubmission({ ...input, data: values }), (error) => error.code === 'invalid_field');
});

test('safe submit errors carry CORS only for an allowed origin', () => {
  const allowed = formCorsHeaders('https://example.pt', ['https://example.pt']);
  const denied = formCorsHeaders('https://evil.pt', ['https://example.pt']);
  assert.equal(errorResponse(new EdgeError('invalid_field', 'Invalid'), allowed).headers.get('access-control-allow-origin'), 'https://example.pt');
  assert.equal(errorResponse(new EdgeError('invalid_origin', 'Invalid'), denied).headers.get('access-control-allow-origin'), null);
});

test('submits a finite numeric string produced by an HTML number input', async () => {
  let inserted;
  const form = { id: 'form', project_id: 'project', schema: [{ id: 'amount', type: 'number', required: true }], hosting: { domain: 'example.pt' } };
  const db = {
    getPublishedForm: async () => form,
    consumeRateLimit: async () => true,
    insertSubmission: async (row) => { inserted = row; },
  };
  assert.deepEqual(await submitForm({ formId: 'form', data: { amount: '12.5' }, origin: 'https://example.pt', ip: '127.0.0.1', salt: 'salt', byteLength: 20, db }), { success: true });
  assert.equal(inserted.data.amount, '12.5');
  assert.throws(() => validateSubmission({ form, data: { amount: '12x' }, origin: 'https://example.pt', allowedOrigins: ['https://example.pt'], byteLength: 20 }), (error) => error.code === 'invalid_field');
});
