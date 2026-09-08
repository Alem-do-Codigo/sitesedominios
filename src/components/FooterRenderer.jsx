import React, { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { ChevronDown, Menu, X } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import { normalizeImageUrl, normalizePanelLinkUrl } from '../utils/urlUtils';
import SectionRenderer from './SectionRenderer';

// --- Static Block Renderer ---
const StaticBlock = ({ block, viewMode, projectId, context }) => {
    // Separate Styles
    let { marginTop, marginRight, marginBottom, marginLeft, ...visualStyles } = block.styles || {};

    // Mobile Overrides
    if (viewMode === 'mobile' && block.mobileStyles) {
        const mobile = block.mobileStyles;
        if (mobile.marginTop !== undefined) marginTop = mobile.marginTop;
        if (mobile.marginRight !== undefined) marginRight = mobile.marginRight;
        if (mobile.marginBottom !== undefined) marginBottom = mobile.marginBottom;
        if (mobile.marginLeft !== undefined) marginLeft = mobile.marginLeft;
        Object.assign(visualStyles, { ...block.mobileStyles }); // naive merge
    }
    if (visualStyles.fontFamily === 'Primary') visualStyles.fontFamily = context?.primaryFont;
    if (visualStyles.fontFamily === 'Secondary') visualStyles.fontFamily = context?.secondaryFont;

    // Visibility
    if (block.visibility) {
        if (viewMode === 'mobile' && block.visibility.mobile === false) return null;
        if (viewMode === 'desktop' && block.visibility.desktop === false) return null;
    }

    const wrapperStyle = { marginTop, marginRight, marginBottom, marginLeft };

    const renderContent = () => {
        if (block.type === 'container') {
            return (
                <div style={{ ...visualStyles, display: 'flex' }} className="w-full">
                    {block.children.map(child => (
                        <StaticBlock key={child.id} block={child} viewMode={viewMode} projectId={projectId} context={context} />
                    ))}
                </div>
            );
        }
        if (block.type === 'menu-widget' || block.type === 'menu') {
            return <MenuWidget block={block} projectId={projectId} />;
        }
        if (block.type === 'button') {
            return <a href={normalizePanelLinkUrl(block.actionUrl)} style={{ ...visualStyles, display: 'inline-block' }}>{block.content}</a>;
        }
        if (block.type === 'image') {
            return <img src={normalizeImageUrl(block.content)} alt="" style={{ ...visualStyles, maxWidth: '100%', height: 'auto' }} />;
        }
        const Tag = block.subtype === 'title' ? 'h1' : block.subtype === 'subtitle' ? 'p' : 'span';

        // Safeguard against objects or "[object Object]" string
        let content = block.content;
        if (typeof content === 'object') content = '';
        if (content === '[object Object]') content = '';

        return <Tag style={visualStyles}>{content}</Tag>;
    };

    return <div style={wrapperStyle} className="relative">{renderContent()}</div>;
};

// --- Static Section Renderer ---
const StaticSection = ({ section, viewMode, projectId, context }) => {
    // Visibility
    if (section.visibility) {
        if (viewMode === 'mobile' && section.visibility.mobile === false) return null;
        if (viewMode === 'desktop' && section.visibility.desktop === false) return null;
    }

    const { background, layout, blocks } = section;

    // Styles
    const currentStyles = { ...section.styles };
    if (viewMode === 'mobile' && section.mobileStyles) Object.assign(currentStyles, section.mobileStyles);

    const containerStyle = {
        ...currentStyles,
        position: 'relative',
        width: '100%',
        backgroundImage: background?.type === 'image' ? `url(${background.imageUrl})` : undefined,
        backgroundColor: background?.type === 'color' ? background.imageUrl : undefined,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
    };
    if (background?.type === 'gradient') {
        const dir = background.gradientType === 'vertical' ? 'to bottom' : 'to right';
        containerStyle.background = `linear-gradient(${dir}, ${background.gradientStartColor}, ${background.gradientEndColor})`;
    }

    // Content Container Style
    const contentStyle = {
        width: '100%',
        maxWidth: layout?.contentWidth === 'full' ? '100%' : (currentStyles.maxWidth || '1140px'),
        margin: '0 auto',
        display: 'flex',
        flexDirection: (viewMode === 'mobile' ? section.mobileStyles : (section.sectionStyles || section.styles))?.flexDirection || 'column',
        justifyContent: (viewMode === 'mobile' ? section.mobileStyles : (section.sectionStyles || section.styles))?.justifyContent || 'flex-start',
        alignItems: (viewMode === 'mobile' ? section.mobileStyles : (section.sectionStyles || section.styles))?.alignItems || 'stretch',
        gap: ((viewMode === 'mobile' ? section.mobileStyles : section.sectionStyles)?.rowGap || '0px') + ' ' + ((viewMode === 'mobile' ? section.mobileStyles : section.sectionStyles)?.columnGap || '0px'),
        paddingTop: currentStyles.paddingTop,
        paddingBottom: currentStyles.paddingBottom,
        paddingLeft: currentStyles.paddingLeft,
        paddingRight: currentStyles.paddingRight,
        minHeight: currentStyles.minHeight || 'auto'
    };

    return (
        <div style={containerStyle}>
            {background?.type === 'image' && <div className="absolute inset-0 bg-black" style={{ opacity: background.overlayOpacity, pointerEvents: 'none' }} />}
            <div style={contentStyle} className="relative z-10">
                {(blocks || []).map(b => <StaticBlock key={b.id} block={b} viewMode={viewMode} projectId={projectId} context={context} />)}
            </div>
        </div>
    );
};


const FooterRenderer = ({ projectId, pageId, viewMode, menus = [], posts = [], templates = [], context = {} }) => {
    const [template, setTemplate] = useState(null);

    useEffect(() => {
        if (!projectId) return;

        const fetchFooter = async () => {
            // 1. Fetch all footer templates for this project
            const { data } = await api
                .from('templates')
                .select('*')
                .eq('project_id', projectId)
                .eq('type', 'footer');

            if (!data || data.length === 0) return;

            // 2. Find Best Match
            let bestMatch = null;

            // Priority 1: Specific Page ID match
            bestMatch = data.find(t => t.conditions?.some(c => c.pageId === pageId));

            // Priority 2: Global match (if no specific page match)
            if (!bestMatch) {
                bestMatch = data.find(t => t.conditions?.some(c => c.scope === 'global'));
            }

            setTemplate(bestMatch);
        };

        fetchFooter();
    }, [projectId, pageId]);

    if (!template || !template.content) return null; // No footer or empty

    const sections = Array.isArray(template.content) ? template.content : [];

    return (
        <footer className="w-full relative z-40">
            {sections.map((section, idx) => {
                // If section has a type that is not the generic 'section', it's a preset
                if (section.type && section.type !== 'section') {
                    return (
                        <SectionRenderer 
                            key={section.id || idx}
                            type={section.type}
                            data={section.data}
                            style={section.style}
                            viewMode={viewMode}
                            context={{ ...context, menus, posts, templates, projectId }}
                        />
                    );
                }
                return <StaticSection key={section.id || idx} section={section} viewMode={viewMode} projectId={projectId} context={context} />;
            })}
        </footer>
    );
};

export default FooterRenderer;
