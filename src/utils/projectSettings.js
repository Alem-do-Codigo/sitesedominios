import { FONT_LIST } from './fontList.js';

const DEFAULTS = {
    homePageId: '',
    primaryFont: 'Roboto',
    secondaryFont: 'Roboto',
    projectColors: Array(8).fill(''),
    favicon: '',
    cookieConsent: {
        enabled: false,
        iconUrl: '',
        bgColor: '#ffffff',
        borderColor: '#0096c7',
        textColor: '#333333',
        linkColor: '#0096c7',
        buttonBgColor: '#0096c7',
        buttonTextColor: '#ffffff',
        policyLinkUrl: '',
    },
    whatsappWidget: { enabled: false, phone: '', message: '', iconUrl: '' },
    privacyPolicyContent: '',
    cookiePolicyContent: '',
    termsOfUseContent: '',
    legalLinkColor: '',
    ga4MeasurementId: '',
    metaPixelId: '',
};

const FONTS = new Set(FONT_LIST.map(({ value }) => value).filter((value) => value && !['Primary', 'Secondary'].includes(value)));
const HEX = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const object = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const hasControl = (value) => [...value].some((character) => character.charCodeAt(0) < 32);
const mergeKnown = (defaults, input) => ({
    ...defaults,
    ...Object.fromEntries(Object.keys(defaults).filter((key) => key in input).map((key) => [key, input[key]])),
});

export function defaultProjectSettings() {
    return {
        ...DEFAULTS,
        projectColors: [...DEFAULTS.projectColors],
        cookieConsent: { ...DEFAULTS.cookieConsent },
        whatsappWidget: { ...DEFAULTS.whatsappWidget },
    };
}

export function normalizeProjectSettings(input = {}) {
    const defaults = defaultProjectSettings();
    if (!object(input)) return defaults;
    return {
        ...mergeKnown(defaults, input),
        projectColors: Array.isArray(input.projectColors) ? [...input.projectColors] : defaults.projectColors,
        cookieConsent: object(input.cookieConsent)
            ? mergeKnown(defaults.cookieConsent, input.cookieConsent)
            : defaults.cookieConsent,
        whatsappWidget: object(input.whatsappWidget)
            ? mergeKnown(defaults.whatsappWidget, input.whatsappWidget)
            : defaults.whatsappWidget,
    };
}

export function resolveHomePage(pages, homePageId = '') {
    return homePageId
        ? pages.find(page => page.id === homePageId)
        : pages.find(page => ['', 'home', 'index'].includes(String(page.slug || '').trim().replace(/^\/+|\/+$/g, '').toLowerCase()));
}

const fail = (message) => { throw new Error(message); };
const string = (value, label, max) => {
    if (typeof value !== 'string') fail(`${label} tem de ser texto.`);
    if (value.length > max) fail(`${label} excede o limite de ${max} caracteres.`);
};
const color = (value, label, empty = false) => {
    string(value, label, 32);
    if (empty && value === '') return;
    if (HEX.test(value)) return;
    const match = value.match(/^rgba\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(0(?:\.\d+)?|1(?:\.0+)?)\s*\)$/i);
    if (!match || match.slice(1, 4).some((part) => Number(part) > 255)) fail(`${label} tem uma cor inválida.`);
};

function validateMediaPath(value, label, projectId, media, favicon = false) {
    string(value, label, 1024);
    if (!value) return;
    if (!projectId || typeof projectId !== 'string') fail(`Não foi possível validar o projeto de ${label}.`);
    if (!value.startsWith(`${projectId}/`) || /(?:^|\/)\.\.?(?:\/|$)|[%\\?#:]|["'<>]|^\//.test(value) || hasControl(value)) {
        fail(`${label} tem de referir um ficheiro durável deste projeto.`);
    }
    if (!Array.isArray(media)) fail('O manifesto de media é inválido.');
    const item = media.find(({ file_path: path, project_id: owner }) => path === value && owner === projectId);
    if (!item) fail(`${label} não pertence ao manifesto de media deste projeto.`);
    const mime = String(item.mime_type || '').toLowerCase();
    if (favicon && !['image/png', 'image/x-icon', 'image/vnd.microsoft.icon'].includes(mime)) {
        fail('O favicon tem de ser um ficheiro PNG ou ICO.');
    }
    if (!favicon && !mime.startsWith('image/')) fail(`${label} tem de ser uma imagem.`);
}

export function validateProjectSettings(input, { projectId, media } = {}) {
    if (!object(input)) fail('As definições do projeto têm de ser um objeto JSON.');
    if ('projectColors' in input && !Array.isArray(input.projectColors)) fail('A paleta tem de ser uma lista.');
    if ('cookieConsent' in input && !object(input.cookieConsent)) fail('As definições de cookies têm de ser um objeto.');
    if ('whatsappWidget' in input && !object(input.whatsappWidget)) fail('As definições de WhatsApp têm de ser um objeto.');
    const settings = normalizeProjectSettings(input);

    string(settings.homePageId, 'A página inicial', 36);
    if (settings.homePageId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(settings.homePageId)) {
        fail('A página inicial tem uma referência inválida.');
    }

    for (const key of ['primaryFont', 'secondaryFont']) {
        string(settings[key], key === 'primaryFont' ? 'A fonte principal' : 'A fonte secundária', 64);
        if (!FONTS.has(settings[key])) fail(`${key === 'primaryFont' ? 'A fonte principal' : 'A fonte secundária'} não pertence ao catálogo.`);
    }
    if (!Array.isArray(settings.projectColors) || settings.projectColors.length !== 8) fail('A paleta tem de ter exatamente 8 cores.');
    settings.projectColors.forEach((value, index) => {
        string(value, `A cor ${index + 1} da paleta`, 9);
        if (value && !HEX.test(value)) fail(`A cor ${index + 1} da paleta tem de ser hexadecimal.`);
    });

    if (!object(settings.cookieConsent)) fail('As definições de cookies têm de ser um objeto.');
    if (typeof settings.cookieConsent.enabled !== 'boolean') fail('A ativação do consentimento de cookies tem de ser verdadeira ou falsa.');
    for (const key of ['bgColor', 'borderColor', 'textColor', 'linkColor', 'buttonBgColor', 'buttonTextColor']) {
        color(settings.cookieConsent[key], `A cor ${key}`);
    }
    string(settings.cookieConsent.policyLinkUrl, 'O endereço da política de cookies', 2048);
    if (settings.cookieConsent.policyLinkUrl) {
        let url;
        try { url = new URL(settings.cookieConsent.policyLinkUrl); } catch { fail('O endereço da política de cookies é inválido.'); }
        if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || /[\s<>"']/.test(settings.cookieConsent.policyLinkUrl)) {
            fail('O endereço da política de cookies tem de usar HTTP ou HTTPS.');
        }
    }

    if (!object(settings.whatsappWidget)) fail('As definições de WhatsApp têm de ser um objeto.');
    if (typeof settings.whatsappWidget.enabled !== 'boolean') fail('A ativação do WhatsApp tem de ser verdadeira ou falsa.');
    string(settings.whatsappWidget.phone, 'O telefone de WhatsApp', 64);
    string(settings.whatsappWidget.message, 'A mensagem de WhatsApp', 2000);
    const phone = settings.whatsappWidget.phone.replace(/\D/g, '');
    if (settings.whatsappWidget.enabled && (!/^[1-9]\d{6,14}$/.test(phone))) {
        fail('O telefone de WhatsApp ativo tem de ser internacional e ter entre 7 e 15 dígitos, sem zero inicial.');
    }

    validateMediaPath(settings.favicon, 'O favicon', projectId, media, true);
    validateMediaPath(settings.cookieConsent.iconUrl, 'O ícone de cookies', projectId, media);
    validateMediaPath(settings.whatsappWidget.iconUrl, 'O ícone de WhatsApp', projectId, media);

    for (const [key, label] of [
        ['privacyPolicyContent', 'A política de privacidade'],
        ['cookiePolicyContent', 'A política de cookies'],
        ['termsOfUseContent', 'Os termos de uso'],
    ]) string(settings[key], label, 100000);
    color(settings.legalLinkColor, 'A cor dos links legais', true);
    string(settings.ga4MeasurementId, 'O ID do Google Analytics', 64);
    if (settings.ga4MeasurementId && !/^G-[A-Z0-9]+$/.test(settings.ga4MeasurementId)) fail('O ID do Google Analytics tem um formato inválido.');
    string(settings.metaPixelId, 'O ID do Meta Pixel', 64);
    if (settings.metaPixelId && !/^\d+$/.test(settings.metaPixelId)) fail('O ID do Meta Pixel tem de conter apenas dígitos.');

    return { ...settings, whatsappWidget: { ...settings.whatsappWidget, phone } };
}
