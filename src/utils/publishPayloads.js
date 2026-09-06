export const publishPayload = project => ({ projectId: project?.id });
export const rollbackPayload = (projectId, deploymentId) => ({ projectId, deploymentId });
export const domainPayload = (projectId, domain) => ({ projectId, domain: domain?.trim() });
export const invitePayload = (email, fullName, siteTitle) => ({ email: email?.trim(), fullName: fullName?.trim(), siteTitle: siteTitle?.trim() });
export const adminUsersListPayload = (page = 1, perPage = 50) => ({ action: 'list', page, perPage });
export const adminUserPromotePayload = userId => ({ action: 'promote', userId: userId?.trim() });
export const adminClientDeletePayload = (userId, confirmEmail) => ({
    action: 'delete_client',
    userId: userId?.trim(),
    confirmEmail: confirmEmail?.trim().toLowerCase(),
});
