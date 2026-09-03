import { EdgeError } from './errors.js';
import { assertProjectAccess } from './auth.js';
import { cloudflareProjectName } from './names.js';

export function createPublicationDatabase(client, { system = false } = {}) {
  return {
    async assertAccess(projectId, actorId, claims) {
      const project = one(await client.from('projects').select('id,user_id').eq('id', projectId).maybeSingle(), 'project_not_found', 'O projecto não existe.');
      if (!system) assertProjectAccess(project, actorId, claims);
      return project;
    },
    async acquireLock(projectId, lockId, ttl) {
      return Boolean(one(await client.rpc('acquire_publication_lock', { p_project_id: projectId, p_lock_id: lockId, p_ttl_seconds: ttl })));
    },
    async releaseLock(projectId, lockId) {
      await required(await client.rpc('release_publication_lock', { p_project_id: projectId, p_lock_id: lockId }));
    },
    async snapshot(projectId) {
      const [project, hosting, pages, menus, templates, categories, posts, forms, media] = await Promise.all([
        client.from('projects').select('*').eq('id', projectId).single(),
        client.from('project_hosting').select('*').eq('project_id', projectId).maybeSingle(),
        client.from('pages').select('*').eq('project_id', projectId).order('slug'),
        client.from('menus').select('*').eq('project_id', projectId),
        client.from('templates').select('*').eq('project_id', projectId),
        client.from('categories').select('*').eq('project_id', projectId),
        client.from('posts').select('*').eq('project_id', projectId).order('published_at'),
        client.from('forms').select('*').eq('project_id', projectId).eq('is_published', true),
        client.rpc('publication_media_manifest', { p_project_id: projectId }),
      ]);
      const projectRow = one(project);
      const projectName = cloudflareProjectName(projectId);
      return {
        project: projectRow,
        hosting: maybe(hosting) || { project_id: projectId, cloudflare_project_name: projectName, domain: null, zone_id: null, pages_url: `https://${projectName}.pages.dev`, status: 'pending_dns', nameservers: [] },
        pages: many(pages), menus: many(menus), templates: many(templates), categories: many(categories),
        posts: many(posts), forms: many(forms), media: many(media),
      };
    },
    async saveHosting(hosting) {
      return one(await client.from('project_hosting').upsert(hosting).select().single(), 'hosting_write_failed', 'Não foi possível guardar o alojamento.');
    },
    async lastSuccessful(projectId, contentHash) {
      const latest = maybe(await client.from('deployments').select('id,content_hash,cloudflare_deployment_id,deployment_url').eq('project_id', projectId).eq('status', 'success').order('created_at', { ascending: false }).limit(1).maybeSingle());
      return latest?.content_hash === contentHash ? latest : null;
    },
    async createDeployment({ projectId, contentHash, trigger, actorId }) {
      return one(await client.from('deployments').insert({ project_id: projectId, content_hash: contentHash, trigger, actor_id: actorId, status: 'publishing', started_at: new Date().toISOString() }).select().single());
    },
    async failDeployment(id, errorCode, errorMessage) {
      await required(await client.from('deployments').update({ status: 'failed', error_code: errorCode, error_message: errorMessage, finished_at: new Date().toISOString() }).eq('id', id));
    },
    async succeedDeployment(id, projectId, result) {
      const now = new Date().toISOString();
      await required(await client.from('deployments').update({ status: 'success', cloudflare_deployment_id: result.id, deployment_url: result.url, finished_at: now }).eq('id', id));
      await required(await client.from('projects').update({ is_published: true, published_at: now }).eq('id', projectId));
    },
    async getDeployment(id) {
      const deployment = maybe(await client.from('deployments').select('*').eq('id', id).maybeSingle());
      if (!deployment) return null;
      const hosting = one(await client.from('project_hosting').select('cloudflare_project_name').eq('project_id', deployment.project_id).single());
      return { ...deployment, cloudflare_project_name: hosting.cloudflare_project_name };
    },
  };
}

export function createFormDatabase(client) {
  return {
    async getPublishedForm(id) {
      const form = maybe(await client.from('forms').select('*').eq('id', id).eq('is_published', true).maybeSingle());
      if (!form) return null;
      const hosting = maybe(await client.from('project_hosting').select('domain,pages_url,status').eq('project_id', form.project_id).maybeSingle());
      return hosting?.status === 'error' ? null : { ...form, hosting };
    },
    async consumeRateLimit(formId, originHash, limit, windowSeconds) {
      return Boolean(one(await client.rpc('consume_form_rate_limit', { p_form_id: formId, p_origin_hash: originHash, p_limit: limit, p_window_seconds: windowSeconds })));
    },
    async insertSubmission(row) {
      await required(await client.from('submissions').insert(row));
    },
  };
}

function required(result, code = 'database_error', message = 'Não foi possível guardar a alteração.') {
  if (result.error) throw new EdgeError(code, message, 500);
  return result.data;
}

function one(result, code, message) {
  const data = required(result, code, message);
  if (data === null || data === undefined) throw new EdgeError(code || 'not_found', message || 'O registo não existe.', 404);
  return data;
}

function maybe(result) { return required(result); }
function many(result) { return required(result) || []; }
