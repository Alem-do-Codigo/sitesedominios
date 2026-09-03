import { EdgeError } from './errors.js';

export function validateSubmission({ form, data, honeypot = '', origin, allowedOrigins, byteLength }) {
  if (byteLength > 64 * 1024) throw new EdgeError('payload_too_large', 'O pedido excede 64 KiB.', 413);
  if (!origin || !allowedOrigins.includes(origin)) throw new EdgeError('invalid_origin', 'A origem não é permitida.', 403);
  if (honeypot) throw new EdgeError('honeypot', 'O pedido foi rejeitado.');
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new EdgeError('invalid_fields', 'Os campos são inválidos.');
  const schema = Array.isArray(form.schema) ? form.schema : [];
  if (schema.some((field) => ['file', 'attachment'].includes(field.type))) throw new EdgeError('attachments_not_supported', 'Anexos não são suportados.');
  const fields = new Map(schema.map((field) => [String(field.id), field]));
  for (const key of Object.keys(data)) if (!fields.has(key)) throw new EdgeError('unexpected_field', `Campo inesperado: ${key}.`);
  for (const [id, field] of fields) {
    const value = data[id];
    if (field.required && (value === undefined || value === '' || (Array.isArray(value) && value.length === 0))) {
      throw new EdgeError('required_field', `O campo ${id} é obrigatório.`);
    }
    if (value === undefined || value === null || value === '') continue;
    validateField(field, value);
  }
  return data;
}

export async function submitForm({ formId, data, honeypot, origin, ip, salt, byteLength, db, form: suppliedForm }) {
  if (!salt) throw new EdgeError('server_configuration', 'O formulário não está configurado.', 500);
  const form = suppliedForm === undefined ? await db.getPublishedForm(formId) : suppliedForm;
  if (!form) throw new EdgeError('form_not_found', 'O formulário não existe ou não está publicado.', 404);
  const allowedOrigins = originsFor(form.hosting);
  const clean = validateSubmission({ form, data, honeypot, origin, allowedOrigins, byteLength });
  const originHash = await sha256(`${salt}:${ip || ''}:${origin}`);
  if (!await db.consumeRateLimit(formId, originHash, 10, 600)) throw new EdgeError('rate_limited', 'Demasiados pedidos. Tente mais tarde.', 429);
  await db.insertSubmission({ project_id: form.project_id, form_id: form.id, data: clean, origin, ip_hash: originHash });
  return { success: true };
}

function validateField(field, value) {
  const invalid = () => { throw new EdgeError('invalid_field', `O campo ${field.id} é inválido.`); };
  const optionValues = (field.options || []).map((option) => String(option?.value ?? option));
  switch (field.type) {
    case 'email':
      if (typeof value !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) invalid();
      break;
    case 'number':
      if (typeof value === 'number' ? !Number.isFinite(value) : typeof value !== 'string' || !/^-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(value.trim()) || !Number.isFinite(Number(value))) invalid();
      break;
    case 'date':
      if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) invalid();
      else {
        const date = new Date(`${value}T00:00:00Z`);
        if (Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== value) invalid();
      }
      break;
    case 'select':
    case 'radio':
      if (typeof value !== 'string' || !optionValues.includes(value)) invalid();
      break;
    case 'checkbox':
      if (!Array.isArray(value) || value.some((item) => typeof item !== 'string' || !optionValues.includes(item))) invalid();
      break;
    case 'text':
    case 'textarea':
    case 'phone':
      if (typeof value !== 'string') invalid();
      break;
    default:
      invalid();
  }
}

export function originsFor(hosting = {}) {
  const values = [];
  if (hosting.domain) values.push(`https://${hosting.domain}`, `https://www.${hosting.domain}`);
  if (hosting.pages_url) {
    try { values.push(new URL(hosting.pages_url).origin); } catch { /* invalid stored URL is not trusted */ }
  }
  return [...new Set(values)];
}

async function sha256(value) {
  const buffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}
