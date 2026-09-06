import { EdgeError } from './errors.js';
import { assertUuid } from './names.js';

const publicUser = (user) => {
  const role = user.app_metadata?.role;
  return {
    id: user.id,
    email: user.email || '',
    role: role === 'admin' || role === 'client' ? role : 'protected',
    emailConfirmedAt: user.email_confirmed_at || null,
    lastSignInAt: user.last_sign_in_at || null,
    createdAt: user.created_at || null,
  };
};

const pageValue = (value, fallback, max) => {
  if (value === undefined) return fallback;
  if (!Number.isInteger(value) || value < 1 || value > max) {
    throw new EdgeError('invalid_request', 'A paginação é inválida.');
  }
  return value;
};

const profileValues = (profile) => {
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) {
    throw new EdgeError('invalid_request', 'Os dados do perfil são inválidos.');
  }
  for (const field of ['full_name', 'company_name', 'phone']) {
    if (profile[field] != null && typeof profile[field] !== 'string') {
      throw new EdgeError('invalid_request', 'Os dados do perfil são inválidos.');
    }
  }
  const fullName = (profile.full_name || '').trim();
  const companyName = (profile.company_name || '').trim();
  const phone = (profile.phone || '').trim();
  if (!fullName || fullName.length > 200 || companyName.length > 200 || phone.length > 50) {
    throw new EdgeError('invalid_request', 'Os dados do perfil são inválidos.');
  }
  return { full_name: fullName, company_name: companyName || null, phone: phone || null };
};

const targetUser = async (authAdmin, userId) => {
  const { data, error } = await authAdmin.getUserById(userId);
  if (error?.status === 404) {
    throw new EdgeError('user_not_found', 'O utilizador não existe.', 404);
  }
  if (error) throw new EdgeError('user_lookup_failed', 'Não foi possível consultar o utilizador.', 502);
  if (!data?.user) throw new EdgeError('user_not_found', 'O utilizador não existe.', 404);
  return data.user;
};

const assertCurrentAdmin = async (authAdmin, actorId) => {
  const { data, error } = await authAdmin.getUserById(actorId);
  if (error && error.status !== 404) {
    throw new EdgeError('actor_lookup_failed', 'Não foi possível confirmar o acesso administrativo.', 502);
  }
  if (!data?.user || data.user.app_metadata?.role !== 'admin') {
    throw new EdgeError('forbidden', 'Acesso administrativo necessário.', 403);
  }
};

export async function executeAdminUserAction({ authAdmin, database, actorId, input }) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new EdgeError('invalid_request', 'O pedido é inválido.');
  }

  if (input.action === 'list') {
    const page = pageValue(input.page, 1, Number.MAX_SAFE_INTEGER);
    const perPage = pageValue(input.perPage, 50, 100);
    const currentUserId = assertUuid(actorId, 'actorId');
    await assertCurrentAdmin(authAdmin, currentUserId);
    const { data, error } = await authAdmin.listUsers({ page, perPage });
    if (error) throw new EdgeError('users_list_failed', 'Não foi possível listar os utilizadores.', 502);
    const users = data?.users || [];
    return {
      users: users.map(publicUser),
      pagination: {
        page,
        perPage,
        total: Number.isSafeInteger(data?.total) ? data.total : users.length,
        nextPage: Number.isSafeInteger(data?.nextPage) ? data.nextPage : null,
      },
    };
  }

  if (input.action === 'update_profile') {
    const currentUserId = assertUuid(actorId, 'actorId');
    const userId = assertUuid(input.userId, 'userId');
    await assertCurrentAdmin(authAdmin, currentUserId);
    const values = profileValues(input.profile);
    const { data, error } = await database.from('profiles')
      .update(values)
      .eq('id', userId)
      .select('id,email,full_name,company_name,phone,created_at')
      .single();
    if (error || !data) throw new EdgeError('profile_update_failed', 'Não foi possível atualizar o perfil.', 502);
    return { profile: data };
  }

  if (input.action !== 'promote') {
    throw new EdgeError('invalid_action', 'A operação pedida não é suportada.');
  }

  const currentUserId = assertUuid(actorId, 'actorId');
  const userId = assertUuid(input.userId, 'userId');
  if (currentUserId === userId) {
    throw new EdgeError('self_operation', 'Não pode alterar o próprio acesso neste painel.', 409);
  }
  await assertCurrentAdmin(authAdmin, currentUserId);

  const user = await targetUser(authAdmin, userId);
  const role = user.app_metadata?.role;

  if (role === 'admin') throw new EdgeError('already_admin', 'O utilizador já é administrador.', 409);
  if (role !== 'client') throw new EdgeError('protected_role', 'Este utilizador não pode ser promovido.', 409);
  const { data, error } = await authAdmin.updateUserById(userId, {
    app_metadata: { ...user.app_metadata, role: 'admin' },
  });
  if (error || !data?.user) throw new EdgeError('promotion_failed', 'Não foi possível promover o utilizador.', 502);
  return { user: publicUser(data.user) };
}
