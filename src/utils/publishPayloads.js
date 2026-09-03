export const publishPayload = project => ({ projectId: project?.id });
export const rollbackPayload = (projectId, deploymentId) => ({ projectId, deploymentId });
export const domainPayload = (projectId, domain) => ({ projectId, domain: domain?.trim() });
export const invitePayload = (email, fullName, siteTitle) => ({ email: email?.trim(), fullName: fullName?.trim(), siteTitle: siteTitle?.trim() });
