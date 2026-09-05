export const adminProjectRows = ({
    profiles = [],
    projects = [],
    hosting = [],
    query = '',
    hostingStatus = 'all',
} = {}) => {
    const clientsById = new Map(profiles.map(profile => [profile.id, profile]));
    const hostingByProject = new Map(hosting.map(host => [host.project_id, host]));
    const search = query.trim().toLowerCase();

    return projects
        .map(project => ({
            project,
            client: clientsById.get(project.user_id),
            host: hostingByProject.get(project.id),
        }))
        .filter(({ project, client, host }) => {
            const status = host?.status || 'not_configured';
            const matchesStatus = hostingStatus === 'all' || hostingStatus === status;
            const matchesSearch = !search || [
                project.title,
                client?.full_name,
                client?.email,
                host?.domain,
                host?.pages_url,
            ].some(value => String(value || '').toLowerCase().includes(search));
            return matchesStatus && matchesSearch;
        });
};
