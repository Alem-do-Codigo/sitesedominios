import { renderComponentHtml } from './componentRenderers.js';
import { renderStoreCartRuntime } from './store/runtime.js';
import { getFilenameFromUrl } from './urlUtils.js';
import { resolveFontTokens, getRichTextContentCss } from './fontList.js';

const getImageSeoAttributes = (url, mediaMetadata, altFallback = '') => {
    if (!url) return '';
    const filename = getFilenameFromUrl(url);
    const meta = mediaMetadata?.[filename] || {};
    const alt = meta.alt_text || altFallback || '';
    const title = meta.title || filename || '';
    return `alt="${alt.replace(/"/g, '&quot;')}" title="${title.replace(/"/g, '&quot;')}"`;
};

const hexToRgba = (hex, opacityPercent) => {
    if (!hex) return "rgba(255, 255, 255, 1)";
    let c = hex.replace("#", "");
    if (c.length === 3) {
        c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
    }
    if (c.length !== 6) return "rgba(255, 255, 255, 1)";
    const r = parseInt(c.substring(0, 2), 16);
    const g = parseInt(c.substring(2, 4), 16);
    const b = parseInt(c.substring(4, 6), 16);
    const a = (opacityPercent !== undefined ? opacityPercent : 100) / 100;
    return `rgba(${r}, ${g}, ${b}, ${a})`;
};

export const generateHTML = (sectionsData, menus = {}, context = {}) => {
    // Parse sections if it's a string
    let sections;
    if (typeof sectionsData === 'string') {
        try {
            sections = JSON.parse(sectionsData);
        } catch (e) {
            console.error('Failed to parse sections string:', e);
            return '<div style="padding: 50px; text-align: center; color: red;">Error: Invalid sections data format.</div>';
        }
    } else {
        sections = sectionsData;
    }

    // New format: check if it's the { sections: [...], settings: {...} } format
    if (sections && !Array.isArray(sections) && sections.sections) {
        sections = sections.sections;
    }

    if (!Array.isArray(sections)) {
        console.error('generateHTML: sections is not an array:', sections);
        return '<div style="padding: 50px; text-align: center;">Vazio</div>';
    }

    const { currentPost, posts = [], products = [], popups = [] } = context;
    // O ícone flutuante do carrinho só "fica online" se o módulo Loja Virtual do dono
    // do projeto estiver ativo — ver storeModuleActive em publishService.js. Sem essa
    // flag (chamador não a passou), o padrão é esconder, não mostrar.
    const pageHasStore = !!context.storeModuleActive && Array.isArray(products) && products.length > 0;

    // Helper to extract fonts
    const extractFonts = (sections) => {
        const fonts = new Set();
        sections.forEach(section => {
            if (!section) return;
            // Native blocks fonts
            if (section.blocks) {
                section.blocks.forEach(block => {
                    if (block.styles?.fontFamily) {
                        const family = block.styles.fontFamily.split(',')[0].replace(/['"]/g, '').trim();
                        if (family && family !== 'Inter') fonts.add(family);
                    }
                });
            }
            // Component styles fonts
            if (section.style) {
                ['titleFont', 'subtitleFont', 'descriptionFont', 'bodyFont', 'miniTitleFont', 'menuFontFamily', 'fontFamily', 'ctaTextFont', 'cta2TextFont', 'cardTitleFont', 'cardBodyFont', 'cardBtnFont'].forEach(key => {
                    const f = section.style[key];
                    if (f && f !== 'inherit' && f !== 'Inter' && f !== 'Primary' && f !== 'Secondary') fonts.add(f);
                });
            }
        });
        // "Primary"/"Secondary" nos campos acima são tokens (ver resolveFontTokens) —
        // de propósito excluídos daquele loop porque não são nomes de fonte de verdade.
        // Mas isso não pode significar "esquece essa fonte": é exatamente a fonte de
        // marca do projeto (context.primaryFont/secondaryFont), normalmente a mais usada
        // do site inteiro. Sem incluir aqui, o <link> do Google Fonts nunca a carrega e
        // todo texto que usa "★ Primário"/"★ Secundário" cai pra uma fonte genérica do
        // sistema no site publicado — mesmo aparecendo certinho no editor (que já carrega
        // a lista inteira de fontes pra sua própria UI, então nunca sentiu falta).
        if (context.primaryFont && context.primaryFont !== 'Inter') fonts.add(context.primaryFont);
        if (context.secondaryFont && context.secondaryFont !== 'Inter') fonts.add(context.secondaryFont);
        return Array.from(fonts);
    };

    // Helper to convert camelCase styles to kebab-case CSS string
    const styleToString = (styles) => {
        if (!styles) return '';
        return Object.entries(styles).map(([key, value]) => {
            const cssKey = key.replace(/([A-Z])/g, '-$1').toLowerCase();
            return `${cssKey}:${value}`;
        }).join(';');
    };

    const toKebabCase = (str) => {
        if (!str) return '';
        return str.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
    };

    const normalizeImageUrl = (url) => {
        if (!url) return url;
        if (url.startsWith('data:') || url.startsWith('blob:')) return url;
        if (url.startsWith('http') && !url.includes('localhost') && !url.includes('127.0.0.1')) return url;
        
        const apiUrl = context.baseUrl || context.apiUrl || '';
        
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
    };

    const seoState = { h1Used: false };

    // CSS Collection
    let mobileCSS = '';

    const generateMobileCSS = (id, mobileStyles) => {
        if (!mobileStyles || Object.keys(mobileStyles).length === 0) return;
        const cssProps = styleToString(mobileStyles);
        mobileCSS += `#${id} { ${cssProps} !important; }\n`;
    };

    const getVisibilityClasses = (visibility) => {
        if (!visibility) return '';
        const classes = [];
        if (visibility.desktop === false) classes.push('hidden-desktop');
        if (visibility.mobile === false) classes.push('hidden-mobile');
        return classes.join(' ');
    };

    // Recursive Block Renderer
    const renderBlock = (block) => {
        if (!block) return ''; // Defensivo
        const { marginTop, marginRight, marginBottom, marginLeft, ...visualStyles } = block.styles || {};
        const marginStyle = `margin-top:${marginTop || 0}; margin-right:${marginRight || 0}; margin-bottom:${marginBottom || 0}; margin-left:${marginLeft || 0};`;
        const commonStyle = `${styleToString(visualStyles)}; ${marginStyle}`;
        const visibilityClasses = getVisibilityClasses(block.visibility);

        // Generate Mobile Rules
        generateMobileCSS(block.id, block.mobileStyles);

        let content = '';

        if (block.type === 'container') {
            const isRow = visualStyles?.flexDirection === 'row';
            const containerClass = isRow ? 'display: flex; flex-direction: row;' : 'display: flex; flex-direction: column;';
            content = `
                <div id="${block.id}" class="${visibilityClasses}" style="${commonStyle} ${containerClass} width: 100%;">
                    ${(block.children || []).map(renderBlock).join('')}
                </div>
            `;
        } else if (block.type === 'button') {
            const iconSize = block.styles?.iconSize || '20px';
            const iconGap = block.styles?.iconGap || '8px';
            const iconPosition = block.styles?.iconPosition || 'left';
            const isReverse = iconPosition === 'right';

            let iconHtml = '';
            if (block.contentIconImage) {
                iconHtml = `<img src="${block.contentIconImage}" ${getImageSeoAttributes(block.contentIconImage, context.mediaMetadata, 'Icon')} style="width: ${iconSize}; height: ${iconSize}; object-fit: contain; flex-shrink: 0;" />`;
            } else if (block.contentIconName) {
                iconHtml = `<i data-lucide="${toKebabCase(block.contentIconName)}" style="width: ${iconSize}; height: ${iconSize}; display: inline-block; vertical-align: middle; fill: none;"></i>`;
            }

            const flexStyle = `display: inline-flex; align-items: center; justify-content: center; gap: ${iconGap}; flex-direction: ${isReverse ? 'row-reverse' : 'row'};`;

            let href = block.actionUrl || '#';
            let extraAttrs = '';

            if (block.linkType === 'popup' && block.popupId) {
                href = 'javascript:void(0)';
                extraAttrs = `onclick="openPopup('${block.popupId}')"`;
            }

            content = `
                <a id="${block.id}" href="${href}" ${extraAttrs} class="${visibilityClasses}" style="${commonStyle} ${flexStyle} text-decoration: none;">
                    ${iconHtml}
                    <span>${block.content || 'Button'}</span>
                </a>
            `;
        } else if (block.type === 'image') {
            content = `
            <div id="${block.id}" class="${visibilityClasses}" style="width: 100%;">
                <img src="${normalizeImageUrl(block.content || '')}" style="${commonStyle} display: block; width: ${block.styles?.width || '100%'}; height: ${block.styles?.height || 'auto'}; opacity: ${block.styles?.opacity !== undefined ? block.styles.opacity : 1};" ${getImageSeoAttributes(block.content || '', context.mediaMetadata, 'Block Image')} />
            </div>
            `;
        } else if (block.type === 'video') {
            const controls = block.styles?.controls !== false ? 'controls' : '';
            const autoplay = block.styles?.autoplay ? 'autoplay' : '';
            const loop = block.styles?.loop ? 'loop' : '';
            const muted = (block.styles?.muted || block.styles?.autoplay) ? 'muted' : '';
            content = `
            <div id="${block.id}" class="${visibilityClasses}" style="width: 100%;">
                <video 
                    src="${normalizeImageUrl(block.content || '')}" 
                    ${controls} ${autoplay} ${loop} ${muted}
                    style="${commonStyle} display: block; width: ${block.styles?.width || '100%'}; height: ${block.styles?.height || 'auto'}; opacity: ${block.styles?.opacity !== undefined ? block.styles.opacity : 1};">
                </video>
            </div>
            `;
        } else if (block.type === 'menu-widget' || block.type === 'menu') {
            const menuId = block.content?.menuId;
            const menuData = menus && menuId ? menus[menuId] : null;

            if (menuData && menuData.structure) {
                const items = menuData.structure || [];
                const linksHtml = items.map(link =>
                    `<a href="${link.url}" target="${link.target || '_self'}" style="text-decoration: none; color: ${block.styles?.textColor || '#334155'}; white-space: nowrap; transition: color 0.2s;">${link.label}</a>`
                ).join('');

                const flexDir = block.styles?.flexDirection || 'row';
                const gap = block.styles?.gap || '20px';

                content = `<nav id="${block.id}" class="${visibilityClasses}" style="${commonStyle} display: flex; flex-direction: ${flexDir}; gap: ${gap}; justify-content: ${block.styles?.justifyContent || 'flex-start'}; align-items: center; flex-wrap: wrap;">${linksHtml}</nav>`;
            } else {
                content = `<div id="${block.id}" class="${visibilityClasses}" style="${commonStyle}">Menu</div>`;
            }

        } else if (block.type === 'dynamic-post-title') {
            content = `<h1 id="${block.id}" class="${visibilityClasses}" style="${commonStyle}">${currentPost?.title || 'Título do Post'}</h1>`;

        } else if (block.type === 'dynamic-post-content') {
            const body = currentPost && (typeof currentPost.content === 'string' ? currentPost.content : 'Conteúdo...');
            content = `<div id="${block.id}" class="${visibilityClasses}" style="${commonStyle}">${body}</div>`;

        } else if (block.type === 'dynamic-featured-image') {
            const src = currentPost?.thumbnail_url;
            if (src) {
                content = `
                <div id="${block.id}" class="${visibilityClasses}" style="width: 100%;">
                    <img src="${src}" style="${commonStyle} display: block; width: 100%; height: ${block.styles?.height || 'auto'}; object-fit: ${block.styles?.objectFit || 'cover'}; border-radius: ${block.styles?.borderRadius || '0px'};" ${getImageSeoAttributes(src, context.mediaMetadata, currentPost?.title || '')} />
                </div>`;
            }

        } else if (block.type === 'post-grid') {
            const limit = block.content?.limit || 6;
            const columns = block.content?.columns || 3;
            // Defaults are handled in the extraction below or via CSS fallback if missing
            const showImage = block.content?.showImage !== false;
            const showCategory = block.content?.showCategory !== false; // New config
            const showExcerpt = block.content?.showExcerpt !== false;
            const showDate = block.content?.showDate !== false;
            const buttonText = block.content?.buttonText || 'Ler mais';

            const gridPosts = posts.slice(0, limit);

            // --- Style Extraction & CSS Generation ---
            // Helper to get value or default
            const s = (k, def) => block.styles?.[k] || def;
            const ms = (k, def) => block.mobileStyles?.[k] || s(k, def); // Mobile fallback to desktop

            const id = block.id;
            const cls = `pg-${id}`;

            // 1. Desktop Styles
            const desktopStyles = `
                .${cls} { display: grid; grid-template-columns: repeat(${columns}, minmax(0, 1fr)); gap: ${s('gridRowGap', '24px')} ${s('gridColumnGap', '24px')}; }
                .${cls} .pg-card { 
                    display: flex; flex-direction: column; overflow: hidden; height: 100%;
                    background-color: ${s('cardBgColor', '#ffffff')};
                    border-style: ${s('cardBorderStyle', 'solid')};
                    border-width: ${s('cardBorderWidth', '1px')};
                    border-color: ${s('cardBorderColor', '#e2e8f0')};
                    border-radius: ${s('cardBorderRadius', '12px')};
                    box-shadow: ${s('cardShadow', 'none')};
                    padding: ${s('cardPaddingTop', '24px')} ${s('cardPaddingRight', '24px')} ${s('cardPaddingBottom', '24px')} ${s('cardPaddingLeft', '24px')};
                    text-align: ${s('gridTextAlign', 'left')};
                }
                .${cls} .pg-image-container {
                    margin-bottom: ${s('imageMb', '0px')};
                    border-radius: ${s('imageRadius', '0px')};
                    aspect-ratio: 16/9; width: 100%; position: relative; overflow: hidden;
                    background-color: #f1f5f9;
                }
                .${cls} .pg-image {
                    width: 100%; height: 100%; object-fit: cover; display: block;
                }
                /* Removing hover transform to match Editor simplified look if requested, but keeping for premium feel. 
                   Ensure badge is exactly same style. */
                .${cls} .pg-badge {
                    position: absolute; top: 1rem; left: 1rem; 
                    padding: 0.25rem 0.75rem; font-size: 0.75rem; 
                    font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em;
                    color: white; border-radius: 9999px; box-shadow: 0 1px 2px rgba(0,0,0,0.1); z-index: 10;
                }

                .${cls} .pg-meta {
                    font-size: ${s('metaFontSize', '12px')};
                    font-weight: ${s('metaFontWeight', '400')};
                    color: ${s('metaColor', '#64748b')};
                    margin-bottom: ${s('metaMb', '8px')};
                }
                .${cls} .pg-title {
                    font-family: ${s('titleFontFamily', 'inherit')};
                    font-size: ${s('titleFontSize', '20px')};
                    font-weight: ${s('titleFontWeight', '700')};
                    line-height: ${s('titleLineHeight', '1.2')};
                    color: ${s('titleColor', '#1e293b')};
                    text-transform: ${s('titleTransform', 'none')};
                    letter-spacing: ${s('titleLetterSpacing', 'normal')};
                    margin-top: 0;
                    margin-bottom: ${s('titleMb', '12px')};
                    transition: color 0.2s;
                }
                .${cls} .pg-card:hover .pg-title { color: #2563EB; }
                .${cls} .pg-excerpt {
                    font-family: ${s('excerptFontFamily', 'inherit')};
                    font-size: ${s('excerptFontSize', '14px')};
                    font-weight: ${s('excerptFontWeight', '400')};
                    line-height: ${s('excerptLineHeight', '1.5')};
                    color: ${s('excerptColor', '#475569')};
                    letter-spacing: ${s('excerptLetterSpacing', 'normal')};
                    margin-bottom: ${s('excerptMb', '16px')};
                    flex: 1; /* Push button down */
                }
                .${cls} .pg-btn {
                    display: inline-flex; align-items: center; gap: 0.5rem;
                    text-decoration: none;
                    font-size: ${s('btnFontSize', '14px')};
                    font-weight: ${s('btnFontWeight', '600')};
                    color: ${s('btnColor', '#2563EB')};
                    transition: gap 0.2s;
                }
                .${cls} .pg-btn:hover { gap: 0.75rem; }
            `;

            // 2. Mobile Styles (Appended to mobileCSS which is wrapped in @media max-width: 768px)
            const mRules = `
                .${cls} { grid-template-columns: 1fr !important; gap: ${ms('gridRowGap', '24px')} ${ms('gridColumnGap', '24px')} !important; }
                .${cls} .pg-card {
                    padding: ${ms('cardPaddingTop', '24px')} ${ms('cardPaddingRight', '24px')} ${ms('cardPaddingBottom', '24px')} ${ms('cardPaddingLeft', '24px')} !important;
                }
                .${cls} .pg-image-container { margin-bottom: ${ms('imageMb', '0px')} !important; }
                .${cls} .pg-meta { font-size: ${ms('metaFontSize', '12px')} !important; margin-bottom: ${ms('metaMb', '8px')} !important; }
                .${cls} .pg-title {
                    font-size: ${ms('titleFontSize', '20px')} !important;
                    line-height: ${ms('titleLineHeight', '1.2')} !important;
                    margin-bottom: ${ms('titleMb', '12px')} !important;
                }
                .${cls} .pg-excerpt {
                    font-size: ${ms('excerptFontSize', '14px')} !important;
                    line-height: ${ms('excerptLineHeight', '1.5')} !important;
                    margin-bottom: ${ms('excerptMb', '16px')} !important;
                }
                .${cls} .pg-btn {
                    font-size: ${ms('btnFontSize', '14px')} !important;
                }
            `;
            mobileCSS += mRules;

            if (gridPosts.length > 0) {
                const cardsHtml = gridPosts.map(p => `
                    <div class="pg-card">
                        ${showImage ? `
                            <div class="pg-image-container">
                                ${p.thumbnail_url ? `<img src="${p.thumbnail_url}" ${getImageSeoAttributes(p.thumbnail_url, context.mediaMetadata, p.title)} class="pg-image" />` : ''}
                                ${showCategory && p.categories ? `<span class="pg-badge" style="background-color: ${p.categories.color}">${p.categories.name}</span>` : ''}
                            </div>
                        ` : ''}
                        
                        <div style="flex: 1; display: flex; flex-direction: column;">
                            ${showDate ? `<div class="pg-meta">${new Date(p.published_at || p.created_at).toLocaleDateString()}</div>` : ''}
                            <h3 class="pg-title">${p.title}</h3>
                            ${showExcerpt && p.excerpt ? `<p class="pg-excerpt">${p.excerpt}</p>` : ''}
                            <div style="margin-top: auto;">
                                <a href="${p.slug}.html" class="pg-btn">${buttonText} &rarr;</a>
                            </div>
                        </div>
                    </div>
                `).join('');

                content = `
                    <style>${desktopStyles}</style>
                    <div id="${id}" class="${cls} ${visibilityClasses}" style="${commonStyle} width: 100%;">
                        ${cardsHtml}
                    </div>
                `;
            } else {
                content = `<div id="${block.id}" class="${visibilityClasses}" style="${commonStyle} text-align: center; color: #cbd5e1; padding: 2rem;">Sem posts recentes.</div>`;
            }

        } else if (block.type === 'product-grid') {
            const limit = block.content?.limit || 12;
            const columns = block.content?.columns || 4;
            const filter = block.content?.filter || 'all';
            const showPrice = block.content?.showPrice !== false;
            const buttonText = block.content?.buttonText || 'Comprar';

            // Filter products
            let gridProducts = products.filter(p => p.status === 'active');
            if (filter !== 'all' && filter !== 'featured') {
                gridProducts = gridProducts.filter(p => p.category_id === filter);
            }
            if (filter === 'featured') {
                gridProducts = gridProducts.filter(p => p.featured);
            }
            gridProducts = gridProducts.slice(0, limit);

            // Defaults
            const s = (k, def) => block.styles?.[k] || def;
            const ms = (k, def) => block.mobileStyles?.[k] || s(k, def);

            const id = block.id;
            const cls = `pg-${id}`;
            const btnColor = block.styles?.buttonColor || '#2563EB';

            // Desktop Styles
            const desktopStyles = `
                .${cls} { display: grid; grid-template-columns: repeat(${columns}, minmax(0, 1fr)); gap: 24px; }
                .${cls} .pg-card { 
                    display: flex; flex-direction: column; overflow: hidden; height: 100%;
                    background-color: white; border: 1px solid #e2e8f0; border-radius: 12px;
                    transition: transform 0.3s, box-shadow 0.3s;
                }
                .${cls} .pg-card:hover { transform: translateY(-4px); box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1); }
                .${cls} .pg-image-container {
                    aspect-ratio: 1; width: 100%; position: relative; overflow: hidden; background-color: #f8fafc;
                }
                .${cls} .pg-image {
                    width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.5s;
                }
                .${cls} .pg-card:hover .pg-image { transform: scale(1.05); }
                .${cls} .pg-content { padding: 1rem; display: flex; flex-direction: column; flex: 1; }
                .${cls} .pg-title {
                    font-size: 1rem; font-weight: 500; color: #1e293b; margin: 0 0 0.5rem 0;
                    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
                }
                .${cls} .pg-footer { margin-top: auto; padding-top: 0.5rem; display: flex; justify-content: space-between; align-items: center; }
                .${cls} .pg-price-group { display: flex; flex-direction: column; }
                .${cls} .pg-price { font-weight: 700; color: #0f172a; }
                .${cls} .pg-price-promo { font-size: 0.75rem; color: #94a3b8; text-decoration: line-through; }
                .${cls} .pg-btn {
                    padding: 0.375rem 0.75rem; background-color: ${btnColor}; color: white; border-radius: 0.5rem;
                    text-decoration: none; font-size: 0.875rem; font-weight: 500; transition: opacity 0.2s;
                }
                .${cls} .pg-btn:hover { opacity: 0.9; }
                .${cls} .pg-promo-badge {
                    position: absolute; top: 0.5rem; left: 0.5rem; background-color: #ef4444; color: white;
                    font-size: 0.75rem; font-weight: 700; padding: 0.25rem 0.5rem; border-radius: 9999px;
                }
            `;

            // Mobile Styles
            const mRules = `
                .${cls} { grid-template-columns: 1fr !important; }
            `;
            mobileCSS += mRules;

            const formatMoney = (val) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);
            const attrEsc = (str) => String(str ?? '').replace(/"/g, '&quot;');
            // Same per-store choice as store_virtual in componentRenderers.js — never mix
            // the "Comprar" cart button with marketplace redirect links on the same product.
            const isLojaMode = (context.storeSettings?.store_mode || 'vitrine') === 'loja';

            const renderMarketplaceLinks = (p) => {
                const links = typeof p.dimensions === 'string' ? JSON.parse(p.dimensions || '{}') : (p.dimensions || {});
                const buttons = [];
                if (links.mercadolivre) buttons.push(`<a href="${links.mercadolivre}" target="_blank" style="display:flex; align-items:center; justify-content:center; background:#FFE600; color:#2D3277; padding:8px; border-radius:8px; font-size:12px; font-weight:700; text-decoration:none; margin-bottom:6px;">Mercado Livre</a>`);
                if (links.shopee) buttons.push(`<a href="${links.shopee}" target="_blank" style="display:flex; align-items:center; justify-content:center; background:#EE4D2D; color:#fff; padding:8px; border-radius:8px; font-size:12px; font-weight:700; text-decoration:none; margin-bottom:6px;">Shopee</a>`);
                if (links.aliexpress) buttons.push(`<a href="${links.aliexpress}" target="_blank" style="display:flex; align-items:center; justify-content:center; background:#FF4747; color:#fff; padding:8px; border-radius:8px; font-size:12px; font-weight:700; text-decoration:none; margin-bottom:6px;">AliExpress</a>`);
                if (links.custom_link) buttons.push(`<a href="${links.custom_link}" target="_blank" style="display:flex; align-items:center; justify-content:center; background:#1e293b; color:#fff; padding:8px; border-radius:8px; font-size:12px; font-weight:700; text-decoration:none; margin-bottom:6px;">${links.custom_link_text || 'Ver mais'}</a>`);
                if (buttons.length === 0) return '<div style="text-align:center; font-size:11px; color:#94a3b8; font-style:italic; padding:10px; border:1px dashed #e2e8f0; border-radius:8px;">Produto sob consulta</div>';
                return buttons.join('');
            };

            if (gridProducts.length > 0) {
                const cardsHtml = gridProducts.map(p => {
                    const finalPrice = p.promotional_price > 0 ? p.promotional_price : p.price;
                    const cardImage = (p.images && p.images[0]) || '';
                    return `
                    <div class="pg-card">
                        <div class="pg-image-container">
                            ${cardImage ? `<img src="${cardImage}" ${getImageSeoAttributes(cardImage, context.mediaMetadata, p.title)} class="pg-image" />` : ''}
                            ${p.promotional_price > 0 ? '<span class="pg-promo-badge">PROMO</span>' : ''}
                        </div>
                        <div class="pg-content">
                            <h3 class="pg-title" title="${p.title}">${p.title}</h3>
                            <div class="pg-footer">
                                ${showPrice ? `
                                    <div class="pg-price-group">
                                        ${p.promotional_price > 0 ? `<span class="pg-price-promo">${formatMoney(p.price)}</span>` : ''}
                                        <span class="pg-price">${formatMoney(finalPrice)}</span>
                                    </div>
                                ` : '<div></div>'}
                                ${isLojaMode
                                    ? `<button type="button" class="pg-btn" data-store-add data-product-id="${attrEsc(p.id)}" data-product-title="${attrEsc(p.title)}" data-product-price="${finalPrice}" data-product-image="${attrEsc(cardImage)}">${buttonText}</button>`
                                    : renderMarketplaceLinks(p)}
                            </div>
                        </div>
                    </div>
                `;
                }).join('');

                content = `
                    <style>${desktopStyles}</style>
                    <div id="${id}" class="${cls} ${visibilityClasses}" data-store-grid style="${commonStyle} width: 100%;">
                        ${cardsHtml}
                    </div>
                `;
            } else {
                content = `<div id="${block.id}" class="${visibilityClasses}" data-store-grid style="${commonStyle} text-align: center; padding: 2rem; color: #94a3b8; border: 1px dashed #e2e8f0; border-radius: 8px;">Nenhum produto encontrado.</div>`;
            }

        } else {
            // Text Blocks
            const isTitle = block.subtype === 'title';
            const isSubtitle = block.subtype === 'subtitle';
            let tag = isTitle ? 'h2' : (isSubtitle ? 'p' : 'span');
            
            if (isTitle && !seoState.h1Used) {
                tag = 'h1';
                seoState.h1Used = true;
            }

            let val = block.content;
            if (typeof val === 'object') val = '';
            content = `<${tag} id="${block.id}" class="${visibilityClasses}" style="${commonStyle}">${val || ''}</${tag}>`;
        }

        return content;
    };

    // Section Renderer
    const renderSection = (section) => {
        if (!section) return ''; // Defensivo
        const { background = { type: 'color', imageUrl: '#ffffff', overlayOpacity: 0 }, layout = { align: 'center' }, blocks = [] } = section;

        // Mobile CSS for Section (Sanitized)
        const safeMobileStyles = { ...section.mobileStyles };
        delete safeMobileStyles.height;
        delete safeMobileStyles.maxHeight;
        generateMobileCSS(section.id, safeMobileStyles);
        const visibilityClasses = getVisibilityClasses(section.visibility);

        let backgroundStyle = '';
        if (background.type === 'image') {
            backgroundStyle = `background-image: url('${normalizeImageUrl(background.imageUrl)}'); background-size: cover; background-position: center; background-attachment: ${background.fixed ? 'fixed' : 'scroll'};`;
        } else if (background.type === 'color') {
            backgroundStyle = `background-color: ${background.imageUrl || '#ffffff'};`;
        } else {
            const direction = background.gradientType === 'vertical' ? 'to bottom' : 'to right';
            backgroundStyle = `background: linear-gradient(${direction}, ${background.gradientStartColor}, ${background.gradientEndColor});`;
        }

        // Layout Logic
        const isCentered = layout.align === 'center';
        const hasSideImage = layout.imagePosition !== 'none' && layout.sideImageUrl;
        const isImageRight = layout.imagePosition === 'right';

        // Sanitize Desktop Styles
        const safeStyles = { ...section.styles };
        delete safeStyles.height;
        delete safeStyles.maxHeight;
        const sectionStyles = styleToString(safeStyles);
        const overlayStyle = background.type === 'image' && background.overlayOpacity > 0
            ? `<div style="position: absolute; inset: 0; background-color: ${background.overlayColor || 'black'}; opacity: ${background.overlayOpacity}; pointer-events: none; z-index: 1;"></div>`
            : '';

        // Content Wrapper Logic
        let contentHtml = '';

        // Styles Source: Mobile or Desktop (sectionStyles) or Legacy (styles)
        // Note: htmlGenerator currently generates STATIC HTML. It usually generates for Desktop. 
        // Mobile styles are handled via CSS media queries. 
        // Here we need the base (desktop) styles for the inline style attribute.

        const styles = section.sectionStyles || section.styles || {};

        // Resolve Max Width: prioritize custom style, then layout 'full', then default 1140px
        const maxWidth = styles.maxWidth || (layout?.contentWidth === 'full' ? '100%' : '1140px');

        // Resolve Flex Align: prioritize custom style, then legacy layout align
        const alignItems = styles.alignItems || (isCentered ? 'center' : 'flex-start');
        const gap = styles.gap || '3rem';
        const flexDirection = styles.flexDirection || 'column';

        const blocksHtml = `
            <div style="display: flex; flex-direction: ${flexDirection}; gap: 1rem; align-items: ${alignItems}; width: 100%; max-width: ${maxWidth}; margin: 0 auto;">
                ${blocks.map(renderBlock).join('')}
            </div>
    `;

        if (hasSideImage) {
            const imgHtml = `
        <div style="flex: 1; max-width: 600px; ${isImageRight ? 'order: 2;' : 'order: 1;'}">
            <img src="${layout.sideImageUrl}" ${getImageSeoAttributes(layout.sideImageUrl, context.mediaMetadata, 'Hero Side')} style="width: 100%; height: auto; border-radius: 0.75rem; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25); object-fit: cover;" />
        </div>
    `;
            const textWrapperHtml = `
        <div style="flex: 1; width: 100%; ${isImageRight ? 'order: 1;' : 'order: 2;'}">
            ${blocksHtml}
        </div>
    `;

            contentHtml = `
        <div data-animate style="position: relative; z-index: 10; width: 100%; max-width: ${maxWidth}; margin: 0 auto; padding: 5rem 1.5rem; display: flex; flex-direction: column; md:flex-direction: row; align-items: center; gap: 3rem;">
            <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 3rem; width: 100%;">
                ${isImageRight ? textWrapperHtml + imgHtml : imgHtml + textWrapperHtml}
            </div>
        </div>
    `;
        } else {
            contentHtml = `
        <div data-animate style="position: relative; z-index: 10; width: 100%; max-width: ${maxWidth}; margin: 0 auto; padding-top: ${section.styles?.paddingTop || '5rem'}; padding-bottom: ${section.styles?.paddingBottom || '5rem'}; padding-left: ${section.styles?.paddingLeft || '1.5rem'}; padding-right: ${section.styles?.paddingRight || '1.5rem'}; display: flex; flex-direction: column; align-items: ${alignItems}; gap: ${section.styles?.gap || '3rem'}; ${isCentered ? 'text-align: center;' : ''}">
            <div style="${isCentered ? 'max-width: 56rem;' : 'flex: 1; width: 100%;'}">
                ${blocksHtml}
            </div>
        </div>
    `;
        }

        return `
    <section id="${section.style?.anchor || section.id}" class="${visibilityClasses}" style="${backgroundStyle} ${sectionStyles} position: relative; width: 100%; overflow: hidden;">
        ${overlayStyle}
        ${contentHtml}
    </section>
    `;
    };

    // Generate body content.
    const componentTypes = new Set([
        'header', 'contact_form', 'services', 'divided_services', 'blog', 'gallery', 'faq', 'testimonials',
        'header_group', 'footer_group', 'top_bar', 'navbar', 'store_virtual', 'store_header', 'custom_footer',
        'rich_text', 'article', 'product_detail', 'bancos', 'carrocel_imagens'
    ]);

    const bodyContent = sections.map(sec => {
        if (sec.type && componentTypes.has(sec.type)) {
            // renderComponentHtml places data-animate on the section's inner content
            // wrapper itself (not here) — the section's own background must never be
            // hidden by the reveal animation, only the content inside it.
            const html = renderComponentHtml(sec, { ...context, menus, h1Used: seoState.h1Used });
            if (html.includes('<h1')) seoState.h1Used = true;
            return html;
        }
        return renderSection(sec);
    }).join('');

    // Detect LCP image (first background image in sections) for preload hint
    const findLcpImageUrl = (secs) => {
        for (const sec of secs) {
            if (!sec) continue;
            // Generic sections use section.background.imageUrl
            if (sec.background?.type === 'image' && sec.background?.imageUrl) {
                return normalizeImageUrl(sec.background.imageUrl);
            }
            // Component sections use section.style.backgroundImage
            if (sec.style?.backgroundType === 'image' && sec.style?.backgroundImage) {
                return normalizeImageUrl(sec.style.backgroundImage);
            }
        }
        return null;
    };
    const lcpImageUrl = findLcpImageUrl(sections);

    // Generate Fonts Link
    const usedFonts = extractFonts(sections);
    let googleFontsLink = '';
    if (usedFonts.length > 0) {
        const fontQuery = usedFonts.map(f => `family=${f.replace(/ /g, '+')}:wght@100;200;300;400;500;600;700;800;900`).join('&');
        googleFontsLink = `<link href="https://fonts.googleapis.com/css2?${fontQuery}&display=swap" rel="stylesheet">`;
    }

    // ... (rest of function)

    // Generate Popup HTML
    const popupsMap = (popups || []).reduce((acc, p) => ({ ...acc, [p.id]: p }), {});
    let collectedPopupIds = new Set();

    // Helper to scan for used popups
    const scanBlock = (block) => {
        if (block.type === 'button' && block.linkType === 'popup' && block.popupId) {
            collectedPopupIds.add(block.popupId);
        }
        if (block.children) block.children.forEach(scanBlock);
    };
    sections.forEach(s => {
        if (s && s.blocks) s.blocks.forEach(scanBlock);
        
        // Scan section-level CTA button settings
        if (s && s.data) {
            if (s.data.ctaLinkType === 'popup' && s.data.ctaLinkPopupId) {
                collectedPopupIds.add(s.data.ctaLinkPopupId);
            }
            if (s.data.cta2LinkType === 'popup' && s.data.cta2LinkPopupId) {
                collectedPopupIds.add(s.data.cta2LinkPopupId);
            }
        }
    });

    let popupHtml = '';
    collectedPopupIds.forEach(pid => {
        const popup = popupsMap[pid];
        if (popup && popup.content) {
            let parsedContent = null;
            if (typeof popup.content === 'string') {
                try {
                    parsedContent = JSON.parse(popup.content);
                } catch (e) {
                    console.error("Erro ao fazer parse do popup.content:", e);
                }
            } else {
                parsedContent = popup.content;
            }

            const sectionsArray = Array.isArray(parsedContent) 
                ? parsedContent 
                : (parsedContent?.sections || []);

            if (sectionsArray.length > 0) {
                const settings = parsedContent?.settings || {};
                const pWidth = settings.popupWidth ? `${settings.popupWidth}px` : '32rem';
                const pHeight = settings.popupHeight ? `${settings.popupHeight}px` : 'auto';
                const pBgColor = settings.popupBgColor || '#ffffff';
                const pBgOpacity = settings.popupBgOpacity !== undefined ? settings.popupBgOpacity : 100;
                
                const content = sectionsArray.map(sec => {
                    if (sec && sec.type && componentTypes.has(sec.type)) {
                        return renderComponentHtml(sec, { ...context, menus, h1Used: false });
                    }
                    return renderSection(sec);
                }).join('');

                popupHtml += `
                     <div id="${pid}" class="popup-overlay" style="display: none; position: fixed; inset: 0; z-index: 9999; background: rgba(0,0,0,0.5); align-items: center; justify-content: center; padding: 1rem;" onclick="closePopup(event, '${pid}')">
                         <div class="popup-content" style="background: ${hexToRgba(pBgColor, pBgOpacity)}; border-radius: 0.75rem; position: relative; width: 100%; max-width: ${pWidth}; height: ${pHeight}; max-height: 90vh; overflow: hidden; display: flex; flex-direction: column; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);" onclick="event.stopPropagation()">
                             <button onclick="closePopup(event, '${pid}')" style="position: absolute; top: 0.5rem; right: 0.5rem; padding: 0.25rem; background: #f1f5f9; border-radius: 9999px; border: none; cursor: pointer; display: flex; align-items: center; justify-content: center; z-index: 100;">
                                 <i data-lucide="x" style="width: 1.25rem; height: 1.25rem; color: #64748b; display: inline-block; vertical-align: middle; fill: none;"></i>
                             </button>
                             <div style="width: 100%; height: 100%; overflow-y: auto; overflow-x: hidden; padding-top: 3.5rem; box-sizing: border-box;">${content}</div>
                         </div>
                     </div>
                 `;
            }
        }
    });

    // Global "Documentos Legais" popup (Política de Privacidade / Termos de Uso / Política
    // de Cookies) — qualquer elemento clicável em qualquer seção pode abri-lo chamando
    // window.blxOpenLegal('privacy'|'terms'|'cookies'); usado pelo link de cookies do aviso
    // de LGPD abaixo e pela opção "Documentos Legais" nos seletores de link dos elementos.
    const generateLegalDocsModalHtml = () => {
        const legalLinkColor = context.legalLinkColor || 'inherit';
        const docs = {
            privacy: { title: 'Política de Privacidade', content: context.privacyPolicyContent || '' },
            terms: { title: 'Termos de Uso', content: context.termsOfUseContent || '' },
            cookies: { title: 'Política de Cookies', content: context.cookiePolicyContent || '' },
        };
        const hasAnyContent = Object.values(docs).some(d => d.content.trim());
        if (!hasAnyContent) return '';

        const escAttr = (s) => String(s || '').replace(/"/g, '&quot;');
        const sourcesHtml = Object.entries(docs).map(([key, d]) => `
            <div data-legal-source="${key}" data-legal-title="${escAttr(d.title)}">${resolveFontTokens(d.content, context.primaryFont, context.secondaryFont) || '<p>Conteúdo não configurado.</p>'}</div>
        `).join('');

        return `
        <div id="blx-legal-modal" style="display:none; position:fixed; inset:0; z-index:99999; align-items:center; justify-content:center; background:rgba(0,0,0,0.6); padding:16px;">
            <style>
                #blx-legal-body a { color: ${legalLinkColor}; }
                ${getRichTextContentCss('#blx-legal-body')}
            </style>
            <div style="background:#fff; border-radius:15px; max-width:560px; width:100%; max-height:80vh; overflow-y:auto; overflow-x:hidden; padding:24px; position:relative; box-sizing:border-box;">
                <button id="blx-legal-close" type="button" style="position:absolute; top:12px; right:12px; background:none; border:none; cursor:pointer; font-size:20px; line-height:1; color:#94a3b8;">&times;</button>
                <h3 id="blx-legal-title" style="font-size:18px; font-weight:700; color:#1e293b; margin:0 0 16px;"></h3>
                <div id="blx-legal-body" style="font-size:14px; color:#475569; line-height:1.6; word-break:break-word; overflow-wrap:break-word;"></div>
            </div>
        </div>
        <div style="display:none;">${sourcesHtml}</div>
        <script>
            window.blxOpenLegal = function(doc) {
                var modal = document.getElementById('blx-legal-modal');
                var titleEl = document.getElementById('blx-legal-title');
                var bodyEl = document.getElementById('blx-legal-body');
                var src = document.querySelector('[data-legal-source="' + doc + '"]');
                if (!modal || !bodyEl) return;
                if (titleEl) titleEl.textContent = src ? (src.getAttribute('data-legal-title') || '') : '';
                bodyEl.innerHTML = src ? src.innerHTML : '<p>Conteúdo não configurado.</p>';
                modal.style.display = 'flex';
                if (typeof lucide !== 'undefined') lucide.createIcons();
            };
            (function() {
                var modal = document.getElementById('blx-legal-modal');
                var closeBtn = document.getElementById('blx-legal-close');
                if (!modal) return;
                if (closeBtn) closeBtn.addEventListener('click', function() { modal.style.display = 'none'; });
                modal.addEventListener('click', function(e) { if (e.target === modal) modal.style.display = 'none'; });
            })();
        </script>
        `;
    };
    const legalDocsModalHtml = generateLegalDocsModalHtml();

    // Generate Cookie Consent Banner (LGPD)
    const generateCookieConsentHtml = () => {
        const cc = context.cookieConsent || {};
        if (!cc.enabled) return '';

        const bgColor = cc.bgColor || '#0f172a';
        const borderColor = cc.borderColor || '#f5b400';
        const textColor = cc.textColor || '#ffffff';
        const linkColor = cc.linkColor || borderColor;
        const buttonBgColor = cc.buttonBgColor || '#f5b400';
        const buttonTextColor = cc.buttonTextColor || '#1e293b';
        const policyLinkUrl = cc.policyLinkUrl || '';

        // Se houver conteúdo cadastrado em Configurações > Textos Legais > Política de
        // Cookies, o link abre o popup global de Documentos Legais (window.blxOpenLegal,
        // definido acima). Sem conteúdo, cai pro link externo configurado; sem nenhum dos
        // dois, fica só texto estático.
        const hasCookiePolicyContent = !!(context.cookiePolicyContent || '').trim();

        const policyLinkHtml = hasCookiePolicyContent
            ? `<button type="button" onclick="if(window.blxOpenLegal) blxOpenLegal('cookies');" style="background:none; border:none; padding:0; font:inherit; color:${linkColor}; text-decoration:underline; font-weight:600; cursor:pointer;">Política de Cookies</button>`
            : policyLinkUrl
                ? `<a href="${policyLinkUrl}" target="_blank" rel="noopener" style="color:${linkColor}; text-decoration:underline; font-weight:600;">Política de Cookies</a>`
                : `<span style="color:${linkColor}; font-weight:600;">Política de Cookies</span>`;

        const iconHtml = (size) => cc.iconUrl
            ? `<img src="${normalizeImageUrl(cc.iconUrl)}" style="width:${size}px; height:${size}px; object-fit:contain; border-radius:50%;" alt="Cookies" />`
            : `<i data-lucide="cookie" style="width:${size}px; height:${size}px; display:inline-block; color:${borderColor}; fill:none;"></i>`;

        return `
        <div id="blx-cookie-banner" style="position:fixed; left:0; right:0; bottom:0; z-index:99998; display:none; background:${bgColor}; border-top:2px solid ${borderColor}; color:${textColor}; padding:16px 24px; box-shadow:0 -4px 24px rgba(0,0,0,0.2); font-family:inherit;">
            <div style="max-width:1200px; margin:0 auto; display:flex; align-items:center; gap:16px; flex-wrap:wrap;">
                <div style="width:40px; height:40px; border-radius:50%; background:rgba(255,255,255,0.08); display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                    ${iconHtml(22)}
                </div>
                <p style="flex:1; min-width:240px; margin:0; font-size:14px; line-height:1.5; color:${textColor};">
                    Nós utilizamos cookies essenciais para garantir o funcionamento seguro da plataforma e processamento de pagamentos. Ao continuar, você concorda com nossa ${policyLinkHtml}.
                </p>
                <button id="blx-cookie-accept" type="button" style="background:${buttonBgColor}; color:${buttonTextColor}; border:none; padding:10px 28px; border-radius:8px; font-weight:700; font-size:14px; cursor:pointer; flex-shrink:0; white-space:nowrap;">Entendi</button>
            </div>
        </div>
        <button id="blx-cookie-float" type="button" title="Preferências de cookies" style="position:fixed; left:20px; bottom:20px; z-index:99997; display:none; width:62px; height:62px; background:none; border:none; align-items:center; justify-content:center; cursor:pointer; padding:0; transition:transform 0.2s ease;">
            ${iconHtml(31)}
        </button>
        <style>#blx-cookie-float:hover { transform: scale(1.1); }</style>
        <script>
        (function() {
            var KEY = 'blx_cookie_consent';
            var banner = document.getElementById('blx-cookie-banner');
            var floatBtn = document.getElementById('blx-cookie-float');
            var acceptBtn = document.getElementById('blx-cookie-accept');
            var accepted = false;
            try { accepted = localStorage.getItem(KEY) === 'accepted'; } catch (e) {}

            function showFloat() { if (floatBtn) { floatBtn.style.display = 'flex'; if (typeof lucide !== 'undefined') lucide.createIcons(); } }
            function showBanner() { if (banner) { banner.style.display = 'block'; if (typeof lucide !== 'undefined') lucide.createIcons(); } }

            if (accepted) { showFloat(); } else { showBanner(); }

            if (acceptBtn) acceptBtn.addEventListener('click', function() {
                try { localStorage.setItem(KEY, 'accepted'); } catch (e) {}
                if (banner) banner.style.display = 'none';
                showFloat();
            });
            if (floatBtn) floatBtn.addEventListener('click', function() {
                floatBtn.style.display = 'none';
                showBanner();
            });
        })();
        </script>
        `;
    };
    const cookieConsentHtml = generateCookieConsentHtml();

    // Generate Floating WhatsApp Button
    const generateWhatsappWidgetHtml = () => {
        const wa = context.whatsappWidget || {};
        if (!wa.enabled) return '';
        const digits = (wa.phone || '').replace(/\D/g, '');
        if (!digits) return '';

        // Um ícone próprio enviado em Configurações já é a marca inteira (geralmente já
        // tem seu próprio fundo/forma) — o círculo verde por trás dele só duplicava a
        // decoração. Sem ícone próprio, cai no ícone padrão (branco), que ainda precisa
        // do fundo verde pra não ficar invisível.
        const hasCustomIcon = !!wa.iconUrl;
        const iconHtml = hasCustomIcon
            ? `<img src="${normalizeImageUrl(wa.iconUrl)}" style="width:50px; height:50px; object-fit:contain;" alt="WhatsApp" />`
            : `<i data-lucide="message-circle" style="width:42px; height:42px; display:inline-block; color:#ffffff; fill:none;"></i>`;

        const waLink = wa.message
            ? `https://wa.me/${digits}?text=${encodeURIComponent(wa.message)}`
            : `https://wa.me/${digits}`;

        const waBoxStyle = hasCustomIcon
            ? `position:fixed; right:20px; bottom:20px; z-index:99996; width:74px; height:74px; display:flex; align-items:center; justify-content:center; text-decoration:none; transition:transform 0.2s ease;`
            : `position:fixed; right:20px; bottom:20px; z-index:99996; width:74px; height:74px; border-radius:50%; background:#25D366; display:flex; align-items:center; justify-content:center; box-shadow:0 4px 16px rgba(0,0,0,0.3); text-decoration:none; transition:transform 0.2s ease;`;

        return `
        <a id="blx-whatsapp-float" href="${waLink}" target="_blank" rel="noopener" title="Fale conosco no WhatsApp" style="${waBoxStyle}">
            ${iconHtml}
        </a>
        <style>#blx-whatsapp-float:hover { transform: scale(1.1); }</style>
        `;
    };
    const whatsappWidgetHtml = generateWhatsappWidgetHtml();

    return `
<!DOCTYPE html>
<html lang="pt-BR" style="--primary-color: ${context.primaryColor || '#1b98e0'};">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${context.title || 'Minha Landing Page'}</title>
        <meta name="robots" content="${context.robots || 'index, follow'}">
        ${context.description ? `<meta name="description" content="${context.description}">` : ''}
        ${context.keywords ? `<meta name="keywords" content="${context.keywords}">` : ''}
        ${context.canonicalUrl ? `<link rel="canonical" href="${context.canonicalUrl}">` : ''}
        <meta property="og:type" content="website">
        <meta property="og:title" content="${context.ogTitle || context.title || ''}">
        ${(context.ogDescription || context.description) ? `<meta property="og:description" content="${context.ogDescription || context.description}">` : ''}
        ${context.ogImage ? `<meta property="og:image" content="${context.ogImage}">` : ''}
        ${context.canonicalUrl ? `<meta property="og:url" content="${context.canonicalUrl}">` : ''}
        <meta name="twitter:card" content="summary_large_image">
        <meta name="twitter:title" content="${context.ogTitle || context.title || ''}">
        ${(context.ogDescription || context.description) ? `<meta name="twitter:description" content="${context.ogDescription || context.description}">` : ''}
        ${context.ogImage ? `<meta name="twitter:image" content="${context.ogImage}">` : ''}
        ${lcpImageUrl ? `<link rel="preload" as="image" href="${lcpImageUrl}" fetchpriority="high">` : ''}
        ${context.favicon ? `<link rel="icon" type="image/png" href="${context.favicon}">` : ''}
        ${context.metaPixelId ? `<!-- Meta Pixel Code -->
<script>
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init','${context.metaPixelId}');fbq('track','PageView');
</script>
<noscript><img height="1" width="1" style="display:none"
src="https://www.facebook.com/tr?id=${context.metaPixelId}&ev=PageView&noscript=1"/></noscript>
<!-- End Meta Pixel Code -->` : ''}
        ${context.customCode || ''}
        ${googleFontsLink}
        <style>
            html { line-height: 1.5; }
            body { margin: 0; font-family: 'Inter', system-ui, -apple-system, sans-serif; padding: 0; ${context.pageBgColor ? `background-color: ${context.pageBgColor};` : ''} }
            *, *::before, *::after { box-sizing: border-box; }
            h1, h2, h3, h4, h5, h6 { font-size: inherit; font-weight: inherit; margin: 0; }
            p, blockquote, figure, pre, dl, dd { margin: 0; }
            img { display: block; max-width: 100%; }
            /* Remove any editor-only cursor/outline styles that leak into published HTML */
            section { cursor: auto !important; outline: none !important; }
            [data-type] { cursor: auto !important; outline: none !important; }
            [data-type="button"], [data-type="button2"], a[data-type], button[data-type], [onclick], .popup-content button { cursor: pointer !important; }

            /* ── Scroll Reveal ───────────────────────────── */
            [data-animate] {
              opacity: 0;
              transform: translateY(28px);
              transition: opacity .75s cubic-bezier(.22,1,.36,1), transform .75s cubic-bezier(.22,1,.36,1);
              will-change: opacity, transform;
            }
            [data-animate].blx-in { opacity: 1; transform: translateY(0); }
            /* Stagger: children animate in cascade when parent enters viewport */
            [data-stagger] > * {
              opacity: 0;
              transform: translateY(18px);
              transition: opacity .55s cubic-bezier(.22,1,.36,1), transform .55s cubic-bezier(.22,1,.36,1);
              will-change: opacity, transform;
            }
            [data-stagger].blx-in > *:nth-child(1)      { opacity:1; transform:translateY(0); transition-delay:.00s }
            [data-stagger].blx-in > *:nth-child(2)      { opacity:1; transform:translateY(0); transition-delay:.09s }
            [data-stagger].blx-in > *:nth-child(3)      { opacity:1; transform:translateY(0); transition-delay:.18s }
            [data-stagger].blx-in > *:nth-child(4)      { opacity:1; transform:translateY(0); transition-delay:.27s }
            [data-stagger].blx-in > *:nth-child(5)      { opacity:1; transform:translateY(0); transition-delay:.36s }
            [data-stagger].blx-in > *:nth-child(6)      { opacity:1; transform:translateY(0); transition-delay:.45s }
            [data-stagger].blx-in > *:nth-child(n+7)    { opacity:1; transform:translateY(0); transition-delay:.52s }
            /* Respeita preferência de movimento reduzido */
            @media (prefers-reduced-motion: reduce) {
              [data-animate], [data-stagger] > * {
                transition: none !important; opacity: 1 !important; transform: none !important;
              }
            }
            /* ─────────────────────────────────────────── */

            @keyframes gradientAnimation {
                0% { background-position: 0% 50%; }
                50% { background-position: 100% 50%; }
                100% { background-position: 0% 50%; }
            }

            /* Hide/show helper classes */
            @media (min-width: 769px) {
                .hide-on-desktop { display: none !important; }
                .hidden-desktop  { display: none !important; }
            }
            @media (max-width: 768px) {
                .hide-on-mobile { display: none !important; }
                .hidden-mobile  { display: none !important; }
                ${mobileCSS}
            }
        </style>
    </head>
    <body>
        ${context.bodyCode || ''}
        <main>
            ${bodyContent}
        </main>
        ${popupHtml}
        ${legalDocsModalHtml}
        ${cookieConsentHtml}
        ${whatsappWidgetHtml}
        ${pageHasStore ? renderStoreCartRuntime(context) : ''}
        <script src="https://unpkg.com/lucide@latest"></script>
        <script>
            function initIcons() {
                if (typeof lucide !== 'undefined') {
                    lucide.createIcons();
                } else {
                    setTimeout(initIcons, 100);
                }
            }
            document.addEventListener('DOMContentLoaded', initIcons);
            initIcons();
            
            function openPopup(id) {
                const el = document.getElementById(id);
                if (el) {
                    el.style.display = 'flex';
                    lucide.createIcons();
                }
            }
            
            function closePopup(e, id) {
                if (e) e.preventDefault();
                const el = document.getElementById(id);
                if (el) el.style.display = 'none';
            }

            // ── Gallery lightbox ────────────────────────────────────────────
            function openGalleryLightbox(src) {
                var overlay = document.createElement('div');
                overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.92);z-index:999999;display:flex;align-items:center;justify-content:center;cursor:pointer;backdrop-filter:blur(8px);opacity:0;transition:opacity 0.3s ease;';
                var img = document.createElement('img');
                img.src = src;
                img.style.cssText = 'max-width:92%;max-height:92%;border-radius:12px;box-shadow:0 30px 60px rgba(0,0,0,0.5);transform:scale(0.8);transition:transform 0.4s cubic-bezier(0.175,0.885,0.32,1.275);object-fit:contain;';
                overlay.appendChild(img);
                document.body.appendChild(overlay);
                overlay.offsetHeight; // force reflow
                overlay.style.opacity = '1';
                img.style.transform = 'scale(1)';
                overlay.addEventListener('click', function() {
                    overlay.style.opacity = '0';
                    img.style.transform = 'scale(0.9)';
                    setTimeout(function() { overlay.remove(); }, 300);
                });
            }
            document.addEventListener('click', function(e) {
                var item = e.target.closest('[data-type="gallery-item"]');
                if (item) {
                    var img = item.querySelector('img');
                    if (img) openGalleryLightbox(img.src);
                }
            });

            // ── Scroll Reveal (Blokix) ──────────────────────────────────────
            (function() {
              var obs = new IntersectionObserver(function(entries) {
                entries.forEach(function(e) {
                  if (e.isIntersecting) { e.target.classList.add('blx-in'); obs.unobserve(e.target); }
                });
              }, { threshold: 0.07, rootMargin: '0px 0px -40px 0px' });

              // O rootMargin negativo acima encolhe a "zona de interseção" 40px pra cima
              // do fim real da viewport — de propósito, pra revelar um pouco antes do
              // elemento ficar 100% visível. Mas uma seção curta (ex: barra de copyright)
              // que seja o ÚLTIMO elemento da página cai numa armadilha: no scroll máximo
              // o fim do documento já É o fim da viewport, então essa faixa de 40px nunca
              // entra na zona observável — não há mais como rolar pra "empurrá-la" pra
              // cima. Sem esse fallback, ela ficava presa em opacity:0 pra sempre. Aqui,
              // sempre que o usuário estiver no fim da página (ou a página inteira já
              // cabe na tela, sem scroll), revelamos à força qualquer [data-animate]
              // restante — cobre esse caso sem tirar o efeito de revelar no scroll normal.
              function revealIfAtBottom() {
                var doc = document.documentElement;
                var atBottom = (window.innerHeight + window.scrollY) >= (doc.scrollHeight - 2);
                if (!atBottom) return;
                document.querySelectorAll('[data-animate]:not(.blx-in)').forEach(function(el) {
                  el.classList.add('blx-in');
                  obs.unobserve(el);
                });
              }

              function initReveal() {
                // Auto-detect grid containers inside animated sections → stagger
                document.querySelectorAll('[data-animate]').forEach(function(section) {
                  section.querySelectorAll('div').forEach(function(div) {
                    var s = div.getAttribute('style') || '';
                    if (s.indexOf('grid') !== -1 && div.children.length >= 2) {
                      div.setAttribute('data-stagger', '');
                    }
                  });
                });
                document.querySelectorAll('[data-animate],[data-stagger]').forEach(function(el) {
                  obs.observe(el);
                });
                revealIfAtBottom();
                window.addEventListener('scroll', revealIfAtBottom, { passive: true });
                window.addEventListener('resize', revealIfAtBottom);
              }

              if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', initReveal);
              } else {
                initReveal();
              }
            })();

            // ── FAQ accordion ───────────────────────────────────────────────
            document.addEventListener('DOMContentLoaded', function() {
                document.querySelectorAll('[data-faq-btn]').forEach(function(btn) {
                    btn.addEventListener('click', function() {
                        var answer = this.nextElementSibling;
                        var icon = this.querySelector('svg, i, [class*="icon"], span:last-child');
                        var isOpen = answer && answer.style.display !== 'none';
                        if (answer) answer.style.display = isOpen ? 'none' : 'block';
                        if (icon) icon.style.transform = isOpen ? 'rotate(0deg)' : 'rotate(180deg)';
                        this.setAttribute('data-faq-btn', isOpen ? 'closed' : 'open');
                    });
                });
            });
        </script>
    </body>
</html>`;
};
