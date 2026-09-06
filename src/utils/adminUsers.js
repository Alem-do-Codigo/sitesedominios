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

export const adminProfileRows = (profiles = [], query = '') => {
    const search = text(query).toLowerCase();
    if (!search) return profiles;
    return profiles.filter(profile => [
        profile.full_name,
        profile.email,
        profile.company_name,
        profile.phone,
    ].some(value => text(value).toLowerCase().includes(search)));
};
