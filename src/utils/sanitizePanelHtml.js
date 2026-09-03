import DOMPurify from 'dompurify';

export const createPanelHtmlSanitizer = purifier => value => purifier.sanitize(
    String(value ?? ''),
    { USE_PROFILES: { html: true } },
);

export const sanitizePanelHtml = createPanelHtmlSanitizer(DOMPurify);
