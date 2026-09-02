import React, { useState, useEffect, useContext, useRef } from 'react';
import { usePublishMode } from '../context/PublishModeContext';
import * as LucideIcons from 'lucide-react';
import {
    MapPin, Phone, Mail, Clock, Globe,
    Facebook, Instagram, Twitter, Linkedin, Youtube, MessageCircle,
    Menu, X, ChevronDown, Search, User
} from 'lucide-react';
import { normalizeImageUrl, normalizeBankName, getFilenameFromUrl } from '../utils/urlUtils';
import { resolveFontTokens } from '../utils/fontList';
import ProductGrid from './widgets/ProductGrid';
import StoreCatalog from './widgets/StoreCatalog';
import FormRenderer from './FormBuilder/FormRenderer';
import { FileText } from 'lucide-react';
import { api } from '../lib/api';

const getImageSeoAttributes = (url, mediaMetadata, altFallback = '') => {
    if (!url) return {};
    const filename = getFilenameFromUrl(url);
    const meta = mediaMetadata?.[filename] || {};
    return {
        alt: meta.alt_text || altFallback || '',
        title: meta.title || filename || ''
    };
};

/**
 * SectionRenderer — Renders each section type with its data and style
 */

const getFontFamily = (name, primaryFont = 'Roboto', secondaryFont = 'Roboto') => {
    if (!name || name === 'inherit') return 'inherit';
    let fontName = name;
    if (name === 'Primary') fontName = primaryFont;
    if (name === 'Secondary') fontName = secondaryFont;
    return `'${fontName}', sans-serif`;
};


const getFontWeight = (weight, defaultWeight = 'inherit') => {
    if (!weight || weight === 'inherit') return defaultWeight;
    return weight;
};

const renderSafeText = (text) => {
    if (!text) return null;
    return <span dangerouslySetInnerHTML={{ __html: String(text).replace(/\n/g, '<br/>') }} />;
};

const hexToRgba = (hex, opacity) => {
    if (!hex) return 'transparent';
    if (hex.startsWith('rgba')) return hex;
    let r = 0, g = 0, b = 0;
    if (hex.length === 4) {
        r = parseInt(hex[1] + hex[1], 16);
        g = parseInt(hex[2] + hex[2], 16);
        b = parseInt(hex[3] + hex[3], 16);
    } else if (hex.length === 7) {
        r = parseInt(hex.slice(1, 3), 16);
        g = parseInt(hex.slice(3, 5), 16);
        b = parseInt(hex.slice(5, 7), 16);
    }
    return `rgba(${r}, ${g}, ${b}, ${opacity ?? 1})`;
};

const getCardBackground = (style = {}, opacity) => {
    if (style?.cardBgType === 'gradient' && style?.cardGradientColors?.length >= 2) {
        const [c1, c2] = style.cardGradientColors;
        const direction = style.cardGradientDirection || '135deg';
        return `linear-gradient(${direction}, ${hexToRgba(c1, opacity)}, ${hexToRgba(c2, opacity)})`;
    }
    return hexToRgba(style?.cardBg || '#ffffff', opacity);
};

const getBackgroundStyle = (style = {}) => {
    if (!style) return {};

    if (style.backgroundType === 'gradient' && style.gradientColors?.length >= 2) {
        const colors = style.gradientColors.filter(Boolean);
        const direction = style.gradientDirection || '135deg';
        const isAnimated = style.animateGradient === true;

        const baseStyle = {
            background: `linear-gradient(${direction}, ${colors.join(', ')})`,
        };

        if (isAnimated) {
            return {
                ...baseStyle,
                backgroundSize: '400% 400%',
                animation: 'gradientAnimation 15s ease infinite',
            };
        }

        return baseStyle;
    }

    if (style.backgroundType === 'image' && style.backgroundImage) {
        return {
            backgroundImage: `url(${normalizeImageUrl(style.backgroundImage)})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundAttachment: style.backgroundAttachment || 'scroll',
        };
    }

    return {
        backgroundColor: style.backgroundColor || 'transparent',
    };
};

// "Cola" a imagem do lado da seção Hero/Formulário na borda de topo ou base,
// cancelando (via margem negativa) só o espaçamento interno daquele lado —
// o resto do conteúdo (título/formulário) mantém o padding normal da seção.
const getImageVerticalAlignStyle = (style) => {
    const align = style?.imageVerticalAlign;
    if (align === 'top') {
        return { alignSelf: 'flex-start', marginTop: `calc(-1 * ${style?.paddingTop || '0px'})` };
    }
    if (align === 'bottom') {
        return { alignSelf: 'flex-end', marginBottom: `calc(-1 * ${style?.paddingBottom || '0px'})` };
    }
    return {};
};

const MiniTitle = ({ data, style, textColor, isPreviewMobile, primaryFont, secondaryFont, context, defaultAlign = 'center' }) => {
    const resolvedPrimaryFont = primaryFont || context?.primaryFont;
    const resolvedSecondaryFont = secondaryFont || context?.secondaryFont;

    if (!data?.miniTitle || data.hideMiniTitle) return null;
    
    // Use flat keys: mob* for mobile preview, standard keys for desktop
    const bg      = isPreviewMobile ? (style?.mobMiniTitleBg      || style?.miniTitleBg)           : style?.miniTitleBg;
    const color   = isPreviewMobile ? (style?.mobMiniTitleColor   || style?.miniTitleColor || textColor) : (style?.miniTitleColor || textColor);
    const size    = isPreviewMobile ? (style?.mobMiniTitleSize    || style?.miniTitleSize  || '13px')    : (style?.miniTitleSize  || '13px');
    const weight  = isPreviewMobile ? (style?.mobMiniTitleWeight  || style?.miniTitleWeight)       : style?.miniTitleWeight;
    const opacity = isPreviewMobile ? (style?.mobMiniTitleBgOpacity !== undefined ? style.mobMiniTitleBgOpacity : (style?.miniTitleBgOpacity ?? 1)) : (style?.miniTitleBgOpacity ?? 1);
    
    const showBrd = isPreviewMobile 
        ? (style?.mobShowMiniTitleBorder !== undefined ? style.mobShowMiniTitleBorder !== false : style?.showMiniTitleBorder !== false)
        : (style?.showMiniTitleBorder !== false);
    const padding = isPreviewMobile ? (style?.mobMiniTitlePadding || style?.miniTitlePadding || (bg ? '6px 16px' : '0')) : (style?.miniTitlePadding || (bg ? '6px 16px' : '0'));

    const brdW    = isPreviewMobile ? (style?.mobMiniTitleBorderWidth || style?.miniTitleBorderWidth || 1) : (style?.miniTitleBorderWidth || 1);
    const brdC    = isPreviewMobile ? (style?.mobMiniTitleBorderColor || style?.miniTitleBorderColor)      : style?.miniTitleBorderColor;

    const mtStyle = {
        fontSize: size,
        fontWeight: weight || '600',
        textTransform: 'uppercase',
        letterSpacing: '2px',
        marginBottom: '12px',
        display: 'inline-block',
        fontFamily: getFontFamily(style?.miniTitleFont, resolvedPrimaryFont, resolvedSecondaryFont),
        color: color,
        backgroundColor: bg ? hexToRgba(bg, opacity) : 'transparent',
        padding: padding,
        borderTopLeftRadius: style?.miniTitleRoundedTopLeft || (bg ? '6px' : '0'),
        borderTopRightRadius: style?.miniTitleRoundedTopRight || (bg ? '6px' : '0'),
        borderBottomRightRadius: style?.miniTitleRoundedBottomRight || (bg ? '6px' : '0'),
        borderBottomLeftRadius: style?.miniTitleRoundedBottomLeft || (bg ? '6px' : '0'),
        border: (showBrd && brdC) ? `${parseInt(brdW) || 1}px solid ${brdC}` : 'none',
        textAlign: 'center',
    };

    const align = isPreviewMobile ? (style?.mobMiniTitleAlign || style?.miniTitleAlign || defaultAlign) : (style?.miniTitleAlign || defaultAlign);

    return (
        <div style={{ textAlign: align, width: '100%' }}>
            <span data-type="mini-title" style={mtStyle}>
                {String(data.miniTitle).split('\n').map((line, i) => (
                    <React.Fragment key={i}>
                        {line}
                        {i < String(data.miniTitle).split('\n').length - 1 && <br />}
                    </React.Fragment>
                ))}
            </span>
        </div>
    );
};

// ===================== TOP BAR SECTION =====================
const TopBar = ({ data, style, context }) => {
    const bg = getBackgroundStyle(style);
    const textColor = style?.textColor || '#ffffff';

    const IconMap = { MapPin, Phone, Mail, Clock, Globe, Facebook, Instagram, Twitter, Linkedin, Youtube, Whatsapp: MessageCircle };

    return (
        <div style={{ ...bg, paddingTop: style.paddingTop || '8px', paddingBottom: style.paddingBottom || '8px', paddingLeft: style.paddingLeft || '20px', paddingRight: style.paddingRight || '20px' }}>
            <div style={{ maxWidth: style.layout === 'full' ? '100%' : (style.maxWidth || 1140) + 'px', margin: '0 auto', display: 'flex', justifyContent: style.itemsAlign || 'center', alignItems: 'center', columnGap: style.itemsGap != null ? `${style.itemsGap}px` : '20px' }}>
                {(data.items || []).map((item, i) => {
                    const Icon = LucideIcons[item.icon] || LucideIcons.MapPin;
                    return (
                        <div key={i} style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            fontSize: item.fontSize || style?.fontSize || '13px',
                            color: item.textColor || textColor,
                            fontWeight: item.fontWeight || 'normal',
                            fontFamily: item.fontFamily ? getFontFamily(item.fontFamily, context?.primaryFont, context?.secondaryFont) : getFontFamily(style?.fontFamily, context?.primaryFont, context?.secondaryFont)
                        }}>
                            <Icon size={item.iconSize ?? style?.iconSize ?? 14} color={item.iconColor || textColor} />
                            <span>{item.text}</span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

// ===================== NAVIGATION BAR SECTION =====================
// Sobe a árvore do DOM até achar o primeiro ancestral com scroll próprio
// (o preview do editor roda dentro de um container com overflow, não a
// window), com fallback pra window caso nenhum seja encontrado.
const findScrollParent = (el) => {
    let node = el?.parentElement;
    while (node) {
        const { overflowY } = window.getComputedStyle(node);
        if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) {
            return node;
        }
        node = node.parentElement;
    }
    return window;
};

const Navbar = ({ data, style, context = {}, isPreviewMobile }) => {
    const bg = getBackgroundStyle(style);
    const textColor = style?.textColor || '#1e293b';
    const menu = (context.menus || []).find(m => String(m.id) === String(data.menuId));
    const hideMenuAll = !!data.hideMenuId;
    const menuItems = hideMenuAll ? [] : (menu?.structure || []);
    const [hoveredIndex, setHoveredIndex] = useState(null);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    // Submenu abre/fecha por clique (não por hover) — ver useEffect de clique-fora abaixo.
    const [openSubmenuIdx, setOpenSubmenuIdx] = useState(null);
    const [hoveredChildKey, setHoveredChildKey] = useState(null);
    const [scrolled, setScrolled] = useState(false);
    const navRef = useRef(null);
    const openSubmenuRef = useRef(null);

    // Fecha o submenu aberto ao clicar fora do item (título + painel). Clicar em outro
    // item, ou no próprio título de novo, já é tratado pelo onClick do item — aqui é só
    // o "clicou fora de tudo" (logo, botões, resto da página).
    useEffect(() => {
        if (openSubmenuIdx === null) return;
        const handleClickOutside = (e) => {
            if (openSubmenuRef.current && !openSubmenuRef.current.contains(e.target)) {
                setOpenSubmenuIdx(null);
            }
        };
        document.addEventListener('pointerdown', handleClickOutside);
        return () => document.removeEventListener('pointerdown', handleClickOutside);
    }, [openSubmenuIdx]);

    const stickyEnabled = style.sticky !== false;
    const scrollBlurPx = parseInt(style.scrollBlur) || 0;
    const hasScrollBg = stickyEnabled && !!style.scrollBgColor;
    const hasScrollEffect = stickyEnabled && (hasScrollBg || scrollBlurPx > 0);

    useEffect(() => {
        if (!hasScrollEffect) {
            setScrolled(false);
            return;
        }
        const target = findScrollParent(navRef.current);
        const getScrollTop = () => (target === window ? window.scrollY : target.scrollTop);
        const handleScroll = () => setScrolled(getScrollTop() > 10);
        handleScroll();
        target.addEventListener('scroll', handleScroll, { passive: true });
        return () => target.removeEventListener('scroll', handleScroll);
    }, [hasScrollEffect]);

    const navBg = scrolled && hasScrollBg ? { backgroundColor: style.scrollBgColor } : bg;
    const navScrollBlurStyle = scrolled && scrollBlurPx > 0
        ? { backdropFilter: `blur(${scrollBlurPx}px)`, WebkitBackdropFilter: `blur(${scrollBlurPx}px)` }
        : {};

    const menuTextColor = style?.menuTextColor || textColor;
    const menuHoverColor = style?.menuHoverColor || '#385090';
    const menuSelectedColor = style?.menuSelectedColor || menuHoverColor;
    const menuGap = style?.menuGap || '24px';
    const menuHoverEffect = style?.menuHoverEffect || 'none';

    const showHamburger = isPreviewMobile || context?.previewMode === 'mobile';
    const hamburgerColor = style?.hamburgerColor || menuTextColor;
    const hamburgerSize = parseInt(style?.hamburgerSize) || 24;
    const mobileMenuBg = style?.mobileMenuBg || '#ffffff';
    const mobileMenuTextColor = style?.mobileMenuTextColor || menuTextColor;
    const subMenuBg = style?.subMenuBg || '#ffffff';
    const subMenuTextColor = style?.subMenuTextColor || '#1e293b';
    const subMenuHoverBg = style?.subMenuHoverBg || '#f1f5f9';
    const subMenuHoverText = style?.subMenuHoverTextColor || menuHoverColor;
    const subMenuRadius = style?.subMenuBorderRadius || '8px';
    const subMenuBorderColor = style?.subMenuBorderColor || '#e2e8f0';
    const subMenuBorderWidth = style?.subMenuBorderWidth || '1px';
    const menuTextTransform = style?.menuTextTransform || 'none';
    const menuLetterSpacing = style?.menuLetterSpacing || 'normal';
    const menuItemPadding = `${style?.menuItemPaddingTop || '6'}px ${style?.menuItemPaddingRight || '12'}px ${style?.menuItemPaddingBottom || '6'}px ${style?.menuItemPaddingLeft || '12'}px`;

    const isDesktop = !isPreviewMobile && context?.previewMode !== 'mobile';
    const hideLogo = data.hideLogoUrl
        || (isPreviewMobile && style?.hideOnMobileLogoUrl)
        || (isDesktop && style?.hideOnDesktopLogoUrl);
    const hideBtn = (key) => data[`hide${key}`]
        || (isPreviewMobile && style?.[`hideOnMobile${key}`])
        || (isDesktop && style?.[`hideOnDesktop${key}`]);
    const hideMenuDesktop = isDesktop && !!style?.hideOnDesktopMenuId;
    const hideMenuMobile = isPreviewMobile && !!style?.hideOnMobileMenuId;

    return (
        <div ref={navRef} style={{ ...navBg, ...navScrollBlurStyle, paddingTop: style.paddingTop || '16px', paddingBottom: style.paddingBottom || '16px', paddingLeft: style.paddingLeft || '20px', paddingRight: style.paddingRight || '20px', position: stickyEnabled ? 'sticky' : 'relative', top: 0, zIndex: 100, transition: hasScrollEffect ? 'background-color 0.2s ease, backdrop-filter 0.2s ease' : undefined }}>
            <div style={{ maxWidth: style.layout === 'full' ? '100%' : (style.maxWidth || 1140) + 'px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                {/* Logo */}
                {!hideLogo && (
                <div data-type="navbar-logo" style={{ flexShrink: 0 }}>
                    {data.logoType === 'text' ? (
                        <span style={{
                            fontSize: style?.logoTextSize || '24px',
                            fontWeight: style?.logoTextWeight || '700',
                            fontFamily: getFontFamily(style?.logoTextFont, context?.primaryFont, context?.secondaryFont),
                            color: style?.logoTextColor || textColor,
                            textShadow: style?.logoTextShadowColor && style?.logoTextShadowColor !== 'rgba(0,0,0,0)'
                                ? `1px 1px ${style?.logoTextShadowBlur || 0}px ${style.logoTextShadowColor}`
                                : 'none',
                        }}>
                            {data.logoText || 'LOGO'}
                        </span>
                    ) : data.logoUrl ? (
                        <img src={normalizeImageUrl(data.logoUrl)} {...getImageSeoAttributes(data.logoUrl, context?.mediaMetadata, 'Logo')} style={{ height: `${style?.logoMaxHeight || 40}px`, objectFit: 'contain', transition: 'height 0.2s ease' }} className="dark:brightness-0 dark:invert" />
                    ) : (
                        <div style={{ fontSize: '20px', fontWeight: '800', color: textColor }} className="dark:text-white">LOGO</div>
                    )}
                </div>
                )}

                {/* Menu Desktop */}
                {!showHamburger && !hideMenuDesktop && (
                <nav data-type="navbar-menu" style={{ display: 'flex', gap: menuGap, alignItems: 'center' }}>
                    {menuItems.length > 0 ? (
                        menuItems.map((item, idx) => {
                            const isHovered = hoveredIndex === idx;
                            const isSelected = idx === 0; // For preview purposes, highlight first item as selected

                            // Apply hover/selected effects
                            const itemExtraStyle = {
                                fontSize: style?.menuFontSize || '14px',
                                color: isHovered ? menuHoverColor : (isSelected ? menuSelectedColor : menuTextColor),
                                fontWeight: (isSelected || isHovered) ? '600' : '500',
                                fontFamily: getFontFamily(style?.menuFontFamily, context?.primaryFont, context?.secondaryFont),
                                textDecoration: (menuHoverEffect === 'underline' && (isHovered || isSelected)) ? 'underline' : 'none',
                                transition: 'all 0.2s ease',
                                cursor: 'pointer',
                                padding: menuItemPadding,
                                borderRadius: style?.menuItemRadius || '8px',
                                background: isHovered
                                    ? ((style?.menuHoverBgColor && style?.menuHoverBgColor !== 'transparent') ? style.menuHoverBgColor : (menuHoverEffect === 'background' ? `${menuHoverColor}15` : 'transparent'))
                                    : (isSelected
                                        ? ((style?.menuSelectedBgColor && style?.menuSelectedBgColor !== 'transparent') ? style.menuSelectedBgColor : (menuHoverEffect === 'background' ? `${menuSelectedColor}10` : (style?.menuBgColor || 'transparent')))
                                        : (style?.menuBgColor || 'transparent')),
                                border: `${parseInt(style?.menuItemBorderWidth) || 0}px solid ${style?.menuItemBorderColor || 'transparent'}`,
                                transform: (menuHoverEffect === 'scale' && isHovered) ? 'scale(1.05)' : 'none',
                                textTransform: menuTextTransform,
                                letterSpacing: menuLetterSpacing,
                                position: 'relative',
                            };

                            if (isSelected && style?.menuHoverEffect === 'underline') {
                                itemExtraStyle.textDecoration = 'underline';
                            }

                            const fontWeight = getFontWeight(style?.menuFontWeight, (isSelected || isHovered) ? '600' : '500');

                            const hasChildren = item.children && item.children.length > 0;
                            const isOpen = openSubmenuIdx === idx;

                            return (
                                <span
                                    key={idx}
                                    ref={isOpen ? openSubmenuRef : null}
                                    style={{
                                        ...itemExtraStyle,
                                        fontWeight: fontWeight
                                    }}
                                    onMouseEnter={() => setHoveredIndex(idx)}
                                    onMouseLeave={() => setHoveredIndex(null)}
                                    onClick={() => setOpenSubmenuIdx(hasChildren ? (isOpen ? null : idx) : null)}
                                >
                                    {item.label}
                                    {hasChildren && isOpen && (
                                        <div style={{
                                            position: 'absolute', top: '100%', left: 0,
                                            minWidth: '180px', background: subMenuBg,
                                            border: `${subMenuBorderWidth} solid ${subMenuBorderColor}`,
                                            borderRadius: subMenuRadius,
                                            boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
                                            zIndex: 200, padding: '6px 0', marginTop: '4px',
                                        }}>
                                            {item.children.map((child, cIdx) => {
                                                const ck = `${idx}-${cIdx}`;
                                                const isHovChild = hoveredChildKey === ck;
                                                return (
                                                    <div key={cIdx}
                                                        onMouseEnter={() => setHoveredChildKey(ck)}
                                                        onMouseLeave={() => setHoveredChildKey(null)}
                                                        style={{
                                                            padding: '8px 16px', cursor: 'pointer',
                                                            fontSize: style?.menuFontSize || '14px',
                                                            fontFamily: getFontFamily(style?.menuFontFamily, context?.primaryFont, context?.secondaryFont),
                                                            color: isHovChild ? subMenuHoverText : subMenuTextColor,
                                                            background: isHovChild ? subMenuHoverBg : 'transparent',
                                                            transition: 'all 0.15s ease',
                                                            whiteSpace: 'nowrap',
                                                        }}>
                                                        {child.label}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </span>
                            );
                        })
                    ) : (
                        <span style={{ fontSize: '14px', color: '#94a3b8', fontStyle: 'italic' }} className="dark:text-slate-500">
                            {data.menuId ? `Menu [${menu?.title || 'Carregando...'}] sem itens` : 'Nenhum menu selecionado'}
                        </span>
                    )}

                </nav>
                )}

                {/* Buttons */}
                {!showHamburger && (
                <div style={{ display: 'flex', gap: '10px' }}>
                    {(() => {
                        const btns = data.navBtn1Text !== undefined
                            ? [
                                { text: data.navBtn1Text, link: data.navBtn1Link, variant: data.navBtn1Variant || 'solid', idx: 1 },
                                { text: data.navBtn2Text, link: data.navBtn2Link, variant: data.navBtn2Variant || 'outline', idx: 2 },
                              ].filter(b => b.text)
                            : (data.buttons || []).map((b, i) => ({ ...b, idx: i + 1 }));

                        return btns.map((btn) => {
                            if (hideBtn(`NavBtn${btn.idx}Text`)) return null;
                            const isOutline = btn.variant === 'outline';
                            const n = btn.idx;
                            const bgColor = isOutline
                                ? (style?.[`navBtn${n}BgColor`] || 'transparent')
                                : (style?.[`navBtn${n}BgColor`] || style?.navbarBtnBgColor || '#385090');
                            const txtColor = isOutline
                                ? (style?.[`navBtn${n}TextColor`] || style?.navbarBtnBgColor || '#385090')
                                : (style?.[`navBtn${n}TextColor`] || style?.navbarBtnTextColor || '#ffffff');
                            const borderColor = style?.[`navBtn${n}BorderColor`] || (isOutline ? bgColor || '#385090' : 'transparent');
                            const borderWidth = style?.[`navBtn${n}BorderWidth`] || (isOutline ? '2px' : '0px');
                            const radius = style?.[`navBtn${n}Radius`] || '8px';
                            const padT = style?.[`navBtn${n}PaddingTop`] || '8px';
                            const padR = style?.[`navBtn${n}PaddingRight`] || '20px';
                            const padB = style?.[`navBtn${n}PaddingBottom`] || '8px';
                            const padL = style?.[`navBtn${n}PaddingLeft`] || '20px';
                            return (
                                <div key={btn.idx} data-type={`navbtn${n}`} style={{
                                    padding: `${padT} ${padR} ${padB} ${padL}`,
                                    borderRadius: radius,
                                    fontSize: style?.[`navBtn${n}Size`] || '14px',
                                    fontWeight: style?.[`navBtn${n}Weight`] || '600',
                                    background: bgColor,
                                    color: txtColor,
                                    border: `${borderWidth} solid ${borderColor}`,
                                    cursor: 'pointer',
                                    boxShadow: isOutline ? 'none' : '0 4px 10px rgba(0,0,0,0.1)',
                                    transition: 'all 0.2s ease',
                                }}
                                    onMouseOver={(e) => {
                                        const hb = style?.[`navBtn${n}HoverBgColor`];
                                        const ht = style?.[`navBtn${n}HoverTextColor`];
                                        const hc = style?.[`navBtn${n}HoverBorderColor`];
                                        if (hb) e.currentTarget.style.background = hb;
                                        if (ht) e.currentTarget.style.color = ht;
                                        if (hc) e.currentTarget.style.borderColor = hc;
                                    }}
                                    onMouseOut={(e) => {
                                        e.currentTarget.style.background = bgColor;
                                        e.currentTarget.style.color = txtColor;
                                        e.currentTarget.style.borderColor = borderColor;
                                    }}
                                >
                                    {btn.text}
                                </div>
                            );
                        });
                    })()}
                </div>
                )}

                {/* Hamburger Button */}
                {showHamburger && (() => {
                    const HamburgerIcon = style?.hamburgerIcon ? LucideIcons[style.hamburgerIcon] : null;
                    return (
                        <button
                            data-type="navbar-hamburger"
                            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                            style={{
                                WebkitAppearance: 'none',
                                appearance: 'none',
                                WebkitTapHighlightColor: 'transparent',
                                outline: 'none',
                                background: style?.hamburgerBgColor || 'none',
                                border: `${parseInt(style?.hamburgerBorderWidth) || 0}px solid ${style?.hamburgerBorderColor || 'transparent'}`,
                                borderRadius: style?.hamburgerRadius || '0px',
                                cursor: 'pointer',
                                padding: '8px',
                                color: hamburgerColor,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}
                        >
                            {HamburgerIcon ? (
                                <HamburgerIcon size={hamburgerSize} color={hamburgerColor} />
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                                    <span style={{ display: 'block', width: `${hamburgerSize}px`, height: '2px', background: 'currentColor', borderRadius: '2px' }} />
                                    <span style={{ display: 'block', width: `${hamburgerSize}px`, height: '2px', background: 'currentColor', borderRadius: '2px' }} />
                                    <span style={{ display: 'block', width: `${hamburgerSize * 0.6}px`, height: '2px', background: 'currentColor', borderRadius: '2px' }} />
                                </div>
                            )}
                        </button>
                    );
                })()}
            </div>

            {/* Mobile Menu Overlay */}
            {showHamburger && mobileMenuOpen && (
                <div style={{
                    position: 'absolute', top: '100%', left: 0, right: 0,
                    background: mobileMenuBg, zIndex: 200,
                    borderTop: '1px solid rgba(0,0,0,0.08)',
                    boxShadow: '0 8px 20px rgba(0,0,0,0.1)',
                }}>
                    {(hideMenuMobile ? [] : menuItems).map((item, idx) => (
                        <div key={idx}>
                            <div style={{ padding: '14px 24px', color: mobileMenuTextColor, fontSize: '15px', fontWeight: '500', cursor: 'pointer', borderBottom: '1px solid rgba(0,0,0,0.06)', fontFamily: getFontFamily(style?.menuFontFamily, context?.primaryFont, context?.secondaryFont) }}>
                                {item.label}
                            </div>
                            {item.children && item.children.map((child, cIdx) => (
                                <div key={cIdx} style={{ padding: '10px 24px 10px 40px', color: mobileMenuTextColor, fontSize: '13px', cursor: 'pointer', background: 'rgba(0,0,0,0.03)', borderBottom: '1px solid rgba(0,0,0,0.04)' }}>
                                    {child.label}
                                </div>
                            ))}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

// ===================== HEADER SECTION =====================
const HeaderSection = ({ id, data, style, textColor: propTextColor, isPreviewMobile, context }) => {

    const bg = getBackgroundStyle(style);
    const textColor = propTextColor || style?.textColor || '#ffffff';
    const reversed = data.layoutDirection === 'imageRight';

    const imageBlock = (data.imageUrl && !data.hideImageUrl) ? (
        // data-type="image" também no wrapper (não só na <img>): é isso que o CSS de
        // "Ocultar no Desktop/Mobile" mira (ver elementHideCss mais abaixo). Com o
        // data-type só na <img>, ocultar deixava essa div (flex: 1 1 400px, min-width:
        // 300px) vazia mas presente no layout — um vão em branco reservado sem imagem
        // nenhuma dentro. O HTML publicado já usava essa convenção corretamente.
        <div data-type="image" style={{
            flex: '1 1 400px',
            minWidth: '300px',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            overflow: 'visible',
            lineHeight: 0,
            ...getImageVerticalAlignStyle(style)
        }}>
            <img
                src={normalizeImageUrl(data.imageUrl)}
                data-type="image"
                {...getImageSeoAttributes(data.imageUrl, context?.mediaMetadata, data.title || 'Header')}
                style={{
                    display: 'block',
                    width: '100%',
                    transform: `scale(${style?.headerImageScale || 1}) rotate(${style?.headerImageRotate || 0}deg)`,
                    borderRadius: style?.headerImageRadius ? (typeof style.headerImageRadius === 'number' ? `${style.headerImageRadius}px` : style.headerImageRadius) : '0px',
                    border: `${style?.headerImageBorderWidth || 0}px solid ${style?.headerImageBorderColor || 'transparent'}`,
                    boxShadow: style?.showHeaderImageShadow ? (style?.headerImageShadow || '0 20px 50px rgba(0,0,0,0.15)') : 'none',
                    objectFit: 'contain',
                    maxHeight: '600px',
                    transition: 'all 0.3s ease-out'
                }}
            />
        </div>
    ) : null;

    // mobTextAlignment é a chave "achatada" usada pra essa seção no mobile — mesma
    // convenção de titleAlign/descriptionAlign/miniTitleAlign (ver MiniTitle acima) e
    // do HTML publicado (componentRenderers.js), em vez do style.mobile aninhado.
    const alignment = (isPreviewMobile ? style?.mobTextAlignment : null) || style?.textAlignment || 'left';
    const isCentered = alignment === 'center';
    const titleAlign = isPreviewMobile ? (style?.mobTitleAlign || style?.titleAlign || alignment) : (style?.titleAlign || alignment);
    const descAlign = isPreviewMobile ? (style?.mobDescriptionAlign || style?.descriptionAlign || alignment) : (style?.descriptionAlign || alignment);
    const isCenteredTitle = titleAlign === 'center';
    const isRightTitle = titleAlign === 'right';

    // "style" aqui já é o effectiveStyle mesclado com .mobile no preview mobile (ver
    // SectionRenderer), então basta ler contentGap direto — igual ao HTML publicado.
    const contentGap = style?.contentGap != null ? `${parseInt(style.contentGap)}px` : '24px';

    const textBlock = (
        <div style={{
            flex: isCentered ? '0 1 auto' : '1 1 400px',
            minWidth: isCentered ? 'none' : '300px',
            maxWidth: isCentered ? '800px' : 'none',
            display: 'flex',
            flexDirection: 'column',
            gap: contentGap,
            alignItems: isCentered ? 'center' : (alignment === 'right' ? 'flex-end' : 'flex-start'),
            textAlign: 'left'
        }}>
                        <MiniTitle data={data} style={style} textColor={textColor} isPreviewMobile={isPreviewMobile} defaultAlign={titleAlign} context={context} />

            {(data.title && !data.hideTitle) && (
                <h1 data-type="title" style={{
                fontSize: style?.titleSize || '42px',
                fontWeight: getFontWeight(style?.titleWeight, '800'),
                lineHeight: '1.15',
                marginBottom: '0',
                fontFamily: getFontFamily(style?.titleFont, context?.primaryFont, context?.secondaryFont),
                color: style?.titleColor || textColor,
                width: '100%',
                textAlign: titleAlign
            }}>
                {renderSafeText(data.title || 'Título Principal')}
                </h1>
            )}
            {(data.description && !data.hideDescription) && (
                <p data-type="description" style={{
                fontSize: style?.descriptionSize || style?.bodySize || '18px',
                fontWeight: getFontWeight(style?.descriptionWeight || style?.bodyWeight, '400'),
                lineHeight: '1.7',
                marginBottom: '0',
                fontFamily: getFontFamily(style?.descriptionFont || style?.bodyFont, context?.primaryFont, context?.secondaryFont),
                color: style?.descriptionColor || textColor,
                opacity: style?.descriptionColor ? 1 : 0.85,
                width: '100%',
                textAlign: descAlign
            }}>
                {renderSafeText(data.description || 'Descrição da seção hero.')}
                </p>
            )}
            {(data.heroItems && data.heroItems.length > 0) && (
                <div data-type="hero-items" style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: `${style?.heroItemsGap || 14}px`,
                    width: '100%'
                }}>
                    {data.heroItems.map((item, i) => {
                        const HeroItemIcon = LucideIcons[item.icon];
                        const iconSize = item.iconSize || style?.heroItemsIconSize || 22;
                        // Mesma convenção de "Ação ao clicar" do botão dos cards de Serviços/CTA
                        // (linkType url/page/anchor/popup/legal/none) — o clique fica sempre inerte
                        // aqui no editor (preventDefault), igual aos outros botões/links da tela.
                        const hasLink = item.link && item.linkType !== 'none';
                        const ItemTag = hasLink ? 'a' : 'div';
                        return (
                            <ItemTag key={i} data-type="hero-item" href={hasLink ? item.link : undefined} onClick={hasLink ? (e) => e.preventDefault() : undefined} style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '12px',
                                justifyContent: isCentered ? 'center' : (alignment === 'right' ? 'flex-end' : 'flex-start'),
                                textDecoration: 'none',
                                color: 'inherit',
                                cursor: hasLink ? 'pointer' : 'default',
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, width: `${iconSize}px`, height: `${iconSize}px` }}>
                                    {HeroItemIcon ? (
                                        <HeroItemIcon size={iconSize} color={item.iconColor || 'var(--primary-color)'} />
                                    ) : (
                                        <div style={{ fontSize: `${iconSize}px`, lineHeight: 1, color: item.iconColor || 'var(--primary-color)' }}>{item.icon || '⭐'}</div>
                                    )}
                                </div>
                                <span style={{
                                    fontSize: item.titleSize || '16px',
                                    fontWeight: getFontWeight(item.titleWeight, '500'),
                                    fontFamily: getFontFamily(item.titleFont, context?.primaryFont, context?.secondaryFont),
                                    color: item.titleColor || textColor,
                                    lineHeight: '1.4'
                                }}>
                                    {renderSafeText(item.title)}
                                </span>
                            </ItemTag>
                        );
                    })}
                </div>
            )}
            <div style={{ display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap', justifyContent: isCentered ? 'center' : (alignment === 'right' ? 'flex-end' : 'flex-start'), width: '100%' }}>
                {(data.ctaText && !data.hideCtaText) && (() => {
                    const prefix = 'ctaText';
                    const s_font   = style?.[`${prefix}Font`] || style?.ctaFont;
                    const s_weight = style?.[`${prefix}Weight`] || style?.ctaWeight;
                    const s_size   = isPreviewMobile ? (style?.[`mob${prefix}Size`] || style?.[`${prefix}Size`] || style?.mobCtaSize || style?.ctaSize || '15px') : (style?.[`${prefix}Size`] || style?.ctaSize || '15px');
                    const s_bg     = style?.[`${prefix}BgColor`] || style?.ctaBg || '#000000';
                    const s_bgOp   = style?.[`${prefix}BgOpacity`] ?? 1;
                    const s_color  = style?.[`${prefix}TextColor`] || style?.ctaTextColor || '#ffffff';
                    const s_radius = isPreviewMobile ? (style?.[`mob${prefix}Radius`] || style?.[`${prefix}Radius`] || style?.ctaRadius || '8px') : (style?.[`${prefix}Radius`] || style?.ctaRadius || '8px');
                    
                    const padT = style?.[`${prefix}PaddingTop`]    || '14px';
                    const padR = style?.[`${prefix}PaddingRight`]  || '32px';
                    const padB = style?.[`${prefix}PaddingBottom`] || '14px';
                    const padL = style?.[`${prefix}PaddingLeft`]   || '32px';
                    
                    const brdW = style?.[`${prefix}BorderWidth`] || style?.ctaBorderWidth || '0px';
                    const brdC = style?.[`${prefix}BorderColor`] || style?.ctaBorderColor || 'transparent';

                    // Parse custom action and settings for Button 1
                    const linkType = data.ctaLinkType || (data.ctaLink?.startsWith('#') ? 'anchor' : 'url');
                    let href = data.ctaLink || '#';
                    let target = undefined;
                    let rel = undefined;
                    const onClick = (e) => {
                        e.preventDefault();
                    };

                    if (linkType === 'popup') {
                        href = 'javascript:void(0)';
                    } else if (linkType === 'url') {
                        target = data.ctaLinkTarget || '_self';
                        rel = data.ctaLinkFollow === false ? 'nofollow' : undefined;
                    }

                    return (
                        <a 
                            href={href} 
                            target={target} 
                            rel={rel} 
                            onClick={onClick} 
                            data-type="button" 
                            className={`hcta1-${id}`} 
                            style={{
                                display: 'inline-block', 
                                padding: `${padT} ${padR} ${padB} ${padL}`, 
                                backgroundColor: hexToRgba(s_bg, s_bgOp), 
                                color: s_color,
                                border: `${parseInt(brdW) || 0}px solid ${brdC}`,
                                borderRadius: s_radius,
                                textDecoration: 'none', 
                                fontWeight: getFontWeight(s_weight, '600'), 
                                fontSize: s_size, 
                                transition: 'all 0.2s', 
                                fontFamily: getFontFamily(s_font, context?.primaryFont, context?.secondaryFont), 
                                cursor: 'pointer',
                            }}
                        >
                            {data.ctaText}
                        </a>
                    );
                })()}

                {(data.cta2Text && !data.hideCta2Text) && (() => {
                    const prefix = 'cta2Text';
                    const s_font   = style?.[`${prefix}Font`] || style?.cta2Font;
                    const s_weight = style?.[`${prefix}Weight`] || style?.cta2Weight;
                    const s_size   = isPreviewMobile ? (style?.[`mob${prefix}Size`] || style?.[`${prefix}Size`] || style?.mobCta2Size || style?.cta2Size || '15px') : (style?.[`${prefix}Size`] || style?.cta2Size || '15px');
                    const s_bg     = style?.[`${prefix}BgColor`] || style?.cta2Bg || '#000000';
                    const s_bgOp   = style?.[`${prefix}BgOpacity`] ?? 1;
                    const s_color  = style?.[`${prefix}TextColor`] || style?.cta2TextColor || '#ffffff';
                    const s_radius = isPreviewMobile ? (style?.[`mob${prefix}Radius`] || style?.[`${prefix}Radius`] || style?.cta2Radius || '8px') : (style?.[`${prefix}Radius`] || style?.cta2Radius || '8px');
                    
                    const padT = style?.[`${prefix}PaddingTop`]    || '14px';
                    const padR = style?.[`${prefix}PaddingRight`]  || '32px';
                    const padB = style?.[`${prefix}PaddingBottom`] || '14px';
                    const padL = style?.[`${prefix}PaddingLeft`]   || '32px';
                    
                    const brdW = style?.[`${prefix}BorderWidth`] || style?.cta2BorderWidth || '0px';
                    const brdC = style?.[`${prefix}BorderColor`] || style?.cta2BorderColor || 'transparent';

                    // Parse custom action and settings for Button 2
                    const linkType2 = data.cta2LinkType || (data.cta2Link?.startsWith('#') ? 'anchor' : 'url');
                    let href2 = data.cta2Link || '#';
                    let target2 = undefined;
                    let rel2 = undefined;
                    const onClick2 = (e) => {
                        e.preventDefault();
                    };

                    if (linkType2 === 'popup') {
                        href2 = 'javascript:void(0)';
                    } else if (linkType2 === 'url') {
                        target2 = data.cta2LinkTarget || '_self';
                        rel2 = data.cta2LinkFollow === false ? 'nofollow' : undefined;
                    }

                    return (
                        <a 
                            href={href2} 
                            target={target2} 
                            rel={rel2} 
                            onClick={onClick2} 
                            data-type="button2" 
                            className={`hcta2-${id}`} 
                            style={{
                                display: 'inline-block', 
                                padding: `${padT} ${padR} ${padB} ${padL}`, 
                                backgroundColor: hexToRgba(s_bg, s_bgOp), 
                                color: s_color,
                                border: `${parseInt(brdW) || 0}px solid ${brdC}`,
                                borderRadius: s_radius,
                                textDecoration: 'none', 
                                fontWeight: getFontWeight(s_weight, '600'), 
                                fontSize: s_size, 
                                transition: 'all 0.2s', 
                                fontFamily: getFontFamily(s_font, context?.primaryFont, context?.secondaryFont), 
                                cursor: 'pointer',
                            }}
                        >
                            {data.cta2Text}
                        </a>
                    );
                })()}
            </div>

            <style dangerouslySetInnerHTML={{ __html: `
                .hcta1-${id}:hover {
                    background-color: ${hexToRgba(style?.ctaTextHoverBgColor || style?.ctaHoverBg || '#333333', style?.ctaTextHoverBgOpacity ?? 1)} !important;
                    color: ${style?.ctaTextHoverColor || style?.ctaHoverColor || '#ffffff'} !important;
                    border-color: ${style?.ctaTextHoverBorderColor || style?.ctaBorderHover || 'transparent'} !important;
                }
                .hcta2-${id}:hover {
                    background-color: ${hexToRgba(style?.cta2TextHoverBgColor || style?.cta2HoverBg || '#333333', style?.cta2TextHoverBgOpacity ?? 1)} !important;
                    color: ${style?.cta2TextHoverColor || style?.cta2HoverColor || '#ffffff'} !important;
                    border-color: ${style?.cta2TextHoverBorderColor || style?.cta2BorderHover || 'transparent'} !important;
                }
            `}} />
        </div>
    );

    return (
        <div style={{ 
            display: 'flex', 
            flexDirection: isCentered ? 'column' : 'row',
            alignItems: 'center', 
            justifyContent: isCentered ? 'center' : (alignment === 'right' ? 'flex-end' : 'flex-start'),
            gap: '48px', 
            flexWrap: 'wrap' 
        }}>
            {reversed ? <>{textBlock}{imageBlock}</> : <>{imageBlock}{textBlock}</>}
        </div>
    );
};

// ===================== CONTACT FORM SECTION =====================
const ContactFormSection = ({ id, data, style, textColor: propTextColor, isPreviewMobile, context }) => {

    const bg = getBackgroundStyle(style);
    const textColor = propTextColor || style?.textColor || '#ffffff';
    const reversed = data.layoutDirection === 'imageRight';

    const selectedForm = (context?.forms || []).find(f => String(f.id) === String(data.formId));

    // Defaults here must mirror the hardcoded fallbacks in renderContactFormFields
    // (src/utils/componentRenderers.js) used for the published static export — otherwise
    // an unset style renders differently in the editor (browser/OS default, e.g. dark-mode
    // UA input styling) than on the live site (explicit fallback), even though no style
    // was actually customized.
    const formCustomStyles = {
        labelColor: style?.formLabelColor || '#334155',
        labelFontFamily: style?.formLabelFont ? getFontFamily(style.formLabelFont, context?.primaryFont, context?.secondaryFont) : undefined,
        labelFontWeight: style?.formLabelWeight || '600',
        labelFontSize: style?.formLabelSize ? parseInt(style.formLabelSize) : 14,
        inputBgColor: style?.formInputBgColor || '#ffffff',
        inputTextColor: style?.formInputTextColor || '#1e293b',
        inputBorderColor: style?.formInputBorderColor || '#cbd5e1',
        inputBorderWidth: style?.formInputBorderWidth ? parseInt(style.formInputBorderWidth) : 1,
        inputRadius: style?.formInputRadius ? parseInt(style.formInputRadius) : 8,
        inputFontSize: style?.formInputSize ? parseInt(style.formInputSize) : 14,
        placeholderColor: style?.formPlaceholderColor,
        placeholderFont: style?.formPlaceholderFont ? getFontFamily(style.formPlaceholderFont, context?.primaryFont, context?.secondaryFont) : undefined,
        placeholderWeight: style?.formPlaceholderWeight,
        buttonBgColor: style?.formButtonBgColor || '#7c3aed',
        buttonHoverBgColor: style?.formButtonHoverBgColor,
        buttonTextColor: style?.formButtonTextColor || '#ffffff',
        buttonRadius: style?.formButtonRadius ? parseInt(style.formButtonRadius) : 8,
        buttonFontFamily: style?.formButtonFont ? getFontFamily(style.formButtonFont, context?.primaryFont, context?.secondaryFont) : undefined,
        buttonFontWeight: style?.formButtonWeight || '700',
        buttonFontSize: style?.formButtonSize ? parseInt(style.formButtonSize) : 15,
        fieldsGap: style?.formFieldsGap ? parseInt(style.formFieldsGap) : 24,
        consentTextColor: style?.formConsentTextColor || '#64748b',
        consentFontSize: style?.formConsentSize ? parseInt(style.formConsentSize) : 12,
        consentFontWeight: style?.formConsentWeight || '400',
        consentLinkColor: style?.formConsentLinkColor || '#9333ea',
    };

    const formLegalContent = {
        privacyPolicyContent: context?.privacyPolicyContent,
        termsOfUseContent: context?.termsOfUseContent,
    };

    const formBlock = (
        <div data-type="form-select" style={{
            flex: '1 1 400px',
            minWidth: '300px',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            overflow: 'visible',
            cursor: 'pointer'
        }}>
            {selectedForm ? (
                <div style={{
                    width: '100%',
                    background: style?.formCardBgColor || '#ffffff',
                    borderRadius: style?.formCardRadius || '12px',
                    padding: style?.formCardPadding || '32px',
                    boxShadow: style?.formCardShadow !== false ? '0 20px 50px rgba(0,0,0,0.12)' : 'none',
                    border: `${style?.formCardBorderWidth ? parseInt(style.formCardBorderWidth) : 0}px solid ${style?.formCardBorderColor || 'transparent'}`,
                    boxSizing: 'border-box',
                    pointerEvents: 'none'
                }}>
                    {/* Required fields stay non-interactive in this canvas preview, but the
                        submit button gets pointer-events back so its :hover style (including
                        the custom hover color) still previews correctly. Validation still
                        blocks a real submit since inputs can't be filled in here. */}
                    <style>{`.fr-submit-btn { pointer-events: auto; }`}</style>
                    <FormRenderer form={selectedForm} customStyles={formCustomStyles} legalContent={formLegalContent} />
                </div>
            ) : (
                <div style={{
                    width: '100%',
                    minHeight: '260px',
                    border: '2px dashed rgba(255,255,255,0.4)',
                    borderRadius: '12px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '12px',
                    color: textColor,
                    textAlign: 'center',
                    padding: '24px'
                }}>
                    <FileText size={32} style={{ opacity: 0.6 }} />
                    <span style={{ fontSize: '14px', opacity: 0.8 }}>
                        {data.formId ? 'Formulário não encontrado' : 'Clique para selecionar um formulário'}
                    </span>
                </div>
            )}
        </div>
    );

    const showImageInstead = data.contactViewMode === 'image';

    const imgBlock = (
        <div data-type="image" style={{
            flex: '1 1 400px',
            minWidth: '300px',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            overflow: 'visible',
            cursor: 'pointer',
            lineHeight: 0,
            ...getImageVerticalAlignStyle(style)
        }}>
            {data.imageUrl ? (
                <img
                    src={normalizeImageUrl(data.imageUrl)}
                    {...getImageSeoAttributes(data.imageUrl, context?.mediaMetadata, data.title || 'Contato')}
                    style={{
                        display: 'block',
                        width: '100%',
                        transform: `scale(${style?.headerImageScale || 1}) rotate(${style?.headerImageRotate || 0}deg)`,
                        borderRadius: style?.headerImageRadius ? (typeof style.headerImageRadius === 'number' ? `${style.headerImageRadius}px` : style.headerImageRadius) : '0px',
                        border: `${style?.headerImageBorderWidth || 0}px solid ${style?.headerImageBorderColor || 'transparent'}`,
                        boxShadow: style?.showHeaderImageShadow ? (style?.headerImageShadow || '0 20px 50px rgba(0,0,0,0.15)') : 'none',
                        objectFit: 'contain',
                        maxHeight: '600px',
                        transition: 'all 0.3s ease-out'
                    }}
                />
            ) : (
                <div style={{
                    width: '100%',
                    minHeight: '260px',
                    border: '2px dashed rgba(255,255,255,0.4)',
                    borderRadius: '12px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '12px',
                    color: textColor,
                    textAlign: 'center',
                    padding: '24px'
                }}>
                    <LucideIcons.Image size={32} style={{ opacity: 0.6 }} />
                    <span style={{ fontSize: '14px', opacity: 0.8 }}>Clique para selecionar uma imagem</span>
                </div>
            )}
        </div>
    );

    // mobTextAlignment é a chave "achatada" usada pra essa seção no mobile — mesma
    // convenção de titleAlign/descriptionAlign/miniTitleAlign (ver MiniTitle acima) e
    // do HTML publicado (componentRenderers.js), em vez do style.mobile aninhado.
    const alignment = (isPreviewMobile ? style?.mobTextAlignment : null) || style?.textAlignment || 'left';
    const isCentered = alignment === 'center';
    const titleAlign = isPreviewMobile ? (style?.mobTitleAlign || style?.titleAlign || alignment) : (style?.titleAlign || alignment);
    const descAlign = isPreviewMobile ? (style?.mobDescriptionAlign || style?.descriptionAlign || alignment) : (style?.descriptionAlign || alignment);
    const isCenteredTitle = titleAlign === 'center';
    const isRightTitle = titleAlign === 'right';

    // No modelo "Formulário + Imagem" o texto sobe pra cima da linha (largura cheia),
    // em vez de disputar espaço lado a lado com o formulário.
    const textBlock = (
        <div style={{
            ...(showImageInstead
                ? { width: '100%', maxWidth: isCentered ? '800px' : 'none', margin: isCentered ? '0 auto' : '0' }
                : { flex: isCentered ? '0 1 auto' : '1 1 400px', minWidth: isCentered ? 'none' : '300px', maxWidth: isCentered ? '800px' : 'none' }),
            display: 'flex',
            flexDirection: 'column',
            alignItems: isCentered ? 'center' : (alignment === 'right' ? 'flex-end' : 'flex-start'),
            textAlign: 'left'
        }}>
                        <MiniTitle data={data} style={style} textColor={textColor} isPreviewMobile={isPreviewMobile} defaultAlign={titleAlign} context={context} />

            {(data.title && !data.hideTitle) && (
                <h1 data-type="title" style={{
                fontSize: style?.titleSize || '42px',
                fontWeight: getFontWeight(style?.titleWeight, '800'),
                lineHeight: '1.15',
                marginBottom: '20px',
                fontFamily: getFontFamily(style?.titleFont, context?.primaryFont, context?.secondaryFont),
                color: style?.titleColor || textColor,
                width: '100%',
                textAlign: titleAlign
            }}>
                {renderSafeText(data.title || 'Título Principal')}
                </h1>
            )}
            {(data.description && !data.hideDescription) && (
                <p data-type="description" style={{
                fontSize: style?.descriptionSize || style?.bodySize || '18px',
                fontWeight: getFontWeight(style?.descriptionWeight || style?.bodyWeight, '400'),
                lineHeight: '1.7',
                marginBottom: '32px',
                fontFamily: getFontFamily(style?.descriptionFont || style?.bodyFont, context?.primaryFont, context?.secondaryFont),
                color: style?.descriptionColor || textColor,
                opacity: style?.descriptionColor ? 1 : 0.85,
                width: '100%',
                textAlign: descAlign
            }}>
                {renderSafeText(data.description || 'Descrição da seção.')}
                </p>
            )}
            {(data.heroItems && data.heroItems.length > 0) && (
                <div data-type="hero-items" style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: `${style?.heroItemsGap || 14}px`,
                    marginBottom: '32px',
                    width: '100%'
                }}>
                    {data.heroItems.map((item, i) => {
                        const HeroItemIcon = LucideIcons[item.icon];
                        const iconSize = item.iconSize || style?.heroItemsIconSize || 22;
                        // Mesma convenção de "Ação ao clicar" do botão dos cards de Serviços/CTA
                        // (linkType url/page/anchor/popup/legal/none) — o clique fica sempre inerte
                        // aqui no editor (preventDefault), igual aos outros botões/links da tela.
                        const hasLink = item.link && item.linkType !== 'none';
                        const ItemTag = hasLink ? 'a' : 'div';
                        return (
                            <ItemTag key={i} data-type="hero-item" href={hasLink ? item.link : undefined} onClick={hasLink ? (e) => e.preventDefault() : undefined} style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '12px',
                                justifyContent: isCentered ? 'center' : (alignment === 'right' ? 'flex-end' : 'flex-start'),
                                textDecoration: 'none',
                                color: 'inherit',
                                cursor: hasLink ? 'pointer' : 'default',
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, width: `${iconSize}px`, height: `${iconSize}px` }}>
                                    {HeroItemIcon ? (
                                        <HeroItemIcon size={iconSize} color={item.iconColor || 'var(--primary-color)'} />
                                    ) : (
                                        <div style={{ fontSize: `${iconSize}px`, lineHeight: 1, color: item.iconColor || 'var(--primary-color)' }}>{item.icon || '⭐'}</div>
                                    )}
                                </div>
                                <span style={{
                                    fontSize: item.titleSize || '16px',
                                    fontWeight: getFontWeight(item.titleWeight, '500'),
                                    fontFamily: getFontFamily(item.titleFont, context?.primaryFont, context?.secondaryFont),
                                    color: item.titleColor || textColor,
                                    lineHeight: '1.4'
                                }}>
                                    {renderSafeText(item.title)}
                                </span>
                            </ItemTag>
                        );
                    })}
                </div>
            )}
            <div style={{ display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap', justifyContent: isCentered ? 'center' : (alignment === 'right' ? 'flex-end' : 'flex-start'), width: '100%' }}>
                {(data.ctaText && !data.hideCtaText) && (() => {
                    const prefix = 'ctaText';
                    const s_font   = style?.[`${prefix}Font`] || style?.ctaFont;
                    const s_weight = style?.[`${prefix}Weight`] || style?.ctaWeight;
                    const s_size   = isPreviewMobile ? (style?.[`mob${prefix}Size`] || style?.[`${prefix}Size`] || style?.mobCtaSize || style?.ctaSize || '15px') : (style?.[`${prefix}Size`] || style?.ctaSize || '15px');
                    const s_bg     = style?.[`${prefix}BgColor`] || style?.ctaBg || '#000000';
                    const s_bgOp   = style?.[`${prefix}BgOpacity`] ?? 1;
                    const s_color  = style?.[`${prefix}TextColor`] || style?.ctaTextColor || '#ffffff';
                    const s_radius = isPreviewMobile ? (style?.[`mob${prefix}Radius`] || style?.[`${prefix}Radius`] || style?.ctaRadius || '8px') : (style?.[`${prefix}Radius`] || style?.ctaRadius || '8px');

                    const padT = style?.[`${prefix}PaddingTop`]    || '14px';
                    const padR = style?.[`${prefix}PaddingRight`]  || '32px';
                    const padB = style?.[`${prefix}PaddingBottom`] || '14px';
                    const padL = style?.[`${prefix}PaddingLeft`]   || '32px';

                    const brdW = style?.[`${prefix}BorderWidth`] || style?.ctaBorderWidth || '0px';
                    const brdC = style?.[`${prefix}BorderColor`] || style?.ctaBorderColor || 'transparent';

                    const linkType = data.ctaLinkType || (data.ctaLink?.startsWith('#') ? 'anchor' : 'url');
                    let href = data.ctaLink || '#';
                    let target = undefined;
                    let rel = undefined;
                    const onClick = (e) => {
                        e.preventDefault();
                    };

                    if (linkType === 'popup') {
                        href = 'javascript:void(0)';
                    } else if (linkType === 'url') {
                        target = data.ctaLinkTarget || '_self';
                        rel = data.ctaLinkFollow === false ? 'nofollow' : undefined;
                    }

                    return (
                        <a
                            href={href}
                            target={target}
                            rel={rel}
                            onClick={onClick}
                            data-type="button"
                            className={`hcta1-${id}`}
                            style={{
                                display: 'inline-block',
                                padding: `${padT} ${padR} ${padB} ${padL}`,
                                backgroundColor: hexToRgba(s_bg, s_bgOp),
                                color: s_color,
                                border: `${parseInt(brdW) || 0}px solid ${brdC}`,
                                borderRadius: s_radius,
                                textDecoration: 'none',
                                fontWeight: getFontWeight(s_weight, '600'),
                                fontSize: s_size,
                                transition: 'all 0.2s',
                                fontFamily: getFontFamily(s_font, context?.primaryFont, context?.secondaryFont),
                                cursor: 'pointer',
                            }}
                        >
                            {data.ctaText}
                        </a>
                    );
                })()}
            </div>

            <style dangerouslySetInnerHTML={{ __html: `
                .hcta1-${id}:hover {
                    background-color: ${hexToRgba(style?.ctaTextHoverBgColor || style?.ctaHoverBg || '#333333', style?.ctaTextHoverBgOpacity ?? 1)} !important;
                    color: ${style?.ctaTextHoverColor || style?.ctaHoverColor || '#ffffff'} !important;
                    border-color: ${style?.ctaTextHoverBorderColor || style?.ctaBorderHover || 'transparent'} !important;
                }
            `}} />
        </div>
    );

    if (showImageInstead) {
        const hasTextContent = !!(
            (data.miniTitle && !data.hideMiniTitle) ||
            (data.title && !data.hideTitle) ||
            (data.description && !data.hideDescription) ||
            (data.heroItems && data.heroItems.length > 0) ||
            (data.ctaText && !data.hideCtaText)
        );
        return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', width: '100%' }}>
                {hasTextContent && textBlock}
                <div style={{
                    display: 'flex',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'flex-start',
                    gap: '48px',
                    flexWrap: 'wrap',
                    width: '100%'
                }}>
                    {reversed ? <>{imgBlock}{formBlock}</> : <>{formBlock}{imgBlock}</>}
                </div>
            </div>
        );
    }

    return (
        <div style={{
            display: 'flex',
            flexDirection: isCentered ? 'column' : 'row',
            alignItems: 'center',
            justifyContent: isCentered ? 'center' : (alignment === 'right' ? 'flex-end' : 'flex-start'),
            gap: '48px',
            flexWrap: 'wrap'
        }}>
            {(() => {
                const otherBlock = textBlock;
                return reversed ? <>{otherBlock}{formBlock}</> : <>{formBlock}{otherBlock}</>;
            })()}
        </div>
    );
};

// ===================== SERVICES SECTION =====================
const ServicesSection = ({ id, data, style, isPreviewMobile, context }) => {

    const bg = getBackgroundStyle(style);
    const textColor = style?.textColor || '#1e293b';
    const mediaType = data.mediaType || 'icon'; // 'icon', 'image', 'none'
    const cards = data.cards || [
        { icon: 'Globe', iconColor: '#385090', title: 'Serviço 1', description: 'Descrição do serviço.' },
        { icon: 'Smartphone', iconColor: '#385090', title: 'Serviço 2', description: 'Descrição do serviço.' },
        { icon: 'Palette', iconColor: '#385090', title: 'Serviço 3', description: 'Descrição do serviço.' },
    ];

    const titleAlign = isPreviewMobile ? (style?.mobTitleAlign || style?.titleAlign || 'center') : (style?.titleAlign || 'center');
    // Serviços não tem campo "description" — o texto de apoio é data.subtitle, então o
    // painel de propriedades (que usa o nome do campo, "subtitle", como chave) grava o
    // alinhamento em subtitleAlign/mobSubtitleAlign, não em descriptionAlign. Sem esse
    // fallback o controle "Alinhamento" da Descrição no painel nunca tinha efeito algum.
    const descAlign = isPreviewMobile ? (style?.mobDescriptionAlign || style?.mobSubtitleAlign || style?.descriptionAlign || style?.subtitleAlign || 'center') : (style?.descriptionAlign || style?.subtitleAlign || 'center');

    const getDescMargin = (align) => {
        if (align === 'left') return '0 0 48px 0';
        if (align === 'right') return '0 0 48px auto';
        return '0 auto 48px';
    };

    return (
        <div>
            <MiniTitle data={data} style={style} textColor={textColor} isPreviewMobile={isPreviewMobile} context={context} />
            {(data.title && !data.hideTitle) && (
                <h2 data-type="title" style={{
                    fontSize: style?.titleSize || '36px',
                    fontWeight: getFontWeight(style?.titleWeight, '700'),
                    margin: '0 auto 12px',
                    fontFamily: getFontFamily(style?.titleFont, context?.primaryFont, context?.secondaryFont),
                    color: style?.titleColor || textColor,
                    textAlign: titleAlign
                }}>
                    {renderSafeText(data.title)}
                </h2>
            )}
            {((data.description || data.subtitle) && !data.hideSubtitle && !data.hideDescription) && (
                <p data-type="description" style={{
                    fontSize: style?.descriptionSize || style?.subtitleSize || style?.bodySize || '16px',
                    fontWeight: getFontWeight(style?.descriptionWeight || style?.subtitleWeight || style?.bodyWeight, '400'),
                    opacity: (style?.descriptionColor || style?.subtitleColor) ? 1 : 0.7,
                    maxWidth: '800px',
                    margin: getDescMargin(descAlign),
                    textAlign: descAlign,
                    fontFamily: getFontFamily(style?.descriptionFont || style?.subtitleFont || style?.bodyFont, context?.primaryFont, context?.secondaryFont),
                    color: style?.descriptionColor || style?.subtitleColor || textColor,
                }}>
                    {renderSafeText(data.description || data.subtitle)}
                </p>
            )}
            <style>{`
                @media (max-width: 768px) {
                    .mobile-stack-${id} { grid-template-columns: 1fr !important; }
                }
            `}</style>
            <div className={`mobile-stack-${id}`} style={{
                display: 'grid',
                // @media (max-width:768px) acima só dispara se a JANELA do navegador for
                // estreita de verdade — o preview "Mobile" do editor é um mockup de telefone
                // dentro de uma página desktop normal, então a media query nunca ativa ali.
                // isPreviewMobile reflete o toggle do editor diretamente, sem depender do
                // viewport real (mesma lógica já usada pro hambúrguer/menu do navbar).
                gridTemplateColumns: isPreviewMobile ? '1fr' : (data.columns && data.columns !== 'auto' ? `repeat(${data.columns}, minmax(0, 1fr))` : 'repeat(auto-fit, minmax(280px, 1fr))'),
                gap: '24px',
            }}>
                {cards.map((c, i) => {
                    const imgAlign = c.imageAlign || 'center';
                    const txtAlign = c.textAlign || 'center';
                    const IconComponent = LucideIcons[c.icon];

                    const getShadow = (sh) => {
                        if (!sh || sh === 'none') return 'none';
                        if (sh === 'md') return '0 4px 20px rgba(0,0,0,0.1)';
                        if (sh === 'lg') return '0 10px 30px rgba(0,0,0,0.15)';
                        return '0 2px 12px rgba(0,0,0,0.06)';
                    };

                    const cardTitleStyle = {
                        fontSize: c.titleSize || style.cardTitleSize || '20px',
                        fontWeight: getFontWeight(c.titleWeight || style.cardTitleWeight, '600'),
                        color: c.titleColor || style.cardTitleColor || '#1e293b',
                        marginBottom: '8px',
                        fontFamily: getFontFamily(c.titleFont || style.cardTitleFont, context?.primaryFont, context?.secondaryFont)
                    };

                    const cardDescStyle = {
                        fontSize: c.descSize || style.cardBodySize || '14px',
                        fontWeight: getFontWeight(c.descWeight || style.cardBodyWeight, '400'),
                        color: c.descColor || style.cardDescColor || '#64748b',
                        lineHeight: 1.6,
                        fontFamily: getFontFamily(c.descFont || style.cardBodyFont, context?.primaryFont, context?.secondaryFont),
                        margin: '0 0 20px 0'
                    };

                    return (
                        <div key={i} data-type="card-item" style={{
                            background: c.bgColor || getCardBackground(style, style?.cardOpacity !== undefined ? style.cardOpacity : 0.9),
                            borderTopLeftRadius: c.cardRadiusTopLeft || style?.cardRadiusTopLeft || (style?.cardRadius !== undefined ? style.cardRadius : (style?.cardRounded ?? 8)) + 'px',
                            borderTopRightRadius: c.cardRadiusTopRight || style?.cardRadiusTopRight || (style?.cardRadius !== undefined ? style.cardRadius : (style?.cardRounded ?? 8)) + 'px',
                            borderBottomRightRadius: c.cardRadiusBottomRight || style?.cardRadiusBottomRight || (style?.cardRadius !== undefined ? style.cardRadius : (style?.cardRounded ?? 8)) + 'px',
                            borderBottomLeftRadius: c.cardRadiusBottomLeft || style?.cardRadiusBottomLeft || (style?.cardRadius !== undefined ? style.cardRadius : (style?.cardRounded ?? 8)) + 'px',
                            overflow: 'hidden',
                            display: 'flex',
                            flexDirection: 'column',
                            boxShadow: getShadow(c.cardShadow || style?.cardShadow),
                            border: c.borderWidth || c.borderColor
                                ? `${parseInt(c.borderWidth) || 0}px solid ${c.borderColor || 'transparent'}`
                                : (style?.showCardBorder !== false)
                                    ? `${parseInt(style?.cardBorderWidth) || 0}px solid ${style?.cardBorderColor || 'rgba(0,0,0,0.05)'}`
                                    : 'none',
                            padding: 0,
                        }}>
                            {mediaType === 'image' && c.imageUrl && (
                                <div style={{ width: '100%', padding: c.imagePadding || '0px', boxSizing: 'border-box' }}>
                                    <div style={{ width: '100%', height: c.imageHeight || '200px', overflow: 'hidden' }}>
                                        <img data-type="image"
                                            src={normalizeImageUrl(c.imageUrl)}
                                            {...getImageSeoAttributes(c.imageUrl, context?.mediaMetadata, c.title)}
                                            style={{ width: '100%', height: '100%', objectFit: c.imageObjectFit || 'cover', display: 'block' }}
                                        />
                                    </div>
                                </div>
                            )}

                            <div style={{ 
                                padding: style?.cardPadding || '24px',
                                flex: 1, 
                                display: 'flex', 
                                flexDirection: 'column', 
                                textAlign: txtAlign 
                            }}>
                                {mediaType === 'icon' && (
                                    <div style={{ textAlign: imgAlign, marginBottom: '16px', minHeight: style?.cardIconSize || 40 }}>
                                        {IconComponent ? (
                                            <IconComponent 
                                                size={style?.cardIconSize || 40} 
                                                stroke={c.iconColor || '#385090'} 
                                                color={c.iconColor || '#385090'}
                                                style={{ display: 'inline-block', color: c.iconColor || '#385090' }} 
                                            />
                                        ) : (
                                            <div style={{ fontSize: (style?.cardIconSize || 40) + 'px', lineHeight: 1, color: c.iconColor || '#385090' }}>{c.icon || '⭐'}</div>
                                        )}
                                    </div>
                                )}

                                <h3 data-type="title" style={cardTitleStyle}>
                                    {renderSafeText(c.title)}
                                </h3>
                                <p data-type="description" style={cardDescStyle}>
                                    {renderSafeText(c.description)}
                                </p>

                                {(c.buttonText && c.buttonText.trim()) && (() => {
                                    const btnLinkType = c.buttonLinkType || (c.buttonLink?.startsWith('#') ? 'anchor' : 'url');
                                    const btnHref = btnLinkType === 'popup' ? 'javascript:void(0)' : (c.buttonLink || '#');
                                    const btnTarget = btnLinkType === 'url' ? (c.buttonLinkTarget || '_self') : undefined;
                                    return (
                                    <div style={{ marginTop: 'auto', textAlign: c.btnAlign || txtAlign }}>
                                        <a
                                            href={btnHref}
                                            target={btnTarget}
                                            data-popup-id={btnLinkType === 'popup' ? (c.buttonLinkPopupId || undefined) : undefined}
                                            style={{
                                                display: 'inline-block',
                                                padding: style?.cardBtnPaddingTop ? `${style.cardBtnPaddingTop} ${style.cardBtnPaddingRight} ${style.cardBtnPaddingBottom} ${style.cardBtnPaddingLeft}` : (style?.cardBtnPadding || '10px 24px'),
                                                backgroundColor: c.btnBgColor || hexToRgba(style?.cardBtnBgColor || style?.cardBtnBg || '#385090', style?.cardBtnBgOpacity ?? 1),
                                                color: c.btnTextColor || style?.cardBtnTextColor || style?.cardBtnColor || '#ffffff',
                                                borderRadius: style?.cardBtnRadius || (style?.cardBtnRounded ?? 8) + 'px',
                                                textDecoration: 'none',
                                                fontWeight: getFontWeight(style?.cardBtnWeight || c.btnWeight || '600'),
                                                fontSize: style?.cardBtnSize || c.btnSize || '14px',
                                                fontFamily: getFontFamily(style?.cardBtnFont || c.btnFont || 'system-ui', context?.primaryFont, context?.secondaryFont),
                                                transition: 'all 0.2s',
                                                border: (style?.showCardBtnBorder !== false)
                                                    ? `${parseInt(style?.cardBtnBorderWidth) || 0}px solid ${style?.cardBtnBorderColor || 'transparent'}`
                                                    : 'none'
                                            }}
                                            onMouseOver={e => {
                                                if (c.btnHoverBgColor) e.currentTarget.style.backgroundColor = c.btnHoverBgColor;
                                                else if (style?.cardBtnHoverBgColor || style?.cardBtnHoverBg) e.currentTarget.style.backgroundColor = hexToRgba(style?.cardBtnHoverBgColor || style?.cardBtnHoverBg || '#0052cc', style?.cardBtnHoverBgOpacity ?? 1);
                                                else e.currentTarget.style.filter = 'brightness(0.9)';
                                                
                                                if (c.btnHoverTextColor || style?.cardBtnHoverColor || style?.cardBtnHoverTextColor) 
                                                    e.currentTarget.style.color = c.btnHoverTextColor || style?.cardBtnHoverColor || style?.cardBtnHoverTextColor;
                                                
                                                if (style?.cardBtnHoverBorderColor) e.currentTarget.style.borderColor = style.cardBtnHoverBorderColor;
                                                
                                                e.currentTarget.style.transform = 'scale(1.02)';
                                            }}
                                            onMouseOut={e => {
                                                e.currentTarget.style.backgroundColor = c.btnBgColor || hexToRgba(style?.cardBtnBgColor || style?.cardBtnBg || '#385090', style?.cardBtnBgOpacity ?? 1);
                                                e.currentTarget.style.color = c.btnTextColor || style?.cardBtnTextColor || style?.cardBtnColor || '#ffffff';
                                                e.currentTarget.style.borderColor = style?.cardBtnBorderColor || 'transparent';
                                                e.currentTarget.style.filter = 'none';
                                                e.currentTarget.style.transform = 'scale(1)';
                                            }}
                                        >
                                            {c.buttonText}
                                        </a>
                                    </div>
                                    );
                                })()}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

// ===================== DIVIDED SERVICES SECTION =====================
const DividedServicesSection = ({ id, data, style, isPreviewMobile, context }) => {
    const cards = data.cards || [];
    const dividerColor = style?.dividerColor || 'rgba(255,255,255,0.2)';
    const dividerWidth = style?.dividerWidth || '1px';
    const showNumbers = style?.showNumbers !== false;
    
    const cardBg = style?.cardBg || style?.backgroundColor || '#4c1d95';
    const cardOpacity = style?.cardOpacity ?? 1;
    const cardRadius = style?.cardRadius ?? 8;
    const cardPadding = style?.cardPadding || '40px';
    const cardInternalSpacing = style?.cardInternalSpacing || '24px';
    const cardBorderWidth = style?.cardBorderWidth ?? 0;
    const cardBorderColor = style?.cardBorderColor || 'transparent';

    // Reserve room for 2 lines of title regardless of how many the text actually
    // needs, so cards with a short one-line title and cards with a long,
    // wrapping title still start their description at the same height.
    const cardTitleFontSizeNum = parseInt(style?.cardTitleSize) || 24;
    const cardTitleLineHeight = 1.3;
    const cardTitleStyle = {
        fontSize: style?.cardTitleSize || '24px',
        fontWeight: getFontWeight(style?.cardTitleWeight, '700'),
        color: style?.cardTitleColor || '#ffffff',
        marginBottom: cardInternalSpacing,
        marginTop: 0,
        lineHeight: cardTitleLineHeight,
        minHeight: `${cardTitleFontSizeNum * cardTitleLineHeight * 2}px`,
        fontFamily: getFontFamily(style?.cardTitleFont || style?.titleFont, context?.primaryFont, context?.secondaryFont),
    };

    const cardDescStyle = {
        fontSize: style?.cardDescSize || '16px',
        fontWeight: getFontWeight(style?.cardDescWeight, '400'),
        color: style?.cardDescColor || 'rgba(255,255,255,0.8)',
        lineHeight: 1.7,
        fontFamily: getFontFamily(style?.cardDescFont || style?.bodyFont, context?.primaryFont, context?.secondaryFont),
        margin: 0
    };

    const titleAlign = isPreviewMobile ? (style?.mobTitleAlign || style?.titleAlign || 'center') : (style?.titleAlign || 'center');
    const descAlign = isPreviewMobile ? (style?.mobDescriptionAlign || style?.descriptionAlign || 'center') : (style?.descriptionAlign || 'center');

    const getDescMargin = (align) => {
        if (align === 'left') return '0 0 48px 0';
        if (align === 'right') return '0 0 48px auto';
        return '0 auto 48px';
    };

    return (
        <div style={{ width: '100%' }}>
            <MiniTitle data={data} style={style} textColor={style?.textColor || '#1e293b'} isPreviewMobile={isPreviewMobile} context={context} />
            {(data.title && !data.hideTitle) && (
                <h2 data-type="title" style={{
                    fontSize: style?.titleSize || '36px',
                    fontWeight: getFontWeight(style?.titleWeight, '700'),
                    margin: '0 auto 12px',
                    fontFamily: getFontFamily(style?.titleFont, context?.primaryFont, context?.secondaryFont),
                    color: style?.titleColor || style?.textColor || '#1e293b',
                    textAlign: titleAlign
                }}>
                    {renderSafeText(data.title)}
                </h2>
            )}
            {((data.description || data.subtitle) && !data.hideSubtitle && !data.hideDescription) && (
                <p data-type="description" style={{
                    fontSize: style?.descriptionSize || style?.subtitleSize || style?.bodySize || '16px',
                    fontWeight: getFontWeight(style?.descriptionWeight || style?.subtitleWeight || style?.bodyWeight, '400'),
                    opacity: (style?.descriptionColor || style?.subtitleColor) ? 1 : 0.7,
                    maxWidth: '800px',
                    margin: getDescMargin(descAlign),
                    textAlign: descAlign,
                    fontFamily: getFontFamily(style?.descriptionFont || style?.subtitleFont || style?.bodyFont, context?.primaryFont, context?.secondaryFont),
                    color: style?.descriptionColor || style?.subtitleColor || style?.textColor || '#1e293b',
                }}>
                    {renderSafeText(data.description || data.subtitle)}
                </p>
            )}
            <div>
                <div style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    background: cardBg,
                    opacity: cardOpacity,
                    borderRadius: `${cardRadius}px`,
                    border: `${cardBorderWidth}px solid ${cardBorderColor}`,
                    overflow: 'hidden',
                    width: '100%',
                    boxShadow: '0 20px 50px rgba(0,0,0,0.1)'
                }}>
                    {cards.map((card, i) => {
                        const Icon = card.icon && LucideIcons[card.icon] ? LucideIcons[card.icon] : null;
                        const mediaType = data.mediaType || 'icon';

                        return (
                            <div key={i} data-type="card-item" style={{
                                flex: '1 1 300px',
                                padding: cardPadding,
                                position: 'relative',
                                textAlign: 'left',
                                borderRight: (i < cards.length - 1 && !isPreviewMobile) ? `${dividerWidth} solid ${dividerColor}` : 'none',
                                borderBottom: (i < cards.length - 1 && isPreviewMobile) ? `${dividerWidth} solid ${dividerColor}` : 'none',
                                minHeight: '220px',
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'center',
                                overflow: 'hidden'
                            }}>
                                {showNumbers && (
                                    <div style={{
                                        position: 'absolute',
                                        right: '15px',
                                        bottom: '-20px',
                                        fontSize: '150px',
                                        fontWeight: '900',
                                        color: style?.numberColor || 'rgba(255,255,255,0.05)',
                                        pointerEvents: 'none',
                                        opacity: style?.numberOpacity ?? 0.05,
                                        lineHeight: 1,
                                        zIndex: 0,
                                        fontFamily: 'Arial Black, sans-serif'
                                    }}>
                                        {(i + 1).toString().padStart(2, '0')}
                                    </div>
                                )}
                                <div style={{ position: 'relative', zIndex: 1 }}>
                                    {mediaType === 'icon' && Icon && (
                                        <div style={{ marginBottom: cardInternalSpacing }}>
                                            <Icon size={40} color={card.iconColor || style?.cardIconColor || '#ffffff'} />
                                        </div>
                                    )}
                                    {mediaType === 'image' && card.imageUrl && (
                                        <div style={{ width: '60px', height: '60px', borderRadius: '8px', overflow: 'hidden', marginBottom: cardInternalSpacing }}>
                                            <img src={normalizeImageUrl(card.imageUrl)} {...getImageSeoAttributes(card.imageUrl, context?.mediaMetadata, card.title || '')} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                        </div>
                                    )}
                                    <h3 data-type="title" style={cardTitleStyle}>
                                        {renderSafeText(card.title)}
                                    </h3>
                                    <p data-type="description" style={cardDescStyle}>
                                        {renderSafeText(card.description)}
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

// ===================== BLOG SECTION =====================
const BlogSection = ({ id, data, style, context = {}, isPreviewMobile }) => {
    const bg = getBackgroundStyle(style);
    const textColor = style?.textColor || '#1e293b';

    let posts = context.posts && context.posts.length > 0 ? context.posts : data.posts || [];

    const count = data.count || 3;
    const columns = data.columns || 3;
    const showExcerpt = data.showExcerpt !== false;
    const excerptLength = data.excerptLength || 120;
    const showCategory = data.showCategory !== false;
    const readMoreText = data.readMoreText || 'Leia Mais';
    const categoryId = data.categoryId;

    if (categoryId && typeof categoryId === 'string' && categoryId.length > 0) {
        posts = posts.filter(p => String(p.category_id) === categoryId || (p.categories && String(p.categories.id) === categoryId));
    }

    posts = posts.slice(0, count);

    const titleAlign = isPreviewMobile ? (style?.mobTitleAlign || style?.titleAlign || 'center') : (style?.titleAlign || 'center');
    // Blog não tem campo "description" — o texto de apoio é data.subtitle, então o
    // painel de propriedades grava o alinhamento em subtitleAlign/mobSubtitleAlign (ver
    // mesma nota em ServicesSection).
    const descAlign = isPreviewMobile ? (style?.mobDescriptionAlign || style?.mobSubtitleAlign || style?.descriptionAlign || style?.subtitleAlign || 'center') : (style?.descriptionAlign || style?.subtitleAlign || 'center');

    const getDescMargin = (align) => {
        if (align === 'left') return '0 0 48px 0';
        if (align === 'right') return '0 0 48px auto';
        return '0 auto 48px';
    };

    const btnPadding = (style?.readMoreBtnPaddingTop || style?.readMoreBtnPaddingBottom)
        ? `${style?.readMoreBtnPaddingTop || '10px'} ${style?.readMoreBtnPaddingRight || '20px'} ${style?.readMoreBtnPaddingBottom || '10px'} ${style?.readMoreBtnPaddingLeft || '20px'}`
        : '10px 20px';

    const btnStyle = {
        display: 'inline-block',
        marginTop: '16px',
        padding: btnPadding,
        fontSize: style?.readMoreBtnSize || '14px',
        fontWeight: getFontWeight(style?.readMoreBtnWeight, '600'),
        fontFamily: getFontFamily(style?.readMoreBtnFont, context?.primaryFont, context?.secondaryFont),
        color: style?.readMoreBtnTextColor || '#ffffff',
        background: style?.readMoreBtnBgColor || 'var(--primary-color)',
        borderRadius: style?.readMoreBtnRadius || '8px',
        border: `${style?.readMoreBtnBorderWidth || '0px'} solid ${style?.readMoreBtnBorderColor || 'transparent'}`,
        textDecoration: 'none',
        cursor: 'pointer',
        alignSelf: 'flex-start',
        transition: 'background 0.2s, color 0.2s',
    };

    const defaultPosts = Array.from({ length: columns }, (_, i) => ({
        title: `Artigo de Exemplo ${i + 1}`,
        excerpt: 'Resumo do artigo com um texto de exemplo para visualização no editor.',
        thumbnail_url: '',
        updated_at: '2026-02-24T00:00:00Z',
        slug: '#',
        categories: { name: 'Categoria', color: '#385090' },
    }));

    const btnClass = `blog-readmore-${id}`;

    return (
        <div style={{ width: '100%' }}>
            <style dangerouslySetInnerHTML={{ __html: `
                .${btnClass}:hover {
                    background-color: ${hexToRgba(style?.readMoreBtnHoverBgColor || '#0052cc', style?.readMoreBtnHoverBgOpacity ?? 1)} !important;
                    color: ${style?.readMoreBtnHoverColor || '#ffffff'} !important;
                    border-color: ${style?.readMoreBtnHoverBorderColor || 'transparent'} !important;
                }
            `}} />
            <MiniTitle data={data} style={style} textColor={textColor} isPreviewMobile={isPreviewMobile} context={context} />
            <h2 data-type="title" style={{
                fontSize: style?.titleSize || '36px',
                fontWeight: getFontWeight(style?.titleWeight, '700'),
                textAlign: titleAlign,
                marginBottom: '12px',
                fontFamily: getFontFamily(style?.titleFont, context?.primaryFont, context?.secondaryFont),
                color: style?.titleColor || textColor,
            }}>
                {data.title || 'Blog'}
            </h2>
            {((data.description || data.subtitle) && !data.hideSubtitle && !data.hideDescription) && (
                <p data-type="description" style={{
                    fontSize: style?.descriptionSize || style?.subtitleSize || style?.bodySize || '16px',
                    fontWeight: getFontWeight(style?.descriptionWeight || style?.subtitleWeight || style?.bodyWeight, '400'),
                    opacity: (style?.descriptionColor || style?.subtitleColor) ? 1 : 0.7,
                    textAlign: descAlign,
                    margin: getDescMargin(descAlign),
                    maxWidth: '800px',
                    fontFamily: getFontFamily(style?.descriptionFont || style?.subtitleFont || style?.bodyFont, context?.primaryFont, context?.secondaryFont),
                    color: style?.descriptionColor || style?.subtitleColor || textColor,
                }}>
                    {renderSafeText(data.description || data.subtitle || 'Últimas notícias e artigos.')}
                </p>
            )}
            <div style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${isPreviewMobile ? 1 : columns}, 1fr)`,
                gap: '24px',
            }}>
                {(posts.length > 0 ? posts : defaultPosts).map((post, i) => (
                    <div key={i} data-type="blog-post" style={{
                        background: 'rgba(255,255,255,0.95)',
                        borderRadius: '8px',
                        overflow: 'hidden',
                        boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
                        border: '1px solid rgba(0,0,0,0.05)',
                        display: 'flex',
                        flexDirection: 'column'
                    }}>
                        <div style={{
                            height: '180px',
                            background: post.thumbnail_url
                                ? `url(${normalizeImageUrl(post.thumbnail_url)}) center/cover`
                                : 'linear-gradient(135deg, #667eea, #764ba2)',
                        }} />
                        <div style={{ padding: '20px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                            <span style={{
                                fontSize: '12px', color: '#94a3b8', fontFamily: getFontFamily(style?.bodyFont, context?.primaryFont, context?.secondaryFont), display: 'flex', justifyContent: 'space-between'
                            }}>
                                <span>{post.updated_at ? new Date(post.updated_at).toLocaleDateString() : post.date || ''}</span>
                                {showCategory && post.categories?.name && (
                                    <span style={{ color: post.categories.color || '#385090', fontWeight: '600' }}>{post.categories.name}</span>
                                )}
                            </span>
                            <a href={post.slug ? `/blog/${post.slug}` : '#'} style={{ textDecoration: 'none', color: 'inherit' }}>
                                <h3 style={{
                                    fontSize: style?.cardTitleSize || '18px',
                                    fontWeight: getFontWeight(style?.cardTitleWeight, '600'),
                                    margin: '8px 0',
                                    color: style?.cardTitleColor || '#1e293b',
                                    fontFamily: getFontFamily(style?.cardTitleFont, context?.primaryFont, context?.secondaryFont),
                                    display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden'
                                }}>
                                    {post.title}
                                </h3>
                            </a>
                            {showExcerpt && post.excerpt && (
                                <p style={{
                                    fontSize: style?.cardBodySize || '14px',
                                    fontWeight: getFontWeight(style?.cardBodyWeight, '400'),
                                    color: style?.cardDescColor || '#64748b',
                                    fontFamily: getFontFamily(style?.cardBodyFont, context?.primaryFont, context?.secondaryFont),
                                    lineHeight: 1.5, flex: 1,
                                }}>
                                    {post.excerpt.length > excerptLength ? post.excerpt.slice(0, excerptLength) + '…' : post.excerpt}
                                </p>
                            )}
                            <a href={post.slug ? `/blog/${post.slug}` : '#'} className={btnClass} style={btnStyle}>{readMoreText}</a>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

// ===================== GALLERY SECTION =====================
const GallerySection = ({ data, style, isPreviewMobile, context }) => {

    const bg = getBackgroundStyle(style);
    const textColor = style?.textColor || '#1e293b';
    const images = data.images || [];
    const columns = data.columns || 3;
    const isPublishMode = usePublishMode();

    const titleAlign = isPreviewMobile ? (style?.mobTitleAlign || style?.titleAlign || 'center') : (style?.titleAlign || 'center');
    const descAlign = isPreviewMobile ? (style?.mobDescriptionAlign || style?.descriptionAlign || 'center') : (style?.descriptionAlign || 'center');

    const getDescMargin = (align) => {
        if (align === 'left') return '0 0 40px 0';
        if (align === 'right') return '0 0 40px auto';
        return '0 auto 40px';
    };

    const galleryRadius = style?.galleryRadius ?? 8;
    const galleryBorderWidth = style?.galleryBorderWidth ?? 0;
    const galleryBorderColor = style?.galleryBorderColor || 'transparent';

    const [lightboxImage, setLightboxImage] = useState(null);

    return (
        <div style={{ width: '100%' }}>
            <MiniTitle data={data} style={style} textColor={textColor} isPreviewMobile={isPreviewMobile} context={context} />
            <h2 data-type="title" style={{
                fontSize: style?.titleSize || '36px', 
                fontWeight: getFontWeight(style?.titleWeight, '700'), 
                textAlign: titleAlign,
                marginBottom: '12px', 
                fontFamily: getFontFamily(style?.titleFont, context?.primaryFont, context?.secondaryFont),
                color: style?.titleColor || textColor,
            }}>
                {data.title || 'Galeria'}
            </h2>
            {((data.description || data.subtitle) && !data.hideSubtitle && !data.hideDescription) && (
                <p data-type="description" style={{
                    fontSize: style?.descriptionSize || style?.subtitleSize || style?.bodySize || '16px', 
                    fontWeight: getFontWeight(style?.descriptionWeight || style?.subtitleWeight || style?.bodyWeight, '400'),
                    opacity: (style?.descriptionColor || style?.subtitleColor) ? 1 : 0.7,
                    textAlign: descAlign,
                    margin: getDescMargin(descAlign),
                    maxWidth: '800px',
                    fontFamily: getFontFamily(style?.descriptionFont || style?.subtitleFont || style?.bodyFont, context?.primaryFont, context?.secondaryFont),
                    color: style?.descriptionColor || style?.subtitleColor || textColor,
                }}>
                    {renderSafeText(data.description || data.subtitle || 'Veja nossos trabalhos.')}
                </p>
            )}
            <div style={{
                display: 'grid',
                gridTemplateColumns: isPreviewMobile ? 'repeat(1, 1fr)' : `repeat(${columns}, 1fr)`,
                gap: '16px',
            }}>
                {(images.length > 0 ? images : [
                    { url: 'https://placehold.co/400x300/e2e8f0/94a3b8?text=1', alt: 'Foto 1' },
                    { url: 'https://placehold.co/400x300/e2e8f0/94a3b8?text=2', alt: 'Foto 2' },
                    { url: 'https://placehold.co/400x300/e2e8f0/94a3b8?text=3', alt: 'Foto 3' },
                    { url: 'https://placehold.co/400x300/e2e8f0/94a3b8?text=4', alt: 'Foto 4' },
                    { url: 'https://placehold.co/400x300/e2e8f0/94a3b8?text=5', alt: 'Foto 5' },
                    { url: 'https://placehold.co/400x300/e2e8f0/94a3b8?text=6', alt: 'Foto 6' },
                ]).map((img, i) => (
                    <div key={i} data-type="gallery-item"
                        onClick={() => isPublishMode && setLightboxImage(img.url || img.imageUrl)}
                        style={{
                            borderRadius: `${galleryRadius}px`,
                            aspectRatio: '4/3',
                            border: galleryBorderWidth > 0 ? `${galleryBorderWidth}px solid ${galleryBorderColor}` : 'none',
                            cursor: isPublishMode ? 'zoom-in' : 'pointer',
                            transition: isPublishMode ? 'transform 0.2s ease-in-out' : 'none',
                            position: 'relative',
                        }}
                        onMouseOver={isPublishMode ? (e => e.currentTarget.style.transform = 'scale(1.02)') : undefined}
                        onMouseOut={isPublishMode ? (e => e.currentTarget.style.transform = 'scale(1)') : undefined}
                    >
                        {(img.url || img.imageUrl) ? (
                            <img
                                src={normalizeImageUrl(img.url || img.imageUrl)}
                                {...getImageSeoAttributes(img.url || img.imageUrl, context?.mediaMetadata, img.alt || `Foto ${i + 1}`)}
                                style={{
                                    width: '100%', height: '100%',
                                    objectFit: 'cover', display: 'block',
                                    borderRadius: `${galleryRadius}px`,
                                }}
                            />
                        ) : (
                            <div style={{
                                width: '100%',
                                height: '100%',
                                background: 'rgba(0,0,0,0.03)',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '8px',
                                color: 'rgba(0,0,0,0.3)',
                                fontSize: '11px',
                                fontWeight: '600',
                                border: '1px dashed rgba(0,0,0,0.1)',
                                borderRadius: `${galleryRadius}px`,
                            }}>
                                <LucideIcons.Image size={28} opacity={0.4} />
                                <span>SEM IMAGEM</span>
                            </div>
                        )}
                    </div>
                ))}
            </div>

            {/* Lightbox Overlay */}
            {lightboxImage && (
                <div 
                    onClick={() => setLightboxImage(null)}
                    style={{
                        position: 'fixed',
                        inset: 0,
                        background: 'rgba(0,0,0,0.9)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 9999,
                        cursor: 'zoom-out',
                        padding: '40px',
                        backdropFilter: 'blur(4px)'
                    }}
                >
                    <img 
                        src={normalizeImageUrl(lightboxImage)} 
                        style={{ 
                            maxWidth: '100%', 
                            maxHeight: '100%', 
                            objectFit: 'contain',
                            boxShadow: '0 0 50px rgba(0,0,0,0.8)',
                            borderRadius: '4px',
                            transition: 'all 0.3s'
                        }} 
                        {...getImageSeoAttributes(lightboxImage, context?.mediaMetadata, 'Lightbox')}
                    />
                    <button 
                        onClick={(e) => { e.stopPropagation(); setLightboxImage(null); }}
                        style={{
                            position: 'absolute',
                            top: '20px',
                            right: '20px',
                            background: 'rgba(255,255,255,0.1)',
                            border: 'none',
                            color: 'white',
                            width: '44px',
                            height: '44px',
                            borderRadius: '50%',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '24px',
                            transition: 'background 0.2s'
                        }}
                        onMouseOver={e => e.currentTarget.style.background = 'rgba(255,255,255,0.2)'}
                        onMouseOut={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
                    >
                        <X size={28} />
                    </button>
                </div>
            )}
        </div>
    );
};

// ===================== BANCOS SECTION =====================
const BancosSection = ({ data, style, isPreviewMobile, context }) => {
    const bg = getBackgroundStyle(style);
    const textColor = style?.textColor || '#1e293b';
    const images = data.images || [];
    const isPublishMode = usePublishMode();

    const titleAlign = isPreviewMobile ? (style?.mobTitleAlign || style?.titleAlign || 'center') : (style?.titleAlign || 'center');
    const descAlign = isPreviewMobile ? (style?.mobDescriptionAlign || style?.descriptionAlign || 'center') : (style?.descriptionAlign || 'center');

    const getDescMargin = (align) => {
        if (align === 'left') return '0 0 40px 0';
        if (align === 'right') return '0 0 40px auto';
        return '0 auto 40px';
    };

    const galleryRadius = style?.galleryRadius ?? 8;
    const imageHeight = style?.imageHeight ?? 60;
    const imageWidth = style?.imageWidth ?? 140;
    const carouselSpeed = style?.carouselSpeed ?? 20;
    const logoBg = style?.logoBg || '#f8fafc';
    const logoBorderWidth = style?.logoBorderWidth ?? 1;
    const logoBorderColor = style?.logoBorderColor || '#e2e8f0';

    const [selectedBancos, setSelectedBancos] = useState(
        (context?.selectedBancos || []).map(normalizeBankName)
    );

    useEffect(() => {
        if (context?.selectedBancos) {
            setSelectedBancos(context.selectedBancos.map(normalizeBankName));
        } else if (context?.projectId) {
            const fetchBancos = async () => {
                try {
                    const { data: proj } = await api
                        .from('projects')
                        .select('user_id')
                        .eq('id', context.projectId)
                        .single();
                    if (proj?.user_id) {
                        const { data: icData } = await api
                            .from('intermediario_credito_data')
                            .select('mutuantes_vinculacao')
                            .eq('user_id', proj.user_id)
                            .single();
                        if (icData?.mutuantes_vinculacao) {
                            setSelectedBancos(icData.mutuantes_vinculacao.map(normalizeBankName));
                        }
                    }
                } catch (err) {
                    console.error('Error fetching banks in BancosSection:', err);
                }
            };
            fetchBancos();
        }
    }, [context?.selectedBancos, context?.projectId]);

    const visibleImages = selectedBancos.length > 0
        ? selectedBancos.map(bankName => ({
            url: `/bancos/${encodeURIComponent(bankName)}.png`,
            alt: bankName
          }))
        : (images.length > 0 ? images.map(img => {
            const normalized = normalizeBankName(img.alt);
            return {
                ...img,
                alt: normalized || img.alt,
                url: normalized ? `/bancos/${encodeURIComponent(normalized)}.png` : img.url
            };
          }) : [
            { url: 'https://placehold.co/180x80/e2e8f0/94a3b8?text=Santander', alt: 'Banco Santander Totta, S.A.' },
            { url: 'https://placehold.co/180x80/e2e8f0/94a3b8?text=Novo+Banco', alt: 'Novo Banco, S.A.' },
            { url: 'https://placehold.co/180x80/e2e8f0/94a3b8?text=Caixa+Geral', alt: 'Caixa Geral de Depósitos, S.A.' },
          ]);

    const marqueeItems = [...visibleImages, ...visibleImages];
    const marqueeKeyframeName = `marquee-anim-${carouselSpeed}`;

    return (
        <div style={{ width: '100%', overflow: 'hidden', position: 'relative' }}>
            <MiniTitle data={data} style={style} textColor={textColor} isPreviewMobile={isPreviewMobile} context={context} />
            <h2 data-type="title" style={{
                fontSize: style?.titleSize || '32px', 
                fontWeight: getFontWeight(style?.titleWeight, '700'), 
                textAlign: titleAlign,
                marginBottom: '12px', 
                fontFamily: getFontFamily(style?.titleFont, context?.primaryFont, context?.secondaryFont),
                color: style?.titleColor || textColor,
            }}>
                {data.title || 'Bancos Parceiros'}
            </h2>
            {((data.description || data.subtitle) && !data.hideSubtitle && !data.hideDescription) && (
                <p data-type="description" style={{
                    fontSize: style?.descriptionSize || style?.subtitleSize || style?.bodySize || '16px',
                    fontWeight: getFontWeight(style?.descriptionWeight || style?.subtitleWeight || style?.bodyWeight, '400'),
                    opacity: (style?.descriptionColor || style?.subtitleColor) ? 1 : 0.7,
                    textAlign: descAlign,
                    margin: getDescMargin(descAlign),
                    maxWidth: '800px',
                    fontFamily: getFontFamily(style?.descriptionFont || style?.subtitleFont || style?.bodyFont, context?.primaryFont, context?.secondaryFont),
                    color: style?.descriptionColor || style?.subtitleColor || textColor,
                }}>
                    {renderSafeText(data.description || data.subtitle || '')}
                </p>
            )}

            <style>{`
                @keyframes ${marqueeKeyframeName} {
                    0% { transform: translateX(0); }
                    100% { transform: translateX(-50%); }
                }
                .bancos-marquee-track {
                    display: flex;
                    width: max-content;
                    gap: 32px;
                    padding: 10px 0;
                    animation: ${marqueeKeyframeName} ${carouselSpeed}s linear infinite;
                }
                .bancos-marquee-track:hover {
                    animation-play-state: paused;
                }
                .bancos-marquee-container {
                    width: 100%;
                    overflow: hidden;
                    position: relative;
                }
                .bancos-marquee-container::before,
                .bancos-marquee-container::after {
                    content: "";
                    position: absolute;
                    top: 0;
                    bottom: 0;
                    width: 80px;
                    z-index: 2;
                    pointer-events: none;
                }
                .bancos-marquee-container::before {
                    left: 0;
                    background: linear-gradient(to right, ${style.backgroundColor || '#ffffff'} 0%, transparent 100%);
                }
                .bancos-marquee-container::after {
                    right: 0;
                    background: linear-gradient(to left, ${style.backgroundColor || '#ffffff'} 0%, transparent 100%);
                }
            `}</style>

            <div className="bancos-marquee-container">
                <div className="bancos-marquee-track">
                    {marqueeItems.map((img, i) => (
                        <div key={i} data-type="gallery-item"
                            style={{
                                width: `${imageWidth}px`,
                                height: `${imageHeight}px`,
                                borderRadius: `${galleryRadius}px`,
                                flexShrink: 0,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                background: logoBg,
                                border: logoBorderWidth > 0 ? `${logoBorderWidth}px solid ${logoBorderColor}` : 'none',
                                padding: '8px',
                                boxSizing: 'border-box',
                                transition: 'all 0.2s ease',
                                cursor: 'pointer',
                            }}
                            onMouseOver={e => {
                                e.currentTarget.style.transform = 'scale(1.05)';
                                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)';
                            }}
                            onMouseOut={e => {
                                e.currentTarget.style.transform = 'scale(1)';
                                e.currentTarget.style.boxShadow = 'none';
                            }}
                        >
                            {(img.url || img.imageUrl) ? (
                                <img
                                    src={normalizeImageUrl(img.url || img.imageUrl)}
                                    {...getImageSeoAttributes(img.url || img.imageUrl, context?.mediaMetadata, img.alt || `Banco ${i + 1}`)}
                                    style={{
                                        maxWidth: '100%',
                                        maxHeight: '100%',
                                        objectFit: 'contain',
                                        display: 'block',
                                    }}
                                    onError={(e) => {
                                        if (e.currentTarget.dataset.triedFallback) return;
                                        e.currentTarget.dataset.triedFallback = 'true';
                                        const alt = e.currentTarget.alt;
                                        const normalized = normalizeBankName(alt);
                                        if (normalized && normalized !== alt) {
                                            e.currentTarget.src = `/bancos/${encodeURIComponent(normalized)}.png`;
                                            return;
                                        }
                                        if (e.currentTarget.src.endsWith('..png')) {
                                            e.currentTarget.src = e.currentTarget.src.replace('..png', '.png');
                                        } else if (e.currentTarget.src.includes('S.A.')) {
                                            e.currentTarget.src = e.currentTarget.src.replace('S.A.png', 'S.A..png');
                                        }
                                    }}
                                />
                            ) : (
                                <span style={{ fontSize: '12px', color: '#94a3b8', fontWeight: 'bold' }}>
                                    {img.alt || `Banco ${i + 1}`}
                                </span>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

// ===================== CARROCEL IMAGENS SECTION =====================
const CarrocelImagensSection = ({ data, style, isPreviewMobile, context }) => {
    const bg = getBackgroundStyle(style);
    const textColor = style?.textColor || '#1e293b';
    const images = data.images || [];
    const isPublishMode = usePublishMode();

    const titleAlign = isPreviewMobile ? (style?.mobTitleAlign || style?.titleAlign || 'center') : (style?.titleAlign || 'center');
    const descAlign = isPreviewMobile ? (style?.mobDescriptionAlign || style?.descriptionAlign || 'center') : (style?.descriptionAlign || 'center');

    const getDescMargin = (align) => {
        if (align === 'left') return '0 0 40px 0';
        if (align === 'right') return '0 0 40px auto';
        return '0 auto 40px';
    };

    const galleryRadius = style?.galleryRadius ?? 8;
    const imageHeight = style?.imageHeight ?? 60;
    const imageWidth = style?.imageWidth ?? 140;
    const carouselSpeed = style?.carouselSpeed ?? 20;
    const logoBg = style?.logoBg || '#f8fafc';
    const logoBorderWidth = style?.logoBorderWidth ?? 1;
    const logoBorderColor = style?.logoBorderColor || '#e2e8f0';

    const visibleImages = images.length > 0 ? images : [
        { url: 'https://placehold.co/180x80/e2e8f0/94a3b8?text=Imagem+1', alt: 'Imagem 1' },
        { url: 'https://placehold.co/180x80/e2e8f0/94a3b8?text=Imagem+2', alt: 'Imagem 2' },
        { url: 'https://placehold.co/180x80/e2e8f0/94a3b8?text=Imagem+3', alt: 'Imagem 3' },
        { url: 'https://placehold.co/180x80/e2e8f0/94a3b8?text=Imagem+4', alt: 'Imagem 4' },
        { url: 'https://placehold.co/180x80/e2e8f0/94a3b8?text=Imagem+5', alt: 'Imagem 5' },
        { url: 'https://placehold.co/180x80/e2e8f0/94a3b8?text=Imagem+6', alt: 'Imagem 6' },
    ];

    const marqueeItems = [...visibleImages, ...visibleImages];
    const marqueeKeyframeName = `marquee-anim-${carouselSpeed}`;

    return (
        <div style={{ width: '100%', overflow: 'hidden', position: 'relative' }}>
            <MiniTitle data={data} style={style} textColor={textColor} isPreviewMobile={isPreviewMobile} context={context} />
            <h2 data-type="title" style={{
                fontSize: style?.titleSize || '32px', 
                fontWeight: getFontWeight(style?.titleWeight, '700'), 
                textAlign: titleAlign,
                marginBottom: '12px', 
                fontFamily: getFontFamily(style?.titleFont, context?.primaryFont, context?.secondaryFont),
                color: style?.titleColor || textColor,
            }}>
                {data.title || 'Carrocel de Imagens'}
            </h2>
            {((data.description || data.subtitle) && !data.hideSubtitle && !data.hideDescription) && (
                <p data-type="description" style={{
                    fontSize: style?.descriptionSize || style?.subtitleSize || style?.bodySize || '16px',
                    fontWeight: getFontWeight(style?.descriptionWeight || style?.subtitleWeight || style?.bodyWeight, '400'),
                    opacity: (style?.descriptionColor || style?.subtitleColor) ? 1 : 0.7,
                    textAlign: descAlign,
                    margin: getDescMargin(descAlign),
                    maxWidth: '800px',
                    fontFamily: getFontFamily(style?.descriptionFont || style?.subtitleFont || style?.bodyFont, context?.primaryFont, context?.secondaryFont),
                    color: style?.descriptionColor || style?.subtitleColor || textColor,
                }}>
                    {renderSafeText(data.description || data.subtitle || '')}
                </p>
            )}

            <style>{`
                @keyframes ${marqueeKeyframeName} {
                    0% { transform: translateX(0); }
                    100% { transform: translateX(-50%); }
                }
                .carrocel-marquee-track {
                    display: flex;
                    width: max-content;
                    gap: 32px;
                    padding: 10px 0;
                    animation: ${marqueeKeyframeName} ${carouselSpeed}s linear infinite;
                }
                .carrocel-marquee-track:hover {
                    animation-play-state: paused;
                }
                .carrocel-marquee-container {
                    width: 100%;
                    overflow: hidden;
                    position: relative;
                }
                .carrocel-marquee-container::before,
                .carrocel-marquee-container::after {
                    content: "";
                    position: absolute;
                    top: 0;
                    bottom: 0;
                    width: 80px;
                    z-index: 2;
                    pointer-events: none;
                }
                .carrocel-marquee-container::before {
                    left: 0;
                    background: linear-gradient(to right, ${style.backgroundColor || '#ffffff'} 0%, transparent 100%);
                }
                .carrocel-marquee-container::after {
                    right: 0;
                    background: linear-gradient(to left, ${style.backgroundColor || '#ffffff'} 0%, transparent 100%);
                }
            `}</style>

            <div className="carrocel-marquee-container">
                <div className="carrocel-marquee-track">
                    {marqueeItems.map((img, i) => (
                        <div key={i} data-type="gallery-item"
                            style={{
                                width: `${imageWidth}px`,
                                height: `${imageHeight}px`,
                                borderRadius: `${galleryRadius}px`,
                                flexShrink: 0,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                background: logoBg,
                                border: logoBorderWidth > 0 ? `${logoBorderWidth}px solid ${logoBorderColor}` : 'none',
                                padding: '8px',
                                boxSizing: 'border-box',
                                transition: 'all 0.2s ease',
                                cursor: 'pointer',
                            }}
                            onMouseOver={e => {
                                e.currentTarget.style.transform = 'scale(1.05)';
                                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)';
                            }}
                            onMouseOut={e => {
                                e.currentTarget.style.transform = 'scale(1)';
                                e.currentTarget.style.boxShadow = 'none';
                            }}
                        >
                            {(img.url || img.imageUrl) ? (
                                <img
                                    src={normalizeImageUrl(img.url || img.imageUrl)}
                                    {...getImageSeoAttributes(img.url || img.imageUrl, context?.mediaMetadata, img.alt || `Imagem ${i + 1}`)}
                                    style={{
                                        maxWidth: '100%',
                                        maxHeight: '100%',
                                        objectFit: 'contain',
                                        display: 'block',
                                    }}
                                    onError={(e) => {
                                        if (e.currentTarget.dataset.triedFallback) return;
                                        e.currentTarget.dataset.triedFallback = 'true';
                                        const alt = e.currentTarget.alt;
                                        const normalized = normalizeBankName(alt);
                                        if (normalized && normalized !== alt) {
                                            e.currentTarget.src = `/bancos/${encodeURIComponent(normalized)}.png`;
                                            return;
                                        }
                                        if (e.currentTarget.src.endsWith('..png')) {
                                            e.currentTarget.src = e.currentTarget.src.replace('..png', '.png');
                                        } else if (e.currentTarget.src.includes('S.A.')) {
                                            e.currentTarget.src = e.currentTarget.src.replace('S.A.png', 'S.A..png');
                                        }
                                    }}
                                />
                            ) : (
                                <span style={{ fontSize: '12px', color: '#94a3b8', fontWeight: 'bold' }}>
                                    {img.alt || `Imagem ${i + 1}`}
                                </span>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

// ===================== FAQ SECTION =====================
const FAQSection = ({ data, style, isPreviewMobile, context }) => {
    const isPublishMode = usePublishMode();
    const bg = getBackgroundStyle(style);
    const textColor = style?.textColor || '#1e293b';
    const items = data.items || [];
    const [openIndex, setOpenIndex] = useState(0);
    const cols = parseInt(data.columns || '1', 10);
    
    // Configurações de Estilo
    const cardBg = style?.cardBg || '#ffffff';
    const cardOpacity = style?.cardOpacity !== undefined ? style.cardOpacity : 1;
    const cardBorderColor = style?.cardBorderColor || '#e2e8f0';
    const cardBorderWidth = style?.cardBorderWidth !== undefined ? style.cardBorderWidth : 1;
    const cardRadius = style?.cardRadius !== undefined ? style.cardRadius : 8;
    const cardTitleColor = style?.cardTitleColor || style?.titleColor || textColor;
    const cardBodyColor = style?.cardBodyColor || style?.cardDescColor || style?.descriptionColor || '#64748b';
    const cardIconColor = style?.cardIconColor || '#94a3b8';
    const cardPadding = style?.cardPadding || '16px 20px';

    const accordionBlock = (
        <div style={{ width: '100%' }}>
            <div style={{
                display: 'grid',
                gridTemplateColumns: isPreviewMobile ? '1fr' : `repeat(${cols}, 1fr)`,
                gap: `${style?.itemsGap ?? 16}px`
            }}>
                {items.map((item, i) => {
                    const isOpen = openIndex === i;
                    const IconComp = LucideIcons[style?.cardIcon || 'ChevronDown'] || LucideIcons.ChevronDown;
                    
                    return (
                        <div key={i} data-type="faq-item" style={{
                            border: `${cardBorderWidth}px solid ${cardBorderColor}`,
                            borderRadius: `${cardRadius}px`,
                            backgroundColor: cardBg,
                            opacity: cardOpacity,
                            transition: 'all 0.2s',
                            alignSelf: 'start',
                        }}>
                            <button
                                onClick={() => setOpenIndex(isOpen ? -1 : i)}
                                data-faq-btn={isPublishMode ? (i === 0 ? 'open' : 'closed') : undefined}
                                style={{
                                    width: '100%',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    padding: cardPadding,
                                    background: 'transparent',
                                    border: 'none',
                                    cursor: 'pointer',
                                    fontSize: style?.cardTitleSize || '15px',
                                    fontWeight: getFontWeight(style?.cardTitleWeight || style?.faqQuestionWeight, '500'),
                                    color: cardTitleColor,
                                    fontFamily: getFontFamily(style?.cardTitleFont || style?.titleFont, context?.primaryFont, context?.secondaryFont),
                                    textAlign: 'left',
                                }}
                            >
                                <span>{item.title || item.question}</span>
                                <span style={{
                                    transition: 'transform 0.2s',
                                    transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                                    flexShrink: 0,
                                    marginLeft: '12px',
                                    display: 'flex',
                                    alignItems: 'center'
                                }}>
                                    <IconComp size={20} color={item.iconColor || cardIconColor} />
                                </span>
                            </button>
                            <div className="faq-answer" style={{
                                padding: cardPadding,
                                paddingTop: 0,
                                fontSize: style?.cardBodySize || '14px',
                                fontWeight: getFontWeight(style?.cardBodyWeight || style?.faqAnswerWeight, '400'),
                                lineHeight: '1.7',
                                color: cardBodyColor,
                                fontFamily: getFontFamily(style?.cardBodyFont || style?.bodyFont, context?.primaryFont, context?.secondaryFont),
                                display: isPublishMode ? (i === 0 ? 'block' : 'none') : (isOpen ? 'block' : 'none'),
                            }}>
                                {item.description || item.answer}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );

    const titleAlign = isPreviewMobile ? (style?.mobTitleAlign || style?.titleAlign || 'center') : (style?.titleAlign || 'center');
    // FAQ não tem campo "description" — o texto de apoio é data.subtitle, então o
    // painel de propriedades grava o alinhamento em subtitleAlign/mobSubtitleAlign (ver
    // mesma nota em ServicesSection).
    const descAlign = isPreviewMobile ? (style?.mobDescriptionAlign || style?.mobSubtitleAlign || style?.descriptionAlign || style?.subtitleAlign || 'center') : (style?.descriptionAlign || style?.subtitleAlign || 'center');

    const getDescMargin = (align) => {
        if (align === 'left') return '0 0 40px 0';
        if (align === 'right') return '0 0 40px auto';
        return '0 auto 40px';
    };

    return (
        <div style={{ width: '100%' }}>
            <MiniTitle data={data} style={style} textColor={textColor} isPreviewMobile={isPreviewMobile} context={context} />
            <h2 data-type="title" style={{
                fontSize: style?.titleSize || '36px', 
                fontWeight: getFontWeight(style?.titleWeight, '700'), 
                textAlign: titleAlign,
                marginBottom: '12px', fontFamily: getFontFamily(style?.titleFont, context?.primaryFont, context?.secondaryFont),
                color: style?.titleColor || textColor,
            }}>
                {data.title || 'Perguntas Frequentes'}
            </h2>
            {((data.description || data.subtitle) && !data.hideSubtitle && !data.hideDescription) && (
                <p data-type="description" style={{
                    fontSize: style?.descriptionSize || style?.subtitleSize || style?.bodySize || '16px',
                    fontWeight: getFontWeight(style?.descriptionWeight || style?.subtitleWeight || style?.bodyWeight, '400'),
                    opacity: (style?.descriptionColor || style?.subtitleColor) ? 1 : 0.7,
                    textAlign: descAlign,
                    fontFamily: getFontFamily(style?.descriptionFont || style?.subtitleFont || style?.bodyFont, context?.primaryFont, context?.secondaryFont),
                    color: style?.descriptionColor || style?.subtitleColor || textColor,
                    maxWidth: '800px',
                    margin: getDescMargin(descAlign),
                }}>
                    {renderSafeText(data.description || data.subtitle || 'Tire suas dúvidas.')}
                </p>
            )}
            <div style={{ maxWidth: '900px', margin: '0 auto' }}>
                {accordionBlock}
            </div>
        </div>
    );
};

// ===================== TESTIMONIALS SECTION =====================
const TestimonialsSection = ({ data, style, isPreviewMobile, context }) => {
    const isPublishMode = usePublishMode();
    const bg = getBackgroundStyle(style);
    const textColor = style?.textColor || '#1e293b';
    const accentColor = style?.accentColor || '#0d9488';
    const testimonials = data.testimonials || [];
    const perPage = 3;
    const totalPages = Math.ceil(testimonials.length / perPage);
    const [currentPage, setCurrentPage] = useState(0);

    // In publish mode render every testimonial — grid handles the layout.
    // Pagination is interactive-only and not needed in static HTML.
    const visibleTestimonials = isPublishMode
        ? testimonials
        : testimonials.slice(currentPage * perPage, (currentPage + 1) * perPage);

    // Rotação automática do carrossel — só faz sentido quando há mais de uma página
    // de depoimentos (ver perPage acima). Intervalo configurável via painel de
    // propriedades (style.testiAutoplayInterval, em segundos); espelha o setInterval
    // gerado para o site publicado em componentRenderers.js.
    const autoplaySeconds = Math.max(2, Number(style?.testiAutoplayInterval) || 5);
    useEffect(() => {
        // isPublishMode renderiza todos os depoimentos sem paginação (grid cuida do
        // layout — ver visibleTestimonials acima), então o autoplay não se aplica aqui.
        if (isPublishMode || totalPages <= 1) return;
        const timer = setInterval(() => {
            setCurrentPage((p) => (p + 1) % totalPages);
        }, autoplaySeconds * 1000);
        return () => clearInterval(timer);
    }, [isPublishMode, totalPages, autoplaySeconds]);

    const titleAlign = isPreviewMobile ? (style?.mobTitleAlign || style?.titleAlign || 'center') : (style?.titleAlign || 'center');
    const descriptionAlign = isPreviewMobile ? (style?.mobDescriptionAlign || style?.descriptionAlign || 'center') : (style?.descriptionAlign || 'center');

    return (
        <div style={{ width: '100%' }}>
            {/* Header row — no mobile vira coluna (texto ocupa 100% da largura e as
                bolinhas ficam centralizadas embaixo dele). Lado a lado com
                justify-content:space-between, o bloco de texto (flex:1) só ocupa o
                espaço que sobra depois de reservar lugar pras bolinhas à direita, e
                o texto centralizado fica centralizado NESSE espaço menor — no
                desktop isso é imperceptível, mas numa tela estreita essa reserva de
                espaço vira uma fatia grande da largura, empurrando o texto pra
                esquerda e "comendo" a margem direita configurada. */}
            <div style={{ display: 'flex', flexDirection: isPreviewMobile ? 'column' : 'row', justifyContent: 'space-between', alignItems: isPreviewMobile ? 'stretch' : 'flex-end', marginBottom: '40px', flexWrap: isPreviewMobile ? 'nowrap' : 'wrap', gap: '16px' }}>
                <div style={{ flex: 1, width: '100%', minWidth: 0, boxSizing: 'border-box' }}>
                    <MiniTitle data={data} style={style} textColor={accentColor} isPreviewMobile={isPreviewMobile} context={context} />
                    <h2 data-type="title" style={{
                        fontSize: style?.titleSize || '36px',
                        fontWeight: getFontWeight(style?.titleWeight, '700'),
                        fontFamily: getFontFamily(style?.titleFont, context?.primaryFont, context?.secondaryFont),
                        color: style?.titleColor || textColor,
                        marginBottom: '12px',
                        textAlign: titleAlign,
                        width: '100%',
                        boxSizing: 'border-box',
                        wordBreak: 'break-word',
                        overflowWrap: 'break-word',
                    }}>
                        {data.title || 'O que nossos clientes dizem'}
                    </h2>
                    {((data.description || data.subtitle) && !data.hideSubtitle && !data.hideDescription) && (
                        <p data-type="description" style={{
                            fontSize: style?.descriptionSize || style?.subtitleSize || style?.bodySize || '16px',
                            fontWeight: getFontWeight(style?.descriptionWeight || style?.subtitleWeight || style?.bodyWeight, '400'),
                            opacity: style?.descriptionColor ? 1 : 0.7,
                            textAlign: descriptionAlign,
                            margin: descriptionAlign === 'center' ? '0 auto 40px' : (descriptionAlign === 'right' ? '0 0 40px auto' : '0 0 40px 0'),
                            maxWidth: isPreviewMobile ? '100%' : '800px',
                            width: '100%',
                            boxSizing: 'border-box',
                            wordBreak: 'break-word',
                            overflowWrap: 'break-word',
                            fontFamily: getFontFamily(style?.descriptionFont || style?.subtitleFont || style?.bodyFont, context?.primaryFont, context?.secondaryFont),
                            color: style?.descriptionColor || textColor,
                        }}>
                            {renderSafeText(data.description || data.subtitle)}
                        </p>
                    )}
                </div>
                {/* Pagination dots — editor only, not needed in published static HTML, e
                    escondidas no preview mobile (ver comentário acima sobre a reserva de
                    espaço que elas causavam ao dividir a linha com o texto). */}
                {!isPublishMode && !isPreviewMobile && totalPages > 1 && (
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', justifyContent: 'flex-start' }}>
                        {Array.from({ length: totalPages }).map((_, i) => (
                            <button
                                key={i}
                                onClick={() => setCurrentPage(i)}
                                style={{
                                    width: i === currentPage ? '28px' : '10px',
                                    height: '10px',
                                    borderRadius: '5px',
                                    border: 'none',
                                    cursor: 'pointer',
                                    background: i === currentPage ? (style?.testiDotColor || accentColor) : hexToRgba(style?.testiDotColor || accentColor, 0.3),
                                    transition: 'all 0.3s',
                                }}
                            />
                        ))}
                    </div>
                )}
            </div>

            {/* Testimonial cards */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: isPublishMode
                    ? 'repeat(auto-fit, minmax(300px, 1fr))'
                    : `repeat(${Math.min(visibleTestimonials.length, isPreviewMobile ? 1 : 3)}, 1fr)`,
                gap: '24px',
            }}>
                {visibleTestimonials.map((t, i) => (
                    <div key={currentPage * perPage + i} data-type="card-item" style={{ display: 'flex', flexDirection: 'column' }}>
                        {/* Speech bubble */}
                        <div style={{
                            position: 'relative',
                            background: hexToRgba(style?.testiBubbleBg || '#ffffff', style?.testiBubbleOpacity ?? 1),
                            borderRadius: '8px',
                            padding: '28px 24px',
                            borderLeft: `4px solid ${style?.testiBubbleLineColor || accentColor}`,
                            boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
                            marginBottom: '20px',
                            flex: 1,
                        }}>
                            <p data-type="description" style={{
                                fontSize: style?.testiQuoteSize || style?.descriptionSize || style?.subtitleSize || style?.bodySize || '14px', 
                                fontWeight: getFontWeight(style?.testiQuoteWeight || style?.descriptionWeight || style?.subtitleWeight || style?.bodyWeight, '400'),
                                lineHeight: '1.75', 
                                color: style?.testiQuoteColor || style?.descriptionColor || style?.subtitleColor || '#475569',
                                fontFamily: getFontFamily(style?.testiQuoteFont || style?.descriptionFont || style?.subtitleFont || style?.bodyFont, context?.primaryFont, context?.secondaryFont), 
                                margin: 0,
                                fontStyle: 'italic',
                            }}>
                                {t.quote}
                            </p>
                            {/* Triangle pointer */}
                            <div style={{
                                position: 'absolute',
                                bottom: '-10px',
                                left: '28px',
                                width: 0, height: 0,
                                borderLeft: '10px solid transparent',
                                borderRight: '10px solid transparent',
                                    borderTop: `10px solid ${hexToRgba(style?.testiBubbleBg || '#ffffff', style?.testiBubbleOpacity ?? 1)}`,
                            }} />
                        </div>

                        {/* Client info */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', paddingLeft: '8px' }}>
                            {t.imageUrl ? (
                                <img data-type="image" src={normalizeImageUrl(t.imageUrl)} {...getImageSeoAttributes(t.imageUrl, context?.mediaMetadata, t.name)} style={{
                                    width: '48px', height: '48px', borderRadius: '50%',
                                    objectFit: 'cover', border: `2px solid ${style?.testiImgBorderColor || accentColor}`,
                                }} />
                            ) : (
                                <div style={{
                                    width: '48px', height: '48px', borderRadius: '50%',
                                    background: '#e2e8f0', display: 'flex',
                                    alignItems: 'center', justifyContent: 'center',
                                    fontSize: '18px', color: '#94a3b8',
                                    border: `2px solid ${style?.testiImgBorderColor || accentColor}`,
                                    fontFamily: getFontFamily(style?.bodyFont, context?.primaryFont, context?.secondaryFont), fontWeight: '600',
                                }}>
                                    {(t.name || 'C').charAt(0).toUpperCase()}
                                </div>
                            )}
                            <div>
                                <div style={{ 
                                    fontSize: style?.testiNameSize || '15px', 
                                    fontWeight: getFontWeight(style?.testiNameWeight, '600'),
                                    color: style?.testiNameColor || style?.titleColor || textColor,
                                    fontFamily: getFontFamily(style?.testiNameFont || style?.titleFont, context?.primaryFont, context?.secondaryFont) 
                                }}>
                                    {t.name}
                                </div>
                                <div style={{ 
                                    fontSize: style?.testiRoleSize || '13px', 
                                    color: style?.testiRoleColor || accentColor,
                                    fontWeight: getFontWeight(style?.testiRoleWeight, '500'), 
                                    fontFamily: getFontFamily(style?.testiRoleFont || style?.bodyFont, context?.primaryFont, context?.secondaryFont) 
                                }}>
                                    {t.role || t.company}
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

// ===================== STORE HEADER (E-COMMERCE) =====================
// Visual-only in the editor preview — search, categories, login and the cart badge only
// become interactive on the published static site, via renderStoreCartRuntime's vanilla-JS
// (see src/utils/store/runtime.js). This mirrors the split every other store widget
// already has between its React preview and its static HTML/JS output.
const StoreHeader = ({ data = {}, style = {}, id }) => {
    const bg = style?.backgroundColor || '#ffffff';
    const textColor = style?.textColor || '#1e293b';
    const accentColor = style?.accentColor || '#1e293b';

    const showSearch = data.showSearch !== false;
    const showCategories = data.showCategories !== false;
    const showAuth = data.showAuth !== false;
    const showCart = data.showCart !== false;
    const showCepCheck = data.showCepCheck === true;

    const categoriesTextColor = style?.categoriesTextColor || textColor;
    const categoriesFontWeight = style?.categoriesFontWeight || 600;
    const categoriesFontFamily = getFontFamily(style?.categoriesFontFamily);

    const cepCheckTextColor = style?.cepCheckTextColor || textColor;
    const cepCheckFontWeight = style?.cepCheckFontWeight || 600;

    const authGreetingColor = style?.authGreetingColor || '#64748b';
    const authTextColor = style?.authTextColor || textColor;
    const authFontWeight = style?.authFontWeight || 700;
    const authFontFamily = getFontFamily(style?.authFontFamily);
    const authIconBg = style?.authIconColor || accentColor;
    const authIconTextColor = style?.authIconTextColor || '#ffffff';

    const searchBgColor = style?.searchBgColor || '#f8fafc';
    const searchBorderColor = style?.searchBorderColor || '#e2e8f0';
    const searchBorderRadius = style?.searchBorderRadius || '8px';
    const searchBorderWidth = style?.searchBorderWidth || '1px';
    const searchTextColor = style?.searchTextColor || textColor;
    const searchPlaceholderColor = style?.searchPlaceholderColor || '#94a3b8';
    const searchFontFamily = getFontFamily(style?.searchFontFamily);
    const searchFontWeight = style?.searchFontWeight || 400;
    const searchInputId = `bkx-search-${id}`;

    return (
        <div style={{ background: bg, paddingTop: style?.paddingTop || '16px', paddingBottom: style?.paddingBottom || '16px', paddingLeft: style?.paddingLeft || '20px', paddingRight: style?.paddingRight || '20px', position: style?.sticky ? 'sticky' : 'relative', top: 0, zIndex: 100 }}>
            <div style={{ maxWidth: style?.maxWidth || 1140, margin: '0 auto', display: 'flex', alignItems: 'center', gap: '24px', flexWrap: 'wrap' }}>
                <div style={{ flexShrink: 0 }}>
                    {data.logoType === 'text' ? (
                        <span style={{ fontSize: '22px', fontWeight: 800, color: textColor }}>{data.logoText || 'LOGO'}</span>
                    ) : data.logoUrl ? (
                        <img src={normalizeImageUrl(data.logoUrl)} alt="Logo" style={{ height: `${style?.logoMaxHeight || 36}px`, objectFit: 'contain' }} />
                    ) : (
                        <span style={{ fontSize: '22px', fontWeight: 800, color: textColor }}>LOGO</span>
                    )}
                </div>

                {showSearch && (
                    <div data-type="store-search" style={{ flex: 1, minWidth: '200px', position: 'relative' }}>
                        <Search style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', width: '16px', height: '16px', color: '#94a3b8' }} />
                        <input
                            id={searchInputId}
                            readOnly
                            placeholder={data.searchPlaceholder || 'O que você procura?'}
                            style={{ width: '100%', padding: '10px 36px 10px 12px', borderRadius: searchBorderRadius, border: `${searchBorderWidth} solid ${searchBorderColor}`, background: searchBgColor, fontSize: '14px', fontWeight: searchFontWeight, fontFamily: searchFontFamily, color: searchTextColor, boxSizing: 'border-box' }}
                        />
                        <style>{`#${searchInputId}::placeholder { color: ${searchPlaceholderColor}; opacity: 1; }`}</style>
                    </div>
                )}

                {showCategories && (
                    <div data-type="store-categories" style={{ display: 'flex', alignItems: 'center', gap: '4px', color: categoriesTextColor, fontSize: '14px', fontWeight: categoriesFontWeight, fontFamily: categoriesFontFamily, whiteSpace: 'nowrap', cursor: 'default' }}>
                        Categorias <ChevronDown style={{ width: '14px', height: '14px' }} />
                    </div>
                )}

                {showCepCheck && (
                    <div data-type="store-cep-check" style={{ display: 'flex', alignItems: 'center', gap: '6px', color: cepCheckTextColor, fontSize: '13px', fontWeight: cepCheckFontWeight, whiteSpace: 'nowrap', cursor: 'default' }}>
                        <MapPin style={{ width: '16px', height: '16px' }} />
                        Verificar CEP
                    </div>
                )}

                {showAuth && (
                    <div data-type="store-auth" style={{ display: 'flex', alignItems: 'center', gap: '10px', whiteSpace: 'nowrap', cursor: 'default' }}>
                        <span style={{ width: '34px', height: '34px', borderRadius: '50%', background: authIconBg, color: authIconTextColor, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <User style={{ width: '18px', height: '18px' }} />
                        </span>
                        <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', lineHeight: 1.3 }}>
                            <span style={{ fontSize: '12px', fontWeight: 400, color: authGreetingColor, fontFamily: authFontFamily }}>Bem-vindo(a),</span>
                            <span style={{ fontSize: '14px', fontWeight: authFontWeight, color: authTextColor, fontFamily: authFontFamily }}>Cadastrar ou Entrar</span>
                        </span>
                    </div>
                )}

                {showCart && (() => {
                    const CartIconComp = LucideIcons[style?.cartIcon || 'ShoppingBag'] || LucideIcons.ShoppingBag;
                    const cartIconSize = style?.cartIconSize || 22;
                    return (
                        <div data-type="store-cart" style={{ position: 'relative', cursor: 'default', flexShrink: 0 }}>
                            <CartIconComp style={{ width: `${cartIconSize}px`, height: `${cartIconSize}px`, color: accentColor }} />
                            <span style={{ position: 'absolute', top: '-6px', right: '-8px', background: '#ef4444', color: '#fff', fontSize: '10px', fontWeight: 700, borderRadius: '9px', minWidth: '18px', height: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 4px' }}>0</span>
                        </div>
                    );
                })()}
            </div>
        </div>
    );
};

// ===================== PRODUCT DETAIL SECTION =====================
// Used inside a "single_product" template — at publish time one static page is
// generated per product (see publishService.js), with context.currentProduct set.
// In the editor (designing the template itself) there's no real product bound, so
// this always shows the section's own placeholder data.* fields (same as ArticleSection).
const ProductDetailSection = ({ data = {}, style = {} }) => {
    const textColor = style?.textColor || '#1e293b';
    const accentColor = style?.accentColor || '#385090';
    const maxWidth = style?.maxWidth || 1140;

    const title = data.title || 'Nome do Produto';
    const description = data.content || '';
    const images = data.imageUrl ? [data.imageUrl] : [];
    const [mainImage, setMainImage] = useState(images[0] || '');
    const displayImage = mainImage || images[0] || 'https://placehold.co/600x600/e2e8f0/94a3b8?text=Produto';

    return (
        <div style={{ display: 'flex', gap: '48px', flexWrap: 'wrap', alignItems: 'flex-start', maxWidth: `${maxWidth}px`, margin: '0 auto', width: '100%' }}>
            <div style={{ flex: '1 1 380px', minWidth: '300px' }}>
                <div style={{ aspectRatio: '1/1', borderRadius: '12px', overflow: 'hidden', background: '#f8fafc' }}>
                    <img src={normalizeImageUrl(displayImage)} alt={title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
                {images.length > 1 && (
                    <div style={{ display: 'flex', gap: '10px', marginTop: '12px', flexWrap: 'wrap' }}>
                        {images.map((img, i) => (
                            <button key={i} type="button" onClick={() => setMainImage(img)} style={{ width: '64px', height: '64px', borderRadius: '8px', overflow: 'hidden', border: '1px solid #e2e8f0', padding: 0, cursor: 'pointer', flexShrink: 0, background: '#f8fafc' }}>
                                <img src={normalizeImageUrl(img)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            </button>
                        ))}
                    </div>
                )}
            </div>
            <div style={{ flex: '1 1 380px', minWidth: '300px' }}>
                <h1 style={{ fontSize: '30px', fontWeight: '800', lineHeight: '1.2', color: textColor, margin: '0 0 16px' }}>{title}</h1>
                <div style={{ marginBottom: '20px' }}>
                    <span style={{ fontSize: '30px', fontWeight: '700', color: textColor }}>R$ 0,00</span>
                </div>
                <div style={{ fontSize: '15px', lineHeight: '1.7', color: textColor, opacity: 0.85, marginBottom: '20px' }}
                    dangerouslySetInnerHTML={{ __html: description || '<p>A descrição completa do produto será exibida aqui.</p>' }} />
                <button type="button" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', width: '100%', border: 'none', cursor: 'default', background: accentColor, color: 'white', padding: '14px', borderRadius: '8px', fontSize: '15px', fontWeight: '700' }}>
                    {data.buttonText || 'Comprar'}
                </button>
            </div>
        </div>
    );
};

// ===================== STORE SECTION (VIRTUAL STORE) =====================
const StoreSection = ({ data, style, context = {} }) => {
    const projectId = context.projectId || data.projectId;

    return (
        <div style={{ width: '100%' }}>
            {data.showSidebarFilters ? (
                <StoreCatalog projectId={projectId} data={data} style={style} primaryFont={context.primaryFont} secondaryFont={context.secondaryFont} />
            ) : (
                <ProductGrid
                    projectId={projectId}
                    filter={data.filter || 'all'}
                    limit={data.count || 8}
                    columns={style?.columns || 4}
                    showPrice={true}
                    buttonText={data.buttonText || 'Ver Produto'}
                    buttonColor={style?.accentColor || '#385090'}
                    showDiscountBadge={data.showDiscountBadge !== false}
                    showTag={data.showTag !== false}
                    showBrand={data.showBrand === true}
                    showOldPrice={data.showOldPrice !== false}
                    cardStyle={style || {}}
                    primaryFont={context.primaryFont}
                    secondaryFont={context.secondaryFont}
                />
            )}
        </div>
    );
};

// ===================== CUSTOM FOOTER SECTION =====================
const CustomFooter = ({ data, style, context = {}, isPreviewMobile }) => {
    const textColor = style?.textColor || '#1e293b';
    const titleColor = style?.footerTitleColor || textColor;
    const bodyColor = style?.footerDescColor || textColor;
    const linkColor = style?.footerLinkColor || textColor;

    // Alinha logotipo, textos, links e ícones de todas as colunas — mesma convenção
    // "achatada" (mobFooterContentAlign na raiz) do Alinhamento do Conteúdo de
    // Hero/Formulário.
    const contentAlign = isPreviewMobile ? (style?.mobFooterContentAlign || style?.footerContentAlign || 'left') : (style?.footerContentAlign || 'left');
    const flexAlign = contentAlign === 'center' ? 'center' : contentAlign === 'right' ? 'flex-end' : 'flex-start';

    // Renderiza apenas colunas com conteúdo (detecta pelo conteúdo, não pelo tipo)
    // Preserva o índice original para data-type correto
    const columns = (data.columns || [])
        .map((col, origIdx) => ({ col, origIdx }))
        .filter(({ col }) => {
            if (!col) return false;
            if (col.type === 'info') return true;
            return (col.items || []).length > 0 || !!col.content || !!col.menuId;
        });

    return (
        <div style={{
            display: 'grid',
            gridTemplateColumns: `repeat(auto-fit, minmax(200px, 1fr))`,
            gap: data.columnGap || '40px',
            rowGap: data.rowGap || '20px'
        }}>
            {columns.map(({ col, origIdx }) => (
                <div key={col.id || origIdx} style={{ textAlign: contentAlign }}>
                    {col.type === 'info' ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', alignItems: flexAlign }}>
                            {col.logoUrl && !col.hideLogoUrl && (
                                <img data-type="footer-logo"
                                    src={normalizeImageUrl(col.logoUrl)}
                                    {...getImageSeoAttributes(col.logoUrl, context?.mediaMetadata, 'Footer Logo')}
                                    style={{ height: style?.footerLogoHeight || '40px', width: 'auto', alignSelf: flexAlign, objectFit: 'contain' }}
                                />
                            )}
                            {col.description && !col.hideDescription && (
                                <p data-type="footer-about" style={{
                                    fontSize: col.descSize || style?.footerDescSize || '14px',
                                    fontFamily: col.descFont ? getFontFamily(col.descFont, context?.primaryFont, context?.secondaryFont) : undefined,
                                    fontWeight: col.descWeight || undefined,
                                    color: col.descColor || bodyColor,
                                    lineHeight: '1.6',
                                    margin: 0
                                }}>
                                    {renderSafeText(col.description)}
                                </p>
                            )}
                            {col.socials?.length > 0 && !col.hideSocials && (
                                <div data-type="footer-socials" style={{ display: 'flex', gap: '12px', marginTop: '8px', justifyContent: contentAlign === 'center' ? 'center' : contentAlign === 'right' ? 'flex-end' : 'flex-start', width: '100%' }}>
                                    {col.socials.map((social, sIdx) => {
                                        const Icon = LucideIcons[social.icon] || LucideIcons.Globe;
                                        const iconSize = social.size || 18;
                                        const iconColor = social.color || linkColor;
                                        return (
                                            <a key={sIdx} href={social.url || '#'} target={social.targetBlank !== false ? '_blank' : undefined} rel={social.targetBlank !== false ? 'noopener noreferrer' : undefined} style={{ color: iconColor, opacity: 0.8, display: 'flex' }}>
                                                <Icon size={iconSize} />
                                            </a>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    ) : col.hideItems ? null : (col.items || []).length > 0 ? (
                        <div data-type={`footer-col-${origIdx}`} style={{ display: 'flex', flexDirection: 'column', gap: '16px', alignItems: flexAlign }}>
                            {col.title && (
                                <h4 style={{
                                    fontSize: col.titleSize || style?.footerTitleSize || '16px',
                                    fontWeight: col.titleWeight || '700',
                                    fontFamily: col.titleFont ? getFontFamily(col.titleFont, context?.primaryFont, context?.secondaryFont) : undefined,
                                    color: col.titleColor || titleColor,
                                    margin: 0,
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.5px'
                                }}>
                                    {col.title}
                                </h4>
                            )}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: flexAlign, width: '100%' }}>
                                {(col.items || []).map((item, iIdx) => {
                                    const Icon = item.icon ? LucideIcons[item.icon] : null;
                                    const href = ['popup', 'none', 'legal'].includes(item.linkType) ? 'javascript:void(0)' : (item.url || '#');
                                    return (
                                        <a key={iIdx} href={href}
                                           target={item.targetBlank ? '_blank' : undefined}
                                           rel={item.targetBlank ? 'noopener noreferrer' : undefined}
                                           style={{
                                            display: 'flex', alignItems: 'center', gap: '8px',
                                            fontSize: item.fontSize || style?.footerLinkSize || '14px',
                                            color: item.color || linkColor,
                                            fontWeight: item.fontWeight || '400',
                                            fontFamily: item.fontFamily ? getFontFamily(item.fontFamily, context?.primaryFont, context?.secondaryFont) : undefined,
                                            textDecoration: 'none',
                                            transition: 'opacity 0.2s'
                                        }}>
                                            {Icon && <Icon size={item.iconSize || 14} style={{ flexShrink: 0, color: item.iconColor || linkColor }} />}
                                            {item.label}
                                        </a>
                                    );
                                })}
                            </div>
                        </div>
                    ) : col.type === 'text' ? (
                        <div data-type={`footer-col-${origIdx}`} style={{ display: 'flex', flexDirection: 'column', gap: '12px', alignItems: flexAlign }}>
                            {col.title && (
                                <h4 style={{
                                    fontSize: style?.footerTitleSize || '16px',
                                    fontWeight: '700',
                                    color: titleColor,
                                    margin: 0,
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.5px'
                                }}>
                                    {col.title}
                                </h4>
                            )}
                            {col.content && (
                                <p style={{
                                    fontSize: style?.footerDescSize || '14px',
                                    color: bodyColor,
                                    lineHeight: '1.7',
                                    margin: 0,
                                    whiteSpace: 'pre-wrap'
                                }}>
                                    {col.content}
                                </p>
                            )}
                        </div>
                    ) : (
                        <div data-type={`footer-col-${origIdx}`} style={{ display: 'flex', flexDirection: 'column', gap: '16px', alignItems: flexAlign }}>
                            {col.title && (
                                <h4 style={{
                                    fontSize: style?.footerTitleSize || '16px',
                                    fontWeight: '700',
                                    color: titleColor,
                                    margin: 0,
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.5px'
                                }}>
                                    {col.title}
                                </h4>
                            )}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: flexAlign, width: '100%' }}>
                                {(() => {
                                    const menu = (context.menus || []).find(m => String(m.id) === String(col.menuId));
                                    if (menu?.structure?.length > 0) {
                                        return menu.structure.map((item, mIdx) => (
                                            <span key={mIdx} style={{
                                                fontSize: style?.footerLinkSize || '14px',
                                                color: linkColor,
                                                cursor: 'pointer',
                                                transition: 'opacity 0.2s'
                                            }}>
                                                {item.label}
                                            </span>
                                        ));
                                    }
                                    return <span style={{ fontSize: '12px', color: '#94a3b8', fontStyle: 'italic' }}>Menu não selecionado</span>;
                                })()}
                            </div>
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
};

// ===================== MAIN RENDERER =====================
// ===================== TEMPLATE REFERENCE SECTION =====================
const TemplateReference = ({ data, context = {} }) => {
    const templateId = data.templateId;
    const allTemplates = context.templates || [];
    const template = allTemplates.find(t => String(t.id) === String(templateId));

    if (!template) {
        return (
            <div style={{ padding: '40px', textAlign: 'center', background: '#f8fafc', border: '2px dashed #e2e8f0', borderRadius: '8px', color: '#94a3b8' }}>
                <div style={{ fontWeight: '600', marginBottom: '6px' }}>
                    {templateId ? 'Modelo não encontrado' : 'Nenhum modelo selecionado'}
                </div>
                <div style={{ fontSize: '13px' }}>
                    {templateId
                        ? 'O modelo pode ter sido excluído. Selecione outro na aba Geral.'
                        : 'Selecione um modelo de cabeçalho na aba Geral desta seção.'}
                </div>
            </div>
        );
    }

    const sections = Array.isArray(template.content) ? template.content : (template.content?.sections || []);

    if (sections.length === 0) {
        return (
            <div style={{ padding: '40px', textAlign: 'center', background: '#fffbeb', border: '2px dashed #fbbf24', borderRadius: '8px', color: '#92400e' }}>
                <div style={{ fontWeight: '600', marginBottom: '6px' }}>Modelo "{template.name}" está vazio</div>
                <div style={{ fontSize: '13px', color: '#b45309' }}>Acesse <strong>Modelos Padrão</strong> e clique no ícone de edição para adicionar seções a este modelo.</div>
            </div>
        );
    }

    return (
        <div>
            {sections.map((s, i) => (
                <SectionRenderer
                    key={s.id || i}
                    id={s.id || `tpl-${i}`}
                    type={s.type}
                    data={s.data}
                    style={s.style}
                    context={context}
                    readOnly={true}
                />
            ))}
        </div>
    );
};

// ===================== ARTICLE SECTION =====================
const ArticleSection = ({ id, data, style, context = {}, isPreviewMobile }) => {
    const textColor = style?.textColor || '#1e293b';
    const accentColor = context?.primaryColor || '#3b82f6';
    const maxWidth = style?.maxWidth || 860;
    const imageRadius = style?.imageRadius || '12px';

    const formatDate = (dateStr) => {
        if (!dateStr) return null;
        try {
            return new Date(dateStr).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
        } catch { return dateStr; }
    };

    const postDate = context?.post?.published_at
        ? formatDate(context.post.published_at)
        : '01 de janeiro de 2025';
    const postCategory = context?.post?.categories?.name || 'Categoria';
    const postTitle = context?.post?.title || data.title || 'Título do Artigo';
    const postImage = context?.post?.featured_image_url || data.imageUrl || '';
    const postContent = context?.post?.content || data.content || '';

    const showDate = data.showDate !== false;
    const showCategory = data.showCategory !== false;

    return (
        <div style={{ width: '100%' }}>
            <style>{`
                #${id} .article-ql-output { font-family: inherit; color: ${textColor}; }
                #${id} .article-ql-output p { margin: 0 0 1.2em 0; line-height: 1.8; }
                #${id} .article-ql-output h1, #${id} .article-ql-output h2, #${id} .article-ql-output h3 { margin: 1.5em 0 0.5em; line-height: 1.3; font-weight: 700; }
                #${id} .article-ql-output ul, #${id} .article-ql-output ol { padding-left: 1.6em; margin: 0 0 1.2em 0; }
                #${id} .article-ql-output li { line-height: 1.8; margin-bottom: 0.3em; }
                #${id} .article-ql-output strong { font-weight: 700; }
                #${id} .article-ql-output em { font-style: italic; }
                #${id} .article-ql-output u { text-decoration: underline; }
                #${id} .article-ql-output s { text-decoration: line-through; }
                #${id} .article-ql-output a { color: ${accentColor}; text-decoration: underline; }
                #${id} .article-ql-output blockquote { border-left: 4px solid ${accentColor}; padding-left: 1em; margin: 1.5em 0; color: #64748b; font-style: italic; }
                #${id} .article-ql-output .ql-align-center { text-align: center; }
                #${id} .article-ql-output .ql-align-right { text-align: right; }
                #${id} .article-ql-output .ql-align-justify { text-align: justify; }
            `}</style>

            <article style={{ maxWidth: `${maxWidth}px`, margin: '0 auto', width: '100%' }}>

                {/* Imagem de capa */}
                {postImage && (
                    <div data-type="image" style={{ marginBottom: '36px', borderRadius: imageRadius, overflow: 'hidden', lineHeight: 0 }}>
                        <img
                            src={normalizeImageUrl(postImage)}
                            {...getImageSeoAttributes(postImage, context?.mediaMetadata, postTitle)}
                            style={{ width: '100%', maxHeight: '480px', objectFit: 'cover', display: 'block' }}
                        />
                    </div>
                )}

                {/* Informações (categoria + data) */}
                {(showCategory || showDate) && (
                    <div data-type="article-info" style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '16px' }}>
                        {showCategory && (
                            <span style={{
                                display: 'inline-block', padding: '4px 12px',
                                background: accentColor, color: '#fff',
                                borderRadius: '20px', fontSize: '12px', fontWeight: '700',
                                letterSpacing: '0.4px', textTransform: 'uppercase',
                            }}>
                                {postCategory}
                            </span>
                        )}
                        {showDate && (
                            <span style={{ fontSize: '13px', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
                                </svg>
                                {postDate}
                            </span>
                        )}
                    </div>
                )}

                {/* Título */}
                <h1 data-type="title" style={{
                    fontSize: isPreviewMobile ? '26px' : '38px',
                    fontWeight: '800',
                    lineHeight: '1.2',
                    color: textColor,
                    margin: '0 0 32px 0',
                    letterSpacing: '-0.5px',
                    fontFamily: getFontFamily(style?.fontFamily, context?.primaryFont, context?.secondaryFont),
                }}>
                    {postTitle}
                </h1>

                {/* Divisor */}
                <hr style={{ border: 'none', borderTop: '1px solid #e2e8f0', margin: '0 0 36px 0' }} />

                {/* Conteúdo */}
                <div
                    data-type="rich-content"
                    className="article-ql-output"
                    style={{
                        fontSize: style?.fontSize || '17px',
                        lineHeight: '1.8',
                        fontFamily: getFontFamily(style?.fontFamily, context?.primaryFont, context?.secondaryFont),
                    }}
                    dangerouslySetInnerHTML={{ __html: postContent || '<p>Conteúdo do artigo...</p>' }}
                />
            </article>
        </div>
    );
};

// ===================== RICH TEXT SECTION =====================
const RichTextSection = ({ id, data, style, context = {}, isPreviewMobile }) => {
    const textColor = style?.textColor || '#1e293b';
    const linkColor = style?.contentLinkColor || 'inherit';
    const opacity = style?.contentOpacity !== undefined ? style.contentOpacity / 100 : 1;
    const resolvedContent = resolveFontTokens(data.content, context?.primaryFont, context?.secondaryFont);

    return (
        <div style={{ width: '100%', opacity }}>
            <style>{`
                #${id} .ql-editor-output { font-family: inherit; color: ${textColor}; }
                #${id} .ql-editor-output p { margin: 0 0 1em 0; line-height: 1.7; }
                #${id} .ql-editor-output ul, #${id} .ql-editor-output ol { padding-left: 1.5em; margin: 0 0 1em 0; }
                #${id} .ql-editor-output li { line-height: 1.7; margin-bottom: 0.25em; }
                #${id} .ql-editor-output strong { font-weight: 700; }
                #${id} .ql-editor-output em { font-style: italic; }
                #${id} .ql-editor-output u { text-decoration: underline; }
                #${id} .ql-editor-output s { text-decoration: line-through; }
                #${id} .ql-editor-output a { color: ${linkColor}; text-decoration: underline; }
                #${id} .ql-editor-output .ql-align-center { text-align: center; }
                #${id} .ql-editor-output .ql-align-right { text-align: right; }
                #${id} .ql-editor-output .ql-align-justify { text-align: justify; }
            `}</style>
            <div
                data-type="rich-content"
                className="ql-editor-output"
                style={{
                    fontSize: style?.fontSize || '16px',
                    lineHeight: '1.7',
                    width: '100%',
                    maxWidth: style?.contentMaxWidth ? `${style.contentMaxWidth}px` : '100%',
                    margin: '0 auto',
                    fontFamily: getFontFamily(style?.fontFamily, context?.primaryFont, context?.secondaryFont),
                    wordBreak: 'break-word',
                    overflowWrap: 'break-word',
                    boxSizing: 'border-box',
                }}
                dangerouslySetInnerHTML={{ __html: resolvedContent || '<p>Digite seu conteúdo aqui...</p>' }}
            />
        </div>
    );
};

const SectionRenderer = ({ id, type, data = {}, style = {}, isSelected, onClick, onContextMenu, context = {}, selectedElementKey = null, readOnly = false }) => {
    const isPublishMode = usePublishMode();
    const KEY_TO_DATA_TYPE = {
        miniTitle: 'mini-title',
        title: 'title',
        description: 'description',
        subtitle: 'description',
        ctaText: 'button',
        cta2Text: 'button2',
        imageUrl: 'image',
        logoUrl: 'navbar-logo',
        menuId: 'navbar-menu',
        navBtn1Text: 'navbtn1',
        navBtn2Text: 'navbtn2',
        cards: 'card-item',
        testimonials: 'card-item',
        images: 'gallery-item',
        posts: 'blog-post',
        items: 'faq-item',
        content: 'rich-content',
        info: 'article-info',
    };
    const selectedDataType = KEY_TO_DATA_TYPE[selectedElementKey] || selectedElementKey;
    // Calculate isPreviewMobile once
    const isPreviewMobile = context?.previewMode === 'mobile';

    // Merge mobile styles if in mobile preview mode (for the editor).
    // We prioritize style.mobile (nested) and also map any flat 'mob*' keys to their base names.
    let effectiveStyle = { ...style };
    if (isPreviewMobile) {
        if (style.mobile) {
            effectiveStyle = { ...effectiveStyle, ...style.mobile };
            // Campos do menu hambúrguer/menu-mobile-aberto são tratados como globais
            // (sempre salvos na raiz, ver updateSectionStyle) — um valor antigo que
            // ainda exista em style.mobile.hamburgerX (de antes dessa mudança) nunca
            // deve vencer o valor atual da raiz no preview do editor.
            Object.keys(style.mobile).forEach((k) => {
                if (k.startsWith('hamburger') || k.startsWith('mobileMenu')) {
                    effectiveStyle[k] = style[k];
                }
            });
        }

        // Map flat mobile keys (e.g., mobMiniTitleBg -> miniTitleBg)
        // This ensures components that don't explicitly check for 'mob*' keys still get the mobile value.
        Object.keys(style).forEach(key => {
            if (key.startsWith('mob') && key.length > 3) {
                const baseKey = key.charAt(3).toLowerCase() + key.slice(4);
                effectiveStyle[baseKey] = style[key];
            }
        });
    }

    useEffect(() => {
        if (isPublishMode) return;
        // "Primary"/"Secondary" are sentinel tokens meaning "inherit the project's
        // brand font" — they must be resolved to a real font name before ever
        // reaching the Google Fonts URL, otherwise Google returns an error page
        // that gets blocked by the browser (wrong MIME type / X-Content-Type-Options).
        const resolveFont = (f) => {
            if (!f || f === 'inherit' || f === 'system-ui') return null;
            if (f === 'Primary') return context?.primaryFont || null;
            if (f === 'Secondary') return context?.secondaryFont || null;
            return f;
        };
        const fontsToLoad = [];
        [
            effectiveStyle?.titleFont,
            effectiveStyle?.subtitleFont,
            effectiveStyle?.descriptionFont,
            effectiveStyle?.bodyFont,
            effectiveStyle?.miniTitleFont,
            effectiveStyle?.menuFontFamily,
            effectiveStyle?.fontFamily,
        ].forEach((f) => {
            const resolved = resolveFont(f);
            if (resolved) fontsToLoad.push(resolved);
        });

        if (fontsToLoad.length > 0) {
            const fontId = `fonts-${id}`;
            let link = document.getElementById(fontId);
            if (!link) {
                link = document.createElement('link');
                link.id = fontId;
                link.rel = 'stylesheet';
                document.head.appendChild(link);
            }
            const fontsQuery = [...new Set(fontsToLoad)].map(f => `family=${f.replace(/ /g, '+')}:wght@400;500;600;700;800`).join('&');
            link.href = `https://fonts.googleapis.com/css2?${fontsQuery}&display=swap`;
        }
    }, [effectiveStyle?.titleFont, effectiveStyle?.subtitleFont, effectiveStyle?.descriptionFont, effectiveStyle?.bodyFont, effectiveStyle?.miniTitleFont, effectiveStyle?.menuFontFamily, effectiveStyle?.fontFamily, context?.primaryFont, context?.secondaryFont, id]);

    const renderers = {
        header_group: TemplateReference,
        footer_group: TemplateReference,
        top_bar: TopBar,
        navbar: Navbar,
        header: HeaderSection,
        contact_form: ContactFormSection,
        services: ServicesSection,
        blog: BlogSection,
        gallery: GallerySection,
        faq: FAQSection,
        bancos: BancosSection,
        carrocel_imagens: CarrocelImagensSection,
        testimonials: TestimonialsSection,
        custom_footer: CustomFooter,
        store_virtual: StoreSection,
        store_header: StoreHeader,
        divided_services: DividedServicesSection,
        rich_text: RichTextSection,
        article: ArticleSection,
        product_detail: ProductDetailSection,
    };

    const Renderer = renderers[type];
    if (!Renderer) return null;


    const isFullWidthNeeded = ['top_bar', 'navbar', 'store_header', 'header_group', 'footer_group'].includes(type);

    // Calculate opacity for the editor feedback
    // We use the root 'style' object here because visibility settings are global,
    // avoiding issues with accidental mobile-specific overrides.
    const isHiddenInEditor = data?.hideSection || 
                            (isPreviewMobile && style.hideOnMobile) || 
                            (context?.previewMode === 'desktop' && style.hideOnDesktop);

    const sectionStyle = {
        ...getBackgroundStyle(effectiveStyle),
        marginTop: effectiveStyle.marginTop || '0px',
        marginRight: effectiveStyle.marginRight || '0px',
        marginBottom: effectiveStyle.marginBottom || '0px',
        marginLeft: effectiveStyle.marginLeft || '0px',
        paddingTop: isFullWidthNeeded ? '0px' : (effectiveStyle.paddingTop || '80px'),
        paddingRight: isFullWidthNeeded ? '0px' : (effectiveStyle.paddingRight || '48px'),
        paddingBottom: isFullWidthNeeded ? '0px' : (effectiveStyle.paddingBottom || '80px'),
        paddingLeft: isFullWidthNeeded ? '0px' : (effectiveStyle.paddingLeft || '48px'),
        color: effectiveStyle.textColor || (type === 'header' ? '#ffffff' : '#1e293b'),
        position: 'relative',
        ...(() => {
            const bw = parseInt(effectiveStyle.borderWidth) || 0;
            const borderLine = bw > 0 ? `${bw}px ${effectiveStyle.borderStyle || 'solid'} ${effectiveStyle.borderColor || '#e2e8f0'}` : 'none';
            const activeSides = effectiveStyle.borderSides
                ? effectiveStyle.borderSides.split(',').filter(Boolean)
                : ['top', 'right', 'bottom', 'left'];
            return {
                borderTop: activeSides.includes('top') ? borderLine : 'none',
                borderRight: activeSides.includes('right') ? borderLine : 'none',
                borderBottom: activeSides.includes('bottom') ? borderLine : 'none',
                borderLeft: activeSides.includes('left') ? borderLine : 'none',
            };
        })(),
        borderRadius: effectiveStyle.borderRadius ? `${parseInt(effectiveStyle.borderRadius) || 0}px` : '0px',
        ...(!isPublishMode && {
            cursor: 'pointer',
            transition: 'opacity 0.15s',
        }),
        opacity: isHiddenInEditor ? 0.4 : 1,
        pointerEvents: 'auto',
        width: '100%',
        boxSizing: 'border-box',
    };

    const containerStyle = {
        maxWidth: (effectiveStyle.layout === 'full' || isFullWidthNeeded) ? 'none' : `${effectiveStyle.maxWidth || 1200}px`,
        margin: '0 auto',
        width: '100%',
    };

    const getDataType = (key) => {
        if (key.includes('MiniTitle')) return 'mini-title';
        if (key.includes('Title')) return 'title';
        if (key.includes('Description') || key.includes('Subtitle')) return 'description';
        if (key.includes('Cta2')) return 'button2';
        if (key.includes('Cta') || key.includes('btn')) return 'button';
        if (key.includes('Image')) return 'image';
        if (key.includes('ShowSearch')) return 'store-search';
        if (key.includes('ShowCategories')) return 'store-categories';
        if (key.includes('ShowAuth')) return 'store-auth';
        if (key.includes('ShowCart')) return 'store-cart';
        if (key.includes('ShowCepCheck')) return 'store-cep-check';
        return null;
    };

    let elementHideCss = '';
    
    if (context?.previewMode === 'desktop') {
        Object.keys(effectiveStyle).forEach(key => {
            if (key.startsWith('hideOnDesktop') && effectiveStyle[key] === true && key !== 'hideOnDesktop') {
                const dt = getDataType(key);
                if (dt) elementHideCss += `.section-${id} [data-type="${dt}"] { display: none !important; }\n`;
            }
        });
    } else if (isPreviewMobile) {
        Object.keys(effectiveStyle).forEach(key => {
            if (key.startsWith('hideOnMobile') && effectiveStyle[key] === true && key !== 'hideOnMobile') {
                const dt = getDataType(key);
                if (dt) elementHideCss += `.section-${id} [data-type="${dt}"] { display: none !important; }\n`;
            }
        });
    }

    const responsiveStyles = `
        ${elementHideCss}
        @media (max-width: 768px) {
            .section-${id} h2, .section-${id} [data-type="title"], .section-${id} h1 { 
                ${effectiveStyle.mobileTitleSize ? `font-size: ${effectiveStyle.mobileTitleSize}${typeof effectiveStyle.mobileTitleSize === 'number' ? 'px' : ''} !important;` : ''} 
            }
            .section-${id} p, .section-${id} [data-type="description"] { 
                ${effectiveStyle.mobileDescriptionSize ? `font-size: ${effectiveStyle.mobileDescriptionSize}${typeof effectiveStyle.mobileDescriptionSize === 'number' ? 'px' : ''} !important;` : ''} 
            }
        }
    `;

    return (
        <section id={effectiveStyle?.anchor || id} onClick={onClick} onContextMenu={onContextMenu} style={sectionStyle} className={`${effectiveStyle.hideOnMobile ? 'hide-on-mobile' : ''} ${effectiveStyle.hideOnDesktop ? 'hide-on-desktop' : ''} section-${id}`}>
            <style>{responsiveStyles}</style>
            {!isPublishMode && !readOnly && (
                <style>{`
                    .section-${id} [data-type]:not([data-type="card-item"] *):not([data-type="gallery-item"] *):not([data-type="blog-post"] *):not([data-type="faq-item"] *) { cursor: pointer; }
                    .section-${id} [data-type="card-item"],
                    .section-${id} [data-type="gallery-item"],
                    .section-${id} [data-type="blog-post"],
                    .section-${id} [data-type="faq-item"],
                    .section-${id} [data-type="rich-content"] { cursor: pointer; }
                    .section-${id} [data-type]:not([data-type="card-item"] *):not([data-type="gallery-item"] *):not([data-type="blog-post"] *):not([data-type="faq-item"] *):not([data-type="card-item"]):not([data-type="gallery-item"]):not([data-type="blog-post"]):not([data-type="faq-item"]):not([data-type="rich-content"]):hover {
                        outline: 1px dashed rgba(99, 102, 241, 0.55) !important;
                        outline-offset: 1px;
                    }
                    .section-${id} [data-type="card-item"]:hover,
                    .section-${id} [data-type="gallery-item"]:hover,
                    .section-${id} [data-type="blog-post"]:hover,
                    .section-${id} [data-type="faq-item"]:hover,
                    .section-${id} [data-type="rich-content"]:hover {
                        outline: 1px dashed rgba(99, 102, 241, 0.55) !important;
                        outline-offset: 1px;
                    }
                    ${['card-item','gallery-item','blog-post','faq-item','rich-content'].includes(selectedDataType) ? `
                    .section-${id} [data-type="${selectedDataType}"] {
                        outline: 1px solid #385090 !important;
                        outline-offset: 1px;
                    }` : selectedDataType ? `
                    .section-${id} [data-type="${selectedDataType}"]:not([data-type="card-item"] *):not([data-type="gallery-item"] *):not([data-type="blog-post"] *):not([data-type="faq-item"] *):not([data-type="rich-content"] *) {
                        outline: 1px solid #385090 !important;
                        outline-offset: 1px;
                    }` : ''}
                `}</style>
            )}
            {!isPublishMode && isSelected && (
                <div style={{
                    position: 'absolute', inset: 0,
                    outline: '3px solid #385090',
                    outlineOffset: '-3px',
                    pointerEvents: 'none',
                    zIndex: 101,
                }} />
            )}
            <div id={`${effectiveStyle?.anchor || id}-wrapper`} style={{ width: '100%' }}>
                {effectiveStyle?.backgroundType === 'image' && effectiveStyle?.overlayOpacity > 0 && (
                    <div style={{
                        position: 'absolute',
                        inset: 0,
                        backgroundColor: effectiveStyle?.overlayColor || '#000000',
                        opacity: effectiveStyle?.overlayOpacity,
                        pointerEvents: 'none',
                        zIndex: 1
                    }} />
                )}
            <div style={{ ...containerStyle, position: 'relative', zIndex: 2 }}>
                {Renderer && <Renderer id={id} data={data} style={effectiveStyle} context={context} isPreviewMobile={isPreviewMobile} />}
            </div>
            </div>
        </section>
    );
};

// Injection of global animation for the animated gradient
const AnimationStyles = () => (
    <style dangerouslySetInnerHTML={{ __html: `
        @keyframes gradientAnimation {
            0% { background-position: 0% 50%; }
            50% { background-position: 100% 50%; }
            100% { background-position: 0% 50%; }
        }
    `}} />
);

const SectionRendererWrapper = React.memo((props) => (
    <>
        <AnimationStyles />
        <SectionRenderer {...props} />
    </>
), (prev, next) => {
    // Custom comparison to handle context changes if needed, 
    // but usually shallow comparison of props is enough.
    return (
        prev.id === next.id &&
        prev.isSelected === next.isSelected &&
        prev.data === next.data &&
        prev.style === next.style &&
        prev.context === next.context
    );
});

export default SectionRendererWrapper;
export { getBackgroundStyle };
