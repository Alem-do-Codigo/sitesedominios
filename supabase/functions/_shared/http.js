import { errorResponse } from './errors.js';

export async function jsonBody(req, maxBytes = 64 * 1024) {
  const advertised = Number(req.headers.get('content-length') || 0);
  if (advertised > maxBytes) return { tooLarge: true, byteLength: advertised };
  const reader = req.body?.getReader();
  const chunks = [];
  let byteLength = 0;
  if (reader) {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      byteLength += value.byteLength;
      if (byteLength > maxBytes) {
        await reader.cancel().catch(() => {});
        return { tooLarge: true, byteLength };
      }
      chunks.push(value);
    }
  }
  const bytes = new Uint8Array(byteLength);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  try { return { value: JSON.parse(new TextDecoder().decode(bytes)), byteLength: bytes.byteLength }; }
  catch { return { invalid: true, byteLength: bytes.byteLength }; }
}

export const handle = (fn) => async (req, ctx) => {
  try { return await fn(req, ctx); }
  catch (error) { return errorResponse(error); }
};

export const edgeFetch = (securedHandler) => async (req) => {
  try {
    const response = await securedHandler(req);
    const payload = await response.clone().json().catch(() => null);
    if (response.ok || payload?.error) return response;
    const headers = new Headers();
    for (const [name, value] of response.headers) {
      if (name.startsWith('access-control-') || name === 'vary') headers.set(name, value);
    }
    return Response.json({ error: { code: 'authentication_error', message: 'Autenticação inválida.' } }, { status: response.status, headers });
  } catch (error) {
    return errorResponse(error);
  }
};
