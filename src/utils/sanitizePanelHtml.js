import DOMPurify from 'dompurify';
import { LEGAL_HTML_TAGS } from './legalSanitizer.js';

export const createPanelHtmlSanitizer = purifier => value => purifier.sanitize(
    String(value ?? ''),
    { USE_PROFILES: { html: true } },
);

export const sanitizePanelHtml = createPanelHtmlSanitizer(DOMPurify);

export const sanitizeLegalHtml = value => DOMPurify.sanitize(String(value ?? ''), {
    ALLOWED_TAGS: LEGAL_HTML_TAGS,
    ALLOWED_ATTR: ['href', 'target', 'rel', 'class', 'style'],
});
