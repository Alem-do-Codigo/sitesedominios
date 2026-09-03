export function formCorsHeaders(origin, allowedOrigins) {
  if (!allowedOrigins.includes(origin)) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

export function clientIp(headers) {
  const value = (headers.get('cf-connecting-ip') || '').trim();
  if (!value || value.length > 45) return 'unknown';
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(value)) {
    return value.split('.').every((part) => Number(part) <= 255) ? value : 'unknown';
  }
  return value.includes(':') && /^[0-9a-f:]+$/i.test(value) ? value : 'unknown';
}
