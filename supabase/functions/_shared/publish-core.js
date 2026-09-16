import { createHash } from 'node:crypto';
import { EdgeError } from './errors.js';
import { SiteGenerationError } from '../../../src/utils/siteGenerator.js';

const FILE_LIMIT = 500;
const FILE_SIZE_LIMIT = 25 * 1024 * 1024;
const TOTAL_SIZE_LIMIT = 50 * 1024 * 1024;

export function enforceFileLimits(files) {
  enforceSizes(files.length, files.map((file) => file.bytes.byteLength));
  return files;
}

export async function preparePublicationFiles({ generated, media, download }) {
  const mediaSizes = media.map((file) => {
    if (typeof file.size !== 'number' || !Number.isSafeInteger(file.size) || file.size < 0) {
      throw new EdgeError('media_metadata_invalid', 'Não foi possível validar um ficheiro de media.', 500);
    }
    return file.size;
  });
  enforceSizes(
    generated.length + media.length,
    [...generated.map((file) => file.bytes.byteLength), ...mediaSizes],
  );
  const downloaded = [];
  for (const item of media) downloaded.push(await download(item));
  return enforceFileLimits([...generated, ...downloaded]);
}

function enforceSizes(fileCount, sizes) {
  if (fileCount > FILE_LIMIT) throw new EdgeError('file_limit', 'A publicação excede 500 ficheiros.');
  let total = 0;
  for (const size of sizes) {
    if (size > FILE_SIZE_LIMIT) throw new EdgeError('file_size_limit', 'Um ficheiro excede 25 MiB.');
    total += size;
  }
  if (total > TOTAL_SIZE_LIMIT) throw new EdgeError('total_size_limit', 'A publicação excede 50 MiB.');
}

/** @param {{ projectId: string, actorId?: string | null, trigger?: string, claims?: unknown, deps: any }} input */
export async function publishProject({ projectId, actorId = null, trigger = 'manual', claims = null, deps }) {
  await deps.db.assertAccess(projectId, actorId, claims);
  const lockId = crypto.randomUUID();
  if (!await deps.db.acquireLock(projectId, lockId, 300)) return { status: 'ignored', reason: 'locked' };
  let attempt;
  try {
    const snapshot = await deps.db.snapshot(projectId);
    const files = enforceFileLimits(await deps.generate(snapshot));
    const contentHash = await deps.hash(files);
    const previous = await deps.db.lastSuccessful(projectId, contentHash);
    if (previous) return { status: 'existing', deploymentId: previous.id };

    attempt = await deps.db.createDeployment({ projectId, contentHash, trigger, actorId });
    try {
      snapshot.hosting = await deps.ensureHosting(projectId, snapshot.hosting);
      const result = await deps.cloudflare.deploy(snapshot.hosting.cloudflare_project_name, files);
      await deps.db.succeedDeployment(attempt.id, projectId, result);
      return { status: 'success', deploymentId: attempt.id, url: result.url };
    } catch (error) {
      const safe = error instanceof EdgeError ? error : new EdgeError('cloudflare_error', 'Cloudflare rejeitou a publicação.', 502);
      await deps.db.failDeployment(attempt.id, safe.code, safe.message);
      throw safe;
    }
  } catch (error) {
    if (error instanceof SiteGenerationError) throw new EdgeError('invalid_site', error.message);
    throw error;
  } finally {
    await deps.db.releaseLock(projectId, lockId);
  }
}

/** @param {{ projectId: string, deploymentId: string, actorId: string, claims?: unknown, deps: any }} input */
export async function rollbackProject({ projectId, deploymentId, actorId, claims = null, deps }) {
  await deps.db.assertAccess(projectId, actorId, claims);
  const target = await deps.db.getDeployment(deploymentId);
  if (!target || target.project_id !== projectId || target.status !== 'success' || !target.cloudflare_deployment_id) {
    throw new EdgeError('invalid_deployment', 'O deployment não pertence ao projecto ou não teve sucesso.', 404);
  }
  const lockId = crypto.randomUUID();
  if (!await deps.db.acquireLock(projectId, lockId, 300)) return { status: 'ignored', reason: 'locked' };
  let attempt;
  try {
    attempt = await deps.db.createDeployment({ projectId, contentHash: target.content_hash, trigger: 'rollback', actorId });
    let result;
    try {
      result = await deps.cloudflare.rollback(target.cloudflare_project_name, target.cloudflare_deployment_id);
    } catch {
      await deps.db.failDeployment(attempt.id, 'cloudflare_error', 'Cloudflare rejeitou o rollback.');
      throw new EdgeError('cloudflare_error', 'Cloudflare rejeitou o rollback.', 502);
    }
    await deps.db.succeedDeployment(attempt.id, projectId, result);
    return { status: 'success', deploymentId: attempt.id, url: result.url };
  } catch (error) {
    if (error instanceof EdgeError) throw error;
    throw new EdgeError('cloudflare_error', 'Cloudflare rejeitou o rollback.', 502);
  } finally {
    await deps.db.releaseLock(projectId, lockId);
  }
}

export async function hashFiles(files) {
  const canonical = files.slice().sort((a, b) => a.path.localeCompare(b.path));
  const hash = createHash('sha256');
  for (const file of canonical) {
    hash.update(`${file.path}\0${file.bytes.byteLength}\0`).update(file.bytes);
  }
  return hash.digest('hex');
}

export async function addFileHashes(files) {
  return Promise.all(files.map(async (file) => ({ ...file, hash: hex(await crypto.subtle.digest('SHA-256', file.bytes)) })));
}

const hex = (buffer) => [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
