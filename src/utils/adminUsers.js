const text = value => String(value || '').trim();

export const profileUpdatePayload = (profile = {}) => {
    const fullName = text(profile.full_name);
    const companyName = text(profile.company_name);
    const phone = text(profile.phone);
    if (!fullName || fullName.length > 200) throw new Error('O nome completo é obrigatório e deve ter até 200 caracteres.');
    if (companyName.length > 200 || phone.length > 50) throw new Error('Os dados de contacto são demasiado longos.');
    return {
        full_name: fullName,
        company_name: companyName || null,
        phone: phone || null,
    };
};

export const adminUserRows = ({ users = [], profiles = [], query = '', role = 'all' } = {}) => {
    const profilesById = new Map(profiles.map(profile => [profile.id, profile]));
    const authIds = new Set(users.map(user => user.id));
    const rows = users.map(user => ({
        ...user,
        email: user.email || profilesById.get(user.id)?.email || '',
        profile: profilesById.get(user.id),
        hasAuth: true,
    }));
    for (const profile of profiles) {
        if (!authIds.has(profile.id)) rows.push({
            id: profile.id,
            email: profile.email || '',
            role: 'protected',
            profile,
            hasAuth: false,
        });
    }
    const search = text(query).toLowerCase();
    return rows.filter(row => {
        const matchesRole = role === 'all' || row.role === role;
        const matchesSearch = !search || [
            row.email,
            row.profile?.full_name,
            row.profile?.company_name,
            row.profile?.phone,
        ].some(value => text(value).toLowerCase().includes(search));
        return matchesRole && matchesSearch;
    });
};
