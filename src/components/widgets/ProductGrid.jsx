import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { ShoppingCart } from 'lucide-react';
import { normalizeImageUrl } from '../../utils/urlUtils';
import LoadingSpinner from '../LoadingSpinner';

const SHADOW_MAP = {
    none: 'none',
    sm: '0 1px 3px rgba(0,0,0,0.08)',
    md: '0 4px 12px rgba(0,0,0,0.08)',
    lg: '0 8px 24px rgba(0,0,0,0.12)',
};

// "Primary"/"Secondary" are placeholders for the project's actual chosen fonts —
// resolved here the same way SectionRenderer.jsx does for every other element.
const resolveFontFamily = (name, primaryFont = 'Roboto', secondaryFont = 'Roboto') => {
    if (!name || name === 'inherit') return undefined;
    let fontName = name;
    if (name === 'Primary') fontName = primaryFont;
    if (name === 'Secondary') fontName = secondaryFont;
    return `'${fontName}', sans-serif`;
};

const BuyButton = ({ cardStyle = {}, fallbackBg, primaryFont, secondaryFont }) => {
    const [hovered, setHovered] = useState(false);
    const base = {
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', width: '100%',
        border: 'none', cursor: 'pointer', marginBottom: '8px',
        fontFamily: resolveFontFamily(cardStyle.productCardBtnFont, primaryFont, secondaryFont),
        fontWeight: cardStyle.productCardBtnWeight || '700',
        fontSize: cardStyle.productCardBtnSize || '13px',
        borderRadius: cardStyle.productCardBtnRadius || '8px',
        borderWidth: cardStyle.productCardBtnBorderWidth || '0px',
        borderStyle: 'solid',
        borderColor: cardStyle.productCardBtnBorderColor || 'transparent',
        color: cardStyle.productCardBtnTextColor || '#ffffff',
        background: cardStyle.productCardBtnBgColor || fallbackBg,
        paddingTop: cardStyle.productCardBtnPaddingTop || '10px',
        paddingRight: cardStyle.productCardBtnPaddingRight || '10px',
        paddingBottom: cardStyle.productCardBtnPaddingBottom || '10px',
        paddingLeft: cardStyle.productCardBtnPaddingLeft || '10px',
    };
    const hoverOverrides = hovered ? {
        borderWidth: cardStyle.productCardBtnHoverBorderWidth || base.borderWidth,
        borderColor: cardStyle.productCardBtnHoverBorderColor || base.borderColor,
        color: cardStyle.productCardBtnHoverColor || base.color,
        background: cardStyle.productCardBtnHoverBgColor || base.background,
    } : {};

    return (
        <button
            type="button"
            style={{ ...base, ...hoverOverrides }}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
        >
            Comprar
        </button>
    );
};

const ProductGrid = ({ projectId, filter = 'all', limit = 12, columns = 4, showPrice = true, buttonColor = '#2563EB', buttonText = 'Comprar', showDiscountBadge = true, showTag = true, showBrand = false, showOldPrice = true, products: productsProp, cardStyle = {}, primaryFont, secondaryFont }) => {
    // The editor preview doesn't know the store's real mode by default — fetched so the
    // "Comprar" cart button (loja mode) shows here too, matching the published site,
    // instead of always falling back to the vitrine-mode marketplace links.
    const [storeMode, setStoreMode] = useState('vitrine');
    useEffect(() => {
        api.from('store_settings').select('store_mode').eq('project_id', projectId).single()
            .then(({ data }) => { if (data?.store_mode) setStoreMode(data.store_mode); })
            .catch(() => {});
    }, [projectId]);
    const isLojaMode = storeMode === 'loja';

    const cardWrapperStyle = {
        borderWidth: cardStyle.productCardBorderWidth || '1px',
        borderColor: cardStyle.productCardBorderColor || '#e2e8f0',
        borderStyle: 'solid',
        borderRadius: cardStyle.productCardBorderRadius || '12px',
        boxShadow: SHADOW_MAP[cardStyle.productCardShadow] || SHADOW_MAP.none,
    };
    const contentStyle = {
        paddingTop: cardStyle.productCardPaddingTop,
        paddingRight: cardStyle.productCardPaddingRight,
        paddingBottom: cardStyle.productCardPaddingBottom,
        paddingLeft: cardStyle.productCardPaddingLeft,
    };
    const textStyleFor = (prefix, fallbackWeight, fallbackColor) => ({
        fontFamily: resolveFontFamily(cardStyle[`${prefix}Font`], primaryFont, secondaryFont),
        fontWeight: cardStyle[`${prefix}Weight`] || fallbackWeight,
        color: cardStyle[`${prefix}Color`] || fallbackColor,
    });
    // When `productsProp` is provided (e.g. by StoreCatalog, which already fetched and
    // filtered the full catalog), this component just renders it instead of fetching —
    // that's how the sidebar-filtered catalog reuses this same card markup.
    const usesExternalProducts = productsProp !== undefined;
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(!usesExternalProducts);

    useEffect(() => {
        if (usesExternalProducts) return;
        fetchProducts();
    }, [projectId, filter, limit, usesExternalProducts]);

    const fetchProducts = async () => {
        try {
            let query = api
                .from('products')
                .select('*, categories(name), brands(name), product_tags(tags(name,color))')
                .eq('project_id', projectId)
                .eq('status', 'active')
                .limit(limit);

            if (filter !== 'all' && filter !== 'featured') {
                // If filter is a category ID
                query = query.eq('category_id', filter);
            }

            if (filter === 'featured') {
                query = query.eq('featured', true);
            }

            const { data, error } = await query.order('created_at', { ascending: false });

            if (error) throw error;
            setProducts(data || []);
        } catch (error) {
            console.error('Error fetching widget products:', error);
        } finally {
            setLoading(false);
        }
    };

    const displayProducts = usesExternalProducts ? productsProp : products;

    if (loading) return <div className="p-8 flex justify-center"><LoadingSpinner size="sm" /></div>;

    if (displayProducts.length === 0) {
        return <div className="p-8 text-center text-slate-400 bg-slate-50 rounded-lg border border-dashed border-slate-200">Nenhum produto encontrado nesta coleção.</div>;
    }

    // Grid Columns Class Logic
    const gridCols = {
        1: 'grid-cols-1',
        2: 'grid-cols-1 sm:grid-cols-2',
        3: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3',
        4: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4',
    }[columns] || 'grid-cols-4';

    const formatMoney = (val) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

    const getMarketplaceLinks = (product) => {
        try {
            if (typeof product.dimensions === 'string') return JSON.parse(product.dimensions || '{}');
            if (typeof product.dimensions === 'object') return product.dimensions || {};
        } catch (e) { console.error('Error parsing links', e); }
        return {};
    };

    const MarketplaceButton = ({ platform, url }) => {
        if (!url) return null;

        const configs = {
            mercadolivre: {
                label: 'Mercado Livre',
                color: 'bg-[#FFE600] text-[#2D3277]',
                icon: (
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm1 14.5v-1h.5c.276 0 .5-.224.5-.5s-.224-.5-.5-.5H13v-1h1c1.103 0 2 .897 2 2s-.897 2-2 2h-1zm.5-9c.276 0 .5.224.5.5s-.224.5-.5.5H13v1h1.5c1.103 0 2 .897 2 2s-.897 2-2 2h-1.5v2h-1v-2H10c-.552 0-1-.448-1-1s.448-1 1-1h2v-1h-1.5c-1.103 0-2-.897-2-2s.897-2 2-2h1.5v-1h1v1h.5z" />
                    </svg>
                )
            },
            shopee: {
                label: 'Shopee',
                color: 'bg-[#EE4D2D] text-white',
                icon: (
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M18.84 5.38l-4.22-3.17c-.36-.27-.86-.27-1.22 0L9.18 5.38c-.36.27-.51.74-.36 1.15l.59 1.57h5.18l.59-1.57c.15-.41 0-.88-.34-1.15zM20.2 9.1H3.8c-.44 0-.8.36-.8.8v9c0 1.66 1.34 3 3 3h10c1.66 0 3-1.34 3-3V9.9c0-.44-.36-.8-.8-.8z" />
                    </svg>
                )
            },
            aliexpress: {
                label: 'AliExpress',
                color: 'bg-[#FF4747] text-white',
                icon: (
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.5 13.5h-1.3l-1-2.5h-4.4l-1 2.5h-1.3L11 6h2l3.5 9.5zM12 8.3L10.7 11.5h2.6L12 8.3z" />
                    </svg>
                )
            },
            custom: {
                label: 'Ver mais',
                color: 'bg-slate-800 text-white',
                icon: (
                    <ShoppingCart className="w-4 h-4" />
                )
            }
        };

        const config = configs[platform] || configs.custom;
        const displayText = platform === 'custom' ? (url.text || config.label) : config.label;

        return (
            <a
                href={typeof url === 'string' ? url : url.link}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex items-center justify-center gap-2 w-full py-2 rounded-lg text-xs font-bold transition-all hover:scale-[1.02] shadow-sm mb-2 ${config.color}`}
            >
                {config.icon}
                {displayText}
            </a>
        );
    };

    return (
        <div className={`grid ${gridCols} gap-6 w-full`}>
            {displayProducts.map(product => {
                const hasPromo = product.promotional_price > 0;
                const discountPct = (hasPromo && product.price > 0) ? Math.round((1 - (product.promotional_price / product.price)) * 100) : 0;
                const productTags = (product.product_tags || []).map(pt => pt.tags).filter(Boolean);
                return (
                <div key={product.id} className="group bg-white overflow-hidden transition-all duration-300 flex flex-col h-full" style={cardWrapperStyle}>
                    {/* Image */}
                    <div className="aspect-square bg-slate-100 relative overflow-hidden">
                        {(() => {
                            const images = Array.isArray(product.images) ? product.images : (typeof product.images === 'string' ? JSON.parse(product.images) : []);
                            const firstImage = images?.[0];
                            return firstImage ? (
                                <img
                                    src={normalizeImageUrl(firstImage)}
                                    alt={product.title}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-slate-300">
                                    <ShoppingCart className="w-8 h-8 opacity-20" />
                                </div>
                            );
                        })()}
                        {hasPromo && showDiscountBadge && discountPct > 0 && (
                            <span className="absolute top-2 right-2 bg-green-500 text-white text-xs font-extrabold px-2.5 py-1 rounded-full">
                                &#8595; {discountPct}%
                            </span>
                        )}
                    </div>

                    {/* Content */}
                    <div className="flex flex-col flex-1 gap-1.5 p-4" style={contentStyle}>
                        {showTag && productTags.length > 0 && (
                            <span
                                className="self-start text-white text-[10px] font-extrabold px-2.5 py-1 rounded-full"
                                style={{ backgroundColor: productTags[0].color || '#0f172a' }}
                            >
                                {productTags[0].name}
                            </span>
                        )}
                        {showBrand && product.brands?.name && (
                            <span className="text-xs" style={textStyleFor('productCardBrand', '400', '#94a3b8')}>{product.brands.name}</span>
                        )}
                        <h3 className="mb-2 line-clamp-2" title={product.title} style={textStyleFor('productCardTitle', '600', '#1e293b')}>
                            {product.title}
                        </h3>

                        <div className="mt-auto pt-2 flex flex-col gap-1">
                            {showPrice && !product.price_on_request && (
                                <div className="flex flex-col">
                                    {hasPromo && showOldPrice && (
                                        <span className="text-xs line-through" style={textStyleFor('productCardOldPrice', '400', '#94a3b8')}>
                                            {formatMoney(product.price)}
                                        </span>
                                    )}
                                    <span style={textStyleFor('productCardPrice', '700', '#0f172a')}>
                                        {formatMoney(product.promotional_price || product.price)}
                                    </span>
                                </div>
                            )}

                        <div className="pt-2 flex flex-col">
                            {isLojaMode ? (
                                <BuyButton cardStyle={cardStyle} fallbackBg={buttonColor} primaryFont={primaryFont} secondaryFont={secondaryFont} />
                            ) : (() => {
                                const links = getMarketplaceLinks(product);
                                const hasAnyLink = links.mercadolivre || links.shopee || links.aliexpress || links.custom_link;

                                if (!hasAnyLink) {
                                    return (
                                        <div className="text-[10px] text-slate-400 text-center italic py-2 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                                            Produto sob consulta
                                        </div>
                                    );
                                }

                                return (
                                    <>
                                        <MarketplaceButton platform="mercadolivre" url={links.mercadolivre} />
                                        <MarketplaceButton platform="shopee" url={links.shopee} />
                                        <MarketplaceButton platform="aliexpress" url={links.aliexpress} />
                                        <MarketplaceButton platform="custom" url={{ link: links.custom_link, text: links.custom_link_text }} />
                                    </>
                                );
                            })()}
                        </div>
                        </div>
                    </div>
                </div>
                );
            })}
        </div>
    );
};

export default ProductGrid;
