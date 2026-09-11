async page => {
    const origin = await page.evaluate(() => location.origin);
    const check = (condition, message) => { if (!condition) throw new Error(message); };
    const projectId = '22222222-2222-4222-8222-222222222222';
    const nativeUrl = 'https://media.example.test/demo.webm';
    const imageUrl = 'https://media.example.test/hero-fallback.svg';
    const mobileImageUrl = 'https://media.example.test/hero-mobile-fallback.svg';
    const cleanupCalls = [];
    let holdYoutubeApi = false;
    let releaseYoutubeApi;
    page.on('console', message => {
        const text = message.text();
        if (text.startsWith('__yt_destroy__:')) cleanupCalls.push(text);
        if (message.type() === 'error') console.error(`BROWSER_CONSOLE ${text} ${JSON.stringify(message.location())}`);
    });
    page.on('pageerror', error => console.error(`BROWSER_PAGEERROR ${error.stack || error.message}`));
    const pages = await page.evaluate(async ({ nativeUrl, imageUrl, mobileImageUrl, projectId }) => {
        const { generateHTML } = await import('/src/utils/htmlGenerator.js');
        // The structures are deliberately created in the browser so the test validates the
        // public runtime, rather than a copy of its implementation in this test file.
        const makeVideo = (id, videoUrl, options = {}) => ({ id, type: 'video', data: { videoUrl, autoplay: false, loop: false, muted: false, controls: true, ...options }, style: {} });
        const makeHero = (options = {}) => ({ id: 'hero-video', type: 'header', data: { title: 'Hero com vídeo', ctaText: 'Abrir proposta', ctaLink: 'https://example.test/proposta' }, style: { backgroundType: 'video', backgroundVideoUrl: nativeUrl, backgroundImage: imageUrl, backgroundVideoAutoplay: true, ...options } });
        const context = { projectId };
        return {
            native: generateHTML([makeVideo('native-off', nativeUrl), makeVideo('native-on', nativeUrl, { autoplay: true, muted: false, loop: true, controls: false })], {}, context),
            rejected: generateHTML([makeVideo('native-rejected', nativeUrl, { autoplay: true, muted: false, controls: false })], {}, context),
            providers: generateHTML([makeVideo('youtube-one', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', { autoplay: true, loop: true }), makeVideo('youtube-two', 'https://youtu.be/dQw4w9WgXcQ'), makeVideo('vimeo', 'https://vimeo.com/123456789/abcdef1234')], {}, context),
            hero: generateHTML([makeHero()], {}, context),
            heroReduced: generateHTML([makeHero({ backgroundVideoAutoplay: true })], {}, context),
            heroMobileOff: generateHTML([makeHero({ mobile: { backgroundVideoAutoplay: false } })], {}, context),
            heroMobileOnly: generateHTML([makeHero({ backgroundVideoUrl: '', mobile: { backgroundVideoUrl: nativeUrl, backgroundVideoAutoplay: false, backgroundImage: imageUrl } })], {}, context),
            heroResize: generateHTML([makeHero({ backgroundVideoAutoplay: false, mobile: { backgroundVideoUrl: nativeUrl, backgroundVideoAutoplay: false, backgroundImage: mobileImageUrl } })], {}, context),
            heroResizeAutoplay: generateHTML([makeHero({ mobile: { backgroundVideoUrl: nativeUrl, backgroundVideoAutoplay: true, backgroundImage: mobileImageUrl } })], {}, context),
            empty: generateHTML([makeVideo('empty-video', '')], {}, context),
        };
    }, { nativeUrl, imageUrl, mobileImageUrl, projectId });

    // Deterministic 32px VP8/WebM fixture generated locally with canvas.captureStream,
    // requestFrame and MediaRecorder; it contains no external or user media.
    const webm = Buffer.from('GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQRChYECGFOAZwH/////////FUmpZpkq17GDD0JATYCGQ2hyb21lV0GGQ2hyb21lFlSua6mup9eBAXPFhx+GYWcwZ6aDgQFV7oEBhoVWX1ZQOOCKsIEguoEgU8CBAR9DtnUB/////////+eBAKDrob+BAAAAMAMAnQEqIAAgAAAHCIWFiJmEiAEkEBOtUB/AH9AQQskNJoD+8ZWP/t8H8wZv/9vh//2EljiaO3/2BYB1oaempe6BAaWgMAIAnQEqIAAgAAEHCIWFiJmEiAWCAAeQ88nA/v7kOACg06GzgQB8ABECAAAQCSAAwGKKfIbco4Ib2AD+7z1v/+hZBguhx/6Fl//0sCtmCuf/pTgPIh/AdaGYppbugQGlkbEBAAQQNAAYABhYL/QACHAA+4EAoM+hr4EBAwDxAQAAEAkgAMAA8r+gYAGoOAD+8ZWP/7fB/MGb//b4f//YSWOJo7f/YFgAdaGYppbugQGlkbEBAAQQJAAYABhYL/QACHAA+4F8oNOhsoEBgADxAQAAEAkgAMABUr+gYAWuYAD+7z1v/+hZBguhx/6Fl//0sCtmCuf/pTgPIh/AdaGYppbugQGlkbEBAAQQGAAYABhYL/QACHAA+4IBA6DQoa+BAf0A8QEAABAJIADAAPK/oGABqDgA/vGVj/+3wfzBm//2+H//2EljiaO3/2BYAHWhmKaW7oEBpZGxAQAEEBAAGAAYWC/0AAhwAPuCAYA=', 'base64');
    await page.route(nativeUrl, route => route.fulfill({ headers: { 'content-type': 'video/webm; codecs=vp8', 'content-length': String(webm.length), 'accept-ranges': 'bytes' }, body: webm }));
    await page.route(imageUrl, route => route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><rect width="100%" height="100%" fill="#0096c7"/><text x="48" y="96" font-family="sans-serif" font-size="48" fill="#fff">Imagem alternativa</text></svg>' }));
    await page.route(mobileImageUrl, route => route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><rect width="100%" height="100%" fill="#f97316"/></svg>' }));
    await page.route('https://www.youtube.com/iframe_api', async route => {
        if (holdYoutubeApi) await new Promise(resolve => { releaseYoutubeApi = resolve; });
        return route.fulfill({ contentType: 'application/javascript', body: `
        window.__ytCalls=[]; window.YT={PlayerState:{ENDED:0},Player:function(node, options){
          this.mute=()=>window.__ytCalls.push('mute:'+node.id); this.playVideo=()=>window.__ytCalls.push('play:'+node.id);
          this.destroy=()=>{window.__ytCalls.push('destroy:'+node.id);console.log('__yt_destroy__:'+node.id)}; this.loadVideoById=()=>{};
          setTimeout(()=>options.events&&options.events.onReady&&options.events.onReady({target:this}),0);
        }}; window.onYouTubeIframeAPIReady&&window.onYouTubeIframeAPIReady();` });
    });
    await page.route('https://www.youtube-nocookie.com/**', route => route.fulfill({ contentType: 'text/html', body: '<title>fake youtube</title>' }));
    await page.route('https://player.vimeo.com/**', route => route.fulfill({ contentType: 'text/html', body: '<title>fake vimeo</title>' }));
    await page.route(`${origin}/video-qa*`, route => {
        const variant = route.request().url().match(/[?&]variant=([^&]+)/)?.[1] || 'native';
        return route.fulfill({ contentType: 'text/html', body: pages[variant] });
    });

    const open = variant => page.goto(`${origin}/video-qa?variant=${variant}`);
    await open('native');
    const native = page.locator('#native-off [data-blx-video="file"] video');
    const autoplay = page.locator('#native-on [data-blx-video="file"] video');
    check(await native.count() === 1 && await autoplay.count() === 1, 'Runtime não publicou os players nativos com data-blx-video');
    check(!(await native.evaluate(node => node.autoplay || node.muted)), 'Vídeo sem autoplay ficou em mute/autoplay');
    check(await autoplay.evaluate(node => node.autoplay && node.muted && node.loop && !node.controls), 'Autoplay nativo não força mute ou não preserva loop/controlos');
    const toggle = page.locator('#native-on [data-blx-video-toggle]');
    check(await toggle.count() === 1, 'Falta botão acessível quando controlos nativos estão ocultos');
    check((await toggle.getAttribute('aria-label'))?.match(/reproduzir|pausar/i), 'Botão de vídeo não tem nome acessível');
    const playback = await page.locator('#native-on video').evaluate(async video => {
        await video.play(); await new Promise(resolve => setTimeout(resolve, 250));
        return { paused: video.paused, currentTime: video.currentTime, readyState: video.readyState };
    });
    check(!playback.paused && playback.currentTime > 0 && playback.readyState >= 2, 'WebM nativo não iniciou reprodução real');
    await toggle.focus(); await page.keyboard.press('Enter');
    check(await toggle.evaluate(button => button === document.activeElement), 'Teclado não alcança o botão de vídeo sem controlos');
    check(await page.locator('#native-on video').evaluate(video => video.paused), 'Teclado não pausa vídeo sem controlos');

    await open('rejected');
    await page.addInitScript(() => {
        if (location.search.includes('variant=rejected')) HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException('blocked', 'NotAllowedError'));
    });
    await page.reload();
    await page.locator('#native-rejected [data-blx-video-toggle]').waitFor();
    check(await page.locator('#native-rejected video').evaluate(node => node.muted), 'Autoplay bloqueado não começa em mute');
    check(await page.locator('#native-rejected [data-blx-video-toggle]').isVisible(), 'Bloqueio de autoplay não mantém ação Play disponível');

    await open('providers');
    await page.waitForFunction(() => (window.__ytCalls || []).filter(call => call.startsWith('play:')).length === 1);
    const ytCalls = await page.evaluate(() => window.__ytCalls);
    for (const play of ytCalls.filter(call => call.startsWith('play:'))) check(ytCalls.indexOf(`mute:${play.slice(5)}`) < ytCalls.indexOf(play), 'YouTube iniciou antes de mute');
    check(await page.locator('script[src="https://www.youtube.com/iframe_api"]').count() === 1, 'API YouTube foi carregada mais do que uma vez');
    check(await page.locator('iframe[src*="youtube-nocookie.com/embed/"]').count() === 2, 'YouTube não usa domínio nocookie para ambos os players');
    const youtubeSrc = await page.locator('iframe[src*="youtube-nocookie.com/embed/"]').first().getAttribute('src');
    check(youtubeSrc.includes('playlist=dQw4w9WgXcQ') && youtubeSrc.includes('loop=1'), 'Loop YouTube não mantém playlist do próprio vídeo');
    const vimeoSrc = await page.locator('iframe[src*="player.vimeo.com/video/"]').getAttribute('src');
    check(vimeoSrc.includes('dnt=1') && vimeoSrc.includes('h=abcdef1234') && vimeoSrc.includes('autoplay=0') && vimeoSrc.includes('controls=1'), 'Vimeo não preserva hash/dnt/opções documentadas');
    await page.evaluate(() => dispatchEvent(new Event('beforeunload')));
    check(cleanupCalls.length === 2, 'Cleanup YouTube não destrói todos os players ao descarregar');

    // React uses the same provider runtime. Exercise its unmount path while the API
    // is pending and after ready; this is a real component mount, not a source check.
    await page.goto(`${origin}/login`);
    holdYoutubeApi = true;
    await page.evaluate(async projectId => {
        const { default: React } = await import('/node_modules/.vite/deps/react.js');
        const { default: ReactDOMClient } = await import('/node_modules/.vite/deps/react-dom_client.js');
        const { createRoot } = ReactDOMClient;
        // The route above is served by Vite but is not the app root; provide the tiny
        // Fast Refresh preamble expected by JSX modules imported directly by this harness.
        window.$RefreshReg$ = () => {};
        window.$RefreshSig$ = () => type => type;
        const { default: VideoPlayer } = await import('/src/components/VideoPlayer.jsx?video-browser=1');
        const mount = document.createElement('div'); document.body.appendChild(mount);
        const root = createRoot(mount);
        window.__renderVideoPlayers = values => root.render(React.createElement(React.Fragment, null, ...values.map((value, index) => React.createElement(VideoPlayer, { key: value, value, projectId, autoplay: index === 0, muted: true, loop: true, controls: false }))));
        window.__unmountVideoPlayers = () => root.unmount();
        window.__renderVideoPlayers(['https://youtu.be/dQw4w9WgXcQ', 'https://www.youtube.com/watch?v=QH2-TGUlwu4']);
    }, projectId);
    await page.waitForFunction(() => document.querySelectorAll('[data-blx-video="youtube"]').length === 2);
    check(await page.locator('script[data-blx-youtube-api]').count() === 1, 'React inseriu mais do que um script da API YouTube');
    await page.evaluate(() => window.__renderVideoPlayers(['https://www.youtube.com/watch?v=QH2-TGUlwu4']));
    await page.waitForFunction(() => document.querySelectorAll('[data-blx-video="youtube"]').length === 1);
    releaseYoutubeApi(); holdYoutubeApi = false;
    await page.waitForFunction(() => (window.__ytCalls || []).filter(call => call.startsWith('play:')).length === 1);
    await page.evaluate(() => window.__renderVideoPlayers([]));
    await page.waitForFunction(() => document.querySelectorAll('[data-blx-video="youtube"]').length === 0);
    await page.waitForFunction(() => (window.__ytCalls || []).some(call => call.startsWith('destroy:')));
    check((await page.evaluate(() => window.__ytCalls)).filter(call => call.startsWith('destroy:')).length === 1, 'Remover player React após API pronta não chama destroy');
    await page.evaluate(() => window.__unmountVideoPlayers());

    await open('hero');
    const heroVideo = page.locator('[data-blx-hero-video] video'); await heroVideo.waitFor();
    check(await heroVideo.evaluate(node => node.muted && node.loop && node.autoplay), 'Hero não aplica mute/loop/autoplay configurado');
    const cta = page.locator('a', { hasText: 'Abrir proposta' });
    await cta.click({ trial: true });
    for (const width of [390, 1440]) { await page.setViewportSize({ width, height: 720 }); check(!(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)), `Hero tem overflow a ${width}px`); await page.screenshot({ path: `output/playwright/video-hero-${width}.png`, fullPage: true }); }
    await page.emulateMedia({ reducedMotion: 'reduce' }); await open('heroReduced');
    check(await page.locator('[data-blx-hero-video] video').evaluate(node => node.paused && node.currentTime === 0), 'Movimento reduzido não mantém o Hero parado');
    check(await page.locator('[data-blx-hero-fallback]').isVisible(), 'Hero sem autoplay não mostra imagem alternativa');
    await page.screenshot({ path: 'output/playwright/video-hero-reduced.png', fullPage: true });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.setViewportSize({ width: 390, height: 720 }); await open('heroMobileOff');
    check(!(await page.locator('[data-blx-hero-video] video').evaluate(node => node.autoplay)), 'Override mobile desativado não impede autoplay publicado');
    await open('heroMobileOnly');
    check(await page.locator('[data-blx-hero-video]').isVisible(), 'Vídeo configurado só para mobile não aparece no Hero a 390px');
    await open('heroResize');
    const resizeVideo = page.locator('[data-blx-hero-video] video');
    check((await resizeVideo.getAttribute('poster')).includes('hero-mobile-fallback.svg'), 'Hero mobile não aplica o poster mobile');
    await page.setViewportSize({ width: 1440, height: 720 });
    await page.waitForFunction(() => document.querySelector('[data-blx-hero-video] video').poster.includes('hero-fallback.svg'));
    check(await resizeVideo.evaluate(video => video.paused), 'Resize mobile para desktop inicia vídeo com autoplay desligado');
    await resizeVideo.evaluate(async video => { await video.play(); await new Promise(resolve => setTimeout(resolve, 250)); video.pause(); });
    const pausedAt = await resizeVideo.evaluate(video => video.currentTime);
    check(pausedAt > 0, 'Não foi possível preparar uma pausa manual antes do resize');
    await page.setViewportSize({ width: 390, height: 720 }); await page.setViewportSize({ width: 1440, height: 720 });
    const afterResize = await resizeVideo.evaluate(video => ({ paused: video.paused, currentTime: video.currentTime }));
    check(afterResize.paused && afterResize.currentTime >= pausedAt, 'Resize com mesma fonte/opções perdeu a pausa manual ou reiniciou o vídeo');
    await page.setViewportSize({ width: 1440, height: 720 }); await open('heroResizeAutoplay');
    const autoplayResizeVideo = page.locator('[data-blx-hero-video] video');
    await autoplayResizeVideo.evaluate(async video => { await video.play(); await new Promise(resolve => setTimeout(resolve, 250)); video.pause(); });
    const autoplayPausedAt = await autoplayResizeVideo.evaluate(video => video.currentTime);
    check(autoplayPausedAt > 0, 'Não foi possível preparar pausa manual com autoplay activo');
    await page.setViewportSize({ width: 390, height: 720 }); await page.setViewportSize({ width: 1440, height: 720 });
    const autoplayAfterResize = await autoplayResizeVideo.evaluate(video => ({ paused: video.paused, currentTime: video.currentTime }));
    check(autoplayAfterResize.paused && autoplayAfterResize.currentTime >= autoplayPausedAt, 'Resize retomou autoplay depois de pausa manual com fonte/opções iguais');
    await open('empty');
    check(await page.locator('[data-blx-video]').count() === 0, 'Secção de vídeo vazia foi publicada');
    return 'PASS: nativo/autoplay/teclado/rejeição, YouTube fake, Vimeo fake, cleanup, Hero/fallback/reduced-motion/CTA e 390/1440px.';
}
