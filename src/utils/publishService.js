import { api } from '../lib/api.js';
import {
    adminUserProfileUpdatePayload,
    adminUserPromotePayload,
    adminUsersListPayload,
    domainPayload,
    invitePayload,
    publishPayload,
    rollbackPayload,
} from './publishPayloads.js';

const invoke = async (name, body) => {
    const { data, error } = await api.functions.invoke(name, { body });
    if (error) {
        const details = await error.context?.json?.().catch(() => null);
        throw new Error(details?.error?.message || error.message || `Falha em ${name}`);
    }
    if (data?.error) throw new Error(data.error.message || data.error.code || `Falha em ${name}`);
    return data;
};

export const publishSite = async (project, { invoke: invokeOverride = invoke } = {}) => {
    const result = await invokeOverride('publish-site', publishPayload(project));
    const normalized = {
        ...result,
        success: result?.status === 'success' || result?.status === 'existing',
        message: result?.reason || result?.error?.message,
    };
    return normalized;
};
export const rollbackSite = (projectId, deploymentId) => invoke('rollback-site', rollbackPayload(projectId, deploymentId));
export const configureDomain = (projectId, domain) => invoke('configure-domain', domainPayload(projectId, domain));
export const inviteAdminUser = (email, fullName, siteTitle) => invoke('admin-invite', invitePayload(email, fullName, siteTitle));
export const listAdminUsers = ({ page = 1, perPage = 50 } = {}, { invoke: invokeOverride = invoke } = {}) => invokeOverride('admin-users', adminUsersListPayload(page, perPage));
export const promoteAdminUser = (userId, { invoke: invokeOverride = invoke } = {}) => invokeOverride('admin-users', adminUserPromotePayload(userId));
export const updateAdminUserProfile = (userId, profile, { invoke: invokeOverride = invoke } = {}) => invokeOverride('admin-users', adminUserProfileUpdatePayload(userId, profile));
