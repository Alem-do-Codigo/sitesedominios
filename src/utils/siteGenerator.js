import { generateHTML } from './htmlGenerator.js';
import { resolveHomePage, validateProjectSettings } from './projectSettings.js';

const encoder = new TextEncoder();

export class SiteGenerationError extends Error {}

export function pageFilename(slug, legacyHome = true) {
  const raw = String(slug || '').trim().replace(/^\/+|\/+$/g, '');
  if (!raw || raw.toLowerCase() === 'index' || (legacyHome && raw.toLowerCase() === 'home')) return 'index.html';
  if (raw.split('/').some((part) => part === '..')) throw new Error('Invalid page slug');
  const clean = raw.split('/').map((part) => part.normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '')).filter(Boolean);
  if (!clean.length) throw new Error('Invalid page slug');
  return `${clean.join('/')}.html`;
}

export function rewriteAssetUrls(html, media, projectId, assetsBase = '') {
  let output = html;
  for (const item of media || []) {
    if (!item.file_path?.startsWith(`${projectId}/`) || item.file_path.includes('..')) throw new Error('Invalid media file_path');
    const destination = `${assetsBase.replace(/\/$/, '')}/${item.file_path}`;
    const sources = [item.url, `/uploads/${item.file_path}`, item.file_path].filter(Boolean).sort((a, b) => b.length - a.length);
    output = output.replace(new RegExp(sources.map(escapeRegExp).join('|'), 'g'), destination);
  }
  return output;
}

export function generateSiteFiles(snapshot, options = {}) {
  const now = options.now || new Date();
  const baseUrl = hostingBaseUrl(snapshot.hosting);
  const menus = Object.fromEntries((snapshot.menus || []).map((menu) => [menu.id, menu]));
  const visiblePosts = duePosts(snapshot.posts || [], now);
  const publishedForms = (snapshot.forms || []).filter((form) => form.is_published === true);
  const settings = validateProjectSettings(snapshot.project?.site_settings ?? {}, { projectId: snapshot.project?.id, media: snapshot.media || [] });
  const homePage = resolveHomePage(snapshot.pages || [], settings.homePageId);
  if (settings.homePageId && !homePage) throw new SiteGenerationError('A página inicial já não existe neste projeto. Escolha outra página inicial.');
  const common = {
    ...settings,
    projectId: snapshot.project.id,
    trackingEnabled: options.trackingEnabled !== false,
    forms: publishedForms,
    posts: visiblePosts,
    menus,
    templates: snapshot.templates || [],
    submitFormUrl: options.submitFormUrl,
    baseUrl,
  };
  const pages = (snapshot.pages || []).map((page) => ({
    path: pageFilename(page.slug, !settings.homePageId),
    html: generateHTML(page.content, menus, { ...common, ...pageMetadata(page) }),
    inSitemap: page.seo_settings?.in_sitemap !== false,
  }));
  if (settings.homePageId) {
    const selected = pages[(snapshot.pages || []).indexOf(homePage)];
    if (selected.path !== 'index.html') {
      if (pages.some(page => page.path === 'index.html')) throw new SiteGenerationError('Outra página ocupa o endereço inicial com o slug index ou vazio. Altere o slug dessa página antes de publicar.');
      pages.push({ ...selected, path: 'index.html' });
    }
  }
  const postTemplate = singlePostTemplate(snapshot.templates || []);
  for (const post of visiblePosts) {
    pages.push({
      path: pageFilename(post.slug),
      html: generateHTML(postTemplate?.content || post.content, menus, { ...common, currentPost: post, ...pageMetadata(post) }),
    });
  }
  assertUniqueOutputPaths(pages);
  const urls = pages.filter((page) => page.inSitemap !== false).map((page) => `${baseUrl || ''}/${page.path === 'index.html' ? '' : page.path}`);
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((url) => `<url><loc>${escapeXml(url)}</loc></url>`).join('')}</urlset>`;
  const robots = `User-agent: *\nAllow: /\nSitemap: ${baseUrl}/sitemap.xml\n`;
  return [
    ...pages.map((page) => ({ path: page.path, bytes: encoder.encode(rewriteAssetUrls(page.html, snapshot.media, snapshot.project.id, options.assetsBase || '')), contentType: 'text/html; charset=utf-8' })),
    { path: 'sitemap.xml', bytes: encoder.encode(sitemap), contentType: 'application/xml' },
    { path: 'robots.txt', bytes: encoder.encode(robots), contentType: 'text/plain' },
  ];
}

function pageMetadata(page) {
  const seo = page.seo_settings || {};
  return {
    title: page.title,
    description: seo.description,
    keywords: seo.keywords,
    canonicalUrl: seo.canonical_url,
    ogTitle: seo.og_title,
    ogDescription: seo.og_description,
    ogImage: seo.og_image,
    robots: `${seo.robots_index === false ? 'noindex' : 'index'}, ${seo.robots_follow === false ? 'nofollow' : 'follow'}`,
  };
}

export function duePosts(posts, now = new Date()) {
  return posts.filter((post) => {
    if (post.status === 'draft') return false;
    if (post.status === 'published' && !post.published_at) return true;
    return ['published', 'scheduled'].includes(post.status) && post.published_at && new Date(post.published_at) <= now;
  });
}

export function singlePostTemplate(templates) {
  const candidates = templates.filter((template) => template.type === 'single_post').sort((a, b) => String(a.id).localeCompare(String(b.id)));
  return candidates.find((template) => template.is_default) || candidates[0] || null;
}

function assertUniqueOutputPaths(pages) {
  const paths = new Set();
  for (const page of pages) {
    if (paths.has(page.path)) throw new Error(`Duplicate output path: ${page.path}`);
    paths.add(page.path);
  }
}

function hostingBaseUrl(hosting = {}) {
  if (hosting.status === 'active' && hosting.domain) return `https://${hosting.domain}`;
  if (hosting.pages_url) return hosting.pages_url;
  if (hosting.cloudflare_project_name) return `https://${hosting.cloudflare_project_name}.pages.dev`;
  return '';
}

const escapeXml = (value) => String(value).replace(/[<>&'"]/g, (char) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[char]);
const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
