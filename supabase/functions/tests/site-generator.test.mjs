import test from 'node:test';
import assert from 'node:assert/strict';

import { generateSiteFiles, pageFilename, rewriteAssetUrls } from '../../../src/utils/siteGenerator.js';

test('normalizes page filenames without allowing traversal', () => {
  assert.equal(pageFilename(''), 'index.html');
  assert.equal(pageFilename('home'), 'index.html');
  assert.equal(pageFilename('index'), 'index.html');
  assert.equal(pageFilename('/Sobre Nós/'), 'sobre-nos.html');
  assert.throws(() => pageFilename('../secret'), /slug/i);
});

test('publishes the selected homepage at the root and preserves page URLs when switching', () => {
  const first = { id: '20000000-0000-4000-8000-000000000001', title: 'Brisa', slug: 'brisa', content: [] };
  const second = { id: '20000000-0000-4000-8000-000000000002', title: 'Maré', slug: 'mare', content: [] };
  for (const selected of [first, second]) {
    const files = generateSiteFiles(snapshot({
      project: { id: 'project', site_settings: { homePageId: selected.id } },
      pages: [first, second],
    }));
    assert.equal(textFile(files, 'index.html'), textFile(files, `${selected.slug}.html`));
    assert.match(textFile(files, 'brisa.html'), /<title>Brisa<\/title>/);
    assert.match(textFile(files, 'mare.html'), /<title>Maré<\/title>/);
    assert.equal(files.filter(file => file.path === 'index.html').length, 1);
  }
});

test('explicit selection replaces the legacy home while keeping its slug accessible', () => {
  const homePageId = '20000000-0000-4000-8000-000000000002';
  const files = generateSiteFiles(snapshot({
    project: { id: 'project', site_settings: { homePageId } },
    pages: [
      { id: '20000000-0000-4000-8000-000000000001', title: 'Antiga', slug: 'home', content: [] },
      { id: homePageId, title: 'Nova', slug: 'nova', content: [], seo_settings: { in_sitemap: false } },
    ],
  }));
  assert.match(textFile(files, 'home.html'), /<title>Antiga<\/title>/);
  assert.match(textFile(files, 'index.html'), /<title>Nova<\/title>/);
  assert.doesNotMatch(textFile(files, 'sitemap.xml'), /nova\.html|<loc>https:\/\/example.pt\/<\/loc>/);
});

test('rejects a missing homepage or a reserved root collision before publishing', () => {
  const homePageId = '20000000-0000-4000-8000-000000000001';
  const project = { id: 'project', site_settings: { homePageId } };
  assert.throws(() => generateSiteFiles(snapshot({ project, pages: [] })), /página inicial/i);
  assert.throws(() => generateSiteFiles(snapshot({ project, pages: [
    { id: homePageId, title: 'Nova', slug: 'nova', content: [] },
    { id: 'other', title: 'Reservada', slug: 'index', content: [] },
  ] })), /index|inicial/i);
});

test('generates pages, due posts, sitemap and robots but excludes future posts', () => {
  const files = generateSiteFiles({
    project: { title: 'Site', published_at: '2026-01-01T00:00:00Z' },
    hosting: { domain: 'example.pt', pages_url: 'https://blokix.pages.dev', status: 'active' },
    pages: [{ title: 'Home', slug: 'home', content: { sections: [] } }, { title: 'About', slug: 'about', content: { sections: [] } }],
    posts: [
      { title: 'Due', slug: 'due', status: 'scheduled', published_at: '2026-01-02T00:00:00Z', content: [] },
      { title: 'Published', slug: 'published', status: 'published', published_at: null, content: [] },
      { title: 'Future', slug: 'future', status: 'scheduled', published_at: '2027-01-02T00:00:00Z', content: [] },
      { title: 'Published future', slug: 'published-future', status: 'published', published_at: '2027-01-02T00:00:00Z', content: [] },
      { title: 'Draft', slug: 'draft', status: 'draft', published_at: null, content: [] },
    ],
    forms: [], menus: [], templates: [], media: [],
  }, { now: new Date('2026-06-01T00:00:00Z'), submitFormUrl: 'https://project.supabase.co/functions/v1/submit-form' });
  const paths = files.map((file) => file.path);
  assert.deepEqual(paths.sort(), ['about.html', 'due.html', 'index.html', 'published.html', 'robots.txt', 'sitemap.xml'].sort());
  assert.equal(paths.includes('future.html'), false);
});

test('uses pages.dev while the custom domain is pending DNS', () => {
  const files = generateSiteFiles(snapshot({
    hosting: { domain: 'cliente.invalid', pages_url: 'https://blokix-demo.pages.dev', status: 'pending_dns' },
    pages: [{ title: 'Home', slug: 'home', content: { sections: [] } }],
  }));

  const robots = textFile(files, 'robots.txt');
  const sitemap = textFile(files, 'sitemap.xml');
  assert.match(robots, /https:\/\/blokix-demo\.pages\.dev\/sitemap\.xml/);
  assert.match(sitemap, /https:\/\/blokix-demo\.pages\.dev\//);
  assert.doesNotMatch(`${robots}\n${sitemap}`, /cliente\.invalid/);
});

test('falls back to the Cloudflare project pages.dev URL when pending DNS has no pages_url yet', () => {
  const files = generateSiteFiles(snapshot({
    hosting: { domain: 'cliente.invalid', pages_url: null, cloudflare_project_name: 'blokix-site-123', status: 'pending_dns' },
    pages: [{ title: 'Home', slug: 'home', content: { sections: [] } }],
  }));

  const robots = textFile(files, 'robots.txt');
  const sitemap = textFile(files, 'sitemap.xml');
  assert.match(robots, /https:\/\/blokix-site-123\.pages\.dev\/sitemap\.xml/);
  assert.match(sitemap, /https:\/\/blokix-site-123\.pages\.dev\//);
  assert.doesNotMatch(`${robots}\n${sitemap}`, /undefined|null|cliente\.invalid/);
});

test('maps menus by id and hides draft and future posts from page listings', () => {
  const html = textFile(generateSiteFiles(snapshot({
    menus: [{ id: 'menu-1', type: 'header', structure: [{ label: 'Selected menu item', url: '/selected' }] }],
    posts: [
      { title: 'Due post', slug: 'due', status: 'published', published_at: null, content: [] },
      { title: 'Future post', slug: 'future', status: 'published', published_at: '2027-01-01T00:00:00Z', content: [] },
      { title: 'Draft post', slug: 'draft', status: 'draft', published_at: null, content: [] },
    ],
    pages: [{ title: 'Home', slug: 'home', content: { sections: [{ id: 'section', blocks: [
      { id: 'menu', type: 'menu-widget', content: { menuId: 'menu-1' } },
      { id: 'posts', type: 'post-grid', content: { limit: 10 } },
    ] }] } }],
  })), 'index.html');
  assert.match(html, /Selected menu item/);
  assert.match(html, /Due post/);
  assert.doesNotMatch(html, /Future post|Draft post/);
  assert.match(html, /href="due\.html"/);
});

test('does not fall back to embedded blog posts when no post is due', () => {
  const future = { title: 'Embedded future post', slug: 'future', status: 'published', published_at: '2027-01-01T00:00:00Z', content: [] };
  const html = textFile(generateSiteFiles(snapshot({
    posts: [future],
    pages: [{ title: 'Home', slug: 'home', content: { sections: [{ id: 'blog', type: 'blog', data: { posts: [future] }, style: {} }] } }],
  }), { now: new Date('2026-01-01T00:00:00Z') }), 'index.html');
  assert.doesNotMatch(html, /Embedded future post/);
});

test('uses default single post template and deterministic first-id fallback', () => {
  const base = snapshot({
    posts: [{ title: 'Due', slug: 'due', status: 'published', published_at: null, content: markerContent('RAW') }],
    templates: [
      { id: 'b', type: 'single_post', is_default: false, content: markerContent('B') },
      { id: 'default', type: 'single_post', is_default: true, content: markerContent('DEFAULT') },
      { id: 'a', type: 'single_post', is_default: false, content: markerContent('A') },
    ],
  });
  assert.match(textFile(generateSiteFiles(base), 'due.html'), /DEFAULT/);
  assert.match(textFile(generateSiteFiles({ ...base, templates: base.templates.filter((item) => !item.is_default) }), 'due.html'), /A/);
});

test('rejects page and post output path collisions before upload', () => {
  assert.throws(() => generateSiteFiles(snapshot({
    pages: [{ title: 'About page', slug: 'about', content: { sections: [] } }],
    posts: [{ title: 'About post', slug: 'about', status: 'published', published_at: null, content: [] }],
  })), /Duplicate output path: about\.html/);
});

test('published form HTML sends the exact formId values honeypot contract', () => {
  const formId = '550e8400-e29b-41d4-a716-446655440099';
  const html = textFile(generateSiteFiles(snapshot({
    forms: [{ id: formId, is_published: true, schema: [{ id: 'email', type: 'email' }], settings: {} }],
    pages: [{ title: 'Home', slug: 'home', content: { sections: [{ id: 'form-section', type: 'contact_form', data: { formId }, style: {} }] } }],
  }), { submitFormUrl: 'https://project.supabase.co/functions/v1/submit-form' }), 'index.html');
  assert.match(html, /JSON\.stringify\(\{ formId: formId, values: answers, honeypot:/);
  assert.doesNotMatch(html, /form_id: formId|data: answers/);
});

test('does not render draft forms into published HTML', () => {
  const formId = '550e8400-e29b-41d4-a716-446655440099';
  const html = textFile(generateSiteFiles(snapshot({
    forms: [{ id: formId, is_published: false, schema: [{ id: 'email', type: 'email' }], settings: {} }],
    pages: [{ title: 'Home', slug: 'home', content: { sections: [{ id: 'form-section', type: 'contact_form', data: { formId }, style: {} }] } }],
  }), { submitFormUrl: 'https://project.supabase.co/functions/v1/submit-form' }), 'index.html');

  assert.doesNotMatch(html, new RegExp(formId));
  assert.match(html, /Formulário não configurado/);
});

test('rewrites only validated project media paths to Cloudflare assets', () => {
  const media = [{ file_path: '550e8400-e29b-41d4-a716-446655440000/photo.png', url: 'https://storage.example/photo.png' }];
  assert.equal(rewriteAssetUrls('<img src="https://storage.example/photo.png">', media, '550e8400-e29b-41d4-a716-446655440000', 'https://assets.example'), '<img src="https://assets.example/550e8400-e29b-41d4-a716-446655440000/photo.png">');
  assert.throws(() => rewriteAssetUrls('x', [{ file_path: '../photo.png', url: 'x' }], '550e8400-e29b-41d4-a716-446655440000', 'https://assets.example'), /media/i);
});

function snapshot(overrides = {}) {
  return {
    project: { id: '550e8400-e29b-41d4-a716-446655440000', title: 'Site' },
    hosting: { domain: 'example.pt', pages_url: 'https://blokix.pages.dev', status: 'active' },
    pages: [], posts: [], forms: [], menus: [], templates: [], media: [],
    ...overrides,
  };
}

function markerContent(marker) {
  return { sections: [{ id: marker, blocks: [{ id: `${marker}-text`, type: 'text', content: marker }] }] };
}

function textFile(files, path) {
  return new TextDecoder().decode(files.find((file) => file.path === path).bytes);
}

test('publishes saved page SEO and excludes only opted-out pages from the sitemap', () => {
  const files = generateSiteFiles(snapshot({ pages: [
    { title: 'Clara & Crédito', slug: 'demo', content: [], seo_settings: {
      description: 'Descrição "fictícia"', keywords: 'crédito, demo',
      robots_index: false, robots_follow: false, in_sitemap: false,
      canonical_url: 'https://example.pt/demo', og_title: 'Clara social',
      og_description: 'Descrição social', og_image: 'https://example.pt/cover.png',
    } },
    { title: 'Home', slug: 'home', content: [] },
  ] }));
  const html = textFile(files, 'demo.html');
  assert.match(html, /<title>Clara &amp; Crédito<\/title>/);
  assert.match(html, /name="robots" content="noindex, nofollow"/);
  assert.match(html, /name="description" content="Descrição &quot;fictícia&quot;"/);
  assert.match(html, /name="keywords" content="crédito, demo"/);
  assert.match(html, /rel="canonical" href="https:\/\/example.pt\/demo"/);
  assert.match(html, /property="og:title" content="Clara social"/);
  assert.match(html, /name="twitter:description" content="Descrição social"/);
  assert.match(html, /property="og:image" content="https:\/\/example.pt\/cover.png"/);
  assert.doesNotMatch(textFile(files, 'sitemap.xml'), /demo\.html/);
  assert.match(textFile(files, 'sitemap.xml'), /<loc>https:\/\/example.pt\/<\/loc>/);
  assert.match(textFile(files, 'index.html'), /name="robots" content="index, follow"/);
  assert.match(textFile(files, 'index.html'), /<title>Home<\/title>/);
});

test('escapes titles and metadata instead of interpreting them as markup', () => {
  const value = '</title><script>alert("demo")</script>';
  const files = generateSiteFiles(snapshot({ pages: [{ title: value, slug: 'home', content: [], seo_settings: {
    description: value, og_title: value, og_description: value,
    canonical_url: 'https://example.pt/" onload="alert(1)',
  } }] }));
  const html = textFile(files, 'index.html');
  assert.match(html, /<title>&lt;\/title&gt;&lt;script&gt;/);
  assert.doesNotMatch(html, /<script>alert\("demo"\)<\/script>|" onload="alert/);
});

test('publishes selected header and footer templates with their menu', () => {
  const html = textFile(generateSiteFiles(snapshot({
    menus: [{ id: 'navigation', structure: [{ label: 'Contacto de teste', url: '/demo#contacto' }] }],
    templates: [
      { id: 'header', type: 'header', content: JSON.stringify({ sections: [{ id: 'nav', type: 'navbar', data: { logoType: 'text', logoText: 'CLARA DEMO', menuId: 'navigation' }, style: {} }] }) },
      { id: 'footer', type: 'footer', content: [{ id: 'legal', type: 'rich_text', data: { content: '<p>Identificação da demonstração</p>' }, style: {} }] },
    ],
    pages: [{ title: 'Demo', slug: 'home', content: { sections: [
      { id: 'h', type: 'header_group', data: { templateId: 'header' }, style: {} },
      { id: 'f', type: 'footer_group', data: { templateId: 'footer' }, style: {} },
    ] } }],
  })), 'index.html');
  assert.ok(html.includes('CLARA DEMO'), 'selected header must appear');
  assert.ok(html.includes('Contacto de teste'), 'selected menu must appear');
  assert.ok(html.includes('Identificação da demonstração'), 'selected footer must appear');
});

test('rejects circular template references before publishing', () => {
  const group = { id: 'reference', type: 'header_group', data: { templateId: 'header' }, style: {} };
  assert.throws(() => generateSiteFiles(snapshot({
    templates: [{ id: 'header', type: 'header', content: [group] }],
    pages: [{ title: 'Home', slug: 'home', content: [group] }],
  })), /Circular template reference/);
});

test('publishes normalized project settings on pages and scheduled posts with tracking enabled by default', () => {
  const files = generateSiteFiles(snapshot({
    project: {
      id: '550e8400-e29b-41d4-a716-446655440000',
      title: 'Site',
      site_settings: {
        favicon: '550e8400-e29b-41d4-a716-446655440000/favicon.ico',
        primaryFont: 'Lora',
        privacyPolicyContent: '<p>Privacidade publicada</p>',
        ga4MeasurementId: 'G-ABC1234567',
      },
    },
    posts: [{ title: 'Agendado', slug: 'agendado', status: 'scheduled', published_at: '2026-01-01T00:00:00Z', content: [] }],
    media: [{ project_id: '550e8400-e29b-41d4-a716-446655440000', file_path: '550e8400-e29b-41d4-a716-446655440000/favicon.ico', url: 'https://storage.example/favicon.ico', mime_type: 'image/x-icon' }],
    pages: [{ title: 'Home', slug: 'home', content: [] }],
  }), { now: new Date('2026-06-01T00:00:00Z') });

  for (const path of ['index.html', 'agendado.html']) {
    const html = textFile(files, path);
    assert.match(html, /<link rel="icon" type="image\/x-icon" href="\/550e8400-e29b-41d4-a716-446655440000\/favicon\.ico">/);
    assert.match(html, /Privacidade publicada/);
    assert.match(html, /fonts\.googleapis\.com[^\n]*Lora/);
    assert.match(html, /blx-cookie-banner/);
  }
});

test('marks preview files as tracking-disabled without embedding provider tags', () => {
  const html = textFile(generateSiteFiles(snapshot({
    project: { id: '550e8400-e29b-41d4-a716-446655440000', title: 'Site', site_settings: { ga4MeasurementId: 'G-ABC1234567' } },
    pages: [{ title: 'Home', slug: 'home', content: [] }],
  }), { trackingEnabled: false }), 'index.html');

  assert.match(html, /"trackingEnabled":false/);
  assert.doesNotMatch(html, /<script[^>]+src=["'][^"']*googletagmanager/i);
});
