const LEGAL_FIELDS = ['privacyPolicyContent', 'cookiePolicyContent', 'termsOfUseContent'];
export const LEGAL_HTML_TAGS = ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'blockquote', 'pre', 'code', 'span', 'a'];

const SANITIZE_OPTIONS = {
  allowedTags: LEGAL_HTML_TAGS,
  allowedAttributes: {
    a: ['href', 'target', 'rel'],
    p: ['class', 'style'],
    span: ['class', 'style'],
  },
  allowedClasses: { p: ['ql-align-center', 'ql-align-right', 'ql-align-justify'], span: ['ql-align-center', 'ql-align-right', 'ql-align-justify'] },
  allowedStyles: {
    '*': {
      color: [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d\s,.]+\)$/i],
      'background-color': [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d\s,.]+\)$/i],
      'font-family': [/^[\w\s,'"-]+$/],
      'font-size': [/^\d+(?:\.\d+)?(?:px|rem|em|%)$/],
      'text-align': [/^(?:left|right|center|justify)$/],
    },
  },
  allowedSchemes: ['http', 'https', 'mailto'],
  allowProtocolRelative: false,
  transformTags: {
    a: (_tag, attributes) => ({ tagName: 'a', attribs: attributes.target === '_blank' ? { ...attributes, rel: 'noopener noreferrer' } : attributes }),
  },
};

export function sanitizeLegalSettings(settings, sanitize) {
  const clean = { ...settings };
  for (const field of LEGAL_FIELDS) clean[field] = sanitize(String(settings?.[field] || ''), SANITIZE_OPTIONS);
  return clean;
}
