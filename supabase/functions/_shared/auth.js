import { EdgeError } from './errors.js';

export function assertAdmin(claims) {
  if (claims?.appMetadata?.role !== 'admin') throw new EdgeError('forbidden', 'Apenas administradores podem executar esta operação.', 403);
}

export function assertProjectAccess(project, userId, claims) {
  if (!project || (project.user_id !== userId && claims?.appMetadata?.role !== 'admin')) {
    throw new EdgeError('forbidden', 'Não tem acesso a este projecto.', 403);
  }
}

export function validateInvite(input = {}) {
  if ('password' in input) throw new EdgeError('invalid_request', 'Não envie password no convite.');
  const email = String(input.email || '').trim().toLowerCase();
  const fullName = String(input.fullName || '').trim();
  const siteTitle = String(input.siteTitle || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new EdgeError('invalid_email', 'O email é inválido.');
  if (!fullName || !siteTitle || fullName.length > 200 || siteTitle.length > 200) throw new EdgeError('invalid_request', 'Nome e título do site são obrigatórios.');
  return { email, fullName, siteTitle };
}
