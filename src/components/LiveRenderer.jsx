import React from 'react';
import HeaderRenderer from './HeaderRenderer';
import MenuWidget from './MenuWidget';
import PostGrid from './PostGrid';
import DynamicPostTitle from './DynamicPostTitle';
import DynamicPostContent from './DynamicPostContent';
import DynamicFeaturedImage from './DynamicFeaturedImage';
import FormWidget from './Editor/FormWidget';
import FooterRenderer from './FooterRenderer';
import SectionRenderer from './SectionRenderer';

import { api } from '../lib/api';
import { X } from 'lucide-react';
import { normalizeImageUrl, getFilenameFromUrl, normalizePanelLinkUrl } from '../utils/urlUtils';
import { sanitizePanelHtml, sanitizeLegalHtml } from '../utils/sanitizePanelHtml';
import { normalizeProjectSettings } from '../utils/projectSettings';
import { resolveFontTokens } from '../utils/fontList';

const resolveLegalSettings = (value) => ({
    ...value,
    privacyPolicyContent: sanitizeLegalHtml(resolveFontTokens(value.privacyPolicyContent || '', value.primaryFont, value.secondaryFont)),
    cookiePolicyContent: sanitizeLegalHtml(resolveFontTokens(value.cookiePolicyContent || '', value.primaryFont, value.secondaryFont)),
    termsOfUseContent: sanitizeLegalHtml(resolveFontTokens(value.termsOfUseContent || '', value.primaryFont, value.secondaryFont)),
});

// --- Recursive Block Renderer (Read-Only) ---
const LiveBlock = ({ block, projectId, viewMode = 'desktop', onOpenPopup, mediaMetadata = {}, primaryFont, secondaryFont }) => {
    // Separate Styles: Wrapper vs Content
    let { marginTop, marginRight, marginBottom, marginLeft, ...visualStyles } = block.styles || {};

    // Apply Mobile Styles Overrides
    if (viewMode === 'mobile' && block.mobileStyles) {
        const mobile = block.mobileStyles;
        if (mobile.marginTop !== undefined) marginTop = mobile.marginTop;
        if (mobile.marginRight !== undefined) marginRight = mobile.marginRight;
        if (mobile.marginBottom !== undefined) marginBottom = mobile.marginBottom;
        if (mobile.marginLeft !== undefined) marginLeft = mobile.marginLeft;

        visualStyles = { ...visualStyles, ...mobile };
    }

    if (visualStyles.fontFamily === 'Primary') visualStyles.fontFamily = primaryFont;
    if (visualStyles.fontFamily === 'Secondary') visualStyles.fontFamily = secondaryFont;

    // Handle Background Opacity
    if (visualStyles.backgroundOpacity !== undefined && visualStyles.backgroundColor) {
        const hex = visualStyles.backgroundColor.replace('#', '');
        const r = parseInt(hex.substring(0, 2), 16);
        const g = parseInt(hex.substring(2, 4), 16);
        const b = parseInt(hex.substring(4, 6), 16);
        const a = visualStyles.backgroundOpacity;

        visualStyles.backgroundColor = `rgba(${r}, ${g}, ${b}, ${a})`;
        delete visualStyles.backgroundOpacity;
    }

    // Handle Visibility
    if (block.visibility) {
        if (viewMode === 'mobile' && block.visibility.mobile === false) return null;
        if (viewMode === 'desktop' && block.visibility.desktop === false) return null;
    }

    const wrapperStyle = {
        marginTop,
        marginRight,
        marginBottom,
        marginLeft,
        position: 'relative'
    };

    const renderContent = () => {
        if (block.type === 'container') {
            return (
                <div
                    style={{ ...visualStyles, width: '100%', display: 'flex' }}
                    className={visualStyles.flexDirection === 'row' ? 'flex-row' : 'flex-col'}
                >
                    {block.children.map(child => (
                        <LiveBlock
                            key={child.id}
                            block={child}
                            projectId={projectId}
                            viewMode={viewMode}
                            onOpenPopup={onOpenPopup}
                            mediaMetadata={mediaMetadata}
                            primaryFont={primaryFont}
                            secondaryFont={secondaryFont}
                        />
                    ))}
                </div>
            )
        }

        if (block.type === 'button') {
            let href = block.actionUrl || '#';
            if (block.linkType === 'page' && block.targetPageSlug) {
                href = block.targetPageSlug === 'index' ? 'index.html' : `${block.targetPageSlug}.html`;
            }
            return (
                <a
                    href={normalizePanelLinkUrl(href)}
                    target={block.target || '_self'}
                    rel={block.rel}
                    style={{ ...visualStyles, display: 'inline-block', textDecoration: 'none', cursor: block.linkType === 'popup' ? 'pointer' : 'default' }}
                    onClick={(e) => {
                        if (block.linkType === 'popup' && block.popupId && onOpenPopup) {
                            e.preventDefault();
                            onOpenPopup(block.popupId);
                        }
                    }}
                >
                    {block.content}
                </a>
            );
        }

        if (block.type === 'image') {
            const filename = getFilenameFromUrl(block.content);
            const meta = mediaMetadata?.[filename] || {};
            const alt = meta.alt_text || 'Content';
            const title = meta.title || filename || '';
            return (
                <div style={{ width: '100%' }}>
                    {block.content && (
                        <img
                            src={normalizeImageUrl(block.content)}
                            alt={alt}
                            title={title}
                            style={{
                                ...visualStyles,
                                width: block.styles?.width || '100%',
                                height: viewMode === 'mobile' ? (block.mobileStyles?.height || 'auto') : (block.styles?.height || 'auto'),
                                opacity: block.styles?.opacity !== undefined ? block.styles.opacity : 1,
                                objectFit: 'contain'
                            }}
                        />
                    )}
                </div>
            );
        }

        if (block.type === 'video') {
            return (
                <div style={{ width: '100%' }}>
                    {block.content && (
                        <video
                            src={normalizeImageUrl(block.content)}
                            controls={block.styles?.controls !== false}
                            autoPlay={block.styles?.autoplay}
                            loop={block.styles?.loop}
                            muted={block.styles?.autoplay || block.styles?.muted}
                            style={{
                                ...visualStyles,
                                width: block.styles?.width || '100%',
                                height: block.styles?.height || 'auto',
                                opacity: block.styles?.opacity !== undefined ? block.styles.opacity : 1
                            }}
                        />
                    )}
                </div>
            );
        }

        if (block.type === 'menu-widget' || block.type === 'menu') {
            return (
                <div style={{ width: '100%', height: '100%' }}>
                    <MenuWidget block={block} projectId={projectId} />
                </div>
            );
        }

        if (block.type === 'post-grid') {
            return (
                <div style={{ width: '100%' }}>
                    <PostGrid block={block} projectId={projectId} />
                </div>
            );
        }

        if (block.type === 'dynamic-post-title') {
            return <div style={{ width: '100%' }}><DynamicPostTitle block={block} /></div>;
        }
        if (block.type === 'dynamic-post-content') {
            return <div style={{ width: '100%' }}><DynamicPostContent block={block} /></div>;
        }
        if (block.type === 'dynamic-featured-image') {
            return <div style={{ width: '100%' }}><DynamicFeaturedImage block={block} /></div>;
        }

        if (block.type === 'form-widget') {
            return (
                <div style={{ width: '100%' }}>
                    <FormWidget block={block} />
                </div>
            );
        }

        if (block.type === 'customer-auth') {
            return (
                <div style={{ ...visualStyles, width: 'auto', display: 'inline-flex' }}>
                    <span style={{ padding: '8px 16px', background: '#f1f5f9', borderRadius: '8px', color: '#64748b', fontSize: '14px' }}>Login Cliente</span>
                </div>
            );
        }

        const Tag = block.subtype === 'title' ? 'h1' : block.subtype === 'subtitle' ? 'p' : 'span';

        // Safeguard content
        let content = block.content;
        if (typeof content === 'object') content = '';
        if (content === '[object Object]') content = '';
        const safeContent = resolveFontTokens(sanitizePanelHtml(content), primaryFont, secondaryFont);

        // Render HTML content safely
        if (block.type === 'text') {
            return <div style={visualStyles} className="[&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5" dangerouslySetInnerHTML={{ __html: safeContent }} />;
        }

        return <Tag style={visualStyles} dangerouslySetInnerHTML={{ __html: safeContent }} />;
    };

    return (
        <div style={wrapperStyle}>
            {renderContent()}
        </div>
    );
};

const getBackgroundStyle = (background) => {
    if (!background) return { backgroundColor: '#ffffff' };
    const style = {};
    if (background.type === 'image') {
        style.backgroundImage = `url(${normalizeImageUrl(background.imageUrl)})`;
        style.backgroundSize = 'cover';
        style.backgroundPosition = 'center';
        style.backgroundAttachment = background.fixed ? 'fixed' : 'scroll';
    } else if (background.type === 'color') {
        style.backgroundColor = background.imageUrl || '#ffffff';
    } else {
        const direction = background.gradientType === 'vertical' ? 'to bottom' : 'to right';
        style.background = `linear-gradient(${direction}, ${background.gradientStartColor || '#fff'}, ${background.gradientEndColor || '#eee'})`;
    }
    return style.background || style.backgroundColor || style.backgroundImage ? style : {};
};

const LiveSection = ({ section, projectId, viewMode = 'desktop', onOpenPopup, menus = [], posts = [], templates = [], selectedBancos = [], mediaMetadata = {}, privacyPolicyContent = '', cookiePolicyContent = '', termsOfUseContent = '', legalLinkColor = '', projectColors = [], primaryFont, secondaryFont }) => {
    // If it's a preset (not the generic 'section'), use SectionRenderer
    if (section.type && section.type !== 'section') {
        return (
            <SectionRenderer
                id={section.id}
                type={section.type}
                data={section.data}
                style={section.style}
                viewMode={viewMode}
                context={{ menus, posts, templates, projectId, selectedBancos, mediaMetadata, privacyPolicyContent, cookiePolicyContent, termsOfUseContent, legalLinkColor, projectColors, primaryFont, secondaryFont }}
            />
        );
    }

    if (!section.blocks) return null;

    // Handle Visibility
    if (section.visibility) {
        if (viewMode === 'mobile' && section.visibility.mobile === false) return null;
        if (viewMode === 'desktop' && section.visibility.desktop === false) return null;
    }

    const currentStyles = { ...section.styles };
    if (viewMode === 'mobile' && section.mobileStyles) {
        Object.assign(currentStyles, section.mobileStyles);
    }

    const containerStyle = {
        ...currentStyles,
        position: 'relative',
        width: '100%',
        margin: '0 auto'  // Center if width < 100%? Usually wrapper is 100%.
    };

    // Explicit clean up
    if (containerStyle.maxWidth) delete containerStyle.maxWidth;
    delete containerStyle.display;
    delete containerStyle.flexDirection;
    delete containerStyle.justifyContent;
    delete containerStyle.alignItems;
    delete containerStyle.gap;
    delete containerStyle.height; // CRITICAL: Prevent fixed height causing overlap
    delete containerStyle.maxHeight; // CRITICAL: Prevent fixed max-height

    if (section.background) {
        const bgStyle = getBackgroundStyle(section.background);
        Object.assign(containerStyle, bgStyle);
    }

    // Inner Content Style
    const innerStyle = {
        width: section.layout?.contentWidth === 'full' ? '100%' : '100%',
        maxWidth: section.layout?.contentWidth === 'full' ? '100%' : ((viewMode === 'mobile' ? section.mobileStyles : section.styles)?.maxWidth || '1140px'),

        display: 'flex',
        flexDirection: (viewMode === 'mobile' ? section.mobileStyles : (section.sectionStyles || section.styles))?.flexDirection || 'column',
        justifyContent: (viewMode === 'mobile' ? section.mobileStyles : (section.sectionStyles || section.styles))?.justifyContent || 'flex-start',
        alignItems: (viewMode === 'mobile' ? section.mobileStyles : (section.sectionStyles || section.styles))?.alignItems || 'stretch',
        flexWrap: (viewMode === 'mobile' ? section.mobileStyles : (section.sectionStyles || section.styles))?.flexWrap || 'nowrap',
        gap: `
            ${(viewMode === 'mobile' ? section.mobileStyles : (section.sectionStyles || section.styles))?.rowGap || '0px'} 
            ${(viewMode === 'mobile' ? section.mobileStyles : (section.sectionStyles || section.styles))?.columnGap || '0px'}
         `,

        minHeight: (viewMode === 'mobile' ? section.mobileStyles : section.styles)?.minHeight || 'auto',

        paddingTop: (viewMode === 'mobile' ? section.mobileStyles : section.styles)?.paddingTop,
        paddingBottom: (viewMode === 'mobile' ? section.mobileStyles : section.styles)?.paddingBottom,
        paddingLeft: (viewMode === 'mobile' ? section.mobileStyles : section.styles)?.paddingLeft,
        paddingRight: (viewMode === 'mobile' ? section.mobileStyles : section.styles)?.paddingRight,

        margin: '0 auto', // Center inner content
        position: 'relative',
        zIndex: 10
    };

    return (
        <div style={containerStyle}>
            {section.background?.type === 'image' && section.background.overlayOpacity > 0 && (
                <div style={{
                    position: 'absolute',
                    inset: 0,
                    backgroundColor: section.background.overlayColor || 'black',
                    opacity: section.background.overlayOpacity,
                    pointerEvents: 'none',
                    zIndex: 1
                }} />
            )}

            <div style={innerStyle}>
                {section.blocks.map(block => (
                    <LiveBlock
                        key={block.id}
                        block={block}
                        projectId={projectId}
                        viewMode={viewMode}
                        onOpenPopup={onOpenPopup}
                        mediaMetadata={mediaMetadata}
                        primaryFont={primaryFont}
                        secondaryFont={secondaryFont}
                    />
                ))}
            </div>
        </div>
    );
};

const LiveRenderer = ({ sections, settings, projectId, pageId, viewMode = 'desktop', menus = [], posts = [], templates = [], selectedBancos = [], mediaMetadata = {} }) => {
    const [popups, setPopups] = React.useState([]);
    const [activePopupId, setActivePopupId] = React.useState(null);
    const [projectSettings, setProjectSettings] = React.useState(() => normalizeProjectSettings({}));
    const legalContent = React.useMemo(() => resolveLegalSettings(projectSettings), [projectSettings]);

    React.useEffect(() => {
        if (!projectId) return;
        let active = true;
        setProjectSettings(normalizeProjectSettings({}));
        setPopups([]);
        api.from('projects').select('site_settings').eq('id', projectId).single().then(({ data }) => {
            if (active) setProjectSettings(normalizeProjectSettings(data?.site_settings || {}));
        });
        const fetchPopups = async () => {
            const { data } = await api.from('templates').select('*').eq('project_id', projectId).eq('type', 'popup');
            if (active && data) setPopups(data);
        };
        fetchPopups();
        return () => { active = false; };
    }, [projectId]);

    const activePopup = activePopupId ? popups.find(p => p.id === activePopupId) : null;

    // Font Loading
    React.useEffect(() => {
        const fonts = new Set();
        sections.forEach(section => {
            section.blocks.forEach(block => {
                if (block.styles && block.styles.fontFamily) {
                    const family = block.styles.fontFamily.split(',')[0].replace(/['"]/g, '').trim();
                    if (family && family !== 'Inter') {
                        fonts.add(family);
                    }
                }
                if (block.type === 'container') {
                    block.children.forEach(child => {
                        if (child.styles && child.styles.fontFamily) {
                            const family = child.styles.fontFamily.split(',')[0].replace(/['"]/g, '').trim();
                            if (family && family !== 'Inter') fonts.add(family);
                        }
                    });
                }
            });
        });

        if (projectSettings.primaryFont) fonts.add(projectSettings.primaryFont);
        if (projectSettings.secondaryFont) fonts.add(projectSettings.secondaryFont);
        if (fonts.size > 0) {
            const fontQuery = Array.from(fonts).map(f => `family=${f.replace(/ /g, '+')}:wght@300;400;500;600;700;800`).join('&');
            const link = document.createElement('link');
            link.href = `https://fonts.googleapis.com/css2?${fontQuery}&display=swap`;
            link.rel = 'stylesheet';
            document.head.appendChild(link);

            return () => {
                document.head.removeChild(link);
            }
        }
    }, [sections, projectSettings]);

    // Page Styles
    const pageStyle = {
        minHeight: '100vh',
        width: '100%',
        position: 'relative',
        backgroundColor: '#ffffff', // Default
        paddingTop: settings?.paddingTop || '0px',
        paddingRight: settings?.paddingRight || '0px',
        paddingBottom: settings?.paddingBottom || '0px',
        paddingLeft: settings?.paddingLeft || '0px',
    };

    if (settings?.background) {
        const bgStyle = getBackgroundStyle(settings.background);
        Object.assign(pageStyle, bgStyle);
    }

    return (
        <div style={pageStyle}>
            {settings?.background?.type === 'image' && (
                <div style={{
                    position: 'absolute',
                    inset: 0,
                    backgroundColor: 'black',
                    opacity: settings.background.overlayOpacity || 0,
                    pointerEvents: 'none',
                    zIndex: 0
                }} />
            )}
            <div className="relative z-10">
                <HeaderRenderer 
                    projectId={projectId} 
                    pageId={pageId} 
                    viewMode={viewMode} 
                    onOpenPopup={setActivePopupId} 
                    menus={menus}
                    posts={posts}
                    templates={templates}
                    context={legalContent}
                />
                {sections.map(section => (
                    <LiveSection
                        key={section.id}
                        section={section}
                        projectId={projectId}
                        viewMode={viewMode}
                        onOpenPopup={setActivePopupId}
                        menus={menus}
                        posts={posts}
                        templates={templates}
                        selectedBancos={selectedBancos}
                        mediaMetadata={mediaMetadata}
                        privacyPolicyContent={legalContent.privacyPolicyContent}
                        cookiePolicyContent={legalContent.cookiePolicyContent}
                        termsOfUseContent={legalContent.termsOfUseContent}
                        legalLinkColor={projectSettings.legalLinkColor}
                        projectColors={projectSettings.projectColors}
                        primaryFont={projectSettings.primaryFont}
                        secondaryFont={projectSettings.secondaryFont}
                    />
                ))}
                <FooterRenderer 
                    projectId={projectId} 
                    pageId={pageId} 
                    viewMode={viewMode} 
                    onOpenPopup={setActivePopupId} 
                    menus={menus}
                    posts={posts}
                    templates={templates}
                    context={legalContent}
                />
            </div>

            {/* Popup Overlay */}
            {
                activePopup && (
                    <div
                        className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200"
                        onClick={() => setActivePopupId(null)}
                    >
                        <div
                            className="bg-white rounded-lg shadow-2xl relative w-full max-w-lg max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200"
                            onClick={e => e.stopPropagation()}
                            style={{ padding: '0' }}
                        >
                            <button
                                onClick={() => setActivePopupId(null)}
                                className="absolute top-2 right-2 p-1 bg-slate-100 rounded-full hover:bg-slate-200 z-50 transition-colors"
                            >
                                <X className="w-5 h-5 text-slate-500" />
                            </button>

                            <div className="w-full">
                                {activePopup.content && Array.isArray(activePopup.content) ? (
                                    activePopup.content.map(section => (
                                        <LiveSection
                                            key={section.id}
                                            section={section}
                                            projectId={projectId}
                                            viewMode={viewMode}
                                            onOpenPopup={setActivePopupId}
                                            mediaMetadata={mediaMetadata}
                                            privacyPolicyContent={legalContent.privacyPolicyContent}
                                            cookiePolicyContent={legalContent.cookiePolicyContent}
                                            termsOfUseContent={legalContent.termsOfUseContent}
                                            legalLinkColor={projectSettings.legalLinkColor}
                                            projectColors={projectSettings.projectColors}
                                            primaryFont={projectSettings.primaryFont}
                                            secondaryFont={projectSettings.secondaryFont}
                                        />
                                    ))
                                ) : (
                                    <div className="p-8 text-center text-slate-500">Conteúdo do popup indisponível.</div>
                                )}
                            </div>
                        </div>
                    </div>
                )
            }
        </div >
    );
};

export default LiveRenderer;
