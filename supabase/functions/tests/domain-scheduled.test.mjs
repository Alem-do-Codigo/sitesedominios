import test from 'node:test';
import assert from 'node:assert/strict';

import { hostingWriteError, markHostingError } from '../_shared/domain.js';
import { dueProjectIds } from '../_shared/scheduled.js';

test('maps a duplicate hosting domain to domain_in_use without database details', () => {
  const error = hostingWriteError({ code: '23505', message: 'duplicate secret row' });
  assert.equal(error.code, 'domain_in_use');
  assert.doesNotMatch(error.message, /secret|duplicate/i);
});

test('does not mark existing hosting as failed until the pending write succeeds', async () => {
  const updates = [];
  const client = {
    from: (table) => ({
      update: (value) => ({
        eq: async (column, id) => updates.push({ table, value, column, id }),
      }),
    }),
  };

  await markHostingError(client, 'project-id', false);
  assert.deepEqual(updates, []);
  await markHostingError(client, 'project-id', true);
  assert.equal(updates.length, 1);
  assert.equal(updates[0].value.status, 'error');
});

test('scheduled publication includes due scheduled and legacy published-future posts only when due', () => {
  const posts = [
    { project_id: 'scheduled', status: 'scheduled', published_at: '2026-09-02T10:00:00Z' },
    { project_id: 'legacy', status: 'published', published_at: '2026-09-02T10:00:00Z' },
    { project_id: 'future', status: 'published', published_at: '2026-09-04T10:00:00Z' },
    { project_id: 'draft', status: 'draft', published_at: '2026-09-02T10:00:00Z' },
    { project_id: 'offset', status: 'scheduled', published_at: '2026-09-02T11:00:00+01:00' },
  ];
  const projects = posts.map((post) => ({ id: post.project_id, published_at: '2026-09-01T00:00:00Z' }));
  projects.find((project) => project.id === 'offset').published_at = '2026-09-02T10:30:00Z';
  assert.deepEqual(dueProjectIds(posts, projects, new Date('2026-09-03T00:00:00Z')), ['legacy', 'scheduled']);
});
