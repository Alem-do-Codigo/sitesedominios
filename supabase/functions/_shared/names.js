import { EdgeError } from './errors.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function normalizeDomain(input) {
  try {
    const value = String(input || '').trim().toLowerCase();
    const hostname = new URL(value.includes('://') ? value : `https://${value}`).hostname
      .replace(/^www\./, '').replace(/\.$/, '');
    if (!hostname.includes('.') || hostname.length > 253 || /^[0-9.]+$/.test(hostname)
      || hostname.split('.').some(label => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))) throw new Error();
    return hostname;
  } catch {
    throw new EdgeError('invalid_domain', 'O domínio é inválido.');
  }
}

export function cloudflareProjectName(projectId) {
  if (!UUID.test(String(projectId))) throw new EdgeError('invalid_project', 'O project_id é inválido.');
  return `blokix-${projectId.replaceAll('-', '').toLowerCase()}`;
}

export function assertUuid(value, field = 'id') {
  if (!UUID.test(String(value))) throw new EdgeError('invalid_request', `${field} é inválido.`);
  return value;
}
