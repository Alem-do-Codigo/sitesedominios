/* global Deno */
import { CloudflareClient } from './cloudflare.js';
import { createPublicationDatabase } from './database.js';
import { hashFiles, preparePublicationFiles } from './publish-core.js';
import { generateSiteFiles } from '../../../src/utils/siteGenerator.js';
import { sanitizeLegalSettings } from '../../../src/utils/legalSanitizer.js';
import { validateProjectSettings } from '../../../src/utils/projectSettings.js';
import { EdgeError } from './errors.js';
import { blake3 } from 'npm:hash-wasm@4.12.0';
import sanitizeHtml from 'npm:sanitize-html@2.17.7';

export function publicationDependencies(ctx, { system = false } = {}) {
  const cloudflare = new CloudflareClient({
    accountId: Deno.env.get('CLOUDFLARE_ACCOUNT_ID'),
    apiToken: Deno.env.get('CLOUDFLARE_API_TOKEN'),
  });
  const db = createPublicationDatabase(ctx.supabaseAdmin, { system });
  return {
    db,
    hash: hashFiles,
    ensureHosting: async (projectId, hosting) => {
      const project = await cloudflare.ensureProject(hosting.cloudflare_project_name);
      const pagesUrl = project.subdomain?.startsWith('http') ? project.subdomain : `https://${project.subdomain || `${hosting.cloudflare_project_name}.pages.dev`}`;
      return db.saveHosting({ ...hosting, project_id: projectId, pages_url: pagesUrl, status: hosting.status || 'pending_dns', last_error: null });
    },
    generate: async (snapshot) => {
      const settings = validateProjectSettings(snapshot.project.site_settings ?? {}, { projectId: snapshot.project.id, media: snapshot.media || [] });
      const generated = generateSiteFiles({
        ...snapshot,
        project: { ...snapshot.project, site_settings: sanitizeLegalSettings(settings, sanitizeHtml) },
      }, {
        submitFormUrl: `${Deno.env.get('SUPABASE_URL')}/functions/v1/submit-form`,
        assetsBase: '',
      });
      const files = await preparePublicationFiles({ generated, media: snapshot.media, download: async (item) => {
        if (!item.file_path.startsWith(`${snapshot.project.id}/`) || item.file_path.includes('..')) throw new EdgeError('invalid_media', 'Foi encontrado um ficheiro de media inválido.');
        const { data, error } = await ctx.supabaseAdmin.storage.from('uploads').download(item.file_path);
        if (error || !data) throw new EdgeError('media_download_failed', 'Não foi possível ler um ficheiro de media.', 500);
        return { path: item.file_path, bytes: new Uint8Array(await data.arrayBuffer()), contentType: item.mime_type || data.type };
      }});
      return Promise.all(files.map(async (file) => ({ ...file, hash: await cloudflareAssetHash(file) })));
    },
    cloudflare: {
      deploy: (projectName, files) => cloudflare.deploy(projectName, files),
      rollback: (projectName, deploymentId) => cloudflare.rollback(projectName, deploymentId),
    },
  };
}

async function cloudflareAssetHash(file) {
  let binary = '';
  for (let i = 0; i < file.bytes.length; i += 0x8000) binary += String.fromCharCode(...file.bytes.subarray(i, i + 0x8000));
  const extension = file.path.includes('.') ? file.path.split('.').pop() : '';
  return (await blake3(`${btoa(binary)}${extension}`)).slice(0, 32);
}
