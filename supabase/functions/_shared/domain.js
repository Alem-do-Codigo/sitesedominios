import { EdgeError } from './errors.js';
import { createPublicationDatabase } from './database.js';
import { assertUuid, cloudflareProjectName, normalizeDomain } from './names.js';

/** @param {{ projectId: string, domain: string, claims: any, client: any, cloudflare: any }} input */
export async function configureProjectDomain({ projectId, domain, claims, client, cloudflare }) {
  if (!claims?.id) throw new EdgeError('unauthorized', 'Autenticação necessária.', 401);
  projectId = assertUuid(projectId, 'projectId');
  domain = normalizeDomain(domain);
  const db = createPublicationDatabase(client);
  await db.assertAccess(projectId, claims.id, claims);
  const lockId = crypto.randomUUID();
  if (!await db.acquireLock(projectId, lockId, 300)) throw new EdgeError('project_busy', 'Existe uma operação em curso neste projeto. Tente novamente dentro de instantes.', 409);
  let pendingPersisted = false;
  try {
    const { data: hosting, error: readError } = await client.from('project_hosting').select('domain,zone_id,status').eq('project_id', projectId).maybeSingle();
    if (readError) throw hostingWriteError(readError);
    if (claims.appMetadata?.role !== 'admin' && hosting?.domain && hosting.domain !== domain) {
      throw new EdgeError('domain_change_requires_admin', 'Para trocar um domínio já associado, contacte o suporte.', 409);
    }
    const existingZone = await cloudflare.findZone(domain);
    if (claims.appMetadata?.role !== 'admin' && existingZone && (hosting?.domain !== domain || hosting?.zone_id !== existingZone.id)) {
      throw new EdgeError('domain_requires_admin', 'Este domínio precisa de validação pelo suporte antes de ser associado ao projeto.', 409);
    }
    const name = cloudflareProjectName(projectId);
    if (hosting?.domain !== domain) {
      const { error: pendingError } = await client.from('project_hosting').upsert({ project_id: projectId, cloudflare_project_name: name, domain, zone_id: existingZone?.id || null, nameservers: existingZone?.name_servers || [], status: 'pending_dns', last_error: null });
      if (pendingError) throw hostingWriteError(pendingError);
      pendingPersisted = true;
    } else {
      pendingPersisted = hosting.status !== 'active';
    }
    const pagesProject = await cloudflare.ensureProject(name);
    const zone = existingZone || await cloudflare.ensureZone(domain);
    const nameservers = zone?.name_servers || [];
    const pagesUrl = pagesProject.subdomain?.startsWith('http') ? pagesProject.subdomain : `https://${pagesProject.subdomain || `${name}.pages.dev`}`;
    const { error: zoneError } = await client.from('project_hosting').update({ zone_id: zone?.id || null, nameservers, pages_url: pagesUrl }).eq('project_id', projectId);
    if (zoneError) throw hostingWriteError(zoneError);
    const apexDomain = await cloudflare.addDomain(name, domain);
    const wwwDomain = await cloudflare.addDomain(name, `www.${domain}`);
    const status = zone?.status === 'active' && apexDomain?.status === 'active' && wwwDomain?.status === 'active' ? 'active' : 'pending_dns';
    const { error } = await client.from('project_hosting').update({ status, last_error: null }).eq('project_id', projectId);
    if (error) throw hostingWriteError(error);
    return { projectId, domain, status, nameservers, pagesUrl };
  } catch (error) {
    await markHostingError(client, projectId, pendingPersisted);
    throw error;
  } finally {
    await db.releaseLock(projectId, lockId);
  }
}

export function hostingWriteError(error) {
  return error?.code === '23505'
    ? new EdgeError('domain_in_use', 'Este domínio já está associado a outro projecto.', 409)
    : new EdgeError('database_error', 'Não foi possível guardar o alojamento.', 500);
}

export async function markHostingError(client, projectId, pendingPersisted) {
  if (!projectId || !pendingPersisted) return;
  await client.from('project_hosting')
    .update({ status: 'error', last_error: 'Não foi possível configurar o domínio.' })
    .eq('project_id', projectId);
}
