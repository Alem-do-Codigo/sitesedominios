async page => {
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    const origin = await page.evaluate(() => location.origin);
    const projectId = '22222222-2222-4222-8222-222222222222';
    const user = { id: '11111111-1111-4111-8111-111111111111', email: 'site@example.test', app_metadata: { role: 'client' }, aud: 'authenticated' };
    const project = { id: projectId, title: 'Site de teste', description: '', created_at: '2026-09-08T00:00:00Z', updated_at: '2026-09-08T00:00:00Z', site_settings: { primaryFont: 'Roboto' } };
    const pages = [
        { id: '44444444-4444-4444-8444-444444444444', title: 'Brisa', slug: 'brisa', created_at: project.created_at },
        { id: '55555555-5555-4555-8555-555555555555', title: 'Maré', slug: 'mare', created_at: project.created_at },
    ];
    let saveFailure = '';
    let publications = 0;
    const publication = { id: '33333333-3333-4333-8333-333333333333', status: 'success', created_at: '2026-09-08T00:00:00Z' };
    let deployments = [publication];
    let hosting = { status: 'active', domain: 'published.example.test', pages_url: 'https://preview.example.test' };
    const check = (condition, message) => { if (!condition) throw new Error(message); };
    await page.route('**/auth/v1/user', route => route.fulfill({ json: user }));
    await page.route('**/rest/v1/**', route => {
        const table = route.request().url().split('?')[0].split('/').at(-1);
        const single = route.request().headers().accept?.includes('vnd.pgrst.object');
        if (table === 'projects' && route.request().method() === 'PATCH') {
            const query = decodeURIComponent(route.request().url());
            check(query.includes(`id=eq.${projectId}`), 'Gravação sem filtro de projeto');
            check(query.includes(`updated_at=eq.${project.updated_at}`), 'Gravação sem proteção concorrente');
            if (saveFailure === 'conflict') return route.fulfill({ json: [] });
            if (saveFailure) return route.fulfill({ status: 403, json: { message: 'Sem permissão para guardar' } });
            Object.assign(project, route.request().postDataJSON(), { updated_at: new Date(Date.parse(project.updated_at) + 1000).toISOString() });
            return route.fulfill({ json: single ? project : [project] });
        }
        const value = table === 'profiles' ? { id: user.id, full_name: 'Cliente Teste', language_preference: 'pt-PT' } : table === 'projects' ? project : table === 'project_hosting' ? hosting : null;
        return route.fulfill({ json: table === 'pages' ? pages : table === 'deployments' ? deployments : single ? value : value ? [value] : [] });
    });
    await page.route('**/functions/v1/publish-site', route => {
        publications += 1;
        return route.fulfill({ json: { status: 'success' } });
    });
    await page.route('**/storage/v1/**', route => route.fulfill({ json: [] }));
    await page.evaluate(user => {
        localStorage.clear();
        localStorage.setItem('language', 'pt-PT');
        const encode = value => btoa(JSON.stringify(value)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
        const expires_at = Math.floor(Date.now() / 1000) + 3600;
        const access_token = encode({ alg: 'HS256', typ: 'JWT' }) + '.' + encode({ sub: user.id, role: 'authenticated', exp: expires_at }) + '.test';
        localStorage.setItem('sb-127-auth-token', JSON.stringify({ access_token, refresh_token: 'fake-test-refresh', expires_at, expires_in: 3600, token_type: 'bearer', user }));
    }, user);
    const load = async () => {
        await page.goto(`${origin}/project/${projectId}`);
        await page.getByRole('region', { name: 'Resumo do projeto' }).waitFor();
    };
    await page.setViewportSize({ width: 1440, height: 794 });
    await load();
    await page.getByRole('button', { name: 'Páginas', exact: true }).click();
    const firstHome = page.getByRole('radio', { name: 'Definir Brisa como página inicial' });
    const secondHome = page.getByRole('radio', { name: 'Definir Maré como página inicial' });
    await firstHome.click();
    await page.getByRole('status').filter({ hasText: 'Página inicial guardada' }).waitFor();
    check(await firstHome.isChecked() && !await secondHome.isChecked(), 'A seleção não é única');
    check(project.site_settings.homePageId === pages[0].id && project.site_settings.primaryFont === 'Roboto', 'A gravação perdeu a escolha ou outras definições');
    check(publications === 0, 'Selecionar a home publicou automaticamente');
    check(await page.getByRole('row').filter({ hasText: 'Brisa' }).getByRole('button', { name: 'Apagar' }).isDisabled(), 'A página inicial pode ser apagada');
    await load();
    await page.getByRole('button', { name: 'Páginas', exact: true }).click();
    check(await firstHome.isChecked(), 'A seleção não persistiu após recarregar');
    for (const failure of ['permission', 'conflict']) {
        saveFailure = failure;
        await secondHome.click();
        await page.getByRole('alert').waitFor();
        check(await firstHome.isChecked() && !await secondHome.isChecked(), 'Uma gravação falhada alterou a seleção');
    }
    saveFailure = '';
    await secondHome.click();
    await page.getByRole('status').filter({ hasText: 'Página inicial guardada' }).waitFor();
    check(!await firstHome.isChecked() && await secondHome.isChecked(), 'A troca não desmarcou a home anterior');
    check(pages[0].slug === 'brisa' && pages[1].slug === 'mare', 'A seleção alterou os slugs');
    for (const width of [390, 768, 1440]) {
        await page.setViewportSize({ width, height: 794 });
        check(!(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `Overflow nas páginas a ${width}px`);
        await page.screenshot({ path: `output/playwright/project-home-${width}.png` });
    }
    await page.getByRole('button', { name: 'Publicar site', exact: true }).click();
    await page.getByRole('status').filter({ hasText: 'Site publicado.' }).waitFor();
    check(publications === 1, 'O botão não publicou após guardar a home');
    const link = page.getByRole('banner').getByRole('link', { name: 'Ver site', exact: true });
    check(await link.count() === 1, 'Falta o acesso global Ver site no cabeçalho');
    check(await link.getAttribute('href') === 'https://published.example.test', 'O domínio ativo não tem prioridade');
    check(await link.getAttribute('target') === '_blank' && (await link.getAttribute('rel')).includes('noopener'), 'O site deve abrir de forma segura noutro separador');
    await page.context().route('https://published.example.test/**', route => route.fulfill({ contentType: 'text/html', body: '<h1>Site publicado de teste</h1>' }));
    const opened = page.waitForEvent('popup');
    await link.click();
    const popup = await opened;
    await popup.getByRole('heading', { name: 'Site publicado de teste' }).waitFor();
    await popup.close();
    check(page.url() === `${origin}/project/${projectId}`, 'Ver site substituiu o painel');
    for (const section of ['Páginas', 'Menus', 'Modelos Padrão', 'Formulários', 'Blog', 'Mídias', 'Submissões', 'Publicação', 'Configurações', 'Sistema', 'Visão Geral']) {
        await page.getByRole('button', { name: section, exact: true }).click();
        check(await link.isVisible(), `Ver site desapareceu em ${section}`);
    }
    for (const width of [390, 768, 1440]) {
        await page.setViewportSize({ width, height: 794 });
        const bounds = await link.boundingBox();
        check(bounds && bounds.x >= 0 && bounds.x + bounds.width <= width, `Ver site fora do ecrã a ${width}px`);
        check(!(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `Overflow a ${width}px`);
        await page.screenshot({ path: `output/playwright/project-view-site-${width}.png` });
    }
    hosting = { ...hosting, status: 'pending_dns' };
    await load();
    check(await link.getAttribute('href') === hosting.pages_url, 'DNS pendente deve usar o endereço provisório');
    deployments = [{ ...publication, id: 'failed', status: 'failed' }, publication];
    await load();
    check(await link.isVisible(), 'Uma publicação falhada ocultou o site anterior');
    deployments = [];
    await load();
    check(await link.count() === 0, 'O painel permite abrir um site nunca publicado');
    deployments = [publication];
    hosting = null;
    await load();
    check(await link.count() === 0, 'O painel mostra um link sem alojamento');
    hosting = { status: 'pending_dns', pages_url: 'javascript:alert(1)' };
    await load();
    check(await link.count() === 0, 'O painel aceita um endereço executável');
    return 'PASS: Ver site global, domínio ativo/provisório, novo separador, todas as secções, estados sem publicação/endereço e 390/768/1440px (API simulada).';
}
