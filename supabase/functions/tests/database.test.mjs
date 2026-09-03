import test from 'node:test';
import assert from 'node:assert/strict';

import { createPublicationDatabase } from '../_shared/database.js';

test('publication snapshot loads media through publication_media_manifest RPC', async () => {
  const rpcCalls = [];
  const filters = [];
  const media = [{ id: 'media-1', file_path: `${PROJECT_ID}/photo.jpg`, size: 1234 }];
  const client = {
    from(table) {
      if (table === 'media') throw new Error('direct media table access is forbidden');
      return query(table === 'projects' ? { id: PROJECT_ID } : table === 'project_hosting' ? null : [], table, filters);
    },
    rpc(name, args) {
      rpcCalls.push([name, args]);
      return Promise.resolve({ data: media, error: null });
    },
  };

  const snapshot = await createPublicationDatabase(client).snapshot(PROJECT_ID);

  assert.deepEqual(snapshot.media, media);
  assert.deepEqual(rpcCalls, [['publication_media_manifest', { p_project_id: PROJECT_ID }]]);
  assert.equal(filters.some(([table, column, value]) => table === 'forms' && column === 'is_published' && value === true), true);
});

test('publication is idempotent only when the latest successful deployment has the same hash', async () => {
  const filters = [];
  const latest = { id: 'latest', content_hash: 'current' };
  const builder = {
    select: () => builder,
    eq: (column, value) => { filters.push([column, value]); return builder; },
    order: () => builder,
    limit: () => builder,
    maybeSingle: async () => ({ data: latest, error: null }),
  };
  const db = createPublicationDatabase({ from: () => builder });

  assert.equal(await db.lastSuccessful(PROJECT_ID, 'historical'), null);
  assert.deepEqual(await db.lastSuccessful(PROJECT_ID, 'current'), latest);
  assert.equal(filters.some(([column]) => column === 'content_hash'), false);
});

const PROJECT_ID = '550e8400-e29b-41d4-a716-446655440000';

function query(data, table, filters = []) {
  const result = Promise.resolve({ data, error: null });
  const builder = {
    select: () => builder,
    eq: (column, value) => { filters.push([table, column, value]); return builder; },
    order: () => builder,
    single: () => result,
    maybeSingle: () => result,
    then: result.then.bind(result),
  };
  return builder;
}
