import React from 'react';
import { DndContext, closestCenter, pointerWithin, MouseSensor, TouchSensor, useSensor, useSensors, useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, horizontalListSortingStrategy, useSortable, arrayMove } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ChevronUp, ChevronDown, Copy, Trash2, MoreHorizontal, Box, Plus, Settings } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import HeaderRenderer from './HeaderRenderer';
import FooterRenderer from './FooterRenderer';
import MediaGallery from './MediaGallery';
import ProductGrid from './widgets/ProductGrid';
import MenuWidget from './MenuWidget';
import PostGrid from './PostGrid';
import DynamicPostTitle from './DynamicPostTitle';
import DynamicPostContent from './DynamicPostContent';
import DynamicFeaturedImage from './DynamicFeaturedImage';
import FormWidget from './Editor/FormWidget';
import CartDrawer from './store/CartDrawer';
import { normalizeImageUrl } from '../utils/urlUtils';

// --- Recursive Block Renderer ---
const WidgetToolbar = ({ label, onDuplicate, onDelete, forceBottom, style, onUpdateStyle }) => {
    return (
        <div className={`absolute left-0 bg-white dark:bg-slate-800 rounded-lg shadow-lg border border-slate-200 dark:border-slate-700 flex items-center p-1 gap-1 z-50 ${forceBottom ? 'top-full mt-2' : '-top-10'}`}>
            <div className="flex items-center gap-1 pr-2 border-r border-slate-200 dark:border-slate-700 mr-1">
                <div className="flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300 px-2">
                    <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                    {label}
                </div>
            </div>

            {onUpdateStyle && (
                <div className="relative flex items-center justify-center p-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors group" title="Cor do Texto">
                    <input
                        type="color"
                        value={style?.color || '#000000'}
                        onChange={(e) => onUpdateStyle('color', e.target.value)}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                        onClick={(e) => e.stopPropagation()}
                    />
                    <div className="w-3 h-3 rounded-lg border border-slate-300 dark:border-slate-600 shadow-sm" style={{ backgroundColor: style?.color || '#000000' }}></div>
                </div>
            )}

            <button
                onClick={(e) => { e.stopPropagation(); onDuplicate(); }}
                className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                title="Duplicar"
            >
                <Copy className="w-4 h-4" />
            </button>
            <div className="w-px h-4 bg-slate-200 dark:bg-slate-700 mx-1"></div>

            <button
                onClick={(e) => { e.stopPropagation(); onDelete(); }}
                className="p-1.5 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg text-slate-600 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                title="Excluir"
            >
                <Trash2 className="w-4 h-4" />
            </button>
            <div className="w-px h-4 bg-slate-200 dark:bg-slate-700 mx-1"></div>
            <button className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg text-slate-400 dark:text-slate-600 cursor-not-allowed">
                <MoreHorizontal className="w-4 h-4" />
            </button>
        </div >
    );
};

const getBlockLabel = (block) => {
    switch (block.type) {
        case 'text':
            if (block.subtype === 'title') return 'Título';
            if (block.subtype === 'subtitle') return 'Texto';
            return 'Texto';
        case 'image': return 'Imagem';
        case 'video': return 'Vídeo';
        case 'button': return 'Botão';
        case 'container': return 'Container';
        case 'menu':
        case 'menu-widget': return 'Menu';
        case 'post-grid': return 'Grade de Posts';
        case 'dynamic-post-title': return 'Título do Post';
        case 'dynamic-post-content': return 'Conteúdo do Post';
        case 'dynamic-featured-image': return 'Imagem Destacada';
        case 'form-widget': return 'Formulário';
        default: return 'Widget';
    }
};

const BlockItem = ({ block, activeSelection, onSelect, parentId, viewMode, projectId, onDuplicate, onDelete, onUpdateBlock, isFirstSection }) => {
    // Sortable Hook
    const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: block.id, data: { parentId } });

    // Separate Styles: Wrapper (Margins + DnD) vs Content (Visuals)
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

    // Handle Background Opacity
    if (visualStyles.backgroundOpacity !== undefined && visualStyles.backgroundColor) {
        const hex = visualStyles.backgroundColor.replace('#', '');
        const r = parseInt(hex.substring(0, 2), 16);
        const g = parseInt(hex.substring(2, 4), 16);
        const b = parseInt(hex.substring(4, 6), 16);
        const a = visualStyles.backgroundOpacity;

        visualStyles.backgroundColor = `rgba(${r}, ${g}, ${b}, ${a})`;
        // Remove backgroundOpacity from style object as it's not a valid CSS prop
        delete visualStyles.backgroundOpacity;
    }

    // Handle Visibility
    if (block.visibility) {
        if (viewMode === 'mobile' && block.visibility.mobile === false) return null;
        if (viewMode === 'desktop' && block.visibility.desktop === false) return null;
    }

    const wrapperStyle = {
        transform: CSS.Transform.toString(transform),
        transition,
        marginTop,
        marginRight,
        marginBottom,
        marginLeft,
        cursor: 'default', // Changed from grab to default to allow interaction with toolbar
        position: 'relative', // Ensure relative positioning for toolbar
    };

    const isSelected = activeSelection.type === 'block' && activeSelection.id === block.id;

    // Handle Content Rendering
    const renderContent = () => {
        if (block.type === 'container') {
            const isRow = visualStyles?.flexDirection === 'row';

            return (
                <div
                    className={`w-full group relative ${isSelected ? 'ring-2 ring-blue-500 ring-offset-2 dark:ring-offset-slate-900' : 'ring-1 ring-dashed ring-slate-300 dark:ring-slate-700 hover:ring-blue-300 dark:hover:ring-blue-700'} ${block.className || ''}`}
                    style={{ ...visualStyles, display: 'block', gap: 0 }}
                    id={block.id}
                >
                    {/* Selection Handle */}
                    {!isSelected && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                onSelect(block.id);
                            }}
                            className="absolute -top-3 -left-3 z-50 bg-slate-300 dark:bg-slate-700 text-slate-700 dark:text-slate-300 p-1 rounded-lg shadow-sm opacity-0 group-hover:opacity-100 transition-opacity hover:bg-blue-500 hover:text-white"
                            title="Selecionar Container"
                        >
                            <Box className="w-3 h-3" />
                        </button>
                    )}
                    <SortableContext
                        items={block.children ? block.children.map(c => c.id) : []}
                        strategy={isRow ? horizontalListSortingStrategy : verticalListSortingStrategy}
                    >
                        <div
                            className={`w-full h-full ${isRow ? 'flex flex-row' : 'flex flex-col'} ${!block.children || block.children.length === 0 ? 'min-h-[100px]' : ''}`}
                            style={{
                                gap: visualStyles.gap,
                                justifyContent: visualStyles.justifyContent,
                                alignItems: visualStyles.alignItems
                            }}
                        >
                            {block.children && block.children.map(child => (
                                <BlockItem
                                    key={child.id}
                                    block={child}
                                    activeSelection={activeSelection}
                                    onSelect={onSelect}
                                    parentId={block.id}
                                    viewMode={viewMode}
                                    projectId={projectId}
                                    onDuplicate={onDuplicate}
                                    onDelete={onDelete}
                                    onUpdateBlock={onUpdateBlock}
                                    isFirstSection={isFirstSection}
                                />
                            ))}
                        </div>
                    </SortableContext>
                    {(!block.children || block.children.length === 0) && (
                        <div className="w-full h-full absolute inset-0 flex items-center justify-center text-xs text-slate-400 pointer-events-none">
                            Arraste elementos aqui
                        </div>
                    )}
                </div>
            );
        }



        if (block.type === 'button') {
            const href = block.linkType === 'page' && block.targetPageSlug
                ? `/${block.targetPageSlug}`
                : (block.actionUrl || '#');

            const IconComponent = block.contentIconName ? LucideIcons[block.contentIconName] : null;
            const iconSize = block.styles?.iconSize || '20px';
            const iconGap = block.styles?.iconGap || '8px';
            const iconPosition = block.styles?.iconPosition || 'left';

            return (
                <a
                    href={href}
                    target={block.target || '_self'}
                    rel={block.rel}
                    onClick={(e) => e.preventDefault()}
                    style={{
                        ...visualStyles,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: iconGap,
                        flexDirection: iconPosition === 'right' ? 'row-reverse' : 'row'
                    }}
                    className={`pointer-events-none ${block.className || ''}`}
                >
                    {block.contentIconImage && (
                        <img
                            src={normalizeImageUrl(block.contentIconImage)}
                            alt="icon"
                            style={{
                                width: iconSize,
                                height: iconSize,
                                objectFit: 'contain'
                            }}
                        />
                    )}

                    {!block.contentIconImage && IconComponent && (
                        <IconComponent
                            style={{
                                width: iconSize,
                                height: iconSize
                            }}
                        />
                    )}

                    <span>{block.content}</span>
                </a>
            );
        }

        if (block.type === 'image') {
            return (
                <div style={{ width: '100%' }} className="pointer-events-none">
                    {block.content ? (
                        <img
                            src={normalizeImageUrl(block.content)}
                            alt="Block"
                            className={`max-w-full h-auto ${block.className || ''}`}
                            style={{
                                ...visualStyles,
                                width: block.styles?.width || '100%',
                                height: viewMode === 'mobile' ? (block.mobileStyles?.height || 'auto') : (block.styles?.height || 'auto'),
                                opacity: block.styles?.opacity !== undefined ? block.styles.opacity : 1,
                                objectFit: 'contain'
                            }}
                        />
                    ) : (
                        <div className="w-full h-32 bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500 text-sm border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-lg">
                            Sem Imagem
                        </div>
                    )}
                </div>
            );
        }

        if (block.type === 'video') {
            return (
                <div style={{ width: '100%' }} className="pointer-events-none">
                    {block.content ? (
                        <video
                            src={normalizeImageUrl(block.content)}
                            className="max-w-full h-auto"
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
                    ) : (
                        <div className="w-full h-48 bg-slate-900 flex items-center justify-center text-slate-500 text-sm border-2 border-dashed border-slate-700 rounded-lg">
                            Vídeo não selecionado
                        </div>
                    )}
                </div>
            );
        }

        if (block.type === 'menu-widget' || block.type === 'menu') {
            return (
                <div style={{ width: '100%', height: '100%' }} className="pointer-events-none">
                    <MenuWidget block={block} projectId={projectId} styles={visualStyles} />
                </div>
            );
        }

        if (block.type === 'product-grid') {
            return (
                <div
                    style={{ ...visualStyles, width: '100%' }}

                >
                    <ProductGrid
                        projectId={projectId}
                        filter={block.content?.filter || 'all'}
                        limit={block.content?.limit || 12}
                        columns={block.content?.columns || 4}
                        showPrice={block.content?.showPrice !== false}
                        buttonColor={block.styles?.buttonColor || '#2563EB'}
                        buttonText={block.content?.buttonText || 'Comprar'}
                    />
                </div>
            );
        }

        if (block.type === 'customer-auth') {
            return (
                <div style={{ ...visualStyles, width: 'auto', display: 'inline-flex' }} className="pointer-events-none">
                    <span style={{ padding: '8px 16px', background: '#f1f5f9', borderRadius: '8px', color: '#64748b', fontSize: '14px' }}>Login Cliente (removido)</span>
                </div>
            );
        }

        if (block.type === 'post-grid') {
            return (
                <div style={{ width: '100%' }} className="pointer-events-none">
                    <PostGrid block={block} projectId={projectId} />
                </div>
            );
        }
        if (block.type === 'dynamic-post-title') {
            return (
                <div style={{ width: '100%' }} className="pointer-events-none">
                    <DynamicPostTitle block={block} />
                </div>
            );
        }
        if (block.type === 'dynamic-post-content') {
            return (
                <div style={{ width: '100%' }} className="pointer-events-none">
                    <DynamicPostContent block={block} />
                </div>
            );
        }
        if (block.type === 'dynamic-featured-image') {
            return (
                <div style={{ width: '100%' }} className="pointer-events-none">
                    <DynamicFeaturedImage block={block} />
                </div>
            );
        }
        if (block.type === 'form-widget') {
            return (
                <div style={{ width: '100%' }} className="pointer-events-none">
                    <FormWidget block={block} />
                </div>
            );
        }

        // Safeguard against objects or "[object Object]" string
        let content = block.content;
        if (typeof content === 'object') content = '';
        if (content === '[object Object]') content = '';

        if (block.type === 'text') {
            return <div style={visualStyles} className={`[&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5 ${block.className || ''}`} dangerouslySetInnerHTML={{ __html: content }} />;
        }

        const Tag = block.subtype === 'title' ? 'h1' : block.subtype === 'subtitle' ? 'p' : 'div';
        return <Tag style={visualStyles} className={block.className || ''}>{content}</Tag>;
    };


    return (
        <div
            ref={setNodeRef}
            style={wrapperStyle} // Only margins & DnD transform
            {...attributes}
            {...listeners}
            onClick={(e) => {
                e.stopPropagation();
                onSelect(block.id);
            }}
            className={`relative ${block.type !== 'container' ? (isSelected ? 'outline-2 outline-blue-500 outline-dashed' : 'hover:outline-1 hover:outline-blue-300 dark:hover:outline-blue-700 hover:outline-dashed') : ''}`}
        >
            {renderContent()}

            {isSelected && (
                <WidgetToolbar
                    label={getBlockLabel(block)}
                    onDuplicate={() => onDuplicate(block.id)}
                    onDelete={() => onDelete(block.id)}
                    forceBottom={isFirstSection}
                    style={block.styles}
                    onUpdateStyle={block.type === 'form-widget' ? undefined : (key, value) => onUpdateBlock && onUpdateBlock(block.id, key, value)}
                />
            )}
            <CartDrawer />
        </div>
    );
};


// --- Section Component ---
const getBackgroundStyle = (background) => {
    if (!background) return { backgroundColor: '#ffffff' }; // Safe default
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

const SectionRenderer = ({ section, activeSelection = {}, onSelect, onMove, isFirst, isLast, viewMode, projectId, onDuplicate, onDelete, onUpdateBlock, onAdd, setActiveTab }) => {
    const isSectionSelected = activeSelection?.type === 'section' && activeSelection?.id === section.id;
    const { setNodeRef, isOver } = useDroppable({
        id: section.id,
        data: { type: 'section', sectionId: section.id }
    });

    // Handle Visibility
    if (section.visibility) {
        if (viewMode === 'mobile' && section.visibility.mobile === false) return null;
        if (viewMode === 'desktop' && section.visibility.desktop === false) return null;
    }

    // Merge Mobile Styles for Section
    const currentStyles = { ...section.styles };
    if (viewMode === 'mobile' && section.mobileStyles) {
        Object.assign(currentStyles, section.mobileStyles);
    }

    // Refined Style Merger
    const containerStyle = {
        ...currentStyles, // Padding, margin, border
        position: 'relative', // Ensure relative for overlay
        width: '100%', // FORCE FULL WIDTH
    };

    // CRITICAL FIX: explicit removal of maxWidth from the Wrapper.
    // The Wrapper must ALWAYS be 100% width to show the background.
    // Boxing happens in the inner child div.
    if (containerStyle.maxWidth) delete containerStyle.maxWidth;

    // Also remove Flex properties if they accidentally leaked into 'styles' (they should be in sectionStyles now)
    delete containerStyle.display;
    delete containerStyle.flexDirection;
    delete containerStyle.justifyContent;
    delete containerStyle.alignItems;
    delete containerStyle.gap;
    delete containerStyle.height; // CRITICAL: Prevent fixed height causing overlap
    delete containerStyle.maxHeight; // CRITICAL: Prevent fixed max-height
    delete containerStyle.flexBasis; // Prevent flex-basis constraints in editor
    containerStyle.height = 'auto'; // Force auto height
    containerStyle.flexShrink = 0; // Prevent shrinking

    if (section.background) {
        const bgStyle = getBackgroundStyle(section.background);
        Object.assign(containerStyle, bgStyle);
    }

    // Legacy support for direct background properties if needed, but getBackgroundStyle covers it.

    return (
        <div
            ref={setNodeRef}
            id={section.id}
            onClick={(e) => { e.stopPropagation(); onSelect(section.id, 'section'); if (setActiveTab) setActiveTab('settings'); }}
            className={`
                relative group w-full
                transition-all duration-200
                ${isSectionSelected ? 'ring-4 ring-blue-500 z-10' : ''}
                ${isOver ? 'ring-2 ring-blue-400 bg-blue-50/50 dark:bg-blue-900/20' : ''}
            `}
            style={containerStyle}
        >
            {/* Reorder Controls - Only visible when selected */}
            {isSectionSelected && (
                <div className={`absolute left-1/2 -translate-x-1/2 bg-blue-500 text-white flex rounded-lg overflow-hidden z-50 shadow-sm ring-2 ring-white dark:ring-slate-900 ${isFirst ? 'top-2' : '-top-3'}`}>
                    <button
                        onClick={(e) => { e.stopPropagation(); onAdd?.(); }}
                        className="p-1.5 hover:bg-blue-600 transition-colors border-r border-blue-400/50 flex items-center justify-center"
                        title="Adicionar Seção Acima"
                    >
                        <Plus className="w-4 h-4" />
                    </button>
                    <button
                        onClick={(e) => { e.stopPropagation(); onMove(section.id, -1); }}
                        disabled={isFirst}
                        className={`p-1.5 hover:bg-blue-600 transition-colors border-r border-blue-400/50 flex items-center justify-center ${isFirst ? 'opacity-50 cursor-not-allowed' : ''}`}
                        title="Mover para Cima"
                    >
                        <ChevronUp className="w-4 h-4" />
                    </button>
                    <button
                        onClick={(e) => { e.stopPropagation(); onMove(section.id, 1); }}
                        disabled={isLast}
                        className={`p-1.5 hover:bg-blue-600 transition-colors border-r border-blue-400/50 flex items-center justify-center ${isLast ? 'opacity-50 cursor-not-allowed' : ''}`}
                        title="Mover para Baixo"
                    >
                        <ChevronDown className="w-4 h-4" />
                    </button>
                    <button
                        onClick={(e) => { e.stopPropagation(); onSelect(section.id, 'section'); if (setActiveTab) setActiveTab('settings'); }}
                        className="p-1.5 hover:bg-blue-600 transition-colors border-r border-blue-400/50 flex items-center justify-center"
                        title="Configurações da Seção"
                    >
                        <Settings className="w-4 h-4" />
                    </button>
                    <button
                        onClick={(e) => { e.stopPropagation(); onDuplicate(section.id); }}
                        className="p-1.5 hover:bg-blue-600 transition-colors border-r border-blue-400/50 flex items-center justify-center"
                        title="Duplicar Seção"
                    >
                        <Copy className="w-4 h-4" />
                    </button>
                    <button
                        onClick={(e) => { e.stopPropagation(); onDelete(section.id); }}
                        className="p-1.5 hover:bg-red-600 transition-colors flex items-center justify-center bg-blue-500" // Keep bg-blue-500 to match theme, but hover red
                        title="Excluir Seção"
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>
            )}

            {/* Section Label */}
            <div className="absolute top-2 left-2 bg-blue-600 text-white text-xs px-2 py-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-40">
                {section.title || 'Seção'}
            </div>


            {section.background?.type === 'image' && section.background.overlayOpacity > 0 && (
                <div 
                    className="absolute inset-0 pointer-events-none z-0" 
                    style={{ 
                        backgroundColor: section.background.overlayColor || 'black',
                        opacity: section.background.overlayOpacity 
                    }} 
                />
            )}

            {/* Content Container (Child) - Handles Layout & Inner Spacing */}
            <div
                className="relative z-10 mx-auto transition-all duration-300"
                style={{
                    // Box Model Logic
                    width: section.layout.contentWidth === 'full' ? '100%' : '100%',
                    maxWidth: section.layout.contentWidth === 'full' ? '100%' : ((viewMode === 'mobile' ? section.mobileStyles : section.styles)?.maxWidth || '1140px'),

                    // Flexbox System
                    display: 'flex',
                    flexDirection: (viewMode === 'mobile' ? section.mobileStyles : (section.sectionStyles || section.styles))?.flexDirection || 'column',
                    justifyContent: (viewMode === 'mobile' ? section.mobileStyles : (section.sectionStyles || section.styles))?.justifyContent || 'flex-start',
                    alignItems: (viewMode === 'mobile' ? section.mobileStyles : (section.sectionStyles || section.styles))?.alignItems || 'stretch',
                    flexWrap: (viewMode === 'mobile' ? section.mobileStyles : (section.sectionStyles || section.styles))?.flexWrap || 'nowrap',
                    gap: `
                        ${(viewMode === 'mobile' ? section.mobileStyles : (section.sectionStyles || section.styles))?.rowGap || '0px'} 
                        ${(viewMode === 'mobile' ? section.mobileStyles : (section.sectionStyles || section.styles))?.columnGap || '0px'}
                    `,

                    // Min Height (Applied to Content to stretch)
                    minHeight: (viewMode === 'mobile' ? section.mobileStyles : section.styles)?.minHeight || 'auto',

                    // Inner Spacing (Padding)
                    paddingTop: (viewMode === 'mobile' ? section.mobileStyles : section.styles)?.paddingTop,
                    paddingBottom: (viewMode === 'mobile' ? section.mobileStyles : section.styles)?.paddingBottom,
                    paddingLeft: (viewMode === 'mobile' ? section.mobileStyles : section.styles)?.paddingLeft,
                    paddingRight: (viewMode === 'mobile' ? section.mobileStyles : section.styles)?.paddingRight,
                }}
            >
                <SortableContext
                    items={section.blocks.map(b => b.id)}
                    strategy={verticalListSortingStrategy}
                >
                    {section.blocks.map((block) => (
                        <BlockItem
                            key={block.id}
                            block={block}
                            activeSelection={activeSelection}
                            onSelect={(id) => onSelect(id, 'block')}
                            parentId={section.id}
                            viewMode={viewMode}
                            projectId={projectId}
                            onDuplicate={onDuplicate}
                            onDelete={onDelete}
                            onUpdateBlock={onUpdateBlock}
                            isFirstSection={isFirst}
                        />
                    ))}
                </SortableContext>
            </div>
        </div>
    );
};

// --- Visual Effects ---
const SnowEffect = () => {
    const canvasRef = React.useRef(null);

    React.useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        let animationFrameId;
        const particles = [];
        const particleCount = 100;

        const resize = () => {
            if (canvas.parentElement) {
                canvas.width = canvas.parentElement.clientWidth;
                canvas.height = canvas.parentElement.clientHeight;
            }
        };

        window.addEventListener('resize', resize);
        resize();

        // Init Particles
        for (let i = 0; i < particleCount; i++) {
            particles.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                r: Math.random() * 3 + 1,
                d: Math.random() * particleCount,
                currI: 0 // drift angle
            });
        }

        const draw = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
            ctx.beginPath();
            for (let i = 0; i < particleCount; i++) {
                const p = particles[i];
                ctx.moveTo(p.x, p.y);
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2, true);
            }
            ctx.fill();
            update();
            animationFrameId = requestAnimationFrame(draw);
        };

        const update = () => {
            for (let i = 0; i < particleCount; i++) {
                const p = particles[i];
                // Update specific params
                p.currI += 0.01;
                p.y += Math.cos(p.d) + 1 + p.r / 2;
                p.x += Math.sin(p.currI) * 2;

                if (p.x > canvas.width + 5 || p.x < -5 || p.y > canvas.height) {
                    if (i % 3 > 0) {
                        particles[i] = { x: Math.random() * canvas.width, y: -10, r: p.r, d: p.d, currI: p.currI };
                    } else {
                        // Enter from the right
                        if (Math.sin(p.currI) > 0) {
                            particles[i] = { x: -5, y: Math.random() * canvas.height, r: p.r, d: p.d, currI: p.currI };
                        } else {
                            particles[i] = { x: canvas.width + 5, y: Math.random() * canvas.height, r: p.r, d: p.d, currI: p.currI };
                        }
                    }
                }
            }
        };

        draw();

        return () => {
            window.removeEventListener('resize', resize);
            cancelAnimationFrame(animationFrameId);
        };
    }, []);

    return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none z-50" />;
};


const PreviewPanel = ({ sections = [], setSections, activeSelection = {}, setActiveSelection, viewMode, projectId, pageId, pageSettings, activeTab, setActiveTab }) => {

    // Helper for recursive updates
    const deepUpdateBlockStyle = (blocks, blockId, key, value) => {
        return blocks.map(b => {
            if (b.id === blockId) {
                return { ...b, styles: { ...b.styles, [key]: value } };
            }
            if (b.children) {
                return { ...b, children: deepUpdateBlockStyle(b.children, blockId, key, value) };
            }
            return b;
        });
    };

    const handleUpdateBlockStyle = (blockId, key, value) => {
        setSections(prev => prev.map(s => ({
            ...s,
            blocks: deepUpdateBlockStyle(s.blocks, blockId, key, value)
        })));
    };

    const sensors = useSensors(
        useSensor(MouseSensor, { activationConstraint: { distance: 10 } }),
        useSensor(TouchSensor)
    );

    // --- Font Loading Logic ---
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
                    if (block.children) {
                        block.children.forEach(child => {
                            if (child.styles && child.styles.fontFamily) {
                                const family = child.styles.fontFamily.split(',')[0].replace(/['"]/g, '').trim();
                                if (family && family !== 'Inter') fonts.add(family);
                            }
                        });
                    }
                }
            });
        });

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
    }, [sections]);

    // Helpers
    const findContainer = (id, currentSections) => {
        // Find if it's a root item
        if (!currentSections) return null;
        for (const section of currentSections) {
            if (section.blocks && section.blocks.find(b => b.id === id)) {
                return {
                    type: 'section',
                    id: section.id,
                    list: section.blocks,
                    update: (newList) => {
                        return currentSections.map(s => s.id === section.id ? { ...s, blocks: newList } : s);
                    }
                };
            }
            // Find if it's in a container
            if (section.blocks) {
                for (const block of section.blocks) {
                    if (block.type === 'container' && block.children && block.children.find(c => c.id === id)) {
                        return {
                            type: 'container',
                            id: block.id,
                            list: block.children,
                            update: (newList) => {
                                return currentSections.map(s => {
                                    if (s.id !== section.id) return s;
                                    return {
                                        ...s,
                                        blocks: s.blocks.map(b => b.id === block.id ? { ...b, children: newList } : b)
                                    };
                                });
                            }
                        };
                    }
                }
            }
        }
        return null; // Not found in list (weird)
    };

    const findContainerNode = (id, currentSections) => {
        // Find a Section or Container Block by ID
        if (!currentSections) return null;
        for (const section of currentSections) {
            if (section.id === id) return { type: 'section', node: section, list: section.blocks || [] };
            if (section.blocks) {
                for (const block of section.blocks) {
                    if (block.id === id && block.type === 'container') return { type: 'container', node: block, list: block.children || [] };
                }
            }
        }
        return null;
    }


    const handleDragOver = (event) => {
        const { active, over } = event;
        // console.log('DO:', active.id, '->', over?.id);
        if (!over || active.id === over.id) return;

        // 1. Is the target a Container OR a Section (Droppable)?
        const overContainerNode = findContainerNode(over.id, sections);
        const activeContainer = findContainer(active.id, sections); // Context of dragged item

        // console.log('  Ctx:', activeContainer?.id, 'OverNode:', overContainerNode?.id);

        if (overContainerNode && (overContainerNode.type === 'container' || overContainerNode.type === 'section') && active.id !== over.id) {
            // Guard: If item is already in this container/section, do nothing to avoid infinite loops
            if (activeContainer && activeContainer.id === over.id) return;

            // We are hovering over a empty container or section background.
            // Move item INTO this container/section.
            setSections((prev) => {
                const activeCont = findContainer(active.id, prev);
                const activeItems = activeCont.list;
                const activeIndex = activeItems.findIndex(i => i.id === active.id);
                if (activeIndex === -1) return prev; // Safety
                const item = activeItems[activeIndex];

                return prev.map(section => {
                    // Remove from source
                    let newBlocks = section.blocks.filter(b => b.id !== active.id);
                    newBlocks = newBlocks.map(b => b.type === 'container' ? { ...b, children: b.children.filter(c => c.id !== active.id) } : b);

                    // Add to target container
                    newBlocks = newBlocks.map(b => {
                        if (overContainerNode.type === 'container' && b.id === overContainerNode.node.id) {
                            if (b.children.find(c => c.id === active.id)) return b;
                            return { ...b, children: [...b.children, item] };
                        }
                        return b;
                    });

                    // Add to target section (Root)
                    if (overContainerNode.type === 'section' && section.id === overContainerNode.node.id) {
                        // If dropped on section background, append to end of root list
                        if (newBlocks.find(b => b.id === active.id)) return { ...section, blocks: newBlocks }; // Already there
                        return { ...section, blocks: [...newBlocks, item] };
                    }

                    return { ...section, blocks: newBlocks };
                });
            });
            return;
        }


        // 2. Are we hovering over an ITEM inside a container?
        const overItemContext = findContainer(over.id, sections);

        if (activeContainer && overItemContext && activeContainer.id !== overItemContext.id) {
            // CRITICAL FIX: If active item is ALREADY inside the container we are hovering over (over.id),
            // DO NOT try to move it out (to the container's parent list).
            // This prevents the infinite loop: Move In -> Move Out -> Move In...
            if (activeContainer.id === over.id) return;

            // Moving between different lists (e.g. Root -> Container, or Container A -> Container B)
            setSections((prev) => {
                const activeCont = findContainer(active.id, prev);
                const overCont = findContainer(over.id, prev);

                // If contexts are same now (after rapid updates), skip
                if (!activeCont || !overCont || activeCont.id === overCont.id) return prev;

                const activeItems = activeCont.list;
                const overItems = overCont.list;
                const activeIndex = activeItems.findIndex(i => i.id === active.id);
                const overIndex = overItems.findIndex(i => i.id === over.id);

                let newIndex;
                if (overIndex >= 0) {
                    newIndex = overIndex + (active.rect.current.translate.y > 0 ? 1 : 0);
                } else {
                    newIndex = overItems.length + 1;
                }

                if (activeIndex === -1) return prev;
                const item = activeItems[activeIndex];

                return prev.map(section => {
                    // Remove from source
                    let newBlocks = section.blocks.filter(b => b.id !== active.id);
                    newBlocks = newBlocks.map(b => b.type === 'container' ? { ...b, children: b.children.filter(c => c.id !== active.id) } : b);

                    // Add to destination
                    if (overCont.type === 'section' && section.id === overCont.id) {
                        const newArr = [...newBlocks];
                        newArr.splice(newIndex, 0, item);
                        return { ...section, blocks: newArr };
                    } else {
                        newBlocks = newBlocks.map(b => {
                            if (overCont.type === 'container' && b.id === overCont.id) {
                                const newArr = [...b.children];
                                newArr.splice(newIndex, 0, item);
                                return { ...b, children: newArr };
                            }
                            return b;
                        });
                        return { ...section, blocks: newBlocks };
                    }
                });
            });
        }
    };


    const handleDragEnd = (event) => {
        const { active, over } = event;
        if (!over) return;

        const activeContainer = findContainer(active.id, sections);
        const overContainer = findContainer(over.id, sections);

        if (activeContainer && overContainer && activeContainer.id === overContainer.id) {
            const activeIndex = activeContainer.list.findIndex(i => i.id === active.id);
            const overIndex = overContainer.list.findIndex(i => i.id === over.id);

            if (activeIndex !== overIndex) {
                setSections((prev) => {
                    return activeContainer.update(arrayMove(activeContainer.list, activeIndex, overIndex));
                });
            }
        }
    };

    const handleSelect = (id, type) => {
        setActiveSelection({ type, id });
    };

    const moveSection = (id, direction) => {
        setSections(prev => {
            const index = prev.findIndex(s => s.id === id);
            if (index === -1) return prev;

            const newIndex = index + direction;
            if (newIndex < 0 || newIndex >= prev.length) return prev; // Out of bounds

            const newSections = [...prev];
            const [movedSection] = newSections.splice(index, 1);
            newSections.splice(newIndex, 0, movedSection);
            return newSections;
        });
    };

    const addSectionAt = (index) => {
        const newId = Math.random().toString(36).substr(2, 9);
        const newSection = {
            id: `sec_${newId}`,
            title: 'Nova Seção',
            background: { type: 'color', imageUrl: '#ffffff', gradientStartColor: '#ffffff', gradientEndColor: '#f3f4f6', gradientType: 'vertical' },
            layout: { align: 'center', imagePosition: 'none' },
            styles: {
                paddingTop: '60px', paddingBottom: '60px', paddingLeft: '20px', paddingRight: '20px',
                backgroundColor: 'transparent'
            },
            mobileStyles: {
                paddingTop: '40px', paddingBottom: '40px'
            },
            blocks: []
        };

        setSections(prev => {
            const newArr = [...prev];
            newArr.splice(index, 0, newSection);
            return newArr;
        });

        setActiveSelection({ type: 'section', id: `sec_${newId}` });
    };

    // --- Toolbar Handlers ---
    const handleDelete = (id) => {
        setSections(prev => {
            // Check if it's a section
            if (prev.some(s => s.id === id)) {
                return prev.filter(s => s.id !== id);
            }

            return prev.map(section => {
                // Check root blocks
                if (section.blocks.some(b => b.id === id)) {
                    return { ...section, blocks: section.blocks.filter(b => b.id !== id) };
                }

                // Check nested containers
                const newBlocks = section.blocks.map(block => {
                    if (block.type === 'container' && block.children.some(c => c.id === id)) {
                        return { ...block, children: block.children.filter(c => c.id !== id) };
                    }
                    return block;
                });

                return { ...section, blocks: newBlocks };
            });
        });
        setActiveSelection({ type: null, id: null });
    };

    const handleDuplicate = (id) => {
        setSections(prev => {
            const generateId = () => Math.random().toString(36).substr(2, 9);

            // Helper to deep clone a block with new IDs
            const cloneBlock = (block) => {
                const newId = generateId();
                const newBlock = { ...block, id: newId };
                if (newBlock.children) {
                    newBlock.children = newBlock.children.map(cloneBlock);
                }
                return newBlock;
            };

            // Check if it's a section
            const sectionIndex = prev.findIndex(s => s.id === id);
            if (sectionIndex !== -1) {
                const sectionToClone = prev[sectionIndex];
                const newSectionId = generateId();
                const newSection = {
                    ...sectionToClone,
                    id: `sec_${newSectionId}`, // Ensure consistent ID format if needed, though usually just ID is fine. existing code uses generateId at creation.
                    blocks: sectionToClone.blocks.map(cloneBlock)
                };
                const newSections = [...prev];
                newSections.splice(sectionIndex + 1, 0, newSection);
                return newSections;
            }

            return prev.map(section => {
                // Check root blocks
                const index = section.blocks.findIndex(b => b.id === id);
                if (index !== -1) {
                    const blockToClone = section.blocks[index];
                    const newBlock = cloneBlock(blockToClone);
                    const newBlocks = [...section.blocks];
                    newBlocks.splice(index + 1, 0, newBlock);
                    return { ...section, blocks: newBlocks };
                }

                // Check nested containers
                const newBlocks = section.blocks.map(block => {
                    if (block.type === 'container') {
                        const childIndex = block.children.findIndex(c => c.id === id);
                        if (childIndex !== -1) {
                            const childToClone = block.children[childIndex];
                            const newChild = cloneBlock(childToClone);
                            const newChildren = [...block.children];
                            newChildren.splice(childIndex + 1, 0, newChild);
                            return { ...block, children: newChildren };
                        }
                    }
                    return block;
                });

                return { ...section, blocks: newBlocks };
            });
        });
    };

    return (
        <div className={`w-full h-full bg-slate-200 overflow-y-auto transition-all ${viewMode === 'mobile' ? 'flex justify-center py-8 items-center' : ''}`}>
            {/* Custom Scrollbar Styles for Mobile */}
            <style>{`
                .mobile-scrollbar::-webkit-scrollbar {
                    width: 6px;
                }
                .mobile-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .mobile-scrollbar::-webkit-scrollbar-thumb {
                    background-color: #334155;
                    border-radius: 20px;
                    border: 2px solid transparent;
                    background-clip: content-box;
                }
                .mobile-scrollbar::-webkit-scrollbar-thumb:hover {
                    background-color: #1e293b;
                }
            `}</style>
            <div
                className={`flex flex-col pb-20 bg-white transition-all shadow-xl relative ${viewMode === 'mobile' ? 'w-[375px] h-[812px] max-h-[90vh] rounded-lg border-[8px] border-slate-800 overflow-y-auto mobile-scrollbar' : 'w-full min-h-full'}`}
                style={{
                    ...getBackgroundStyle(pageSettings?.background),
                    paddingTop: pageSettings?.paddingTop,
                    paddingBottom: pageSettings?.paddingBottom,
                    paddingLeft: pageSettings?.paddingLeft,
                    paddingRight: pageSettings?.paddingRight,
                    marginTop: pageSettings?.marginTop,
                    marginBottom: pageSettings?.marginBottom,
                    marginLeft: pageSettings?.marginLeft,
                    marginRight: pageSettings?.marginRight,
                }}
            >
                {pageSettings?.effect === 'snow' && <SnowEffect />}

                {/* Global Header Injection */}
                <HeaderRenderer projectId={projectId} pageId={pageId || 'preview'} viewMode={viewMode} />

                {sections.map((section, index) => (
                    <SectionRenderer
                        key={section.id}
                        section={section}
                        activeSelection={activeSelection}
                        onSelect={handleSelect}
                        onMove={moveSection}
                        isFirst={index === 0}
                        isLast={index === sections.length - 1}
                        viewMode={viewMode}
                        projectId={projectId}
                        onDuplicate={handleDuplicate}
                        onDelete={handleDelete}
                        onUpdateBlock={handleUpdateBlockStyle}
                        onAdd={() => addSectionAt(index)}
                        setActiveTab={setActiveTab}
                    />
                ))}

                <div className="p-8 flex justify-center">
                    <button
                        onClick={() => addSectionAt(sections.length)}
                        className="px-6 py-3 bg-white border-2 border-dashed border-slate-300 rounded-lg text-slate-500 font-semibold hover:border-blue-500 hover:text-blue-600 transition-colors"
                    >
                        + Adicionar Nova Seção
                    </button>
                </div>
            </div>
        </div>
    );
};

export default PreviewPanel;
