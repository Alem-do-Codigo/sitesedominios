import test from 'node:test';
import assert from 'node:assert/strict';

import { normalizeDomain, cloudflareProjectName } from '../_shared/names.js';
import * as publishCore from '../_shared/publish-core.js';
import { validateSubmission, submitForm } from '../_shared/form-core.js';
import { CloudflareClient } from '../_shared/cloudflare.js';
import { assertAdmin, assertProjectAccess, validateInvite } from '../_shared/auth.js';
import { executeAdminUserAction } from '../_shared/admin-users.js';
import { errorResponse } from '../_shared/errors.js';
import { generateSiteFiles } from '../../../src/utils/siteGenerator.js';

const { enforceFileLimits, publishProject, rollbackProject } = publishCore;

test('homepage conflicts return actionable errors without uploading or leaking internal failures', async () => {
  const deps = publicationDeps();
  deps.db.snapshot = async () => ({
    project: { id: PROJECT_ID, site_settings: { homePageId: USER_ID } },
    pages: [
      { id: USER_ID, title: 'Brisa', slug: 'brisa', content: [] },
      { id: OTHER_USER_ID, title: 'Exemplos', slug: 'index', content: [] },
    ],
  });
  deps.generate = generateSiteFiles;
  let uploaded = false;
  deps.cloudflare.deploy = async () => { uploaded = true; };
  const response = await publishProject({ projectId: PROJECT_ID, actorId: USER_ID, deps }).catch(errorResponse);
  assert.equal(response.status, 400);
  assert.match((await response.json()).error.message, /index|página inicial/i);
  assert.equal(uploaded, false);
  assert.equal(deps.db.released, true);

  deps.generate = () => { throw new Error('private-provider-secret'); };
  const internal = await publishProject({ projectId: PROJECT_ID, actorId: USER_ID, deps }).catch(errorResponse);
  assert.equal(internal.status, 500);
  assert.doesNotMatch(await internal.text(), /private-provider-secret/);
});

test('normalizes an apex domain and derives the Pages name from the project UUID', () => {
  assert.equal(normalizeDomain(' HTTPS://WWW.Example.PT/path '), 'example.pt');
  assert.equal(cloudflareProjectName('550e8400-e29b-41d4-a716-446655440000'), 'blokix-550e8400e29b41d4a716446655440000');
  assert.throws(() => normalizeDomain('localhost'), (error) => error.code === 'invalid_domain');
  assert.throws(() => cloudflareProjectName('chosen-by-user'), /project/i);
});

test('authorizes only the project owner or app_metadata admin', () => {
  assert.doesNotThrow(() => assertProjectAccess({ user_id: USER_ID }, USER_ID, { appMetadata: { role: 'client' } }));
  assert.doesNotThrow(() => assertProjectAccess({ user_id: 'other' }, USER_ID, { appMetadata: { role: 'admin' } }));
  assert.throws(() => assertProjectAccess({ user_id: 'other' }, USER_ID, { appMetadata: { role: 'client' }, userMetadata: { role: 'admin' } }), (error) => error.code === 'forbidden');
  assert.throws(() => assertAdmin({ appMetadata: { role: 'client' }, userMetadata: { role: 'admin' } }), (error) => error.code === 'forbidden');
});

test('validates invitation fields without accepting a password', () => {
  assert.deepEqual(validateInvite({ email: ' client@example.pt ', fullName: ' Client Name ', siteTitle: ' My Site ' }), { email: 'client@example.pt', fullName: 'Client Name', siteTitle: 'My Site' });
  assert.throws(() => validateInvite({ email: 'bad', fullName: 'Name', siteTitle: 'Site' }), (error) => error.code === 'invalid_email');
  assert.throws(() => validateInvite({ email: 'a@example.pt', fullName: '', siteTitle: 'Site' }), (error) => error.code === 'invalid_request');
  assert.throws(() => validateInvite({ email: 'a@example.pt', fullName: 'Name', siteTitle: 'Site', password: 'secret' }), (error) => error.code === 'invalid_request');
});

test('lists only allowlisted admin user fields with bounded pagination', async () => {
  let received;
  const result = await executeAdminUserAction({
    actorId: USER_ID,
    input: { action: 'list', page: 2, perPage: 25 },
    authAdmin: {
      getUserById: async (id) => {
        assert.equal(id, USER_ID);
        return { data: { user: { id, app_metadata: { role: 'admin' } } }, error: null };
      },
      listUsers: async (params) => {
        received = params;
        return {
          data: {
            users: [{
              id: OTHER_USER_ID,
              email: 'client@example.pt',
              app_metadata: { role: 'client', internal: 'secret' },
              user_metadata: { full_name: 'Private metadata' },
              email_confirmed_at: '2026-09-01T10:00:00Z',
              last_sign_in_at: null,
              created_at: '2026-08-01T10:00:00Z',
            }, {
              id: '550e8400-e29b-41d4-a716-446655440003',
              email: 'owner@example.pt',
              app_metadata: { role: 'owner' },
            }],
            total: 51,
            nextPage: 3,
          },
          error: null,
        };
      },
    },
  });

  assert.deepEqual(received, { page: 2, perPage: 25 });
  assert.deepEqual(result, {
    users: [{
      id: OTHER_USER_ID,
      email: 'client@example.pt',
      role: 'client',
      emailConfirmedAt: '2026-09-01T10:00:00Z',
      lastSignInAt: null,
      createdAt: '2026-08-01T10:00:00Z',
    }, {
      id: '550e8400-e29b-41d4-a716-446655440003',
      email: 'owner@example.pt',
      role: 'protected',
      emailConfirmedAt: null,
      lastSignInAt: null,
      createdAt: null,
    }],
    pagination: { page: 2, perPage: 25, total: 51, nextPage: 3 },
  });
  await assert.rejects(
    () => executeAdminUserAction({ actorId: USER_ID, input: { action: 'list', perPage: 101 }, authAdmin: {} }),
    (error) => error.code === 'invalid_request',
  );
});

test('rejects admin user operations when the current Auth role was revoked', async () => {
  let listed = 0;
  await assert.rejects(
    () => executeAdminUserAction({
      actorId: USER_ID,
      input: { action: 'list' },
      authAdmin: {
        getUserById: async () => ({
          data: { user: { id: USER_ID, app_metadata: { role: 'client' } } },
          error: null,
        }),
        listUsers: async () => {
          listed += 1;
          return { data: { users: [] }, error: null };
        },
      },
    }),
    (error) => error.code === 'forbidden',
  );
  assert.equal(listed, 0);
});

test('rejects profile updates when the current Auth role was revoked', async () => {
  let writes = 0;
  await assert.rejects(
    () => executeAdminUserAction({
      actorId: USER_ID,
      input: {
        action: 'update_profile',
        userId: OTHER_USER_ID,
        profile: { full_name: 'Client Name', company_name: 'Company', phone: '910000000' },
      },
      authAdmin: {
        getUserById: async () => ({
          data: { user: { id: USER_ID, app_metadata: { role: 'client' } } },
          error: null,
        }),
      },
      database: {
        from: () => {
          writes += 1;
          throw new Error('profile write must not run');
        },
      },
    }),
    (error) => error.code === 'forbidden',
  );
  assert.equal(writes, 0);
});

test('updates only allowlisted profile fields after revalidating the current admin', async () => {
  let received;
  const result = await executeAdminUserAction({
    actorId: USER_ID,
    input: {
      action: 'update_profile',
      userId: OTHER_USER_ID,
      profile: {
        full_name: ' Client Name ',
        company_name: ' ',
        phone: ' 910 000 000 ',
        email: 'changed@example.pt',
        role: 'admin',
      },
    },
    authAdmin: {
      getUserById: async (id) => ({
        data: { user: { id, app_metadata: { role: 'admin' } } },
        error: null,
      }),
    },
    database: {
      from: (table) => ({
        update: (values) => ({
          eq: (column, value) => ({
            select: (columns) => ({
              single: async () => {
                received = { table, values, column, value, columns };
                return {
                  data: {
                    id: OTHER_USER_ID,
                    email: 'client@example.pt',
                    ...values,
                    created_at: '2026-09-01T10:00:00Z',
                  },
                  error: null,
                };
              },
            }),
          }),
        }),
      }),
    },
  });

  assert.deepEqual(received, {
    table: 'profiles',
    values: { full_name: 'Client Name', company_name: null, phone: '910 000 000' },
    column: 'id',
    value: OTHER_USER_ID,
    columns: 'id,email,full_name,company_name,phone,created_at',
  });
  assert.equal(result.profile.email, 'client@example.pt');
});

test('promotes only another client and preserves existing app metadata', async () => {
  let targetRole = 'client';
  let updated = 0;
  const authAdmin = {
    getUserById: async (id) => id === USER_ID
      ? { data: { user: { id, app_metadata: { role: 'admin' } } }, error: null }
      : {
        data: { user: targetRole ? { id, email: 'client@example.pt', app_metadata: { role: targetRole, tenant: 'kept' } } : null },
        error: null,
      },
    updateUserById: async (id, attributes) => {
      updated += 1;
      assert.equal(id, OTHER_USER_ID);
      assert.deepEqual(attributes, { app_metadata: { role: 'admin', tenant: 'kept' } });
      return { data: { user: { id, email: 'client@example.pt', app_metadata: attributes.app_metadata } }, error: null };
    },
  };

  await assert.rejects(
    () => executeAdminUserAction({ actorId: USER_ID, input: { action: 'promote', userId: USER_ID }, authAdmin }),
    (error) => error.code === 'self_operation',
  );
  assert.equal(updated, 0);

  const promoted = await executeAdminUserAction({
    actorId: USER_ID,
    input: { action: 'promote', userId: OTHER_USER_ID },
    authAdmin,
  });
  assert.equal(promoted.user.role, 'admin');
  assert.equal(updated, 1);

  targetRole = 'admin';
  await assert.rejects(
    () => executeAdminUserAction({ actorId: USER_ID, input: { action: 'promote', userId: OTHER_USER_ID }, authAdmin }),
    (error) => error.code === 'already_admin',
  );
  assert.equal(updated, 1);

  targetRole = 'owner';
  await assert.rejects(
    () => executeAdminUserAction({ actorId: USER_ID, input: { action: 'promote', userId: OTHER_USER_ID }, authAdmin }),
    (error) => error.code === 'protected_role',
  );
  targetRole = null;
  await assert.rejects(
    () => executeAdminUserAction({ actorId: USER_ID, input: { action: 'promote', userId: OTHER_USER_ID }, authAdmin }),
    (error) => error.code === 'user_not_found',
  );
  assert.equal(updated, 1);
});

test('rejects destructive client deletion until external cleanup exists', async () => {
  let deleted = 0;
  const authAdmin = {
    getUserById: async (id) => id === USER_ID
      ? { data: { user: { id, app_metadata: { role: 'admin' } } }, error: null }
      : { data: { user: { id, email: 'client@example.pt', app_metadata: { role: 'client' } } }, error: null },
    deleteUser: async (id) => {
      deleted += 1;
      assert.equal(id, OTHER_USER_ID);
      return { data: { user: null }, error: null };
    },
  };

  await assert.rejects(
    () => executeAdminUserAction({ actorId: USER_ID, input: { action: 'delete_client', userId: OTHER_USER_ID, confirmEmail: 'client@example.pt' }, authAdmin }),
    (error) => error.code === 'invalid_action',
  );
  assert.equal(deleted, 0);
});

test('rejects publication limits before any Cloudflare request', () => {
  assert.throws(() => enforceFileLimits(Array.from({ length: 501 }, (_, i) => ({ path: `${i}.html`, bytes: new Uint8Array() }))), /500/);
  assert.doesNotThrow(() => enforceFileLimits([{ path: 'video.mp4', bytes: { byteLength: 25 * 1024 * 1024 } }]));
  assert.throws(() => enforceFileLimits([{ path: 'large.bin', bytes: { byteLength: 25 * 1024 * 1024 + 1 } }]), /25 MiB/);
  assert.doesNotThrow(() => enforceFileLimits([
    { path: 'one.bin', bytes: { byteLength: 25 * 1024 * 1024 } },
    { path: 'two.bin', bytes: { byteLength: 25 * 1024 * 1024 } },
  ]));
  assert.throws(() => enforceFileLimits([
    { path: 'one.bin', bytes: { byteLength: 25 * 1024 * 1024 } },
    { path: 'two.bin', bytes: { byteLength: 25 * 1024 * 1024 } },
    { path: 'extra.bin', bytes: { byteLength: 1 } },
  ]), /50 MiB/);
});

test('rejects oversized publication metadata before downloading any Storage object', async () => {
  let downloads = 0;
  await assert.rejects(
    () => publishCore.preparePublicationFiles({
      generated: [{ path: 'video.mp4', bytes: { byteLength: 25 * 1024 * 1024 } }],
      media: [
        { file_path: `${PROJECT_ID}/second.mp4`, size: 25 * 1024 * 1024 },
        { file_path: `${PROJECT_ID}/extra.bin`, size: 1 },
      ],
      download: async () => { downloads += 1; },
    }),
    (error) => error.code === 'total_size_limit',
  );
  assert.equal(downloads, 0);
});

test('rejects media metadata above 25 MiB before downloading Storage', async () => {
  let downloads = 0;
  await assert.rejects(
    () => publishCore.preparePublicationFiles({
      generated: [],
      media: [{ file_path: `${PROJECT_ID}/large.mp4`, size: 25 * 1024 * 1024 + 1 }],
      download: async () => { downloads += 1; },
    }),
    (error) => error.code === 'file_size_limit',
  );
  assert.equal(downloads, 0);
});

test('rejects downloaded bytes above 25 MiB before hashing or publishing', async () => {
  await assert.rejects(
    () => publishCore.preparePublicationFiles({
      generated: [],
      media: [{ file_path: `${PROJECT_ID}/large.mp4`, size: 1 }],
      download: async (item) => ({ path: item.file_path, bytes: { byteLength: 25 * 1024 * 1024 + 1 } }),
    }),
    (error) => error.code === 'file_size_limit',
  );
});

test('rejects the real downloaded total above 50 MiB before hashing or publishing', async () => {
  await assert.rejects(
    () => publishCore.preparePublicationFiles({
      generated: [{ path: 'generated.bin', bytes: { byteLength: 25 * 1024 * 1024 } }],
      media: [
        { file_path: `${PROJECT_ID}/video.mp4`, size: 1 },
        { file_path: `${PROJECT_ID}/extra.bin`, size: 1 },
      ],
      download: async (item) => ({
        path: item.file_path,
        bytes: { byteLength: item.file_path.endsWith('video.mp4') ? 25 * 1024 * 1024 : 1 },
      }),
    }),
    (error) => error.code === 'total_size_limit',
  );
});

test('downloads publication media sequentially', async () => {
  let active = 0;
  let maxActive = 0;
  const files = await publishCore.preparePublicationFiles({
    generated: [],
    media: [
      { file_path: `${PROJECT_ID}/one.mp4`, size: 1 },
      { file_path: `${PROJECT_ID}/two.mp4`, size: 1 },
    ],
    download: async (item) => {
      active += 1;
      maxActive = Math.max(maxActive, active);
      await new Promise((resolve) => setTimeout(resolve, 0));
      active -= 1;
      return { path: item.file_path, bytes: new Uint8Array(1), contentType: 'video/mp4' };
    },
  });
  assert.equal(maxActive, 1);
  assert.deepEqual(files.map((file) => file.contentType), ['video/mp4', 'video/mp4']);
});

test('keeps the global SHA-256 content hash stable regardless of file order', async () => {
  const encoder = new TextEncoder();
  const files = [
    { path: 'b.txt', bytes: encoder.encode('two') },
    { path: 'a.txt', bytes: encoder.encode('one') },
  ];
  assert.equal(await publishCore.hashFiles(files), 'fc68fd20426e1afb9503b1d4bbfe33460f23529060b8104fb3945ae0cd8de3ad');
  assert.equal(await publishCore.hashFiles(files.reverse()), 'fc68fd20426e1afb9503b1d4bbfe33460f23529060b8104fb3945ae0cd8de3ad');
});

test('rejects missing or invalid media size metadata before downloading Storage', async () => {
  for (const size of [null, 'not-a-number', -1, Number.MAX_SAFE_INTEGER + 1]) {
    let downloads = 0;
    await assert.rejects(
      () => publishCore.preparePublicationFiles({
        generated: [],
        media: [{ file_path: `${PROJECT_ID}/asset.bin`, size }],
        download: async () => { downloads += 1; },
      }),
      (error) => error.code === 'media_metadata_invalid' && error.status === 500,
    );
    assert.equal(downloads, 0);
  }
});

test('same successful hash is idempotent and active lock is ignored', async () => {
  let cloudflareCalls = 0;
  const deps = publicationDeps({
    lastSuccess: { id: 'dep-existing', content_hash: 'same' },
    hash: 'same',
    cloudflare: { deploy: async () => { cloudflareCalls += 1; } },
  });
  assert.deepEqual(await publishProject({ projectId: PROJECT_ID, actorId: USER_ID, deps }), { status: 'existing', deploymentId: 'dep-existing' });
  assert.equal(cloudflareCalls, 0);

  deps.db.lastSuccess = null;
  deps.db.acquire = false;
  assert.deepEqual(await publishProject({ projectId: PROJECT_ID, actorId: USER_ID, deps }), { status: 'ignored', reason: 'locked' });
  assert.equal(cloudflareCalls, 0);
});

test('first publish ensures Pages hosting after local limits and before deployment', async () => {
  const order = [];
  const deps = publicationDeps();
  deps.generate = async () => { order.push('generate'); return [{ path: 'index.html', bytes: new TextEncoder().encode('site') }]; };
  deps.ensureHosting = async (_projectId, hosting) => { order.push('ensure'); return { ...hosting, pages_url: 'https://blokix-project.pages.dev' }; };
  deps.cloudflare.deploy = async () => { order.push('deploy'); return { id: 'cf', url: 'https://cf.pages.dev' }; };
  await publishProject({ projectId: PROJECT_ID, actorId: USER_ID, deps });
  assert.deepEqual(order, ['generate', 'ensure', 'deploy']);
});

test('first publish records a failed attempt when ensuring Pages fails', async () => {
  const deps = publicationDeps();
  deps.ensureHosting = async () => { throw new Error('provider secret'); };
  await assert.rejects(() => publishProject({ projectId: PROJECT_ID, actorId: USER_ID, deps }), (error) => error.code === 'cloudflare_error' && !error.message.includes('secret'));
  assert.equal(deps.db.failed, true);
  assert.equal(deps.db.released, true);
});

test('Cloudflare failure records a failed attempt, releases lock and preserves published state', async () => {
  const deps = publicationDeps({ cloudflare: { deploy: async () => { throw new Error('token=vendor-secret'); } } });
  await assert.rejects(() => publishProject({ projectId: PROJECT_ID, actorId: USER_ID, deps }), (error) => error.code === 'cloudflare_error' && !error.message.includes('vendor-secret'));
  assert.equal(deps.db.failed, true);
  assert.equal(deps.db.published, false);
  assert.equal(deps.db.released, true);
});

test('rollback accepts only a successful deployment from the same project', async () => {
  const deps = publicationDeps();
  deps.db.getDeployment = async () => ({ id: 'other', project_id: 'other-project', status: 'success' });
  await assert.rejects(() => rollbackProject({ projectId: PROJECT_ID, deploymentId: 'other', actorId: USER_ID, deps }), /deployment/i);
  deps.db.getDeployment = async () => ({ id: 'ok', project_id: PROJECT_ID, status: 'success', cloudflare_deployment_id: 'cf-ok' });
  assert.equal((await rollbackProject({ projectId: PROJECT_ID, deploymentId: 'ok', actorId: USER_ID, deps })).status, 'success');
});

test('failed rollback records its attempt before Cloudflare and marks it failed', async () => {
  const order = [];
  const deps = publicationDeps({ cloudflare: { rollback: async () => { order.push('cloudflare'); throw new Error('provider secret'); } } });
  deps.db.getDeployment = async () => ({ id: 'ok', project_id: PROJECT_ID, status: 'success', cloudflare_deployment_id: 'cf-ok', cloudflare_project_name: 'blokix-project', content_hash: 'hash' });
  deps.db.createDeployment = async () => { order.push('attempt'); return { id: 'rollback-attempt' }; };
  deps.db.failDeployment = async () => { order.push('failed'); };
  await assert.rejects(() => rollbackProject({ projectId: PROJECT_ID, deploymentId: 'ok', actorId: USER_ID, deps }), (error) => error.code === 'cloudflare_error' && !error.message.includes('secret'));
  assert.deepEqual(order, ['attempt', 'cloudflare', 'failed']);
  assert.equal(deps.db.released, true);
});

test('validates exact form fields, origin, honeypot, files and payload limit', () => {
  const form = { schema: [{ id: 'email', type: 'email', required: true }] };
  assert.deepEqual(validateSubmission({ form, data: { email: 'a@example.pt' }, honeypot: '', origin: 'https://www.example.pt', allowedOrigins: ['https://example.pt', 'https://www.example.pt'], byteLength: 100 }), { email: 'a@example.pt' });
  assert.throws(() => validateSubmission({ form, data: { email: 'a@example.pt', extra: 'x' }, origin: 'https://example.pt', allowedOrigins: ['https://example.pt'], byteLength: 100 }), (error) => error.code === 'unexpected_field');
  assert.throws(() => validateSubmission({ form, data: { email: 'a@example.pt' }, honeypot: 'bot', origin: 'https://example.pt', allowedOrigins: ['https://example.pt'], byteLength: 100 }), (error) => error.code === 'honeypot');
  assert.throws(() => validateSubmission({ form: { schema: [{ id: 'cv', type: 'file' }] }, data: {}, origin: 'https://example.pt', allowedOrigins: ['https://example.pt'], byteLength: 100 }), (error) => error.code === 'attachments_not_supported');
  assert.throws(() => validateSubmission({ form, data: { email: 'a@example.pt' }, origin: 'https://evil.pt', allowedOrigins: ['https://example.pt'], byteLength: 100 }), (error) => error.code === 'invalid_origin');
  assert.throws(() => validateSubmission({ form, data: { email: 'a@example.pt' }, origin: 'https://example.pt', allowedOrigins: ['https://example.pt'], byteLength: 65537 }), (error) => error.code === 'payload_too_large');
});

test('rate limit denial prevents inserting a submission', async () => {
  let inserted = false;
  const db = {
    getPublishedForm: async () => ({ id: 'form', project_id: PROJECT_ID, schema: [{ id: 'name', type: 'text', required: true }], hosting: { domain: 'example.pt', pages_url: 'https://blokix.pages.dev' } }),
    consumeRateLimit: async () => false,
    insertSubmission: async () => { inserted = true; },
  };
  await assert.rejects(() => submitForm({ formId: 'form', data: { name: 'Ada' }, origin: 'https://example.pt', ip: '127.0.0.1', salt: 'salt', byteLength: 100, db }), (error) => error.code === 'rate_limited');
  assert.equal(inserted, false);
});

test('Cloudflare client recovers a project created concurrently and never leaks provider bodies', async () => {
  const calls = [];
  const responses = [cfResponse(404, null), cfResponse(409, null), cfResponse(200, { name: 'blokix-project' })];
  const client = new CloudflareClient({ accountId: 'account', apiToken: 'secret', fetch: async (url, init) => { calls.push([url, init]); return responses.shift(); } });
  assert.equal((await client.ensureProject('blokix-project')).name, 'blokix-project');
  assert.equal(calls.length, 3);

  const failing = new CloudflareClient({ accountId: 'account', apiToken: 'secret', fetch: async () => new Response('{"token":"provider-secret"}', { status: 500 }) });
  await assert.rejects(() => failing.getProject('x'), (error) => error.code === 'cloudflare_error' && !error.message.includes('provider-secret'));
});

test('Cloudflare rejects a domain owned by another Pages project', async () => {
  const responses = [cfResponse(200, []), cfResponse(409, null), cfResponse(200, [])];
  const client = new CloudflareClient({ accountId: 'account', apiToken: 'secret', fetch: async () => responses.shift() });
  await assert.rejects(() => client.addDomain('blokix-project', 'example.pt'), (error) => error.code === 'domain_in_use' && error.status === 409);
});

test('Cloudflare deployment uses upload JWT for assets and account token for multipart manifest', async () => {
  const calls = [];
  const responses = [
    cfResponse(200, { jwt: 'upload-jwt' }),
    cfResponse(200, ['asset-hash']),
    cfResponse(200, null),
    cfResponse(200, null),
    cfResponse(200, { id: 'deployment', url: 'https://deployment.pages.dev' }),
  ];
  const client = new CloudflareClient({ accountId: 'account', apiToken: 'account-token', fetch: async (url, init) => { calls.push([url, init]); return responses.shift(); } });
  assert.deepEqual(await client.deploy('blokix-project', [{ path: 'index.html', hash: 'asset-hash', bytes: new TextEncoder().encode('site'), contentType: 'text/html' }]), { id: 'deployment', url: 'https://deployment.pages.dev' });
  assert.equal(calls[1][1].headers.Authorization, 'Bearer upload-jwt');
  assert.equal(calls[2][1].headers.Authorization, 'Bearer upload-jwt');
  assert.match(calls[2][0], /\/pages\/assets\/upload$/);
  assert.equal((await new Response(calls[2][1].body).json())[0].metadata.contentType, 'text/html');
  assert.equal(calls[3][1].headers.Authorization, 'Bearer upload-jwt');
  assert.match(calls[3][0], /\/pages\/assets\/upsert-hashes$/);
  assert.deepEqual(JSON.parse(calls[3][1].body), { hashes: ['asset-hash'] });
  assert.equal(calls[4][1].headers.Authorization, 'Bearer account-token');
  assert.equal(calls[4][1].body.get('manifest'), '{"/index.html":"asset-hash"}');
});

test('Cloudflare splits raw upload batches at 25 MiB and upserts every hash', async () => {
  const calls = [];
  const client = new CloudflareClient({ accountId: 'account', apiToken: 'secret' });
  client.getUploadToken = async () => 'upload-jwt';
  client.assetRequest = async (_jwt, path, body) => {
    calls.push([path, path.endsWith('/upload') ? await new Response(body).json() : body]);
    return path.endsWith('check-missing') ? ['a', 'b', 'c'] : null;
  };
  await client.uploadAssets('blokix-project', [
    { hash: 'a', bytes: { byteLength: 15 * 1024 * 1024, length: 0 } },
    { hash: 'b', bytes: { byteLength: 15 * 1024 * 1024, length: 0 } },
    { hash: 'c', bytes: { byteLength: 15 * 1024 * 1024, length: 0 } },
    { hash: 'cached', bytes: { byteLength: 1, length: 0 } },
  ]);

  const uploads = calls.filter(([path]) => path.endsWith('/upload'));
  assert.deepEqual(uploads.map(([, body]) => body.map((asset) => asset.key)), [['a'], ['b'], ['c']]);
  assert.deepEqual(calls.at(-1), ['/pages/assets/upsert-hashes', { hashes: ['a', 'b', 'c', 'cached'] }]);
});

test('Cloudflare preserves base64 bytes across upload encoding chunks', async () => {
  const bytes = new Uint8Array(24577);
  for (let i = 0; i < bytes.length; i += 1) bytes[i] = (i * 31 + 7) & 255;
  let upload;
  const client = new CloudflareClient({ accountId: 'account', apiToken: 'secret' });
  client.getUploadToken = async () => 'upload-jwt';
  client.assetRequest = async (_jwt, path, body) => {
    if (path.endsWith('check-missing')) return ['asset'];
    if (path.endsWith('/upload')) upload = (await new Response(body).json())[0];
    return null;
  };
  await client.uploadAssets('blokix-project', [{ hash: 'asset', bytes }]);
  assert.equal(upload.value, Buffer.from(bytes).toString('base64'));
});

test('Cloudflare streams asset upload request bodies', async () => {
  let streamed = false;
  const client = new CloudflareClient({
    accountId: 'account',
    apiToken: 'secret',
    fetch: async (url, init = {}) => {
      if (url.endsWith('/upload-token')) return cfResponse(200, { jwt: 'upload-jwt' });
      if (url.endsWith('/check-missing')) return cfResponse(200, ['asset']);
      if (url.endsWith('/upload')) {
        streamed = typeof init.body?.getReader === 'function';
        assert.equal((await new Response(init.body).json())[0].value, 'dmlkZW8=');
      }
      return cfResponse(200, null);
    },
  });
  await client.uploadAssets('blokix-project', [{ hash: 'asset', bytes: new TextEncoder().encode('video') }]);
  assert.equal(streamed, true);
});

test('Cloudflare rejects a 2xx success false envelope while uploading an asset', async () => {
  const responses = [
    cfResponse(200, { jwt: 'upload-jwt' }),
    cfResponse(200, ['asset-hash']),
    new Response('{"success":false,"errors":[{"message":"token=provider-secret"}]}', { status: 200 }),
    cfResponse(200, { id: 'unexpected', url: 'https://unexpected.pages.dev' }),
  ];
  const client = new CloudflareClient({ accountId: 'account', apiToken: 'secret', fetch: async () => responses.shift() });
  await assert.rejects(
    () => client.deploy('blokix-project', [{ path: 'index.html', hash: 'asset-hash', bytes: new TextEncoder().encode('site') }]),
    (error) => error.code === 'cloudflare_error' && !error.message.includes('provider-secret'),
  );
});

test('Cloudflare treats a 2xx success false envelope as a safe provider failure', async () => {
  const client = new CloudflareClient({ accountId: 'account', apiToken: 'secret', fetch: async () => new Response('{"success":false,"errors":[{"message":"token=provider-secret"}]}', { status: 200 }) });
  await assert.rejects(() => client.getProject('x'), (error) => error.code === 'cloudflare_error' && !error.message.includes('provider-secret'));
});

const PROJECT_ID = '550e8400-e29b-41d4-a716-446655440000';
const USER_ID = '550e8400-e29b-41d4-a716-446655440001';
const OTHER_USER_ID = '550e8400-e29b-41d4-a716-446655440002';

function publicationDeps(overrides = {}) {
  const db = {
    acquire: true,
    released: false,
    failed: false,
    published: false,
    lastSuccess: overrides.lastSuccess ?? null,
    assertAccess: async () => ({ id: PROJECT_ID, user_id: USER_ID }),
    acquireLock: async function () { return this.acquire; },
    releaseLock: async function () { this.released = true; },
    snapshot: async () => ({ project: { id: PROJECT_ID }, pages: [] }),
    lastSuccessful: async function () { return this.lastSuccess; },
    createDeployment: async () => ({ id: 'attempt' }),
    failDeployment: async function () { this.failed = true; },
    succeedDeployment: async function () { this.published = true; },
    getDeployment: async () => null,
  };
  return {
    db,
    hash: async () => overrides.hash ?? 'new-hash',
    generate: async () => [{ path: 'index.html', bytes: new TextEncoder().encode('<h1>site</h1>') }],
    ensureHosting: async (_projectId, hosting) => hosting,
    cloudflare: overrides.cloudflare ?? { deploy: async () => ({ id: 'cf', url: 'https://cf.pages.dev' }), rollback: async () => ({ id: 'cf-rollback', url: 'https://cf.pages.dev' }) },
  };
}

function cfResponse(status, result) {
  return new Response(JSON.stringify({ success: status < 400, result }), { status, headers: { 'content-type': 'application/json' } });
}
