import test from 'node:test';
import assert from 'node:assert/strict';

import {
    defaultProjectSettings,
    normalizeProjectSettings,
    validateProjectSettings,
} from '../src/utils/projectSettings.js';

const PROJECT_ID = '10000000-0000-0000-0000-000000000001';
const media = [
    { project_id: PROJECT_ID, file_path: `${PROJECT_ID}/site/favicon.png`, mime_type: 'image/png' },
    { project_id: PROJECT_ID, file_path: `${PROJECT_ID}/site/cookie.svg`, mime_type: 'image/svg+xml' },
    { project_id: PROJECT_ID, file_path: `${PROJECT_ID}/site/document.pdf`, mime_type: 'application/pdf' },
];

test('devolve defaults independentes e completa definições antigas', () => {
    const first = defaultProjectSettings();
    const input = { projectColors: Array(8).fill(''), cookieConsent: { enabled: true } };
    const second = normalizeProjectSettings(input);

    first.projectColors[0] = '#000000';
    first.cookieConsent.bgColor = '#000000';
    second.projectColors[0] = '#ffffff';

    assert.equal(second.primaryFont, 'Roboto');
    assert.equal(second.cookieConsent.enabled, true);
    assert.equal(second.cookieConsent.bgColor, '#ffffff');
    assert.deepEqual(input.projectColors, Array(8).fill(''));
});

test('normaliza dados persistidos inválidos e ignora chaves desconhecidas', () => {
    assert.deepEqual(normalizeProjectSettings(null), defaultProjectSettings());
    assert.deepEqual(
        normalizeProjectSettings({ projectColors: 'invalid', cookieConsent: null, whatsappWidget: [] }),
        defaultProjectSettings(),
    );
    assert.deepEqual(normalizeProjectSettings({
        futureTopLevel: true,
        cookieConsent: { enabled: true, futureCookieOption: true },
        whatsappWidget: { message: 'Olá', futureWhatsappOption: true },
    }), {
        ...defaultProjectSettings(),
        cookieConsent: { ...defaultProjectSettings().cookieConsent, enabled: true },
        whatsappWidget: { ...defaultProjectSettings().whatsappWidget, message: 'Olá' },
    });
});

test('valida e normaliza definições suportadas', () => {
    const result = validateProjectSettings({
        primaryFont: 'Open Sans',
        projectColors: ['#0096c7', '', '', '', '', '', '', '#AABBCC'],
        favicon: `${PROJECT_ID}/site/favicon.png`,
        cookieConsent: {
            enabled: true,
            iconUrl: `${PROJECT_ID}/site/cookie.svg`,
            bgColor: 'rgba(0, 0, 0, 0.8)',
            policyLinkUrl: 'https://example.pt/cookies',
        },
        whatsappWidget: { enabled: true, phone: '+351 912 345 678', message: 'Olá' },
        ga4MeasurementId: 'G-ABC123',
        metaPixelId: '123456789',
    }, { projectId: PROJECT_ID, media });

    assert.equal(result.whatsappWidget.phone, '351912345678');
    assert.equal(result.cookieConsent.buttonTextColor, '#ffffff');
    assert.equal(result.favicon, `${PROJECT_ID}/site/favicon.png`);
});

test('rejeita tipos e valores que não pertencem ao contrato', () => {
    const invalid = [
        { projectColors: 'invalid' },
        { cookieConsent: null },
        { whatsappWidget: [] },
        { primaryFont: 'Primary' },
        { projectColors: Array(7).fill('') },
        { projectColors: ['red', '', '', '', '', '', '', ''] },
        { cookieConsent: { enabled: 'yes' } },
        { cookieConsent: { bgColor: 'red; background:url(x)' } },
        { cookieConsent: { policyLinkUrl: 'javascript:alert(1)' } },
        { cookieConsent: { policyLinkUrl: 'https://user:password@example.pt/cookies' } },
        { cookieConsent: { policyLinkUrl: 'https://example.pt/"><script>' } },
        { whatsappWidget: { enabled: true, phone: '091234567' } },
        { ga4MeasurementId: 'UA-123' },
        { metaPixelId: '12abc' },
        { privacyPolicyContent: 'x'.repeat(100001) },
    ];

    for (const settings of invalid) {
        assert.throws(() => validateProjectSettings(settings, { projectId: PROJECT_ID, media }), Error);
    }
});

test('rejeita referências de media temporárias, externas, atravessadas ou alheias', () => {
    const invalid = [
        'https://example.pt/icon.png',
        'data:image/png;base64,abc',
        `${PROJECT_ID}/../icon.png`,
        `${PROJECT_ID}/%2e%2e/icon.png`,
        `${PROJECT_ID}/site/icon" onerror=alert(1).png`,
        '20000000-0000-0000-0000-000000000002/icon.png',
        `${PROJECT_ID}/site/missing.png`,
    ];

    for (const favicon of invalid) {
        assert.throws(
            () => validateProjectSettings({ favicon }, { projectId: PROJECT_ID, media }),
            /media|ficheiro|projeto/i,
        );
    }
});

test('exige manifesto para media e restringe o respetivo MIME', () => {
    assert.throws(
        () => validateProjectSettings({ whatsappWidget: { iconUrl: `${PROJECT_ID}/site/icon.webp` } }, { projectId: PROJECT_ID }),
        /manifesto/,
    );
    assert.throws(
        () => validateProjectSettings({ favicon: `${PROJECT_ID}/site/cookie.svg` }, { projectId: PROJECT_ID, media }),
        /PNG|ICO/,
    );
    assert.throws(
        () => validateProjectSettings({ cookieConsent: { iconUrl: `${PROJECT_ID}/site/document.pdf` } }, { projectId: PROJECT_ID, media }),
        /imagem/,
    );
    assert.throws(
        () => validateProjectSettings({ cookieConsent: { iconUrl: `${PROJECT_ID}/site/cookie.svg` } }, {
            projectId: PROJECT_ID,
            media: [{ file_path: `${PROJECT_ID}/site/cookie.svg`, mime_type: 'image/svg+xml' }],
        }),
        /projeto/,
    );
    assert.throws(
        () => validateProjectSettings({ favicon: `${PROJECT_ID}/site/icon" onerror=alert(1).png` }, { projectId: PROJECT_ID }),
        /durável/,
    );
});

test('rejeita settings que não sejam um objeto JSON', () => {
    for (const value of [null, [], 'settings']) {
        assert.throws(() => validateProjectSettings(value), /objeto/i);
    }
});

test('preserva a página inicial nas definições e rejeita referências malformadas', () => {
    const homePageId = '20000000-0000-4000-8000-000000000001';
    assert.equal(validateProjectSettings({ homePageId }).homePageId, homePageId);
    assert.equal(validateProjectSettings({}).homePageId, '');
    for (const value of [null, 123, {}, 'not-a-page-id']) {
        assert.throws(() => validateProjectSettings({ homePageId: value }), /página inicial/i);
    }
});
