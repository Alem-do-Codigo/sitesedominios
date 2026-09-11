import test from 'node:test';
import assert from 'node:assert/strict';

import { generateHTML } from '../../../src/utils/htmlGenerator.js';
import { renderComponentHtml } from '../../../src/utils/componentRenderers.js';
import { generateSiteFiles } from '../../../src/utils/siteGenerator.js';

const videoSection = (id, videoUrl, data = {}, style = {}) => ({
  id,
  type: 'video',
  data: { videoUrl, autoplay: false, loop: false, muted: false, controls: true, ...data },
  style,
});

test('published video sections omit invalid sources and render native controls safely', () => {
  assert.equal(renderComponentHtml(videoSection('empty', '')), '');
  assert.equal(renderComponentHtml(videoSection('unsafe', 'javascript:alert(1)')), '');

  const html = renderComponentHtml(videoSection('native', 'project-1/demo.mp4', {
    autoplay: true,
    loop: true,
    controls: false,
  }, { borderRadius: 12 }), { projectId: 'project-1' });

  assert.match(html, /data-blx-video="file"/);
  assert.match(html, /data-autoplay="1"/);
  assert.match(html, /src="\/uploads\/project-1\/demo\.mp4"/);
  assert.match(html, /autoplay/);
  assert.match(html, /muted/);
  assert.match(html, /loop/);
  assert.doesNotMatch(html, /<video[^>]+ controls(?:\s|>)/);
  assert.match(html, /data-blx-video-toggle/);
  assert.match(html, /aria-label="Pausar vídeo"/);
  assert.match(generateHTML([videoSection('styled', 'project-1/demo.mp4', { controls: false })]), /\.blx-video-toggle\{[^}]*min-height:44px/);
});

test('published embeds use provider-safe URLs and one YouTube API runtime', () => {
  const html = generateHTML([
    videoSection('yt-1', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', { autoplay: true, loop: true }),
    videoSection('yt-2', 'https://youtu.be/aqz-KE-bpKQ'),
    videoSection('vim', 'https://vimeo.com/123456789/a1b2c3d4', { autoplay: true }),
  ]);

  assert.match(html, /https:\/\/www\.youtube-nocookie\.com\/embed\/dQw4w9WgXcQ/);
  assert.match(html, /controls=1/);
  assert.match(html, /playlist=dQw4w9WgXcQ/);
  assert.doesNotMatch(html, /(?:\?|&)mute=1/);
  assert.equal((html.match(/https:\/\/www\.youtube\.com\/iframe_api/g) || []).length, 1);
  assert.match(html, /event\.target\.mute\(\)/);
  assert.match(html, /https:\/\/player\.vimeo\.com\/video\/123456789\?[^"']*h=a1b2c3d4/);
  assert.match(html, /dnt=1/);
  assert.match(html, /data-blx-video-error/);
  assert.match(html, /Abrir vídeo na origem/);
});

test('published Hero keeps fallback, content and reduced-motion playback control above native video', () => {
  const hero = {
    id: 'hero-video',
    type: 'header',
    data: { title: 'Conteúdo visível', ctaText: 'Abrir', ctaLink: '#contacto' },
    style: {
      backgroundType: 'video',
      backgroundVideoUrl: 'project-1/hero.webm',
      backgroundVideoAutoplay: true,
      backgroundImage: 'project-1/fallback.jpg',
      overlayOpacity: 0.45,
    },
  };
  const html = renderComponentHtml(hero, { projectId: 'project-1' });

  assert.match(html, /data-blx-hero-video/);
  assert.match(html, /poster="\/uploads\/project-1\/fallback\.jpg"/);
  assert.match(html, /data-blx-video-toggle/);
  assert.match(html, /Conteúdo visível/);
  assert.match(generateHTML([hero], { projectId: 'project-1' }), /prefers-reduced-motion/);
  assert.ok(html.indexOf('data-blx-hero-video') < html.indexOf('Conteúdo visível'));
});

test('site files rewrite durable widget and Hero video paths to published assets', () => {
  const projectId = 'project-1';
  const sections = [
    videoSection('video', `${projectId}/widget.mp4`),
    {
      id: 'hero', type: 'header', data: { title: 'Hero' },
      style: { backgroundType: 'video', backgroundVideoUrl: `${projectId}/hero.webm`, backgroundImage: `${projectId}/fallback.jpg` },
    },
  ];
  const files = generateSiteFiles({
    project: { id: projectId, title: 'Site', site_settings: {} },
    hosting: {}, posts: [], forms: [], menus: [], templates: [],
    pages: [{ title: 'Home', slug: 'home', content: sections }],
    media: [
      { file_path: `${projectId}/widget.mp4` },
      { file_path: `${projectId}/hero.webm` },
      { file_path: `${projectId}/fallback.jpg` },
    ],
  });
  const html = new TextDecoder().decode(files.find((file) => file.path === 'index.html').bytes);
  assert.match(html, /src="\/project-1\/widget\.mp4"/);
  assert.match(html, /src="\/project-1\/hero\.webm"/);
  assert.match(html, /poster="\/project-1\/fallback\.jpg"/);
});

test('published Hero keeps mobile video and fallback overrides', () => {
  const html = renderComponentHtml({
    id: 'responsive-hero', type: 'header', data: { title: 'Hero' },
    style: {
      backgroundType: 'video', backgroundVideoUrl: 'project-1/desktop.mp4', backgroundImage: 'project-1/desktop.jpg',
      mobile: { backgroundType: 'video', backgroundVideoUrl: 'project-1/mobile.mp4', backgroundImage: 'project-1/mobile.jpg' },
    },
  }, { projectId: 'project-1' });
  assert.match(html, /media="\(max-width: 768px\)" src="\/uploads\/project-1\/mobile\.mp4"/);
  assert.match(html, /@media \(max-width: 768px\)[\s\S]*\/uploads\/project-1\/mobile\.jpg/);
});

test('published Hero defers responsive autoplay and supports mobile-only video', () => {
  const responsive = renderComponentHtml({
    id: 'responsive-autoplay', type: 'header', data: { title: 'Hero' },
    style: {
      backgroundType: 'video', backgroundVideoUrl: 'project-1/desktop.mp4', backgroundVideoAutoplay: true,
      backgroundImage: 'project-1/desktop.jpg',
      mobile: { backgroundType: 'image', backgroundImage: 'project-1/mobile.jpg', backgroundVideoAutoplay: false },
    },
  }, { projectId: 'project-1' });
  assert.doesNotMatch(responsive, /<video[^>]+autoplay/);
  assert.match(responsive, /data-autoplay="1"/);
  assert.match(responsive, /data-mobile-video="0"/);
  assert.match(responsive, /@media \(max-width: 768px\)[^{]*\{[^}]*data-blx-hero-video[^}]*display:none/);

  const mobileOnly = renderComponentHtml({
    id: 'mobile-only', type: 'header', data: { title: 'Hero' },
    style: {
      backgroundType: 'solid', backgroundColor: '#123456',
      mobile: { backgroundType: 'video', backgroundVideoUrl: 'project-1/mobile.mp4', backgroundImage: 'project-1/mobile.jpg' },
    },
  }, { projectId: 'project-1' });
  assert.match(mobileOnly, /data-blx-hero-video/);
  assert.match(mobileOnly, /media="\(max-width: 768px\)" src="\/uploads\/project-1\/mobile\.mp4"/);
  assert.match(mobileOnly, /@media \(min-width: 769px\)[^{]*\{[^}]*data-blx-hero-video[^}]*display:none/);
});
