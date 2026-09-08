async page => {
    await page.evaluate(() => {localStorage.clear(); localStorage.setItem('language','pt-PT');});
    await page.goto('http://127.0.0.1:5173/register');
    const user = { id: '11111111-1111-4111-8111-111111111111', email: 'signup@example.test', app_metadata: { role: 'client' }, user_metadata: { full_name: 'Cliente Teste' }, aud: 'authenticated' };
    const token = await page.evaluate(user => {
        const encode = value => btoa(JSON.stringify(value)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
        return encode({ alg: 'HS256', typ: 'JWT' }) + '.' + encode({ sub: user.id, role: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 }) + '.test';
    }, user);
    const session = { access_token: token, refresh_token: 'fake-test-refresh', expires_in: 3600, token_type: 'bearer', user };
    const project = { id: '22222222-2222-4222-8222-222222222222', title: 'O meu site', description: null, created_at: '2026-09-08T00:00:00Z' };
    await page.route('**/auth/v1/user', async route => { await page.waitForTimeout(5500); await route.fulfill({ json: user }); });
    await page.route('**/rest/v1/profiles*', route => route.fulfill({ json: { id: user.id, full_name: 'Cliente Teste', language_preference: 'pt-PT' } }));
    await page.route('**/rest/v1/projects*', route => route.fulfill({ json: [project] }));
    await page.unroute('**/auth/v1/signup**');
    await page.route('**/auth/v1/signup**', route => route.fulfill({ json: session }));
    await page.getByRole('textbox', { name: 'Nome completo', exact: true }).fill('Cliente Teste');
    await page.getByRole('textbox', { name: 'Email', exact: true }).fill(user.email);
    await page.getByRole('textbox', { name: 'Palavra-passe', exact: true }).fill('Teste-seguro-123');
    await page.getByRole('textbox', { name: 'Confirmar palavra-passe', exact: true }).fill('Teste-seguro-123');
    await page.getByRole('button', { name: 'Criar conta', exact: true }).click();
    await page.waitForURL('**/dashboard', { timeout: 10000 });
    await page.getByRole('heading', { name: 'O meu site', exact: true }).waitFor({ timeout: 5000 });
    await page.evaluate(() => localStorage.clear());
    await page.goto('http://127.0.0.1:5173/login#access_token=' + token + '&refresh_token=fake-test-refresh&expires_in=3600&token_type=bearer&type=signup');
    await page.waitForURL('**/dashboard', { timeout: 10000 });
    await page.getByRole('heading', { name: 'O meu site', exact: true }).waitFor({ timeout: 5000 });
    return 'PASS: confirmed signup session and slow email confirmation callback both show the initial project';
}
