export const normalizeUser = (sessionUser, profile = {}) => {
    if (!sessionUser) return null;
    const role = sessionUser.app_metadata?.role === 'admin' ? 'admin' : 'client';
    return { ...sessionUser, ...profile, role, access_level: role };
};

export const signupPayload = ({ fullName, email, password, confirmPassword }, emailRedirectTo) => {
    const name = fullName.trim();
    const address = email.trim();
    if (!name || name.length > 200) throw new Error('register.errorName');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) throw new Error('register.errorEmail');
    if (password.length < 8) throw new Error('register.errorPassword');
    if (password !== confirmPassword) throw new Error('register.errorPasswordMismatch');
    return { email: address, password, options: { data: { full_name: name }, emailRedirectTo } };
};
