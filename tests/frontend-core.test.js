import assert from 'node:assert/strict';
import {
    durableMediaPath,
    isTemporaryPreviewUrl,
    loadMediaPreviews,
    previewMediaUrl,
} from '../src/utils/mediaRefs.js';
import {
    adminUserPromotePayload,
    adminUsersListPayload,
    domainPayload,
    invitePayload,
    publishPayload,
    rollbackPayload,
} from '../src/utils/publishPayloads.js';
import * as publishService from '../src/utils/publishService.js';
import { normalizeUser } from '../src/utils/authUser.js';
import { adminProjectRows } from '../src/utils/adminProjectRows.js';
import { adminUserRows, profileUpdatePayload } from '../src/utils/adminUsers.js';
import { createPanelHtmlSanitizer } from '../src/utils/sanitizePanelHtml.js';
import * as urlUtils from '../src/utils/urlUtils.js';

assert.equal(durableMediaPath('project-id', 'image.png'), 'project-id/image.png');
assert.equal(durableMediaPath('project-id', 'project-id/image.png'), 'project-id/image.png');
assert.equal(isTemporaryPreviewUrl('https://example.supabase.co/storage/v1/object/sign/uploads/a?token=x'), true);
assert.equal(isTemporaryPreviewUrl('project-id/image.png'), false);
assert.deepEqual(publishPayload({ id: 'p1' }), { projectId: 'p1' });
assert.deepEqual(rollbackPayload('p1', 'd1'), { projectId: 'p1', deploymentId: 'd1' });
assert.deepEqual(domainPayload('p1', ' example.pt '), { projectId: 'p1', domain: 'example.pt' });
const originalFetch = globalThis.fetch;
try {
    globalThis.fetch = async () => Response.json({ error: { code: 'domain_requires_admin', message: 'Este domínio precisa de validação pelo suporte.' } }, { status: 409 });
    await assert.rejects(publishService.configureDomain('p1', 'example.pt'), /validação pelo suporte/);
    globalThis.fetch = async () => { throw new Error('Sem ligação'); };
    await assert.rejects(publishService.configureDomain('p1', 'example.pt'), /Failed to send a request/);
} finally {
    globalThis.fetch = originalFetch;
}
assert.deepEqual(invitePayload(' a@b.pt ', ' Ana ', ' Site '), { email: 'a@b.pt', fullName: 'Ana', siteTitle: 'Site' });
assert.deepEqual(adminUsersListPayload(2, 25), { action: 'list', page: 2, perPage: 25 });
assert.deepEqual(adminUserPromotePayload(' user-id '), { action: 'promote', userId: 'user-id' });
assert.equal(normalizeUser({ app_metadata: { role: 'admin' } }, { role: 'client' }).role, 'admin');
assert.equal(normalizeUser({ app_metadata: {}, user_metadata: { role: 'admin' } }, { role: 'admin' }).role, 'client');

const adminRows = adminProjectRows({
    profiles: [
        { id: 'u1', full_name: 'Ana Silva', email: 'ana@exemplo.pt' },
        { id: 'u2', full_name: 'Bruno Lima', email: 'bruno@exemplo.pt' },
    ],
    projects: [
        { id: 'p1', title: 'Atelier Ana', user_id: 'u1' },
        { id: 'p2', title: 'Loja Bruno', user_id: 'u2' },
    ],
    hosting: [
        { project_id: 'p1', status: 'active', domain: 'ana.pt', pages_url: 'https://ana.pages.dev' },
        { project_id: 'p2', status: 'pending_dns', domain: 'bruno.pt', pages_url: null },
    ],
    query: ' ANA@EXEMPLO.PT ',
    hostingStatus: 'active',
});
assert.deepEqual(
    adminRows.map(({ project, client, host }) => [project.id, client?.email, host?.status]),
    [['p1', 'ana@exemplo.pt', 'active']],
);
assert.equal(adminProjectRows({
    profiles: [],
    projects: [{ id: 'p3', title: 'Sem domínio', user_id: 'u3' }],
    hosting: [],
    hostingStatus: 'not_configured',
}).length, 1);

assert.deepEqual(profileUpdatePayload({
    full_name: ' Ana Silva ',
    company_name: ' Exemplo, Lda. ',
    phone: ' 912 345 678 ',
    active_modules: ['ignored'],
}), {
    full_name: 'Ana Silva',
    company_name: 'Exemplo, Lda.',
    phone: '912 345 678',
});
assert.throws(() => profileUpdatePayload({ full_name: ' ' }), /nome completo/i);
const accountRows = adminUserRows({
    users: [
        { id: 'u1', email: 'client@example.pt', role: 'client', createdAt: '2026-09-01T10:00:00Z' },
        { id: 'u3', email: 'admin@example.pt', role: 'admin', createdAt: '2026-09-02T10:00:00Z' },
    ],
    profiles: [
        { id: 'u1', email: 'old@example.pt', full_name: 'Cliente Exemplo', company_name: 'Empresa' },
        { id: 'u2', email: 'orphan@example.pt', full_name: 'Perfil Órfão' },
    ],
    query: ' EMPRESA ',
    role: 'client',
});
assert.deepEqual(accountRows.map(row => [row.id, row.email, row.role, row.profile?.full_name, row.hasAuth]), [
    ['u1', 'client@example.pt', 'client', 'Cliente Exemplo', true],
]);
assert.deepEqual(adminUserRows({
    users: [],
    profiles: [{ id: 'u2', email: 'orphan@example.pt', full_name: 'Perfil Órfão' }],
    role: 'protected',
}).map(row => [row.id, row.role, row.hasAuth]), [['u2', 'protected', false]]);

let sanitizerCall;
const sanitizePanelHtml = createPanelHtmlSanitizer({
    sanitize(value, options) {
        sanitizerCall = { value, options };
        return '<p>safe</p>';
    },
});
assert.equal(sanitizePanelHtml('<img onerror="alert(1)"><script>alert(1)</script>'), '<p>safe</p>');
assert.deepEqual(sanitizerCall.options, { USE_PROFILES: { html: true } });

assert.equal(typeof urlUtils.normalizePanelLinkUrl, 'function');
assert.equal(urlUtils.normalizePanelLinkUrl('javascript:alert(1)'), '#');
assert.equal(urlUtils.normalizePanelLinkUrl(' JaVaScRiPt:\nalert(1)'), '#');
assert.equal(urlUtils.normalizePanelLinkUrl('data:text/html,<svg onload=alert(1)>'), '#');
assert.equal(urlUtils.normalizePanelLinkUrl('vbscript:msgbox(1)'), '#');
assert.equal(urlUtils.normalizePanelLinkUrl('javascript:alert(1)', ''), '');
assert.equal(urlUtils.normalizePanelLinkUrl('https://example.pt/path?q=1#top'), 'https://example.pt/path?q=1#top');
assert.equal(urlUtils.normalizePanelLinkUrl('http://example.pt'), 'http://example.pt');
assert.equal(urlUtils.normalizePanelLinkUrl('mailto:hello@example.pt'), 'mailto:hello@example.pt');
assert.equal(urlUtils.normalizePanelLinkUrl('tel:+351910000000'), 'tel:+351910000000');
assert.equal(urlUtils.normalizePanelLinkUrl('/preview/project/page'), '/preview/project/page');
assert.equal(urlUtils.normalizePanelLinkUrl('index.html'), 'index.html');
assert.equal(urlUtils.normalizePanelLinkUrl('#contactos'), '#contactos');

let invoked;
await publishService.publishSite({ id: 'p1' }, {
    invoke: async (name, body) => {
        invoked = { name, body };
        return { ok: true };
    },
});
assert.deepEqual(invoked, { name: 'publish-site', body: { projectId: 'p1' } });

const adminInvocations = [];
const invokeAdmin = async (name, body) => {
    adminInvocations.push({ name, body });
    return { ok: true };
};
await publishService.listAdminUsers({ page: 3, perPage: 20 }, { invoke: invokeAdmin });
await publishService.promoteAdminUser('user-id', { invoke: invokeAdmin });
await publishService.updateAdminUserProfile('user-id', {
    full_name: 'Client Name',
    company_name: 'Company',
    phone: '910000000',
}, { invoke: invokeAdmin });
assert.deepEqual(adminInvocations, [
    { name: 'admin-users', body: { action: 'list', page: 3, perPage: 20 } },
    { name: 'admin-users', body: { action: 'promote', userId: 'user-id' } },
    {
        name: 'admin-users',
        body: {
            action: 'update_profile',
            userId: 'user-id',
            profile: { full_name: 'Client Name', company_name: 'Company', phone: '910000000' },
        },
    },
]);

const calls = [];
const mediaClient = {
    from(table) {
        calls.push(['from', table]);
        return {
            select(columns) {
                calls.push(['select', columns]);
                return {
                    eq(column, value) {
                        calls.push(['eq', column, value]);
                        return Promise.resolve({ data: [{ file_path: 'p1/site/image.png' }], error: null });
                    },
                };
            },
        };
    },
    storage: {
        from(bucket) {
            calls.push(['storage', bucket]);
            return {
                async createSignedUrls(paths) {
                    calls.push(['createSignedUrls', paths]);
                    return { data: [{ path: paths[0], signedUrl: 'https://signed/image.png?token=temporary' }], error: null };
                },
            };
        },
    },
};

await loadMediaPreviews(mediaClient, 'p1');
assert.deepEqual(calls, [
    ['from', 'media'],
    ['select', 'file_path'],
    ['eq', 'project_id', 'p1'],
    ['storage', 'uploads'],
    ['createSignedUrls', ['p1/site/image.png']],
]);
assert.equal(previewMediaUrl('p1/site/image.png'), 'https://signed/image.png?token=temporary');
assert.equal(durableMediaPath('p1', 'p1/site/image.png'), 'p1/site/image.png');
console.log('frontend core: ok');
