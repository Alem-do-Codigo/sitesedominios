import test from 'node:test';
import assert from 'node:assert/strict';

import { parseVideoSource, VIDEO_MIME_TYPES } from '../src/utils/video.js';

test('parseVideoSource accepts durable files and supported video providers', () => {
  assert.deepEqual(parseVideoSource('project-1/media/demo.mp4', { projectId: 'project-1' }), {
    type: 'file',
    url: 'project-1/media/demo.mp4',
  });
  assert.deepEqual(parseVideoSource('https://youtu.be/dQw4w9WgXcQ?t=5'), {
    type: 'youtube',
    url: 'https://youtu.be/dQw4w9WgXcQ?t=5',
    videoId: 'dQw4w9WgXcQ',
  });
  assert.deepEqual(parseVideoSource('https://vimeo.com/123456789/a1b2c3d4'), {
    type: 'vimeo',
    url: 'https://vimeo.com/123456789/a1b2c3d4',
    videoId: '123456789',
    hash: 'a1b2c3d4',
  });
});

test('parseVideoSource rejects injection, insecure URLs, false hosts and foreign project paths', () => {
  for (const value of [
    '<iframe src="https://youtube.com/embed/dQw4w9WgXcQ"></iframe>',
    'http://example.com/video.mp4',
    'https://youtube.com.evil.test/watch?v=dQw4w9WgXcQ',
    'https://vimeo.com.evil.test/123456789',
    '../project-1/video.mp4',
    '/project-1/video.mp4',
    'project-1/%2e%2e/video.mp4',
    '//evil.test/video.mp4',
    'blob:https://example.com/temporary',
    'https://example.com/storage/v1/object/sign/uploads/project-1/video.mp4?token=temporary',
    'https://user:password@example.com/video.mp4',
    'https://example.com:8443/video.mp4',
    'java\nscript:alert(1).mp4',
    'project-1/video\t.mp4',
    'project-2/video.mp4',
  ]) {
    assert.equal(parseVideoSource(value, { projectId: 'project-1' }), null, value);
  }
});

test('video file contract accepts Ogg video extensions without widening MIME types', () => {
  assert.deepEqual(VIDEO_MIME_TYPES, ['video/mp4', 'video/webm', 'video/ogg']);
  assert.equal(parseVideoSource('project-1/demo.ogv', { projectId: 'project-1' })?.type, 'file');
  assert.equal(parseVideoSource('project-1/audio.oga', { projectId: 'project-1' }), null);
});

test('parseVideoSource fileOnly rejects embeds', () => {
  assert.equal(parseVideoSource('https://www.youtube.com/watch?v=dQw4w9WgXcQ', { fileOnly: true }), null);
  assert.equal(parseVideoSource('https://player.vimeo.com/video/123456789?h=a1b2c3d4', { fileOnly: true }), null);
  assert.deepEqual(parseVideoSource('https://cdn.example.com/video.webm', { fileOnly: true }), {
    type: 'file',
    url: 'https://cdn.example.com/video.webm',
  });
});
