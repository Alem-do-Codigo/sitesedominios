import assert from 'node:assert/strict';
import { buildBlogPostPayload } from '../src/utils/blogPayload.js';

assert.deepEqual(buildBlogPostPayload({
    title: 'Post de teste',
    slug: '',
    status: 'draft',
    category_id: '',
    published_at: '',
}, 'project-1'), {
    title: 'Post de teste',
    slug: 'post-de-teste',
    status: 'draft',
    category_id: null,
    published_at: null,
    project_id: 'project-1',
});

assert.equal(buildBlogPostPayload({
    title: 'Publicado',
    slug: 'publicado',
    status: 'published',
    published_at: '2025-09-09T12:00:00+01:00',
}, 'project-1').published_at, '2025-09-09T11:00:00.000Z');

assert.equal(buildBlogPostPayload({
    title: 'Agendado',
    slug: 'agendado',
    status: 'scheduled',
    published_at: '2026-09-09T12:00:00+01:00',
}, 'project-1').published_at, '2026-09-09T11:00:00.000Z');

console.log('blog payload: ok');
