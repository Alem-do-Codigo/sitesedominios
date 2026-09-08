import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { createServer } from 'vite';

const server = await createServer({
    configFile: false,
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true },
    plugins: [{
        name: 'panel-test-auth',
        enforce: 'pre',
        resolveId(id) {
            if (/\/context\/AuthContext(?:\.jsx)?$/.test(id)) return '\0panel-test-auth';
            if (/\/components\/RichTextEditor(?:\.jsx)?$/.test(id)) return '\0panel-test-rich-editor';
        },
        load(id) {
            if (id === '\0panel-test-auth') return 'export const useAuth = () => ({ user: { full_name: "Conta de teste", role: "client" }, signOut: async () => {} });';
            if (id === '\0panel-test-rich-editor') return 'export default function RichTextEditor() { return null; }';
        },
    }],
});

try {
    const { default: UserMenu } = await server.ssrLoadModule('/src/components/UserMenu.jsx');
    const menu = renderToStaticMarkup(createElement(MemoryRouter, null,
        createElement(UserMenu, { user: { full_name: 'Conta de teste' }, onLogout() {} })));
    assert.match(menu, /aria-expanded="false"/, 'A conta deve anunciar se o dropdown está aberto');
    assert.match(menu, /aria-controls="[^"]+"/, 'A conta deve identificar o conteúdo que abre');

    const { default: PanelLayout } = await server.ssrLoadModule('/src/components/PanelLayout.jsx');
    const panel = renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: ['/dashboard'] },
        createElement(PanelLayout, null, createElement('h1', null, 'Projetos'))));
    assert.match(panel, /<header\b/, 'O header deve ter um landmark próprio');
    assert.match(panel, /<main\b[^>]*id="panel-content"/, 'O conteúdo deve ter um destino para saltar a navegação');
    assert.match(panel, /href="#panel-content"/, 'Deve existir um atalho para o conteúdo');
    assert.match(panel, /aria-label="Abrir navegação"/, 'O menu móvel deve ter um nome acessível');
    assert.match(panel, /aria-current="page"[^>]*href="\/dashboard"|href="\/dashboard"[^>]*aria-current="page"/, 'A navegação deve identificar a página atual');
    assert.doesNotMatch(panel, /href="\/admin"/, 'A navegação do cliente não deve expor a administração');

    const { default: ProjectSettings } = await server.ssrLoadModule('/src/pages/ProjectSettings.jsx');
    const settings = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(ProjectSettings)));
    assert.match(settings, /role="status"[^>]*>A carregar definições/, 'A edição deve anunciar o carregamento da configuração');
    assert.doesNotMatch(settings, /Guardar definições/, 'A edição não deve permitir guardar antes de carregar a versão do projeto');
    // O formulário de domínio depende da leitura assíncrona, coberta em configure-domain.browser.mjs.
} finally {
    await server.close();
}
