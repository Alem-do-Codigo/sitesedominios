export const normalizeUser = (sessionUser, profile = {}) => {
    if (!sessionUser) return null;
    const role = sessionUser.app_metadata?.role === 'admin' ? 'admin' : 'client';
    return { ...sessionUser, ...profile, role, access_level: role };
};
