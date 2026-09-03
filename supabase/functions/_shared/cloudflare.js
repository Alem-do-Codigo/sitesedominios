import { EdgeError } from './errors.js';

const API = 'https://api.cloudflare.com/client/v4';
const UPLOAD_BATCH_LIMIT = 40 * 1024 * 1024;

export class CloudflareClient {
  constructor({ accountId, apiToken, fetch = globalThis.fetch }) {
    if (!accountId || !apiToken) throw new EdgeError('hosting_not_configured', 'Cloudflare não está configurada.', 500);
    this.accountId = accountId;
    this.apiToken = apiToken;
    this.fetch = fetch;
  }

  async request(path, init = {}, accepted = []) {
    let response;
    try {
      response = await this.fetch(`${API}${path}`, {
        ...init,
        headers: { Authorization: `Bearer ${this.apiToken}`, ...init.headers },
      });
    } catch {
      throw new EdgeError('cloudflare_error', 'Cloudflare não respondeu.', 502);
    }
    if (!response.ok && !accepted.includes(response.status)) {
      throw new EdgeError('cloudflare_error', 'Cloudflare rejeitou o pedido.', 502);
    }
    if (response.status === 204) return null;
    const body = await response.json().catch(() => null);
    if (!body?.success && !accepted.includes(response.status)) throw new EdgeError('cloudflare_error', 'Cloudflare rejeitou o pedido.', 502);
    return { status: response.status, result: body?.result ?? null };
  }

  async getProject(name) {
    return (await this.request(`/accounts/${this.accountId}/pages/projects/${encodeURIComponent(name)}`)).result;
  }

  async ensureProject(name) {
    const found = await this.request(`/accounts/${this.accountId}/pages/projects/${encodeURIComponent(name)}`, {}, [404]);
    if (found.status === 200) return found.result;
    const created = await this.request(`/accounts/${this.accountId}/pages/projects`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name, production_branch: 'main' }),
    }, [409]);
    if (created.status < 300) return created.result;
    return this.getProject(name);
  }

  async getUploadToken(projectName) {
    return (await this.request(`/accounts/${this.accountId}/pages/projects/${encodeURIComponent(projectName)}/upload-token`)).result?.jwt;
  }

  async uploadAssets(projectName, assets) {
    const jwt = await this.getUploadToken(projectName);
    const hashes = assets.map((asset) => asset.hash);
    const missing = await this.assetRequest(jwt, '/pages/assets/check-missing', { hashes });
    const wanted = new Set(missing || []);
    let batch = [];
    let batchBytes = 0;
    const uploadBatch = async () => {
      if (!batch.length) return;
      await this.assetRequest(jwt, '/pages/assets/upload', batch.map((asset) => ({
        key: asset.hash,
        value: bytesToBase64(asset.bytes),
        metadata: { contentType: asset.contentType || 'application/octet-stream' },
        base64: true,
      })));
    };
    for (const asset of assets) {
      if (!wanted.has(asset.hash)) continue;
      if (batch.length && batchBytes + asset.bytes.byteLength > UPLOAD_BATCH_LIMIT) {
        await uploadBatch();
        batch = [];
        batchBytes = 0;
      }
      batch.push(asset);
      batchBytes += asset.bytes.byteLength;
    }
    await uploadBatch();
    await this.assetRequest(jwt, '/pages/assets/upsert-hashes', { hashes });
  }

  async assetRequest(jwt, path, body) {
    let response;
    try {
      response = await this.fetch(`${API}${path}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${jwt}`, 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
    } catch {
      throw new EdgeError('cloudflare_error', 'Cloudflare não respondeu.', 502);
    }
    const payload = await response.json().catch(() => null);
    if (!response.ok || !payload?.success) throw new EdgeError('cloudflare_error', 'Cloudflare rejeitou o upload.', 502);
    return payload.result;
  }

  async deploy(projectName, files) {
    const assets = files.map((file) => ({ ...file, hash: file.hash }));
    await this.uploadAssets(projectName, assets);
    const manifest = Object.fromEntries(assets.map((file) => [`/${file.path}`, file.hash]));
    const body = new FormData();
    body.set('manifest', JSON.stringify(manifest));
    const result = (await this.request(`/accounts/${this.accountId}/pages/projects/${encodeURIComponent(projectName)}/deployments`, {
      method: 'POST', body,
    })).result;
    return { id: result.id, url: result.url };
  }

  async addDomain(projectName, domain) {
    const path = `/accounts/${this.accountId}/pages/projects/${encodeURIComponent(projectName)}/domains`;
    const existing = (await this.request(path)).result || [];
    const found = existing.find((item) => item.name === domain);
    if (found) return found;
    const created = await this.request(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: domain }) }, [409]);
    if (created.status === 409) {
      const recovered = ((await this.request(path)).result || []).find((item) => item.name === domain);
      if (!recovered) throw new EdgeError('domain_in_use', 'Este domínio já está associado a outro site.', 409);
      return recovered;
    }
    return created.result;
  }

  async findZone(domain) {
    const zones = (await this.request(`/zones?name=${encodeURIComponent(domain)}&account.id=${encodeURIComponent(this.accountId)}`)).result || [];
    return zones[0] || null;
  }

  async ensureZone(domain) {
    const found = await this.findZone(domain);
    if (found) return found;
    const created = await this.request('/zones', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ account: { id: this.accountId }, name: domain, type: 'full' }),
    }, [409]);
    if (created.status < 300) return created.result;
    const recovered = await this.findZone(domain);
    if (!recovered) throw new EdgeError('cloudflare_error', 'Cloudflare não devolveu a zona criada.', 502);
    return recovered;
  }

  async rollback(projectName, deploymentId) {
    const result = (await this.request(`/accounts/${this.accountId}/pages/projects/${encodeURIComponent(projectName)}/deployments/${encodeURIComponent(deploymentId)}/rollback`, { method: 'POST' })).result;
    return { id: result.id, url: result.url };
  }
}

function bytesToBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}
