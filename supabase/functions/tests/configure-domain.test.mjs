import test from 'node:test';
import assert from 'node:assert/strict';
import * as domains from '../_shared/domain.js';

const projectId = '22222222-2222-4222-8222-222222222222';
const claims = { id: 'owner', appMetadata: { role: 'client' } };

function setup({ actor = claims, hosting = null, zone = null, locked = false, duplicate = false } = {}) {
  const writes = [], calls = [], locks = [];
  const client = {
    from(table) {
      return {
        select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: table === 'projects' ? { id: projectId, user_id: 'owner' } : hosting }) }) }),
        upsert: async value => {
          if (duplicate) return { error: { code: '23505' } };
          writes.push(value);
          hosting = { ...hosting, ...value };
          return {};
        },
        update: value => ({ eq: async () => { writes.push(value); hosting = { ...hosting, ...value }; return {}; } }),
      };
    },
    rpc: async name => { locks.push(name); return { data: !locked }; },
  };
  const cloudflare = {
    findZone: async () => { calls.push('findZone'); return zone; },
    ensureProject: async () => { calls.push('ensureProject'); return { subdomain: 'site.pages.dev' }; },
    ensureZone: async () => { calls.push('ensureZone'); return zone || { id: 'new-zone', status: 'pending', name_servers: ['one.ns.test', 'two.ns.test'] }; },
    addDomain: async (name, domain) => { calls.push(domain); return { status: 'active' }; },
  };
  return { writes, calls, locks, cloudflare, run: domain => domains.configureProjectDomain({ projectId, domain: domain || 'example.pt', claims: actor, client, cloudflare }) };
}

test('owner configures their domain and receives DNS instructions', async () => {
  assert.equal(typeof domains.configureProjectDomain, 'function');
  const ctx = setup();
  const result = await ctx.run(' HTTPS://WWW.Example.PT/path ');
  assert.equal(result.domain, 'example.pt');
  assert.equal(result.status, 'pending_dns');
  assert.deepEqual(result.nameservers, ['one.ns.test', 'two.ns.test']);
  assert.equal(result.pagesUrl, 'https://site.pages.dev');
  assert.deepEqual(ctx.calls.slice(-2), ['example.pt', 'www.example.pt']);
  assert.deepEqual(ctx.locks, ['acquire_publication_lock', 'release_publication_lock']);
});

test('another client and spoofed metadata cannot configure a project or mutate hosting', async () => {
  for (const actor of [null, { id: 'other', appMetadata: { role: 'client' }, userMetadata: { role: 'admin' } }]) {
    const ctx = setup({ actor });
    await assert.rejects(ctx.run(), error => ['unauthorized', 'forbidden'].includes(error.code));
    assert.deepEqual(ctx.writes, []);
    assert.deepEqual(ctx.calls, []);
    assert.deepEqual(ctx.locks, []);
  }
});

test('invalid hostnames are rejected before reserving the first domain', async () => {
  for (const value of ['127.0.0.1', '-example.pt', 'example-.pt', `${'a'.repeat(64)}.pt`, `${'a'.repeat(63)}.${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(63)}.pt`]) {
    const ctx = setup();
    await assert.rejects(ctx.run(value), error => error.code === 'invalid_domain');
    assert.deepEqual(ctx.writes, []);
    assert.deepEqual(ctx.calls, []);
    assert.deepEqual(ctx.locks, []);
  }
});

test('verification activates only the zone already linked to the owner project', async () => {
  const zone = { id: 'own-zone', status: 'active', name_servers: ['one.ns.test'] };
  const ctx = setup({ zone, hosting: { domain: 'example.pt', zone_id: zone.id } });
  assert.equal((await ctx.run()).status, 'active');
});

test('clients cannot adopt existing Cloudflare zones using an unverified pending domain', async () => {
  for (const hosting of [null, { domain: 'example.pt', zone_id: null }, { domain: 'example.pt', zone_id: 'different-zone' }]) {
    const ctx = setup({ hosting, zone: { id: 'protected-zone', status: 'active' } });
    await assert.rejects(ctx.run(), error => error.code === 'domain_requires_admin');
    assert.deepEqual(ctx.writes, []);
    assert.deepEqual(ctx.calls, ['findZone']);
    assert.equal(ctx.locks.at(-1), 'release_publication_lock');
  }
});

test('administrators retain the existing zone configuration flow', async () => {
  const ctx = setup({ actor: { id: 'admin', appMetadata: { role: 'admin' } }, zone: { id: 'existing-zone', status: 'active', name_servers: [] } });
  assert.equal((await ctx.run()).status, 'active');
});

test('clients cannot replace a domain and leave old external bindings behind', async () => {
  const ctx = setup({ hosting: { domain: 'original.pt', zone_id: 'own-zone' } });
  await assert.rejects(ctx.run(), error => error.code === 'domain_change_requires_admin');
  assert.deepEqual(ctx.writes, []);
  assert.deepEqual(ctx.calls, []);
  assert.equal(ctx.locks.at(-1), 'release_publication_lock');
});

test('a duplicate domain or a busy project does not create external resources', async () => {
  for (const options of [{ duplicate: true }, { locked: true }]) {
    const ctx = setup(options);
    await assert.rejects(ctx.run(), error => ['domain_in_use', 'project_busy'].includes(error.code));
    assert.deepEqual(ctx.writes, []);
    assert.ok(ctx.calls.every(call => call === 'findZone'));
    if (options.locked) assert.deepEqual(ctx.locks, ['acquire_publication_lock']);
  }
});

test('provider failures preserve the zone association for a retry and release the lock', async () => {
  const ctx = setup();
  ctx.cloudflare.addDomain = async () => { throw new Error('provider failed'); };
  await assert.rejects(ctx.run());
  assert.ok(ctx.writes.some(write => write.zone_id === 'new-zone'));
  assert.equal(ctx.writes.at(-1).status, 'error');
  assert.equal(ctx.locks.at(-1), 'release_publication_lock');
});

test('a temporary verification failure does not deactivate an active domain', async () => {
  const ctx = setup({ hosting: { domain: 'example.pt', zone_id: 'own-zone', status: 'active' }, zone: { id: 'own-zone', status: 'active' } });
  ctx.cloudflare.addDomain = async () => { throw new Error('temporary provider failure'); };
  await assert.rejects(ctx.run());
  assert.ok(ctx.writes.every(write => !write.status || write.status === 'active'));
  assert.equal(ctx.locks.at(-1), 'release_publication_lock');
});
