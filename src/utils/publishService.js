import { api, API_BASE_URL } from '../lib/api';
import { generateHTML } from './htmlGenerator';
import { normalizeImageUrl, normalizeBankName } from './urlUtils';

const sha256Hex = async (text) => {
    const data = new TextEncoder().encode(text);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
};

// Incremental-publish manifest — lives next to the Storage mirror itself (survives
// redeploys the same way that mirror already does), so no new table/migration needed.
const loadManifest = async (cleanDomain) => {
    try {
        const { data: blob, error } = await api.storage.from('published-sites').download(`${cleanDomain}/.manifest.json`);
        if (error || !blob) return { files: {}, assets: {} };
        const parsed = JSON.parse((await blob.text()) || '{}');
        return { files: parsed.files || {}, assets: parsed.assets || {} };
    } catch (e) {
        return { files: {}, assets: {} };
    }
};

const saveManifest = async (cleanDomain, manifest) => {
    const blob = new Blob([JSON.stringify(manifest)], { type: 'application/json' });
    await api.storage.from('published-sites').upload(`${cleanDomain}/.manifest.json`, blob, {
        upsert: true,
        contentType: 'application/json'
    });
};

/**
 * Publishes the entire site or a single page to the FTP server.
 */
export const publishSite = async (project, { singlePageId = null, pageData = null, sections = null, onProgress = null, forceFullPublish = false } = {}) => {
    const reportProgress = (pct, label) => {
        try { onProgress?.(Math.min(100, Math.max(0, pct)), label); } catch (e) { /* progress callback must never break publish */ }
    };

    try {
        if (!project.domain) throw new Error('Domínio não configurado.');
        const cleanDomain = project.domain.replace(/^www\./, '');
        // No durable mirror to diff against for test projects, and forceFullPublish is an
        // explicit "republish everything" escape hatch — both just skip the comparison
        // entirely and behave like publishing always did before this manifest existed.
        const skipDiffing = forceFullPublish || !!project.is_test;

        reportProgress(2, 'Carregando dados do projeto...');

        // 1. Data Preparation
        let pagesToPublish = [];
        if (singlePageId) {
            if (pageData && sections) {
                pagesToPublish = [{ ...pageData, content: sections }];
            } else {
                const { data, error } = await api.from('pages').select('*').eq('id', singlePageId).single();
                if (error) throw error;
                pagesToPublish = [data];
            }
        } else {
            const { data, error } = await api.from('pages').select('*').eq('project_id', project.id);
            if (error) throw error;
            pagesToPublish = data || [];
        }

        reportProgress(8, 'Carregando menus e modelos...');

        const { data: allMenus } = await api.from('menus').select('id, structure, title, type').eq('project_id', project.id);
        const menuMap = (allMenus || []).reduce((acc, m) => ({ ...acc, [m.id]: m }), {});

        const { data: allTemplates } = await api.from('templates').select('*').eq('project_id', project.id);
        const templatesContext = allTemplates || [];

        // A project can have several single_post/single_product templates — order by
        // is_default first (falls back to the oldest one if none was ever marked, so
        // existing single-template setups keep working without any action needed).
        const { data: blogTemplateRows } = await api.from('templates').select('*').eq('type', 'single_post').eq('project_id', project.id).order('is_default', { ascending: false }).order('created_at', { ascending: true }).limit(1);
        const blogTemplate = blogTemplateRows?.[0] || null;
        const { data: productTemplateRows } = await api.from('templates').select('*').eq('type', 'single_product').eq('project_id', project.id).order('is_default', { ascending: false }).order('created_at', { ascending: true }).limit(1);
        const productTemplate = productTemplateRows?.[0] || null;
        // Posts "Publicados" com published_at no futuro ficam Agendados: só entram no site
        // gerado quando a data já tiver passado (na próxima publicação depois dela).
        const nowIso = new Date().toISOString();
        const { data: rawPosts } = await api
            .from('posts')
            .select('*')
            .eq('project_id', project.id)
            .eq('status', 'published')
            .or(`published_at.is.null,published_at.lte.${nowIso}`)
            .order('published_at', { ascending: false });
        const { data: rawCats } = await api.from('categories').select('*').eq('project_id', project.id);
        
        const postsContext = (rawPosts || []).map(post => ({
            ...post,
            categories: rawCats?.find(c => c.id === post.category_id) || null,
            thumbnail_url: post.thumbnail_url ? normalizeImageUrl(post.thumbnail_url) : post.thumbnail_url
        }));

        const { data: allPopups } = await api.from('templates').select('*').eq('type', 'popup').eq('project_id', project.id);
        const popupsContext = allPopups || [];

        const { data: allProducts } = await api.from('products').select('*').eq('project_id', project.id).eq('status', 'active');
        const productsContext = (allProducts || []).map(p => {
            let images = [];
            try {
                images = Array.isArray(p.images) ? p.images : (typeof p.images === 'string' ? JSON.parse(p.images || '[]') : []);
            } catch (e) {
                console.error('Error parsing product images during publish:', e);
            }
            return {
                ...p,
                images: images.map(img => normalizeImageUrl(img))
            };
        });

        const { data: storeSettingsRow } = await api
            .from('store_settings')
            .select('currency, payment_providers, store_mode')
            .eq('project_id', project.id)
            .maybeSingle();
        const storeSettingsContext = storeSettingsRow || null;

        let userId = project.user_id;
        if (!userId) {
            const { data: projData } = await api.from('projects').select('user_id').eq('id', project.id).single();
            userId = projData?.user_id;
        }

        // Gate do módulo Loja Virtual: mesmo com produtos cadastrados, o ícone flutuante
        // do carrinho não pode continuar "online" no site publicado depois que um admin
        // desmarca 'loja_virtual' pro dono do projeto em active_modules. Esse campo vem
        // vazio por padrão pra todo perfil, então — ao contrário da maioria das flags
        // deste arquivo — o padrão aqui é false (inativo) na ausência de perfil/erro.
        let storeModuleActive = false;
        if (userId) {
            try {
                const { data: ownerProfile } = await api.from('profiles').select('active_modules').eq('id', userId).single();
                const ownerModules = (ownerProfile?.active_modules || '').split(',').map(m => m.trim()).filter(Boolean);
                storeModuleActive = ownerModules.includes('loja_virtual');
            } catch (err) {
                console.warn('Could not resolve loja_virtual module status during publish:', err.message);
            }
        }

        let formsContext = [];
        if (userId) {
            const { data: allForms } = await api.from('forms').select('*').eq('user_id', userId);
            formsContext = allForms || [];
        }

        let selectedBancosContext = [];
        if (userId) {
            try {
                const { data: icData } = await api
                    .from('intermediario_credito_data')
                    .select('mutuantes_vinculacao')
                    .eq('user_id', userId)
                    .single();
                if (icData?.mutuantes_vinculacao) {
                    selectedBancosContext = icData.mutuantes_vinculacao.map(normalizeBankName);
                }
            } catch (err) {
                console.error('Error fetching selected banks during publish:', err);
            }
        }

        reportProgress(18, 'Carregando conteúdo (posts, produtos, formulários)...');

        // Load media metadata for SEO indexing
        const bucket = import.meta.env.VITE_STORAGE_BUCKET || 'uploads';
        let mediaMetadataContext = {};
        try {
            const { data: metaBlob } = await api.storage
                .from(bucket)
                .download(`${project.id}/media_metadata.json`);
            if (metaBlob) {
                const text = await metaBlob.text();
                mediaMetadataContext = JSON.parse(text || '{}');
            }
        } catch (err) {
            console.warn('No media metadata found during publish:', err.message);
        }

        reportProgress(25, 'Preparando arquivos de mídia...');

        // Incremental publish: compare against the last-published manifest so unchanged
        // pages/assets aren't regenerated-and-reuploaded on every publish — same idea as
        // WordPress deploy plugins. `manifest` stays empty (= "everything is new") when
        // skipDiffing is true or this domain has never been published before.
        const manifest = skipDiffing ? { files: {}, assets: {} } : await loadManifest(cleanDomain);
        const newFileHashes = {};
        const newAssetSignatures = {};
        const expectedFileNames = [];

        // Only pushes to `files` (the array actually uploaded) when the content's hash
        // differs from what the manifest says is already live — `expectedFileNames` and
        // `newFileHashes` are still tracked for every file regardless, since the backend's
        // orphan cleanup and the next publish's diff both need the complete picture.
        const addFileIfChanged = async (name, content) => {
            expectedFileNames.push(name);
            const hash = await sha256Hex(content);
            newFileHashes[name] = hash;
            if (skipDiffing || manifest.files[name] !== hash) {
                files.push({ name, content });
            }
        };

        // 2. Assets Identification (for localization)
        const assetsToSend = [];
        const allAssetNames = [];
        const { data: projectFiles } = await api.storage.from(bucket).list(`${project.id}/site`);
        if (projectFiles) {
            for (const f of projectFiles) {
                if (f.name && f.name !== '.emptyFolderPlaceholder') {
                    allAssetNames.push(f.name);
                    // Supabase's list() already gives us a last-modified signature for free —
                    // comparing it lets us skip the download+base64 conversion entirely for
                    // assets that haven't changed, which is the single biggest cost per publish.
                    const changeSignature = f.updated_at || f.metadata?.eTag || f.id || '';
                    newAssetSignatures[f.name] = changeSignature;
                    if (!skipDiffing && changeSignature && manifest.assets[f.name] === changeSignature) {
                        continue;
                    }

                    const { data: blob, error: downloadError } = await api.storage
                        .from(bucket)
                        .download(`${project.id}/site/${f.name}`);

                    if (blob && !downloadError) {
                        try {
                            const reader = new FileReader();
                            const base64Content = await new Promise((resolve, reject) => {
                                reader.onloadend = () => resolve(reader.result);
                                reader.onerror = reject;
                                reader.readAsDataURL(blob);
                            });
                            assetsToSend.push({ name: f.name, content: base64Content });
                        } catch (e) {
                            console.error(`Failed to convert asset ${f.name} to base64:`, e);
                        }
                    }
                }
            }
        }

        // 3. HTML Generation & Localization
        const files = [];

        const localize = (html) => {
            if (typeof html !== 'string') return html || '';
            let localized = html;
            // Uses every known asset name (not just the ones being re-uploaded this time) —
            // a page's HTML needs its image URLs localized even when that image itself
            // wasn't changed and got skipped above.
            allAssetNames.forEach(name => {
                const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const regex = new RegExp(`https?://[^"']*${project.id}/site/${escaped}`, 'g');
                localized = localized.replace(regex, `assets/${name}`);
            });
            return localized;
        };

        reportProgress(30, `Gerando páginas HTML (0/${pagesToPublish.length})...`);

        // Render Pages
        // Ensure we have an index.html
        const hasIndex = pagesToPublish.some(p => p.slug === 'index');
        const homePageIndex = pagesToPublish.findIndex(p => p.slug === 'home');

        for (let idx = 0; idx < pagesToPublish.length; idx++) {
            const page = pagesToPublish[idx];
            reportProgress(30 + Math.round(((idx + 1) / Math.max(1, pagesToPublish.length)) * 35), `Gerando páginas HTML (${idx + 1}/${pagesToPublish.length})...`);
            let content = page.content;
            if (typeof content === 'string') {
                try {
                    content = JSON.parse(content || '[]');
                } catch (e) {
                    content = [];
                }
            }

            // Handle new format: { sections: [], settings: {} }
            let sectionsArray = Array.isArray(content) ? content : (content?.sections || []);

            console.log('--- DEBUG PUBLISH ---');
            console.log('Page Slug:', page.slug);
            console.log('Sections Array Length:', sectionsArray.length);
            if (sectionsArray.length > 0) {
                console.log('First Section Blocks count:', sectionsArray[0]?.blocks?.length);
                console.log('First Section Full:', JSON.stringify(sectionsArray[0]).substring(0, 200));
            }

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
                cookiePolicyContent: project.cookie_policy_content || '',
                legalLinkColor: project.legal_link_color || '',
                posts: postsContext,
                products: productsContext,
                popups: popupsContext,
                templates: templatesContext,
                forms: formsContext,
                selectedBancos: selectedBancosContext,
                mediaMetadata: mediaMetadataContext,
                supabaseUrl: import.meta.env.VITE_SUPABASE_URL || '',
                supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
                baseUrl: API_BASE_URL,
                projectId: project.id,
                storeSettings: storeSettingsContext,
                hasProductTemplate: !!productTemplate,
                storeModuleActive,
                storeApiBaseUrl: import.meta.env.VITE_API_BASE_URL || ''
            });

            let fileName = `${page.slug}.html`;
            if (page.slug === 'index' || !page.slug) {
                fileName = 'index.html';
            } else if (!singlePageId && !hasIndex && (page.slug === 'home' || (homePageIndex === -1 && idx === 0))) {
                // If no index exists, and this is 'home' (or the first page if no 'home' either), make it index
                fileName = 'index.html';
            }

            await addFileIfChanged(fileName, localize(html));
        }

        // Render Blog Posts
        if (blogTemplate && postsContext && postsContext.length > 0) {
            let templateContent = blogTemplate.content;
            if (typeof templateContent === 'string') {
                try {
                    templateContent = JSON.parse(templateContent || '[]');
                } catch (e) {
                    templateContent = [];
                }
            }
            const templateSectionsRaw = Array.isArray(templateContent) ? templateContent : (templateContent?.sections || []);

            for (let postIdx = 0; postIdx < postsContext.length; postIdx++) {
                const post = postsContext[postIdx];
                reportProgress(65 + Math.round(((postIdx + 1) / Math.max(1, postsContext.length)) * 10), `Gerando posts do blog (${postIdx + 1}/${postsContext.length})...`);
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
                    cookiePolicyContent: project.cookie_policy_content || '',
                    legalLinkColor: project.legal_link_color || '',
                    currentPost: post,
                    posts: postsContext,
                    products: productsContext,
                    popups: popupsContext,
                    templates: templatesContext,
                    forms: formsContext,
                    selectedBancos: selectedBancosContext,
                    mediaMetadata: mediaMetadataContext,
                    supabaseUrl: import.meta.env.VITE_SUPABASE_URL || '',
                    supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
                    baseUrl: API_BASE_URL,
                    projectId: project.id,
                    storeSettings: storeSettingsContext,
                    hasProductTemplate: !!productTemplate,
                    storeModuleActive,
                    storeApiBaseUrl: import.meta.env.VITE_API_BASE_URL || ''
                });
                await addFileIfChanged(`${post.slug}.html`, localize(html));
            }
        }

        // Render Product Pages — same "one static page per item, rendered from a
        // shared template" approach as blog posts above, just for products/store_settings
        // instead of posts. This is what lets a product card link somewhere real.
        if (productTemplate && productsContext && productsContext.length > 0) {
            let productTemplateContent = productTemplate.content;
            if (typeof productTemplateContent === 'string') {
                try {
                    productTemplateContent = JSON.parse(productTemplateContent || '[]');
                } catch (e) {
                    productTemplateContent = [];
                }
            }
            const productTemplateSectionsRaw = Array.isArray(productTemplateContent) ? productTemplateContent : (productTemplateContent?.sections || []);

            for (let productIdx = 0; productIdx < productsContext.length; productIdx++) {
                const product = productsContext[productIdx];
                reportProgress(75 + Math.round(((productIdx + 1) / Math.max(1, productsContext.length)) * 10), `Gerando páginas de produtos (${productIdx + 1}/${productsContext.length})...`);
                const html = generateHTML(productTemplateSectionsRaw, menuMap, {
                    title: product.title,
                    description: product.short_description || product.seo_description || project.description || '',
                    favicon: project.favicon,
                    primaryFont: project.primary_font || '',
                    secondaryFont: project.secondary_font || '',
                    primaryColor: productTemplate.brand_color || '#1b98e0',
                    cookieConsent: project.cookie_consent || null,
                    whatsappWidget: project.whatsapp_widget || null,
                    privacyPolicyContent: project.privacy_policy_content || '',
                    termsOfUseContent: project.terms_of_use_content || '',
                    cookiePolicyContent: project.cookie_policy_content || '',
                    legalLinkColor: project.legal_link_color || '',
                    currentProduct: product,
                    posts: postsContext,
                    products: productsContext,
                    popups: popupsContext,
                    templates: templatesContext,
                    forms: formsContext,
                    selectedBancos: selectedBancosContext,
                    mediaMetadata: mediaMetadataContext,
                    supabaseUrl: import.meta.env.VITE_SUPABASE_URL || '',
                    supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
                    baseUrl: API_BASE_URL,
                    projectId: project.id,
                    storeSettings: storeSettingsContext,
                    hasProductTemplate: !!productTemplate,
                    storeModuleActive,
                    storeApiBaseUrl: import.meta.env.VITE_API_BASE_URL || ''
                });
                await addFileIfChanged(`${product.slug}.html`, localize(html));
            }
        }

        // Generate sitemap.xml (only on full publish, not single page)
        if (!singlePageId && project.domain) {
            const baseUrl = `https://${project.domain}`;
            const today = new Date().toISOString().split('T')[0];
            const sitemapEntries = pagesToPublish
                .filter(p => p.seo_settings?.in_sitemap !== false)
                .map(p => {
                    const isHome = p.slug === 'index' || p.slug === 'home';
                    const loc = isHome ? `${baseUrl}/` : `${baseUrl}/${p.slug}.html`;
                    return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>${isHome ? '1.0' : '0.8'}</priority>\n  </url>`;
                });
            await addFileIfChanged('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapEntries.join('\n')}\n</urlset>`);
        }

        // Generate robots.txt (always, even on single page publish)
        const robotsDomain = project.domain ? `https://${project.domain}` : '';
        await addFileIfChanged('robots.txt', `User-agent: *\nAllow: /\n${robotsDomain ? `Sitemap: ${robotsDomain}/sitemap.xml\n` : ''}`);

        // Add Configuration
        await addFileIfChanged('.htaccess', `DirectoryIndex index.html\nErrorDocument 404 /index.html\n<IfModule mod_rewrite.c>\n  RewriteEngine On\n  RewriteRule ^index\\.html$ - [L]\n  RewriteRule ^robots\\.txt$ - [L]\n  RewriteRule ^sitemap\\.xml$ - [L]\n  RewriteCond %{REQUEST_FILENAME} !-f\n  RewriteCond %{REQUEST_FILENAME} !-d\n  RewriteRule . /index.html [L]\n</IfModule>`);

        reportProgress(78, 'Finalizando arquivos do site (sitemap, robots.txt)...');

        // 4. Send to Backend for Local File System Upload
        const token = localStorage.getItem('auth_token');

        // Base64 encode files to bypass ModSecurity WAF rules on aggressive hosts
        const safeFiles = files.map(f => ({
            ...f,
            content: btoa(unescape(encodeURIComponent(f.content))),
            encoded: true
        }));

        reportProgress(85, 'Enviando arquivos para o servidor...');

        const response = await fetch(`${API_BASE_URL}/api/publish/local`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...(token ? { 'Authorization': `Bearer ${token}` } : {})
            },
            body: JSON.stringify({
                domain: project.domain,
                projectId: project.id,
                files: safeFiles,
                assets: assetsToSend,
                isFullPublish: !singlePageId,
                // `files` may now only be the changed subset — the backend's orphan
                // cleanup on a full publish needs the complete expected file list
                // separately, or it would delete every unchanged page by mistake.
                expectedFileNames
            })
        });

        const result = await response.json();
        if (!result.success) throw new Error(result.message);

        reportProgress(92, 'Sincronizando backup em nuvem...');

        // 5. Mirror the published output to Supabase Storage.
        // public_html/clientes/<domain> lives only on the Hostinger server's disk and
        // gets wiped on every redeploy/reinstall of the app. This copy in Storage lets
        // the server restore itself on boot instead of losing published client sites.
        // Skipped for test projects — no reason to back up throwaway content.
        try {
            if (!project.is_test) {
                const contentTypeFor = (name) => {
                    if (name.endsWith('.html')) return 'text/html';
                    if (name.endsWith('.xml')) return 'application/xml';
                    if (name.endsWith('.txt')) return 'text/plain';
                    return 'text/plain';
                };

                for (const file of files) {
                    const blob = new Blob([file.content], { type: contentTypeFor(file.name) });
                    await api.storage.from('published-sites').upload(`${cleanDomain}/${file.name}`, blob, {
                        upsert: true,
                        contentType: contentTypeFor(file.name)
                    });
                }

                for (const asset of assetsToSend) {
                    if (!asset?.name || !asset?.content) continue;
                    const assetBlob = await (await fetch(asset.content)).blob();
                    await api.storage.from('published-sites').upload(`${cleanDomain}/assets/${asset.name}`, assetBlob, {
                        upsert: true,
                        contentType: assetBlob.type || 'application/octet-stream'
                    });
                }
            }
            // Manifest is only trustworthy once everything above (disk write + Storage
            // mirror) actually succeeded — if either failed, leave it stale so the next
            // publish attempt naturally retries whatever didn't make it live, instead of
            // wrongly believing it's already up to date.
            if (!project.is_test) {
                try {
                    await saveManifest(cleanDomain, {
                        files: { ...manifest.files, ...newFileHashes },
                        assets: { ...manifest.assets, ...newAssetSignatures }
                    });
                } catch (manifestError) {
                    console.warn('Falha ao salvar o manifest de publicação:', manifestError.message);
                }
            }
        } catch (mirrorError) {
            console.warn('Falha ao espelhar site publicado no Supabase Storage:', mirrorError.message);
        }

        // 6. Trigger DB Synchronization
        if (project.db_host) {
            await fetch(`${API_BASE_URL}/api/db/sync`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
                },
                body: JSON.stringify({
                    projectId: project.id,
                    host: project.db_host,
                    user: project.db_user,
                    password: project.db_password,
                    database: project.db_name,
                    port: project.db_port
                })
            });
        }

        reportProgress(100, 'Publicação concluída!');

        return { success: true };

    } catch (error) {
        console.error('Publish Service Error:', error);
        return { success: false, message: error.message };
    }
};
