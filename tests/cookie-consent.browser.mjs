async page => {
    const origin = await page.evaluate(() => location.origin);
    const projectId = '22222222-2222-4222-8222-222222222222';
    const storageKey = `blx_cookie_consent:${projectId}`;
    const html = await page.evaluate(async projectId => {
        const { generateHTML } = await import('/src/utils/htmlGenerator.js');
        const { defaultProjectSettings } = await import('/src/utils/projectSettings.js');
        const settings = {
            ...defaultProjectSettings(), projectId, trackingEnabled: true,
            ga4MeasurementId: 'G-ABC1234567', metaPixelId: '123456789012345',
            cookiePolicyContent: '<p>Política de cookies de teste.</p>',
            whatsappWidget: { enabled: true, phone: '351912345678', message: 'Olá', iconUrl: '' },
        };
        return {
            published: generateHTML([], {}, settings),
            changed: generateHTML([], {}, { ...settings, cookiePolicyContent: '<p>Política alterada.</p>' }),
            preview: generateHTML([], {}, { ...settings, trackingEnabled: false }),
        };
    }, projectId);
    const requests = [];
    const pending = [];
    let slow = false;
    const gaScript = `window.providerEvents=window.providerEvents||[];
        const capture=(entry)=>{window.providerEvents.push(['ga',...Array.from(entry)]);};
        window.dataLayer.forEach(capture);window.dataLayer.push=capture;`;
    const metaScript = `window.providerEvents=window.providerEvents||[];
        window.fbq.callMethod=function(){window.providerEvents.push(['meta',...arguments]);};
        window.fbq.queue.forEach(args=>window.fbq.callMethod(...args));window.fbq.queue=[];`;
    await page.route('https://www.googletagmanager.com/**', async route => {
        requests.push('ga');
        if (slow) await new Promise(resolve => pending.push(resolve));
        await route.fulfill({ contentType: 'application/javascript', body: gaScript });
    });
    await page.route('https://connect.facebook.net/**', async route => {
        requests.push('meta');
        if (slow) await new Promise(resolve => pending.push(resolve));
        await route.fulfill({ contentType: 'application/javascript', body: metaScript });
    });
    await page.route(`${origin}/consent-qa*`, route => {
        const variant = route.request().url().match(/[?&]variant=([^&]+)/)?.[1] || 'published';
        return route.fulfill({ contentType: 'text/html', body: html[variant] });
    });
    await page.addInitScript(() => {
        if (location.search.includes('no-storage')) {
            Storage.prototype.getItem = () => { throw new Error('Storage indisponível'); };
            Storage.prototype.setItem = () => { throw new Error('Storage indisponível'); };
        }
    });
    const check = (condition, message) => { if (!condition) throw new Error(message); };
    const counts = () => ({ ga: requests.filter(x => x === 'ga').length, meta: requests.filter(x => x === 'meta').length });
    const events = () => page.evaluate(() => window.providerEvents || []);
    const savePreferences = async (statistics, marketing) => {
        await page.locator('#blx-cookie-statistics').setChecked(statistics);
        await page.locator('#blx-cookie-marketing').setChecked(marketing);
        await page.locator('#blx-cookie-save').click();
    };
    const fresh = async (variant = 'published', extra = '') => {
        await page.evaluate(key => localStorage.removeItem(key), storageKey);
        requests.length = 0;
        await page.goto(`${origin}/consent-qa?variant=${variant}${extra}`);
    };
    await fresh();
    check(requests.length === 0, 'Rastreio antes de consentimento');
    for (const width of [390, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await page.locator('#blx-cookie-banner').waitFor({ state: 'visible' });
        const layout = await page.evaluate(() => {
            const banner = document.querySelector('#blx-cookie-banner').getBoundingClientRect();
            const wa = document.querySelector('a[href^="https://wa.me/"]').getBoundingClientRect();
            return { overflow: document.documentElement.scrollWidth > innerWidth,
                overlap: banner.left < wa.right && banner.right > wa.left && banner.top < wa.bottom && banner.bottom > wa.top };
        });
        check(!layout.overflow && !layout.overlap, `Overflow ou sobreposição de cookies/WhatsApp a ${width}px`);
        await page.screenshot({ path: `output/playwright/cookies-${width}.png`, fullPage: true });
        await page.locator('#blx-cookie-customize').focus();
        await page.keyboard.press('Enter');
        check(await page.locator('#blx-cookie-preferences').evaluate(el => el.contains(document.activeElement)), 'Foco não entrou no diálogo');
        await page.keyboard.press('Escape');
        check(await page.locator('#blx-cookie-customize').evaluate(el => el === document.activeElement), 'Escape não repôs o foco');
    }
    await page.locator('#blx-cookie-reject').click();
    check(requests.length === 0, 'Rejeição carregou SDK');
    await page.reload();
    check(requests.length === 0, 'Rejeição não persistiu');
    await page.locator('#blx-cookie-float').click();
    await savePreferences(true, false);
    await page.waitForFunction(() => (window.providerEvents || []).some(x => x[0] === 'ga' && x[1] === 'config'));
    check(counts().ga === 1 && counts().meta === 0, 'Estatística autorizou marketing ou duplicou GA');
    await page.locator('#blx-cookie-float').click();
    await savePreferences(true, true);
    await page.waitForFunction(() => (window.providerEvents || []).some(x => x[0] === 'meta' && x[1] === 'track' && x[2] === 'PageView'));
    check(counts().ga === 1 && counts().meta === 1, 'Integração carregou mais de uma vez');
    await page.evaluate(() => { document.cookie = '_ga=test; path=/'; document.cookie = '_fbp=test; path=/'; document.cookie = '_garden=keep; path=/'; });
    await page.locator('#blx-cookie-float').click();
    await savePreferences(false, false);
    check(await page.evaluate(() => window['ga-disable-G-ABC1234567'] === true), 'GA não foi desativado');
    const cookies = await page.evaluate(() => document.cookie);
    check(!/(?:^|;\s*)_(?:ga|fbp)=/.test(cookies) && cookies.includes('_garden=keep'), 'Remoção de cookies incorreta');
    await page.locator('#blx-cookie-float').click();
    await savePreferences(true, true);
    const recorded = await events();
    check(recorded.filter(x => x[0] === 'ga' && x[1] === 'config').length === 1, 'Config/PageView GA duplicado');
    check(recorded.filter(x => x[0] === 'meta' && x[1] === 'track' && x[2] === 'PageView').length === 1, 'PageView Meta duplicado');
    check(recorded.filter(x => x[0] === 'ga' && x[1] === 'consent').every(x => x[3].ad_storage === 'denied' && x[3].ad_user_data === 'denied' && x[3].ad_personalization === 'denied'), 'Google publicidade concedida');

    requests.length = 0;
    await page.goto(`${origin}/consent-qa?variant=changed`);
    await page.locator('#blx-cookie-banner').waitFor({ state: 'visible' });
    check(requests.length === 0, 'Política alterada reutilizou consentimento');
    await page.locator('#blx-cookie-accept').click();
    await page.waitForFunction(() => (window.providerEvents || []).filter(x => x[1] === 'config' || x[1] === 'init').length === 2);
    await page.evaluate(key => {
        const saved = JSON.parse(localStorage.getItem(key)); saved.expiresAt = Date.now() - 1; localStorage.setItem(key, JSON.stringify(saved));
    }, storageKey);
    requests.length = 0;
    await page.reload();
    check(requests.length === 0, 'Preferência expirada carregou SDK');
    await page.locator('#blx-cookie-banner').waitFor({ state: 'visible' });

    await fresh('preview');
    await page.locator('#blx-cookie-accept').click();
    check(requests.length === 0, 'Pré-visualização executou rastreio');

    await fresh('published', '&no-storage=1');
    await page.locator('#blx-cookie-accept').click();
    await page.waitForFunction(() => (window.providerEvents || []).filter(x => x[1] === 'config' || x[1] === 'init').length === 2);
    requests.length = 0;
    await page.reload();
    check(requests.length === 0, 'Escolha sem armazenamento persistiu indevidamente');
    await page.locator('#blx-cookie-banner').waitFor({ state: 'visible' });

    await page.goto(`${origin}/consent-qa`);
    slow = true;
    await fresh();
    await page.locator('#blx-cookie-accept').click();
    await page.waitForFunction(() => document.querySelectorAll('script[src*="gtag/js"],script[src*="fbevents.js"]').length === 2);
    await page.locator('#blx-cookie-float').click();
    await savePreferences(false, false);
    check(pending.length === 2, 'SDKs lentos não interceptados');
    pending.splice(0).forEach(resolve => resolve());
    await page.waitForFunction(() => window.fbq?.callMethod && window.dataLayer?.push);
    check(!(await events()).some(x => x[1] === 'config' || x[1] === 'init' || x[1] === 'track'), 'Inicialização pendente sobreviveu à revogação');
    await page.locator('#blx-cookie-float').click();
    await savePreferences(true, true);
    await page.waitForFunction(() => (window.providerEvents || []).filter(x => x[1] === 'config' || x[1] === 'init').length === 2);
    check(counts().ga === 1 && counts().meta === 1, 'Reaceitar durante carregamento duplicou SDKs');
    return 'PASS: bloqueio, rejeição, categorias, revogação, SDKs lentos, validade, política, armazenamento indisponível, preview, foco e 390/768/1440px (SDKs simulados).';
}
