async page => {
    const origin = await page.evaluate(() => location.origin);
    const projectId = '22222222-2222-4222-8222-222222222222';
    const pageId = '33333333-3333-4333-8333-333333333333';
    const user = { id: '11111111-1111-4111-8111-111111111111', email: 'video@example.test', app_metadata: { role: 'client' }, user_metadata: {}, aud: 'authenticated' };
    const resource = { id: pageId, project_id: projectId, title: 'Vídeo', slug: 'video', brand_color: '#1b98e0', content: { sections: [] }, seo_settings: {} };
    const media = [
        { id: 'video-1', project_id: projectId, name: 'primeiro.mp4', file_path: `${projectId}/site/primeiro.mp4`, mime_type: 'video/mp4', size: 10, created_at: '2026-09-11T10:00:00Z' },
        { id: 'video-2', project_id: projectId, name: 'segundo.webm', file_path: `${projectId}/site/segundo.webm`, mime_type: 'video/webm', size: 10, created_at: '2026-09-11T09:00:00Z' },
        { id: 'image-1', project_id: projectId, name: 'fallback.webp', file_path: `${projectId}/site/fallback.webp`, mime_type: 'image/webp', size: 10, created_at: '2026-09-11T08:00:00Z' },
    ];
    let authRequests = 0;
    let storageUploads = 0;
    let saves = 0;
    let savedSections = null;
    const check = (condition, message) => { if (!condition) throw new Error(message); };

    const routeAuth = route => { authRequests++; return route.fulfill({ json: user }); };
    const routeApi = route => {
        const request = route.request();
        const table = request.url().split('?')[0].split('/').at(-1);
        const single = request.headers().accept?.includes('vnd.pgrst.object');
        if (table === 'pages' && request.method() === 'PATCH') {
            saves++;
            savedSections = request.postDataJSON().content.sections;
            resource.content = { sections: savedSections };
            return route.fulfill({ json: [] });
        }
        if (table === 'media') return route.fulfill({ json: media });
        const value = table === 'pages' ? resource
            : table === 'projects' ? { id: projectId, user_id: user.id, site_settings: {} }
            : table === 'profiles' ? { active_modules: [] }
            : null;
        return route.fulfill({ json: single ? value : value ? [value] : [] });
    };
    const routeStorage = route => {
        if (route.request().method() === 'POST') {
            storageUploads++;
            const body = route.request().postDataJSON();
            if (body?.paths) return route.fulfill({ json: body.paths.map(path => ({ path, signedURL: `/object/sign/uploads/${path}?token=fake` })) });
        }
        if (route.request().url().includes('media_metadata.json')) return route.fulfill({ status: 404, json: { message: 'Object not found' } });
        return route.fulfill({ json: [] });
    };
    await page.route('**/auth/v1/user', routeAuth);
    await page.route('**/rest/v1/**', routeApi);
    await page.route('**/storage/v1/**', routeStorage);
    await page.evaluate(user => {
        localStorage.clear();
        const encode = value => btoa(JSON.stringify(value)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
        const expires_at = Math.floor(Date.now() / 1000) + 3600;
        const access_token = encode({ alg: 'HS256', typ: 'JWT' }) + '.' + encode({ sub: user.id, role: 'authenticated', exp: expires_at }) + '.test';
        localStorage.setItem('sb-127-auth-token', JSON.stringify({ access_token, refresh_token: 'fake-refresh', expires_at, expires_in: 3600, token_type: 'bearer', user }));
    }, user);

    await page.goto(`${origin}/project/${projectId}/section-builder/${pageId}`);
    await page.getByRole('button', { name: 'Adicionar', exact: true }).click();
    await page.getByRole('button', { name: 'Vídeo', exact: true }).click();
    await page.getByText('Fonte do vídeo', { exact: true }).waitFor();
    check(await page.getByLabel('Reprodução automática').isChecked() === false, 'Autoplay não inicia desligado');
    check(await page.getByLabel('Controlos visíveis').isChecked() === true, 'Controlos não iniciam visíveis');

    const source = page.getByLabel('URL ou ficheiro de vídeo');
    await source.fill('javascript:alert(1)');
    await source.blur();
    await page.getByRole('alert').filter({ hasText: /fonte.*inválida/i }).waitFor();
    await page.getByRole('button', { name: 'Salvar', exact: true }).click();
    const saved = page.getByRole('status').filter({ hasText: /Projeto salvo/ });
    await saved.waitFor();
    await saved.getByRole('button').evaluate(button => button.click());
    check(savedSections?.[0]?.data.videoUrl === '', 'Fonte insegura foi gravada');

    await source.fill('https://cdn.example.test/video.mp4');
    await source.blur();
    await page.getByRole('button', { name: 'Escolher vídeo', exact: true }).click();
    const videoChoices = page.getByRole('dialog', { name: 'Escolher vídeo' }).getByRole('button', { name: 'Selecionar', exact: true });
    await videoChoices.nth(1).waitFor();
    check(await videoChoices.count() === 2, 'Filtro de vídeo mostrou MIME não permitido');
    await page.getByText('MP4, WebM ou Ogg · Até 25 MiB por ficheiro.', { exact: true }).waitFor();
    const authBeforeUpload = authRequests;
    const uploadsBefore = storageUploads;
    await page.locator('input[type=file]').setInputFiles('public/favicon-blokix.png');
    await page.getByRole('alert').filter({ hasText: /tipo não permitido/i }).waitFor();
    check(authRequests === authBeforeUpload, 'Lote inválido consultou autenticação');
    check(storageUploads === uploadsBefore, 'Lote inválido iniciou upload');
    await page.getByRole('button', { name: 'Fechar galeria', exact: true }).click();

    await page.getByRole('button', { name: 'Escolher vídeo', exact: true }).click();
    await page.getByRole('dialog', { name: 'Escolher vídeo' }).getByRole('button', { name: 'Selecionar', exact: true }).nth(1).click();
    check(await source.inputValue() === `${projectId}/site/segundo.webm`, 'Galeria não devolveu o caminho permanente');
    await page.getByRole('button', { name: 'Remover', exact: true }).click();
    check(await source.inputValue() === '', 'Remover conservou a fonte');
    await page.getByRole('button', { name: 'Escolher vídeo', exact: true }).click();
    await page.getByRole('dialog', { name: 'Escolher vídeo' }).getByRole('button', { name: 'Selecionar', exact: true }).first().click();
    await page.getByRole('button', { name: 'Salvar', exact: true }).click();
    await saved.waitFor();
    check(savedSections?.[0]?.data.videoUrl === `${projectId}/site/primeiro.mp4`, 'Substituição não foi gravada');

    await saved.getByRole('button').evaluate(button => button.click());
    await page.getByRole('button', { name: 'Adicionar', exact: true }).click();
    await page.getByRole('button', { name: 'Hero', exact: true }).click();
    await page.getByRole('button', { name: 'Estilo', exact: true }).click();
    await page.getByRole('button', { name: 'Vídeo', exact: true }).click();
    await page.getByRole('button', { name: 'Escolher vídeo de fundo', exact: true }).click();
    await page.getByRole('dialog', { name: 'Escolher vídeo' }).getByRole('button', { name: 'Selecionar', exact: true }).first().click();
    await page.getByRole('button', { name: 'Substituir vídeo de fundo', exact: true }).waitFor();
    const heroSource = page.getByLabel('URL direta do vídeo de fundo');
    await heroSource.fill('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    await heroSource.blur();
    await page.getByRole('alert').filter({ hasText: /Hero aceita apenas ficheiros/i }).waitFor();
    await heroSource.fill('https://cdn.example.test/hero.mp4');
    await heroSource.blur();
    const savesBeforeInvalidHero = saves;
    await page.getByRole('button', { name: 'Salvar', exact: true }).click();
    const fallbackError = page.getByRole('alert').filter({ hasText: /imagem alternativa/i });
    await fallbackError.waitFor();
    check(saves === savesBeforeInvalidHero, 'Hero sem fallback foi gravado');
    await fallbackError.getByRole('button').evaluate(button => button.click());
    await page.getByRole('button', { name: 'Escolher imagem alternativa', exact: true }).click();
    const imageChoices = page.getByRole('dialog', { name: 'Escolher imagem' }).getByRole('button', { name: 'Selecionar', exact: true });
    await imageChoices.nth(2).waitFor();
    check(await imageChoices.count() === 3, 'O seletor normal deixou de mostrar imagens');
    await imageChoices.nth(2).click();
    await page.getByRole('button', { name: 'Substituir imagem alternativa', exact: true }).waitFor();
    await page.getByRole('button', { name: 'Mobile', exact: true }).click();
    await page.getByRole('button', { name: 'Substituir vídeo de fundo', exact: true }).click();
    await page.getByRole('dialog', { name: 'Escolher vídeo' }).getByRole('button', { name: 'Selecionar', exact: true }).nth(1).click();
    await page.getByLabel('Reprodução automática do fundo').click();
    await page.getByRole('button', { name: 'Salvar', exact: true }).click();
    await saved.waitFor();
    const hero = savedSections.find(section => section.type === 'header');
    check(hero.style.backgroundVideoUrl === 'https://cdn.example.test/hero.mp4', 'Hero desktop perdeu a fonte direta');
    check(hero.style.backgroundImage === `${projectId}/site/fallback.webp`, 'Hero perdeu a imagem alternativa');
    check(hero.style.mobile.backgroundVideoUrl === `${projectId}/site/segundo.webm`, 'Override móvel do Hero não foi gravado');
    check(hero.style.mobile.backgroundVideoAutoplay === false, 'Autoplay móvel não foi gravado');

    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.screenshot({ path: 'output/playwright/video-hero-mobile.png', fullPage: true });
    await page.getByRole('button', { name: 'Desktop', exact: true }).click();
    await page.screenshot({ path: 'output/playwright/video-hero-desktop.png', fullPage: true });
    await page.getByRole('complementary').getByText('Vídeo', { exact: true }).first().click();
    await page.getByText('Fonte do vídeo', { exact: true }).waitFor();
    await page.screenshot({ path: 'output/playwright/video-widget-desktop.png', fullPage: true });

    await page.getByRole('complementary').getByText('Hero', { exact: true }).click();
    await page.getByRole('button', { name: 'Estilo', exact: true }).click();
    await page.getByRole('button', { name: 'Mobile', exact: true }).click();
    await page.getByRole('button', { name: 'Remover vídeo de fundo', exact: true }).click();
    await page.getByRole('button', { name: 'Salvar', exact: true }).click();
    await saved.waitFor();
    const heroAfterRemoval = savedSections.find(section => section.type === 'header');
    check(heroAfterRemoval.style.mobile.backgroundType === 'image', 'Remover vídeo não regressou à imagem alternativa');
    check(heroAfterRemoval.style.mobile.backgroundVideoUrl === '', 'Remover vídeo conservou a fonte móvel');

    const reopenedContext = await page.context().browser().newContext({ storageState: await page.context().storageState() });
    const reopened = await reopenedContext.newPage();
    await reopened.route('**/auth/v1/user', routeAuth);
    await reopened.route('**/rest/v1/**', routeApi);
    await reopened.route('**/storage/v1/**', routeStorage);
    await reopened.goto(`${origin}/project/${projectId}/section-builder/${pageId}`);
    await reopened.getByRole('complementary').getByText('Vídeo', { exact: true }).first().click();
    await reopened.getByText('Fonte do vídeo', { exact: true }).waitFor();
    check(await reopened.getByLabel('URL ou ficheiro de vídeo').inputValue() === `${projectId}/site/primeiro.mp4`, 'Fonte não reapareceu ao reabrir');
    await reopened.getByRole('complementary').getByText('Hero', { exact: true }).click();
    await reopened.getByRole('button', { name: 'Estilo', exact: true }).click();
    await reopened.getByRole('button', { name: 'Mobile', exact: true }).click();
    await reopened.getByRole('button', { name: 'Alterar Imagem', exact: true }).waitFor();
    await reopenedContext.close();
    return 'PASS: widget, Hero desktop/mobile, fallback obrigatório, regressão de imagem, fonte segura, filtro MIME, caminho permanente, substituição, remoção, gravação/reabertura e lote antes de auth/upload.';
}
