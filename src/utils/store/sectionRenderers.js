// Vitrine/loja: geração de HTML dos 3 tipos de seção específicos de loja
// (store_header, store_virtual, product_detail). Extraído de componentRenderers.js
// para isolar o módulo de loja do gerador genérico de seções — cada função aqui
// recebe como parâmetro só as dependências que já eram usadas do escopo de
// renderComponentHtml, sem duplicar nem alterar a lógica original.

export const renderStoreHeaderHtml = ({
    data, style, id, context, textColor, getFontFamily, toKebabCase,
    normalizeImageUrl, getImageSeoAttributes, bgStyle, contentMaxWidth, spacing,
}) => {
    // Search/categories/login/cart only become interactive via renderStoreCartRuntime's
    // shared per-page script (see below) — this branch just emits the markup + data-*
    // hooks that script listens for, same split as store_virtual's "Comprar" buttons.
    const storePageSlug = data.storePageSlug || 'loja';
    const showSearch = data.showSearch !== false;
    const showCategories = data.showCategories !== false;
    const showAuth = data.showAuth !== false;
    const showCart = data.showCart !== false;
    const showCepCheck = data.showCepCheck === true;
    const accentColor = style.accentColor || textColor;

    const cepCheckTextColor = style.cepCheckTextColor || textColor;
    const cepCheckFontWeight = style.cepCheckFontWeight || '600';

    const categoriesTextColor = style.categoriesTextColor || textColor;
    const categoriesFontWeight = style.categoriesFontWeight || '600';
    const categoriesFontFamily = style.categoriesFontFamily ? getFontFamily(style.categoriesFontFamily) : 'inherit';

    const authGreetingColor = style.authGreetingColor || '#64748b';
    const authTextColor = style.authTextColor || textColor;
    const authFontWeight = style.authFontWeight || '700';
    const authFontFamily = style.authFontFamily ? getFontFamily(style.authFontFamily) : 'inherit';
    const authIconBg = style.authIconColor || accentColor;
    const authIconTextColor = style.authIconTextColor || '#ffffff';

    const searchBgColor = style.searchBgColor || '#f8fafc';
    const searchBorderColor = style.searchBorderColor || '#e2e8f0';
    const searchBorderRadius = style.searchBorderRadius || '8px';
    const searchBorderWidth = style.searchBorderWidth || '1px';
    const searchTextColor = style.searchTextColor || textColor;
    const searchPlaceholderColor = style.searchPlaceholderColor || '#94a3b8';
    const searchFontFamily = style.searchFontFamily ? getFontFamily(style.searchFontFamily) : 'inherit';
    const searchFontWeight = style.searchFontWeight || '400';
    const searchInputId = `bkx-search-${id}`;

    const cartIconName = toKebabCase(style.cartIcon || 'ShoppingBag');
    const cartIconSize = style.cartIconSize || 22;

    const logoHtml = data.logoType === 'text'
        ? `<span style="font-size: 22px; font-weight: 800; color: ${textColor};">${data.logoText || 'LOGO'}</span>`
        : (data.logoUrl
            ? `<img src="${normalizeImageUrl(data.logoUrl)}" ${getImageSeoAttributes(data.logoUrl, context.mediaMetadata, 'Logo')} style="height: ${style.logoMaxHeight || 36}px; object-fit: contain;" />`
            : `<span style="font-size: 22px; font-weight: 800; color: ${textColor};">LOGO</span>`);

    const searchHtml = showSearch ? `
        <form data-store-search-form data-type="store-search" data-store-page="${storePageSlug}" style="flex: 1; min-width: 200px; position: relative;">
            <input id="${searchInputId}" type="text" name="q" placeholder="${data.searchPlaceholder || 'O que você procura?'}" style="width: 100%; padding: 10px 36px 10px 12px; border-radius: ${searchBorderRadius}; border: ${searchBorderWidth} solid ${searchBorderColor}; background: ${searchBgColor}; font-size: 14px; font-weight: ${searchFontWeight}; font-family: ${searchFontFamily}; color: ${searchTextColor}; box-sizing: border-box;" />
            <button type="submit" aria-label="Buscar" style="position: absolute; right: 8px; top: 50%; transform: translateY(-50%); background: none; border: none; cursor: pointer; padding: 4px; color: #94a3b8;">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            </button>
            <div data-store-search-results style="display: none; position: absolute; top: 100%; left: 0; right: 0; margin-top: 8px; background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; box-shadow: 0 8px 20px rgba(0,0,0,0.12); z-index: 300; max-height: 360px; overflow-y: auto;"></div>
            <style>#${searchInputId}::placeholder { color: ${searchPlaceholderColor}; opacity: 1; }</style>
        </form>
    ` : '';

    const categoriesHtml = showCategories ? `
        <div data-store-categories data-type="store-categories" data-store-page="${storePageSlug}" style="position: relative;">
            <button type="button" data-store-categories-toggle style="display: flex; align-items: center; gap: 4px; background: none; border: none; cursor: pointer; color: ${categoriesTextColor}; font-size: 14px; font-weight: ${categoriesFontWeight}; font-family: ${categoriesFontFamily}; white-space: nowrap;">
                Categorias
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
            </button>
            <div data-store-categories-list style="display: none; position: absolute; top: 100%; left: 0; margin-top: 8px; min-width: 180px; background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; box-shadow: 0 8px 20px rgba(0,0,0,0.1); padding: 6px 0; z-index: 200;"></div>
        </div>
    ` : '';

    const cepCheckHtml = showCepCheck ? `
        <button type="button" data-store-cep-check data-type="store-cep-check" style="display: flex; align-items: center; gap: 6px; background: none; border: none; cursor: pointer; color: ${cepCheckTextColor}; font-size: 13px; font-weight: ${cepCheckFontWeight}; white-space: nowrap;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
            Verificar CEP
        </button>
    ` : '';

    const authHtml = showAuth ? `
        <button type="button" data-store-account data-type="store-auth" style="display: flex; align-items: center; gap: 10px; background: none; border: none; cursor: pointer; padding: 0; white-space: nowrap;">
            <span style="width: 34px; height: 34px; border-radius: 50%; background: ${authIconBg}; color: ${authIconTextColor}; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            </span>
            <span style="display: flex; flex-direction: column; align-items: flex-start; line-height: 1.3;">
                <span style="font-size: 12px; font-weight: 400; color: ${authGreetingColor}; font-family: ${authFontFamily};">Bem-vindo(a),</span>
                <span data-store-account-label style="font-size: 14px; font-weight: ${authFontWeight}; color: ${authTextColor}; font-family: ${authFontFamily};">Cadastrar ou Entrar</span>
            </span>
        </button>
    ` : '';

    const cartHtml = showCart ? `
        <button type="button" data-store-cart-open data-type="store-cart" aria-label="Carrinho" style="position: relative; background: none; border: none; cursor: pointer; flex-shrink: 0; display: flex; align-items: center;">
            <i data-lucide="${cartIconName}" style="width: ${cartIconSize}px; height: ${cartIconSize}px; color: ${accentColor}; stroke: ${accentColor}; display: inline-block; vertical-align: middle; fill: none;"></i>
            <span data-store-cart-count style="display:none; position: absolute; top: -6px; right: -8px; background: #ef4444; color: #fff; font-size: 10px; font-weight: 700; border-radius: 9px; min-width: 18px; height: 18px; align-items: center; justify-content: center; padding: 0 4px;">0</span>
        </button>
    ` : '';

    const stickyStyle = style.sticky !== false ? 'position: sticky; top: 0; z-index: 100;' : '';

    return `
        <div id="${style.anchor || id}" style="${bgStyle} ${stickyStyle} ${spacing}">
            <div style="max-width: ${contentMaxWidth}; margin: 0 auto; display: flex; align-items: center; gap: 24px; flex-wrap: wrap;">
                <div style="flex-shrink: 0;">${logoHtml}</div>
                ${searchHtml}
                ${categoriesHtml}
                ${cepCheckHtml}
                ${authHtml}
                ${cartHtml}
            </div>
        </div>
    `;
};

export const renderStoreVirtualHtml = ({ data, style, id, getFontFamily, escAttr }) => {
    const count = data.count || 8;
    const filter = data.filter || 'all';
    const btnColor = style.accentColor || '#385090';
    const showDiscountBadge = data.showDiscountBadge !== false;
    const showTag = data.showTag !== false;
    const showBrand = data.showBrand === true;
    const showOldPrice = data.showOldPrice !== false;

    // Card look & feel (border/shadow/padding/typography/button) is fully
    // customizable via the "Card do Produto" element — serialized once as JSON
    // into a data-attribute so the runtime script can apply it without needing
    // a data-* attribute per field. The button's :hover state can't be expressed
    // as an inline style, so it's the one part baked into a real <style> tag here,
    // scoped to this section's own button class (same pattern as .divided-card-${id}).
    const shadowMap = { none: 'none', sm: '0 1px 3px rgba(0,0,0,0.08)', md: '0 4px 12px rgba(0,0,0,0.08)', lg: '0 8px 24px rgba(0,0,0,0.12)' };
    const btnClass = `bkx-card-btn-${id}`;
    const cardStyleObj = {
        borderWidth: style.productCardBorderWidth,
        borderColor: style.productCardBorderColor,
        borderRadius: style.productCardBorderRadius,
        shadow: shadowMap[style.productCardShadow] || shadowMap.none,
        paddingTop: style.productCardPaddingTop,
        paddingRight: style.productCardPaddingRight,
        paddingBottom: style.productCardPaddingBottom,
        paddingLeft: style.productCardPaddingLeft,
        titleFont: getFontFamily(style.productCardTitleFont), titleWeight: style.productCardTitleWeight, titleColor: style.productCardTitleColor,
        brandFont: getFontFamily(style.productCardBrandFont), brandWeight: style.productCardBrandWeight, brandColor: style.productCardBrandColor,
        oldPriceFont: getFontFamily(style.productCardOldPriceFont), oldPriceWeight: style.productCardOldPriceWeight, oldPriceColor: style.productCardOldPriceColor,
        priceFont: getFontFamily(style.productCardPriceFont), priceWeight: style.productCardPriceWeight, priceColor: style.productCardPriceColor,
        btnClass,
        btnFont: getFontFamily(style.productCardBtnFont), btnWeight: style.productCardBtnWeight, btnSize: style.productCardBtnSize,
        btnRadius: style.productCardBtnRadius,
        btnPaddingTop: style.productCardBtnPaddingTop, btnPaddingRight: style.productCardBtnPaddingRight, btnPaddingBottom: style.productCardBtnPaddingBottom, btnPaddingLeft: style.productCardBtnPaddingLeft,
        btnBorderWidth: style.productCardBtnBorderWidth, btnBorderColor: style.productCardBtnBorderColor,
        btnTextColor: style.productCardBtnTextColor, btnBgColor: style.productCardBtnBgColor,
    };
    const cardStyleJson = escAttr(JSON.stringify(cardStyleObj));
    const btnHoverBorderWidth = style.productCardBtnHoverBorderWidth || style.productCardBtnBorderWidth || '0px';
    const btnHoverBorderColor = style.productCardBtnHoverBorderColor || style.productCardBtnBorderColor || 'transparent';
    const btnHoverColor = style.productCardBtnHoverColor || style.productCardBtnTextColor || '#ffffff';
    const btnHoverBgColor = style.productCardBtnHoverBgColor || style.productCardBtnBgColor || btnColor;
    const btnHoverStyleTag = `<style>.${btnClass}:hover { border-width: ${btnHoverBorderWidth} !important; border-color: ${btnHoverBorderColor} !important; color: ${btnHoverColor} !important; background: ${btnHoverBgColor} !important; }</style>`;

    // auto-fill (not auto-fit) so a single product keeps its card width instead of
    // stretching to fill the whole row when there aren't enough items to fill it.
    const gridColsClass = `display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 24px; width: 100%;`;

    let innerHtml = '';

    // Products are NOT baked into the HTML at publish time anymore — the shared
    // store runtime script (renderStoreCartRuntime) fetches them live from Supabase
    // on page load using the data-* attributes below, so new/edited products show
    // up immediately without needing to republish the site.
    if (data.showSidebarFilters) {
        const filterGroupHtml = (key, label, extraBodyStyle = '') => `
            <div data-catalog-filter-group="${key}" style="border-bottom: 1px solid #e2e8f0; padding: 16px 0;">
                <button type="button" data-catalog-toggle style="width: 100%; display: flex; justify-content: space-between; align-items: center; background: none; border: none; cursor: pointer; padding: 0; font-size: 14px; font-weight: 700; color: #1e293b;">
                    ${label}
                    <span data-catalog-chevron style="display: inline-flex; transition: transform .15s;">&#9650;</span>
                </button>
                <div data-catalog-body style="margin-top: 14px; ${extraBodyStyle}">
                    <div data-catalog-options></div>
                </div>
            </div>
        `;

        innerHtml = `
            <div style="width: 100%;">
                ${btnHoverStyleTag}
                <div data-store-catalog data-card-style="${cardStyleJson}" data-store-catalog-btn-color="${escAttr(btnColor)}" data-store-catalog-show-discount="${showDiscountBadge}" data-store-catalog-show-tag="${showTag}" data-store-catalog-show-brand="${showBrand}" data-store-catalog-show-old-price="${showOldPrice}" style="display: flex; gap: 32px; align-items: flex-start; width: 100%;">
                    <aside style="width: 240px; flex-shrink: 0;">
                        ${filterGroupHtml('tags', 'Destaques')}
                        <div data-catalog-filter-group="price" style="border-bottom: 1px solid #e2e8f0; padding: 16px 0;">
                            <button type="button" data-catalog-toggle style="width: 100%; display: flex; justify-content: space-between; align-items: center; background: none; border: none; cursor: pointer; padding: 0; font-size: 14px; font-weight: 700; color: #1e293b;">
                                Preço
                                <span data-catalog-chevron style="display: inline-flex; transition: transform .15s;">&#9650;</span>
                            </button>
                            <div data-catalog-body style="margin-top: 14px;">
                                <div style="display: flex; gap: 8px; margin-bottom: 10px;">
                                    <div style="flex: 1;">
                                        <label style="display: block; font-size: 11px; color: #94a3b8; margin-bottom: 4px;">Mínimo</label>
                                        <input type="text" inputmode="numeric" placeholder="0,00" data-catalog-price-min style="width: 100%; padding: 8px; border: 1px solid #e2e8f0; border-radius: 6px; font-size: 13px; box-sizing: border-box;" />
                                    </div>
                                    <div style="flex: 1;">
                                        <label style="display: block; font-size: 11px; color: #94a3b8; margin-bottom: 4px;">Máximo</label>
                                        <input type="text" inputmode="numeric" placeholder="0,00" data-catalog-price-max style="width: 100%; padding: 8px; border: 1px solid #e2e8f0; border-radius: 6px; font-size: 13px; box-sizing: border-box;" />
                                    </div>
                                </div>
                                <button type="button" data-catalog-apply-price style="width: 100%; padding: 9px; border-radius: 999px; border: 1px solid #cbd5e1; background: #fff; font-size: 13px; font-weight: 700; cursor: pointer; color: #1e293b;">Aplicar</button>
                            </div>
                        </div>
                        ${filterGroupHtml('brand', 'Marca', 'max-height:190px; overflow-y:auto; padding-right:4px;')}
                        ${filterGroupHtml('category', 'Categoria', 'max-height:190px; overflow-y:auto; padding-right:4px;')}
                    </aside>
                    <div style="flex: 1; min-width: 0;">
                        <div style="display: flex; justify-content: flex-end; margin-bottom: 20px; position: relative;">
                            <button type="button" data-catalog-sort-toggle style="display: flex; align-items: center; gap: 8px; padding: 8px 14px; border-radius: 999px; border: 1px solid #e2e8f0; background: #fff; font-size: 13px; font-weight: 600; color: #1e293b; cursor: pointer;">
                                <span style="color: #94a3b8; font-weight: 400;">Ordenado por</span> <span data-catalog-sort-label>Relevância</span> <span>&#9660;</span>
                            </button>
                            <div data-catalog-sort-menu style="display: none; position: absolute; top: 100%; right: 0; margin-top: 6px; background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; box-shadow: 0 8px 20px rgba(0,0,0,.1); z-index: 20; min-width: 160px; overflow: hidden;">
                                <button type="button" data-catalog-sort-option="relevancia" style="display: block; width: 100%; text-align: left; padding: 10px 14px; font-size: 13px; border: none; background: #fff; color: #1e293b; cursor: pointer;">Relevância</button>
                                <button type="button" data-catalog-sort-option="menor_preco" style="display: block; width: 100%; text-align: left; padding: 10px 14px; font-size: 13px; border: none; background: #fff; color: #1e293b; cursor: pointer;">Menor preço</button>
                                <button type="button" data-catalog-sort-option="maior_preco" style="display: block; width: 100%; text-align: left; padding: 10px 14px; font-size: 13px; border: none; background: #fff; color: #1e293b; cursor: pointer;">Maior preço</button>
                            </div>
                        </div>
                        <div data-catalog-grid style="${gridColsClass}">
                            <div style="grid-column: 1/-1; text-align: center; padding: 40px; color: #94a3b8;">Carregando produtos...</div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    } else {
        innerHtml = `
            <div style="width: 100%;">
                ${btnHoverStyleTag}
                <div data-store-grid data-store-grid-dynamic data-card-style="${cardStyleJson}" data-store-grid-filter="${escAttr(filter)}" data-store-grid-count="${count}" data-store-grid-btn-color="${escAttr(btnColor)}" data-store-grid-show-discount="${showDiscountBadge}" data-store-grid-show-tag="${showTag}" data-store-grid-show-brand="${showBrand}" data-store-grid-show-old-price="${showOldPrice}" style="${gridColsClass}">
                    <div style="grid-column: 1/-1; text-align: center; padding: 40px; color: #94a3b8;">Carregando produtos...</div>
                </div>
            </div>
        `;
    }

    return innerHtml;
};

export const renderProductDetailHtml = ({ data, style, id, context, textColor, getFontFamily, getImageSeoAttributes, escAttr }) => {
    // context.currentProduct is only present when this template is being rendered
    // once-per-product at publish time (see publishService.js) — while designing the
    // template itself, it's empty and these sample data.* fields act as a placeholder.
    const product = context.currentProduct || {};
    const title = product.title || data.title || 'Nome do Produto';
    const description = product.description || data.content || '';
    const sectionUid = id.replace(/[^a-zA-Z0-9_-]/g, '');

    const images = (product.images && product.images.length > 0) ? product.images : (data.imageUrl ? [data.imageUrl] : []);
    const mainImage = images[0] || 'https://placehold.co/600x600/e2e8f0/94a3b8?text=Produto';

    const hasPromo = product.promotional_price > 0;
    const price = hasPromo ? product.promotional_price : product.price;
    const formatMoney = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);

    const accentColor = style.accentColor || '#385090';
    const isLojaMode = (context.storeSettings?.store_mode || 'vitrine') === 'loja';
    const links = typeof product.dimensions === 'string' ? JSON.parse(product.dimensions || '{}') : (product.dimensions || {});
    const hasAnyLink = links.mercadolivre || links.shopee || links.aliexpress || links.custom_link;

    const buyBtn = isLojaMode ? `
        <button type="button" data-store-add data-product-id="${escAttr(product.id)}" data-product-title="${escAttr(title)}" data-product-price="${price}" data-product-image="${escAttr(mainImage)}" style="display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; border: none; cursor: pointer; background: ${accentColor}; color: white; padding: 14px; border-radius: 8px; font-size: 15px; font-weight: 700; margin-top: 8px;">
            ${data.buttonText || 'Comprar'}
        </button>` : '';

    const mlBtn = (!isLojaMode && links.mercadolivre) ? `<a href="${links.mercadolivre}" target="_blank" style="display: flex; align-items: center; justify-content: center; gap: 8px; background: #FFE600; color: #2D3277; padding: 12px; border-radius: 8px; font-size: 14px; font-weight: 700; text-decoration: none; margin-top: 8px;">Mercado Livre</a>` : '';
    const shopeeBtn = (!isLojaMode && links.shopee) ? `<a href="${links.shopee}" target="_blank" style="display: flex; align-items: center; justify-content: center; gap: 8px; background: #EE4D2D; color: white; padding: 12px; border-radius: 8px; font-size: 14px; font-weight: 700; text-decoration: none; margin-top: 8px;">Shopee</a>` : '';
    const aliBtn = (!isLojaMode && links.aliexpress) ? `<a href="${links.aliexpress}" target="_blank" style="display: flex; align-items: center; justify-content: center; gap: 8px; background: #FF4747; color: white; padding: 12px; border-radius: 8px; font-size: 14px; font-weight: 700; text-decoration: none; margin-top: 8px;">AliExpress</a>` : '';
    const customBtn = (!isLojaMode && links.custom_link) ? `<a href="${links.custom_link}" target="_blank" style="display: flex; align-items: center; justify-content: center; gap: 8px; background: #1e293b; color: white; padding: 12px; border-radius: 8px; font-size: 14px; font-weight: 700; text-decoration: none; margin-top: 8px;">${links.custom_link_text || 'Ver mais'}</a>` : '';
    const noLinkPlaceholder = (!isLojaMode && !hasAnyLink) ? `<div style="text-align: center; font-size: 13px; color: #94a3b8; font-style: italic; padding: 14px; border: 1px dashed #e2e8f0; border-radius: 8px; margin-top: 8px;">Produto sob consulta</div>` : '';

    const thumbsHtml = images.length > 1 ? `
        <div style="display: flex; gap: 10px; margin-top: 12px; flex-wrap: wrap;">
            ${images.map(img => `
                <button type="button" onclick="var m=document.getElementById('pd-main-${sectionUid}'); if(m) m.src='${img}';" style="width: 64px; height: 64px; border-radius: 8px; overflow: hidden; border: 1px solid #e2e8f0; padding: 0; cursor: pointer; flex-shrink: 0; background: #f8fafc;">
                    <img src="${img}" style="width: 100%; height: 100%; object-fit: cover;" />
                </button>
            `).join('')}
        </div>` : '';

    return `
        <div style="display: flex; gap: 48px; flex-wrap: wrap; align-items: flex-start; max-width: ${style.maxWidth || 1140}px; margin: 0 auto; width: 100%;">
            <div style="flex: 1 1 380px; min-width: 300px;">
                <div style="aspect-ratio: 1/1; border-radius: 12px; overflow: hidden; background: #f8fafc;">
                    <img id="pd-main-${sectionUid}" src="${mainImage}" ${getImageSeoAttributes(mainImage, context.mediaMetadata, title)} style="width: 100%; height: 100%; object-fit: cover;" />
                </div>
                ${thumbsHtml}
            </div>
            <div style="flex: 1 1 380px; min-width: 300px;">
                <h1 style="font-size: 30px; font-weight: 800; line-height: 1.2; color: ${textColor}; margin: 0 0 16px; font-family: ${getFontFamily(style.fontFamily)};">${title}</h1>
                ${!product.price_on_request ? `
                    <div style="margin-bottom: 20px;">
                        ${hasPromo ? `<span style="display: block; font-size: 14px; color: #94a3b8; text-decoration: line-through;">${formatMoney(product.price)}</span>` : ''}
                        <span style="font-size: 30px; font-weight: 700; color: ${textColor};">${formatMoney(price)}</span>
                    </div>
                ` : ''}
                <div style="font-size: 15px; line-height: 1.7; color: ${textColor}; opacity: 0.85; margin-bottom: 20px; white-space: pre-wrap; font-family: ${getFontFamily(style.fontFamily)};">${description}</div>
                ${buyBtn}${mlBtn}${shopeeBtn}${aliBtn}${customBtn}${noLinkPlaceholder}
            </div>
        </div>
    `;
};
