import { EdgeError } from './errors.js';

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
