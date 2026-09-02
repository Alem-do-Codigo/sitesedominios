import { generateHTML } from '../../src/utils/htmlGenerator.js';
import { normalizeBankName } from '../../src/utils/urlUtils.js';

// Versão Node de normalizeImageUrl (src/utils/urlUtils.js usa import.meta.env, que não
// existe fora do Vite/navegador — reimplementada aqui com process.env em vez de quebrar
// o cron do servidor).
function normalizeImageUrlNode(url) {
    if (!url) return url;
    if (url.startsWith('data:') || url.startsWith('blob:')) return url;
    if (url.startsWith('http') && !url.includes('localhost') && !url.includes('127.0.0.1')) return url;

    const apiUrl = process.env.VITE_API_URL || '';

    if (url.includes('localhost') || url.includes('127.0.0.1')) {
        try {
            const urlObj = new URL(url);
            const path = urlObj.pathname;
            const baseUrl = apiUrl.endsWith('/') ? apiUrl.slice(0, -1) : apiUrl;
            const cleanPath = path.startsWith('/') ? path : `/${path}`;
            return `${baseUrl}${cleanPath}${urlObj.search}`;
        } catch (e) {
            const baseUrl = apiUrl.endsWith('/') ? apiUrl.slice(0, -1) : apiUrl;
            return url.replace(/https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/, baseUrl);
        }
    }
    if (url.startsWith('/uploads')) {
        const baseUrl = apiUrl.endsWith('/') ? apiUrl.slice(0, -1) : apiUrl;
        return `${baseUrl}${url}`;
    }
    if (!url.startsWith('http') && !url.startsWith('/') && (url.includes('/') || url.includes('.'))) {
        const baseUrl = apiUrl.endsWith('/') ? apiUrl.slice(0, -1) : apiUrl;
        return `${baseUrl}/uploads/${url}`;
    }
    return url;
}

// Porta, pro servidor, o mesmo pipeline de publicação completa que roda no navegador em
// src/utils/publishService.js — usada só pelo cron de posts agendados (checkAndPublishScheduledPosts),
// pra não depender de alguém estar com o painel aberto pra publicar quando a data chegar.
async function publishProjectFull({ project, supabase, writePublishedFiles }) {
    const { data: pagesToPublish, error: pagesErr } = await supabase.from('pages').select('*').eq('project_id', project.id);
    if (pagesErr) throw pagesErr;

    const { data: allMenus } = await supabase.from('menus').select('id, structure, title, type').eq('project_id', project.id);
    const menuMap = (allMenus || []).reduce((acc, m) => ({ ...acc, [m.id]: m }), {});

    const { data: allTemplates } = await supabase.from('templates').select('*').eq('project_id', project.id);
    const templatesContext = allTemplates || [];

    const { data: blogTemplate } = await supabase.from('templates').select('*').eq('type', 'single_post').eq('project_id', project.id).maybeSingle();

    const nowIso = new Date().toISOString();
    const { data: rawPosts } = await supabase
        .from('posts')
        .select('*')
        .eq('project_id', project.id)
        .eq('status', 'published')
        .or(`published_at.is.null,published_at.lte.${nowIso}`)
        .order('published_at', { ascending: false });
    const { data: rawCats } = await supabase.from('categories').select('*').eq('project_id', project.id);

    const postsContext = (rawPosts || []).map(post => ({
        ...post,
        categories: rawCats?.find(c => c.id === post.category_id) || null,
        thumbnail_url: post.thumbnail_url ? normalizeImageUrlNode(post.thumbnail_url) : post.thumbnail_url
    }));

    const { data: allPopups } = await supabase.from('templates').select('*').eq('type', 'popup').eq('project_id', project.id);
    const popupsContext = allPopups || [];

    const { data: allProducts } = await supabase.from('products').select('*').eq('project_id', project.id).eq('status', 'active');
    const productsContext = (allProducts || []).map(p => {
        let images = [];
        try {
            images = Array.isArray(p.images) ? p.images : (typeof p.images === 'string' ? JSON.parse(p.images || '[]') : []);
        } catch (e) {
            console.error('Error parsing product images during scheduled publish:', e);
        }
        return { ...p, images: images.map(img => normalizeImageUrlNode(img)) };
    });

    const { data: storeSettingsRow } = await supabase
        .from('store_settings')
        .select('currency, payment_providers')
        .eq('project_id', project.id)
        .maybeSingle();
    const storeSettingsContext = storeSettingsRow || null;

    let userId = project.user_id;
    if (!userId) {
        const { data: projData } = await supabase.from('projects').select('user_id').eq('id', project.id).single();
        userId = projData?.user_id;
    }

    let formsContext = [];
    if (userId) {
        const { data: allForms } = await supabase.from('forms').select('*').eq('user_id', userId);
        formsContext = allForms || [];
    }

    let selectedBancosContext = [];
    if (userId) {
        try {
            const { data: icData } = await supabase
                .from('intermediario_credito_data')
                .select('mutuantes_vinculacao')
                .eq('user_id', userId)
                .single();
            if (icData?.mutuantes_vinculacao) {
                selectedBancosContext = icData.mutuantes_vinculacao.map(normalizeBankName);
            }
        } catch (err) {
            console.error('Error fetching selected banks during scheduled publish:', err);
        }
    }

    const bucket = process.env.VITE_STORAGE_BUCKET || 'uploads';
    let mediaMetadataContext = {};
    try {
        const { data: metaBlob } = await supabase.storage.from(bucket).download(`${project.id}/media_metadata.json`);
        if (metaBlob) {
            const text = await metaBlob.text();
            mediaMetadataContext = JSON.parse(text || '{}');
        }
    } catch (err) {
        console.warn('No media metadata found during scheduled publish:', err.message);
    }

    // Assets identification/localization (mesma lógica do publishService.js, trocando
    // FileReader por Buffer já que aqui é Node, não navegador).
    const assetsToSend = [];
    const { data: projectFiles } = await supabase.storage.from(bucket).list(`${project.id}/site`);
    if (projectFiles) {
        for (const f of projectFiles) {
            if (f.name && f.name !== '.emptyFolderPlaceholder') {
                const { data: blob, error: downloadError } = await supabase.storage.from(bucket).download(`${project.id}/site/${f.name}`);
                if (blob && !downloadError) {
                    try {
                        const arrayBuffer = await blob.arrayBuffer();
                        const base64 = Buffer.from(arrayBuffer).toString('base64');
                        const mime = blob.type || 'application/octet-stream';
                        assetsToSend.push({ name: f.name, content: `data:${mime};base64,${base64}` });
                    } catch (e) {
                        console.error(`Failed to convert asset ${f.name} to base64:`, e);
                    }
                }
            }
        }
    }

    const files = [];
    const localize = (html) => {
        if (typeof html !== 'string') return html || '';
        let localized = html;
        assetsToSend.forEach(asset => {
            if (asset?.name) {
                const escaped = asset.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const regex = new RegExp(`https?://[^"']*${project.id}/site/${escaped}`, 'g');
                localized = localized.replace(regex, `assets/${asset.name}`);
            }
        });
        return localized;
    };

    const hasIndex = (pagesToPublish || []).some(p => p.slug === 'index');
    const homePageIndex = (pagesToPublish || []).findIndex(p => p.slug === 'home');

    (pagesToPublish || []).forEach((page, idx) => {
        let content = page.content;
        if (typeof content === 'string') {
            try { content = JSON.parse(content || '[]'); } catch (e) { content = []; }
        }
        const sectionsArray = Array.isArray(content) ? content : (content?.sections || []);

        const seo = page.seo_settings || {};
        const robotsIndex = seo.robots_index !== false ? 'index' : 'noindex';
        const robotsFollow = seo.robots_follow !== false ? 'follow' : 'nofollow';
        const html = generateHTML(sectionsArray, menuMap, {
            title: page.title || project.title,
            description: seo.description || project.description || '',
            keywords: seo.keywords || project.keywords || '',
            canonicalUrl: seo.canonical_url || '',
            robots: `${robotsIndex}, ${robotsFollow}`,
            ogTitle: seo.og_title || '',
            ogDescription: seo.og_description || '',
            ogImage: seo.og_image || '',
            pageBgColor: seo.page_bg_color || '',
            customCode: seo.custom_code || '',
            bodyCode: seo.body_code || '',
            metaPixelId: project.meta_pixel_id || '',
            favicon: project.favicon,
            primaryFont: project.primary_font || '',
            secondaryFont: project.secondary_font || '',
            primaryColor: page.brand_color || '#1b98e0',
            cookieConsent: project.cookie_consent || null,
            whatsappWidget: project.whatsapp_widget || null,
            privacyPolicyContent: project.privacy_policy_content || '',
            termsOfUseContent: project.terms_of_use_content || '',
            posts: postsContext,
            products: productsContext,
            popups: popupsContext,
            templates: templatesContext,
            forms: formsContext,
            selectedBancos: selectedBancosContext,
            mediaMetadata: mediaMetadataContext,
            supabaseUrl: process.env.VITE_SUPABASE_URL || '',
            supabaseAnonKey: process.env.VITE_SUPABASE_ANON_KEY || '',
            baseUrl: '',
            projectId: project.id,
            storeSettings: storeSettingsContext,
            storeApiBaseUrl: process.env.VITE_API_BASE_URL || ''
        });

        let fileName = `${page.slug}.html`;
        if (page.slug === 'index' || !page.slug) {
            fileName = 'index.html';
        } else if (!hasIndex && (page.slug === 'home' || (homePageIndex === -1 && idx === 0))) {
            fileName = 'index.html';
        }
        files.push({ name: fileName, content: localize(html) });
    });

    if (blogTemplate && postsContext.length > 0) {
        let templateContent = blogTemplate.content;
        if (typeof templateContent === 'string') {
            try { templateContent = JSON.parse(templateContent || '[]'); } catch (e) { templateContent = []; }
        }
        const templateSectionsRaw = Array.isArray(templateContent) ? templateContent : (templateContent?.sections || []);

        postsContext.forEach(post => {
            const html = generateHTML(templateSectionsRaw, menuMap, {
                title: post.title,
                description: post.excerpt || project.description || '',
                favicon: project.favicon,
                primaryFont: project.primary_font || '',
                secondaryFont: project.secondary_font || '',
                primaryColor: blogTemplate.brand_color || '#1b98e0',
                cookieConsent: project.cookie_consent || null,
                whatsappWidget: project.whatsapp_widget || null,
                privacyPolicyContent: project.privacy_policy_content || '',
                termsOfUseContent: project.terms_of_use_content || '',
                currentPost: post,
                posts: postsContext,
                products: productsContext,
                popups: popupsContext,
                templates: templatesContext,
                forms: formsContext,
                selectedBancos: selectedBancosContext,
                mediaMetadata: mediaMetadataContext,
                supabaseUrl: process.env.VITE_SUPABASE_URL || '',
                supabaseAnonKey: process.env.VITE_SUPABASE_ANON_KEY || '',
                baseUrl: '',
                projectId: project.id,
                storeSettings: storeSettingsContext,
                storeApiBaseUrl: process.env.VITE_API_BASE_URL || ''
            });
            files.push({ name: `${post.slug}.html`, content: localize(html) });
        });
    }

    if (project.domain) {
        const baseUrl = `https://${project.domain}`;
        const today = new Date().toISOString().split('T')[0];
        const sitemapEntries = (pagesToPublish || [])
            .filter(p => p.seo_settings?.in_sitemap !== false)
            .map(p => {
                const isHome = p.slug === 'index' || p.slug === 'home';
                const loc = isHome ? `${baseUrl}/` : `${baseUrl}/${p.slug}.html`;
                return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>${isHome ? '1.0' : '0.8'}</priority>\n  </url>`;
            });
        files.push({
            name: 'sitemap.xml',
            content: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapEntries.join('\n')}\n</urlset>`
        });
    }

    const robotsDomain = project.domain ? `https://${project.domain}` : '';
    files.push({
        name: 'robots.txt',
        content: `User-agent: *\nAllow: /\n${robotsDomain ? `Sitemap: ${robotsDomain}/sitemap.xml\n` : ''}`
    });
    files.push({
        name: '.htaccess',
        content: `DirectoryIndex index.html\nErrorDocument 404 /index.html\n<IfModule mod_rewrite.c>\n  RewriteEngine On\n  RewriteRule ^index\\.html$ - [L]\n  RewriteRule ^robots\\.txt$ - [L]\n  RewriteRule ^sitemap\\.xml$ - [L]\n  RewriteCond %{REQUEST_FILENAME} !-f\n  RewriteCond %{REQUEST_FILENAME} !-d\n  RewriteRule . /index.html [L]\n</IfModule>`
    });

    const writeResult = await writePublishedFiles({
        domain: project.domain,
        files,
        assets: assetsToSend,
        isFullPublish: true
    });
    if (!writeResult.success) throw new Error(writeResult.message);

    // Espelha no Supabase Storage, igual ao publish feito pelo navegador (ver publishService.js).
    try {
        if (!project.is_test) {
            const cleanDomain = project.domain.replace(/^www\./, '');
            const contentTypeFor = (name) => {
                if (name.endsWith('.html')) return 'text/html';
                if (name.endsWith('.xml')) return 'application/xml';
                if (name.endsWith('.txt')) return 'text/plain';
                return 'text/plain';
            };
            for (const file of files) {
                const blob = new Blob([file.content], { type: contentTypeFor(file.name) });
                await supabase.storage.from('published-sites').upload(`${cleanDomain}/${file.name}`, blob, {
                    upsert: true,
                    contentType: contentTypeFor(file.name)
                });
            }
            for (const asset of assetsToSend) {
                if (!asset?.name || !asset?.content) continue;
                const assetBlob = await (await fetch(asset.content)).blob();
                await supabase.storage.from('published-sites').upload(`${cleanDomain}/assets/${asset.name}`, assetBlob, {
                    upsert: true,
                    contentType: assetBlob.type || 'application/octet-stream'
                });
            }
        }
    } catch (mirrorError) {
        console.warn('Falha ao espelhar site (publicação agendada) no Supabase Storage:', mirrorError.message);
    }
}

/**
 * Roda a cada tick do cron (ver server/index.js): procura posts "Publicados" cuja
 * published_at já passou e que ainda não entraram em nenhuma publicação do site (ou
 * seja, published_at é mais recente que o último projects.published_at), e republica
 * o site inteiro desses projetos. É o que faz o agendamento do Blog funcionar sozinho,
 * sem precisar de alguém clicar em Publicar depois que a data chegar.
 */
export async function checkAndPublishScheduledPosts({ supabase, writePublishedFiles }) {
    const nowIso = new Date().toISOString();

    const { data: duePosts, error: postsErr } = await supabase
        .from('posts')
        .select('id, project_id, published_at')
        .eq('status', 'published')
        .not('published_at', 'is', null)
        .lte('published_at', nowIso);

    if (postsErr) {
        console.error('[scheduled-publish] Erro ao buscar posts agendados:', postsErr.message);
        return;
    }
    if (!duePosts || duePosts.length === 0) return;

    const projectIds = [...new Set(duePosts.map(p => p.project_id))];
    const { data: projects, error: projErr } = await supabase.from('projects').select('*').in('id', projectIds);
    if (projErr) {
        console.error('[scheduled-publish] Erro ao buscar projetos:', projErr.message);
        return;
    }

    for (const project of (projects || [])) {
        if (!project.domain) continue; // sem domínio configurado, não há site pra publicar

        const lastPublishTime = project.published_at ? new Date(project.published_at).getTime() : 0;
        const hasNewlyDuePost = duePosts.some(p =>
            p.project_id === project.id && new Date(p.published_at).getTime() > lastPublishTime
        );
        if (!hasNewlyDuePost) continue;

        try {
            console.log(`[scheduled-publish] Post agendado venceu — republicando "${project.domain}" (projeto ${project.id})...`);
            await publishProjectFull({ project, supabase, writePublishedFiles });
            await supabase.from('projects').update({ published_at: new Date().toISOString(), is_published: true }).eq('id', project.id);
            console.log(`[scheduled-publish] "${project.domain}" republicado com sucesso.`);
        } catch (err) {
            console.error(`[scheduled-publish] Falha ao republicar "${project.domain}":`, err.message);
        }
    }
}
