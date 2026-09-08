async page => {
    const origin = await page.evaluate(() => location.origin);
    const projectId = '22222222-2222-4222-8222-222222222222';
    const user = { id: '11111111-1111-4111-8111-111111111111', email: 'domain@example.test', app_metadata: { role: 'client' }, user_metadata: { full_name: 'Cliente Teste' }, aud: 'authenticated' };
    const project = { id: projectId, title: 'Site de teste', description: '', created_at: '2026-09-08T00:00:00Z' };
    let hosting = null;
    let attempts = 0;
    await page.route('**/auth/v1/user', route => route.fulfill({ json: user }));
    await page.route('**/rest/v1/**', route => {
        const table = route.request().url().split('?')[0].split('/').at(-1);
        const single = route.request().headers().accept?.includes('vnd.pgrst.object');
        const value = table === 'profiles' ? { id: user.id, full_name: 'Cliente Teste', language_preference: 'pt-PT' } : table === 'projects' ? project : table === 'project_hosting' ? hosting : null;
        return route.fulfill({ json: single ? value : value ? [value] : [] });
    });
    await page.route('**/functions/v1/configure-domain', async route => {
        const body = route.request().postDataJSON();
        if (body.projectId !== projectId) throw new Error('Pedido enviado para outro projeto');
        attempts++;
        if (body.domain === 'reservado.pt') return route.fulfill({ status: 409, json: { error: { code: 'domain_requires_admin', message: 'Este domínio precisa de validação pelo suporte.' } } });
        hosting = { domain: 'example.pt', status: attempts === 1 ? 'pending_dns' : 'active', nameservers: ['one.ns.test', 'two.ns.test'], pages_url: 'https://site.pages.dev' };
        await route.fulfill({ json: { projectId, ...hosting, pagesUrl: hosting.pages_url } });
    });
    await page.evaluate(user => {
        localStorage.clear();
        localStorage.setItem('language', 'pt-PT');
        const encode = value => btoa(JSON.stringify(value)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
        const expires_at = Math.floor(Date.now() / 1000) + 3600;
        const access_token = encode({ alg: 'HS256', typ: 'JWT' }) + '.' + encode({ sub: user.id, role: 'authenticated', exp: expires_at }) + '.test';
        localStorage.setItem('sb-127-auth-token', JSON.stringify({ access_token, refresh_token: 'fake-test-refresh', expires_at, expires_in: 3600, token_type: 'bearer', user }));
    }, user);
    await page.goto(`${origin}/project/${projectId}`);
    await page.getByRole('button', { name: 'Configurações', exact: true }).click();
    const domain = page.getByRole('textbox', { name: 'Domínio', exact: true });
    await domain.fill('example.pt');
    await page.getByRole('button', { name: 'Configurar domínio', exact: true }).click();
    await page.getByText('one.ns.test', { exact: true }).waitFor();
    await page.getByText('DNS pendente', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Verificar ligação', exact: true }).click();
    await page.getByText('Ativo', { exact: true }).waitFor();
    for (const width of [390, 768, 1440]) {
        await page.setViewportSize({ width, height: 1000 });
        if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) throw new Error(`Overflow a ${width}px`);
        await domain.scrollIntoViewIfNeeded();
        await page.screenshot({ path: `output/playwright/domain-${width}.png`, fullPage: true });
    }
    await domain.fill('reservado.pt');
    await page.getByRole('button', { name: 'Configurar domínio', exact: true }).click();
    await page.getByRole('alert').filter({ hasText: 'validação pelo suporte' }).waitFor();
    if (await domain.inputValue() !== 'reservado.pt') throw new Error('O erro apagou o domínio introduzido');
    await page.getByText('one.ns.test', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Publicação', exact: true }).click();
    await page.getByText('example.pt', { exact: true }).waitFor();
    return 'PASS: cliente configura, verifica, vê erros, mantém o estado em Publicação e não tem overflow a 390/768/1440px';
}
