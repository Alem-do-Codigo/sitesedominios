async page => {
    const origin = await page.evaluate(() => location.origin);
    const firstId = '22222222-2222-4222-8222-222222222222';
    const secondId = '33333333-3333-4333-8333-333333333333';
    const user = { id: '11111111-1111-4111-8111-111111111111', email: 'settings@example.test', app_metadata: { role: 'client' }, user_metadata: { full_name: 'Cliente Teste' }, aud: 'authenticated' };
    const projects = Object.fromEntries([firstId, secondId].map((id, index) => [id, {
        id, title: `Site ${index + 1}`, description: '', created_at: '2026-09-08T00:00:00Z', updated_at: '2026-09-08T00:00:00.000Z', site_settings: {},
    }]));
    const imagePath = `${firstId}/site/favicon.png`;
    const media = [{ id: 'media-1', project_id: firstId, name: 'favicon.png', file_path: imagePath, mime_type: 'image/png', size: 50 }];
    let updates = 0;
    let publications = 0;
    const trackingRequests = [];
    const check = (condition, message) => { if (!condition) throw new Error(message); };
    await page.route('**/auth/v1/user', route => route.fulfill({ json: user }));
    await page.route('**/functions/v1/publish-site', route => { publications++; return route.fulfill({ json: {} }); });
    await page.route(/https:\/\/(?:www\.googletagmanager\.com|connect\.facebook\.net)\//, route => { trackingRequests.push(route.request().url()); return route.abort(); });
    await page.route('**/rest/v1/**', route => {
        const request = route.request();
        const [path, query = ''] = request.url().split('?');
        const params = Object.fromEntries(query.split('&').filter(Boolean).map(pair => pair.split('=').map(decodeURIComponent)));
        const table = path.split('/').at(-1);
        const single = request.headers().accept?.includes('vnd.pgrst.object');
        const id = (params.id || '').replace(/^eq\./, '') || firstId;
        if (table === 'projects' && request.method() === 'PATCH') {
            updates++;
            const version = params.updated_at;
            check(version?.startsWith('eq.'), 'Atualização sem versão de concorrência');
            if (version !== `eq.${projects[id].updated_at}`) return route.fulfill({ json: [] });
            projects[id] = { ...projects[id], ...request.postDataJSON(), updated_at: new Date(Date.parse(projects[id].updated_at) + 1000).toISOString() };
            return route.fulfill({ json: single ? projects[id] : [projects[id]] });
        }
        const value = table === 'profiles' ? { id: user.id, full_name: 'Cliente Teste', language_preference: 'pt-PT' }
            : table === 'projects' ? projects[id] : null;
        if (table === 'media') return route.fulfill({ json: params.project_id === `eq.${firstId}` ? media : [] });
        if (table === 'pages') {
            const content = { sections: [{ id: 'preview-section', type: 'section', blocks: [{ id: 'preview-text', type: 'text', content: '<p>Texto de teste</p>', styles: { fontFamily: 'Primary' } }] }] };
            const fixture = { id: 'page-1', project_id: firstId, title: 'Página de teste', slug: 'index', content };
            return route.fulfill({ json: single ? fixture : [fixture] });
        }
        return route.fulfill({ json: single ? value : value ? [value] : [] });
    });
    await page.route('**/storage/v1/**', route => {
        const request = route.request();
        if (request.method() === 'POST') {
            const body = request.postDataJSON();
            return route.fulfill({ json: body.paths ? body.paths.map(path => ({ path, signedURL: `/object/sign/uploads/${path}?token=fake-preview` })) : { signedURL: `/object/sign/uploads/${imagePath}?token=fake-preview` } });
        }
        if (request.url().includes('media_metadata.json')) return route.fulfill({ json: {} });
        return route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" fill="#0096c7"/></svg>' });
    });
    await page.evaluate(user => {
        localStorage.clear(); localStorage.setItem('language', 'pt-PT');
        const encode = value => btoa(JSON.stringify(value)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
        const expires_at = Math.floor(Date.now() / 1000) + 3600;
        const access_token = encode({ alg: 'HS256', typ: 'JWT' }) + '.' + encode({ sub: user.id, role: 'authenticated', exp: expires_at }) + '.test';
        localStorage.setItem('sb-127-auth-token', JSON.stringify({ access_token, refresh_token: 'fake-test-refresh', expires_at, expires_in: 3600, token_type: 'bearer', user }));
    }, user);
    const open = async id => {
        await page.goto(`${origin}/project/${id}`);
        await page.getByRole('button', { name: 'Configurações', exact: true }).click();
        await page.getByRole('button', { name: 'Guardar definições', exact: true }).waitFor();
    };
    await open(firstId);
    await page.getByLabel('Fonte primária', { exact: true }).selectOption('Poppins');
    await page.getByLabel('Fonte secundária', { exact: true }).selectOption('Open Sans');
    await page.getByLabel('Cor 1', { exact: true }).fill('#123456');
    await page.getByLabel('Política de privacidade', { exact: true }).fill('Privacidade de teste.');
    await page.getByTitle('Editar HTML', { exact: true }).nth(1).click();
    await page.getByLabel('Política de cookies', { exact: true }).fill('<p>Cookies de teste.</p><script>window.legalAttack=true</script><img src=x onerror="window.legalAttack=true"><iframe src="https://example.test"></iframe>');
    await page.getByLabel('Ativar botão WhatsApp').check();
    const phone = page.getByLabel('Telefone internacional', { exact: true });
    await phone.fill('442012345678');
    check(await phone.inputValue() === '+442012345678', 'Telefone sem + não mostra o indicativo internacional');
    await phone.fill('');
    check(await phone.inputValue() === '', 'Não é possível limpar o telefone');
    await phone.fill('+351 912 345 678');
    check(await phone.inputValue() === '+351912345678', 'Telefone colado duplica o + ou altera os dígitos');
    await page.getByLabel('Mensagem', { exact: true }).fill('Olá do teste');
    await page.getByLabel('Google Analytics 4', { exact: true }).fill('G-ABC1234567');
    await page.getByLabel('Meta Pixel', { exact: true }).fill('123456789012345');
    check(await page.getByLabel('Ativar aviso de cookies').isDisabled(), 'Integração não obriga consentimento');
    await page.getByRole('button', { name: 'Selecionar imagem', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Selecionar', exact: true }).click();
    await page.getByRole('button', { name: 'Guardar definições', exact: true }).click();
    await page.getByRole('status').filter({ hasText: /Guardad/ }).waitFor();
    check(projects[firstId].site_settings.favicon === imagePath, 'Foi gravado URL temporário em vez do path');
    check(projects[firstId].site_settings.whatsappWidget.phone === '351912345678', 'Telefone não normalizado');
    check(projects[firstId].site_settings.projectColors[0] === '#123456', 'Cor não persistiu');
    check(!/script|onerror|<img|<iframe/.test(projects[firstId].site_settings.cookiePolicyContent), 'HTML malicioso persistiu no documento legal');
    check(!(await page.evaluate(() => window.legalAttack)), 'HTML legal executou no painel');
    check(publications === 0, 'Guardar publicou automaticamente');
    await open(firstId);
    check(await page.getByLabel('Fonte primária', { exact: true }).inputValue() === 'Poppins', 'Fonte não persistiu');
    check(await phone.inputValue() === '+351912345678', 'Telefone guardado não apresenta + ao recarregar');
    const favicon = page.getByAltText('Pré-visualização do favicon', { exact: true });
    await favicon.waitFor();
    check((await favicon.getAttribute('src')).includes('token=fake-preview'), 'Preview não usa URL temporário');
    for (const width of [390, 768, 1440]) {
        await page.setViewportSize({ width, height: 1000 });
        check(!(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `Overflow do painel a ${width}px`);
        await page.screenshot({ path: `output/playwright/settings-${width}.png`, fullPage: true });
        await page.getByRole('heading', { name: 'Textos legais', exact: true }).scrollIntoViewIfNeeded();
        await page.screenshot({ path: `output/playwright/settings-legal-${width}.png` });
        await page.getByRole('heading', { name: 'Definições globais', exact: true }).scrollIntoViewIfNeeded();
    }
    projects[firstId].updated_at = '2026-09-09T00:00:00.000Z';
    projects[firstId].site_settings.primaryFont = 'Roboto';
    await page.getByLabel('Fonte primária', { exact: true }).selectOption('Montserrat');
    await page.getByRole('button', { name: 'Guardar definições', exact: true }).click();
    await page.getByRole('alert').filter({ hasText: /alterado entretanto|alterações mais recentes|conflito/i }).waitFor();
    check(projects[firstId].site_settings.primaryFont === 'Roboto', 'Conflito sobrescreveu dados remotos');
    await page.getByRole('button', { name: /Recarregar/i }).click();
    await page.waitForFunction(() => [...document.querySelectorAll('select')].some(el => el.value === 'Roboto'));
    await open(secondId);
    check(await page.getByLabel('Fonte primária', { exact: true }).inputValue() === 'Roboto', 'Troca de projeto herdou definições');
    check(await page.getByLabel('Google Analytics 4', { exact: true }).inputValue() === '', 'Troca de projeto herdou GA');
    await open(firstId);
    check(await page.getByLabel('Fonte primária', { exact: true }).inputValue() === 'Roboto', 'Voltar ao projeto perdeu definições');
    check(updates === 2, `Pedidos PATCH inesperados: ${updates}`);
    await page.goto(`${origin}/preview/${firstId}/index`);
    await page.getByRole('button', { name: 'Pré-visualizar publicação', exact: true }).click();
    const iframe = page.frameLocator('iframe[title="Site com definições globais"]');
    await iframe.locator('#blx-cookie-banner').waitFor({ state: 'visible' });
    check((await iframe.locator('link[rel="icon"]').getAttribute('href')).includes('token=fake-preview'), 'Favicon do preview não usa media assinada');
    await iframe.locator('a[href^="https://wa.me/351912345678"]').waitFor({ state: 'visible' });
    await iframe.locator('#blx-cookie-accept').click();
    check(trackingRequests.length === 0, 'Preview carregou GA/Meta');
    check((await page.locator('iframe[title="Site com definições globais"]').getAttribute('sandbox')) === 'allow-scripts allow-popups', 'Preview perdeu isolamento da sessão');
    await page.getByRole('button', { name: 'Fechar', exact: true }).click();
    return 'PASS: gravação, reload, isolamento de projeto, media permanente/preview, consentimento obrigatório, conflito e 390/768/1440px (API simulada).';
}
