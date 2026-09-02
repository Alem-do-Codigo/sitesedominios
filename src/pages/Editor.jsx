import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import EditorPanel from '../components/EditorPanel';

import PreviewPanel from '../components/PreviewPanel';
import ImagePickerModal from '../components/ImagePickerModal';
import IconPickerModal from '../components/IconPickerModal';
import ConfirmationModal from '../components/ConfirmationModal';

import { PanelLeft, Save, ArrowLeft, Globe, UploadCloud, Monitor, Smartphone, Eye } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import PublishOverlay from '../components/PublishOverlay';
import { api } from '../lib/api';
import { generateHTML } from '../utils/htmlGenerator';
import { DndContext, DragOverlay, useSensor, useSensors, PointerSensor, TouchSensor, closestCenter, pointerWithin } from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import { createBlock } from '../utils/blockFactories';


const DEFAULT_SECTIONS = [
    {
        id: 'sec_1',
        title: 'Hero Section',
        background: {
            type: 'image',
            imageUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=2672&auto=format&fit=crop',
            gradientType: 'horizontal',
            gradientStartColor: '#1e3a8a',
            gradientEndColor: '#9333ea',
            overlayOpacity: 0.6,
        },
        layout: {
            align: 'center',
            imagePosition: 'none',
            sideImageUrl: '',
        },
        styles: {
            paddingTop: '80px',
            paddingBottom: '80px',
            paddingLeft: '20px',
            paddingRight: '20px',
            marginTop: '0px',
            marginBottom: '0px',
            marginLeft: '0px',
            marginRight: '0px',
            borderWidth: '0px',
            borderColor: '#000000',
            borderStyle: 'solid',
            borderRadius: '0px',
        },
        blocks: []
    }
];

const DEFAULT_PAGE_SETTINGS = {
    paddingTop: '0px', paddingBottom: '0px', paddingLeft: '0px', paddingRight: '0px',
    marginTop: '0px', marginBottom: '0px', marginLeft: '0px', marginRight: '0px',
    background: {
        type: 'color',
        imageUrl: '#f8fafc', // Light slate default
        gradientType: 'horizontal',
        gradientStartColor: '#ffffff',
        gradientEndColor: '#f0f0f0',
        overlayOpacity: 0
    },
    effect: 'none'
};

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null, errorInfo: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true };
    }

    componentDidCatch(error, errorInfo) {
        this.setState({ error: error, errorInfo: errorInfo });
        console.error("Editor Error:", error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="p-8 bg-red-50 dark:bg-red-900/20 text-red-900 dark:text-red-300 border border-red-200 dark:border-red-800 rounded-[5px] m-4">
                    <h2 className="text-xl font-bold mb-4">Algo deu errado.</h2>
                    <details className="whitespace-pre-wrap font-mono text-sm">
                        {this.state.error && this.state.error.toString()}
                        <br />
                        {this.state.errorInfo && this.state.errorInfo.componentStack}
                    </details>
                </div>
            );
        }

        return this.props.children;
    }
}

const Editor = () => {
    const { projectId, pageId } = useParams();
    const [searchParams] = useSearchParams();
    const isTemplate = searchParams.get('type') === 'template';

    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [publishing, setPublishing] = useState(false);
    const [publishProgress, setPublishProgress] = useState(0);
    const [publishLabel, setPublishLabel] = useState('Publicando...');
    const [showPublishModal, setShowPublishModal] = useState(false);
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const [publishedUrl, setPublishedUrl] = useState('');
    const [dontShowAgain, setDontShowAgain] = useState(false);
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
    const [confirmation, setConfirmation] = useState({ isOpen: false });

    // View Mode State
    const [viewMode, setViewMode] = useState('desktop'); // 'desktop' | 'mobile'

    const [showImagePicker, setShowImagePicker] = useState(false);
    const [imagePickerCallback, setImagePickerCallback] = useState(null);

    const handlePickImage = (callback) => {
        setImagePickerCallback(() => callback);
        setShowImagePicker(true);
    };

    const handleImageSelected = (url) => {
        if (imagePickerCallback) {
            imagePickerCallback(url);
        }
    };

    const [showIconPicker, setShowIconPicker] = useState(false);
    const [iconPickerCallback, setIconPickerCallback] = useState(null);

    const handlePickIcon = (callback) => {
        setIconPickerCallback(() => callback);
        setShowIconPicker(true);
    };

    const handleIconSelected = (iconName) => {
        if (iconPickerCallback) {
            iconPickerCallback(iconName);
        }
    };



    const [activeSelection, setActiveSelection] = useState({ type: 'section', id: 'sec_1' });
    const [sections, setSections] = useState([]);
    const [pageSettings, setPageSettings] = useState(DEFAULT_PAGE_SETTINGS);
    const [projectData, setProjectData] = useState(null);
    const [pageData, setPageData] = useState(null);
    const [activeTab, setActiveTab] = useState('widgets'); // Lifted State

    // --- DnD State & Handlers ---
    const [activeDragItem, setActiveDragItem] = useState(null);

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
        useSensor(TouchSensor)
    );

    const findContainer = (id, sections) => {
        // Check if it's a section
        const section = sections.find(s => s.id === id);
        if (section) return { type: 'root', id: 'root', list: sections, update: (newList) => newList };

        // Recursive function to search within blocks
        const searchInBlocks = (blocks, sectionId) => {
            for (const block of blocks) {
                // Check if this block matches
                if (block.id === id) {
                    // This block is in the parent's list
                    return {
                        type: sectionId ? 'section' : 'container',
                        id: sectionId || 'unknown',
                        list: blocks,
                        update: (newList) => newList
                    };
                }

                // If this is a container, search its children recursively
                if (block.type === 'container' && block.children && block.children.length > 0) {
                    // First check if the ID is directly in this container's children
                    if (block.children.find(c => c.id === id)) {
                        return {
                            type: 'container',
                            id: block.id,
                            list: block.children,
                            update: (newList) => ({ ...block, children: newList })
                        };
                    }

                    // Recursively search deeper
                    const found = searchInBlocks(block.children, null);
                    if (found) {
                        // Need to wrap the update to maintain the hierarchy
                        return {
                            ...found,
                            parentContainerId: block.id
                        };
                    }
                }
            }
            return null;
        };

        // Search through all sections
        for (const section of sections) {
            const found = searchInBlocks(section.blocks, section.id);
            if (found) return found;
        }

        return null;
    };

    const handleDragStart = (event) => {
        setActiveDragItem(event.active.data.current);
    };

    const handleDragOverInternal = (event) => {
        const { active, over } = event;
        if (!over) return;
        if (active.id === over.id) return;
        if (active.data.current?.type === 'sidebar-item') return;

        const activeContainer = findContainer(active.id, sections);
        const overContainer = findContainer(over.id, sections);

        if (!activeContainer || !overContainer) return;

        if (activeContainer.id !== overContainer.id) {
            setSections((prev) => {
                const activeCont = findContainer(active.id, prev);
                const overCont = findContainer(over.id, prev);

                if (!activeCont || !overCont) return prev;

                const activeItems = activeCont.list;
                const overItems = overCont.list;
                const activeIndex = activeItems.findIndex(i => i.id === active.id);
                const overIndex = overItems.findIndex(i => i.id === over.id);

                let newIndex;
                if (over.id in overItems) {
                    newIndex = overItems.length + 1;
                } else {
                    const isBelowOverItem =
                        over &&
                        active.rect.current.translated &&
                        active.rect.current.translated.top > over.rect.top + over.rect.height;

                    const modifier = isBelowOverItem ? 1 : 0;
                    newIndex = overIndex >= 0 ? overIndex + modifier : overItems.length + 1;
                }

                return prev.map(section => {
                    let newBlocks = section.blocks;

                    const removeFromList = (list) => list.filter(b => b.id !== active.id);

                    if (activeCont.type === 'section' && section.id === activeCont.id) {
                        newBlocks = removeFromList(section.blocks);
                    } else {
                        newBlocks = newBlocks.map(b => {
                            if (activeCont.type === 'container' && b.id === activeCont.id) {
                                return { ...b, children: removeFromList(b.children) };
                            }
                            return b;
                        });
                    }

                    if (overCont.type === 'section' && section.id === overCont.id) {
                        const item = activeItems[activeIndex];
                        const newList = [...newBlocks];
                        newList.splice(newIndex, 0, item);
                        newBlocks = newList;
                    } else {
                        newBlocks = newBlocks.map(b => {
                            if (overCont.type === 'container' && b.id === overCont.id) {
                                const item = activeItems[activeIndex];
                                const newList = [...b.children];
                                newList.splice(newIndex, 0, item);
                                return { ...b, children: newList };
                            }
                            return b;
                        });
                    }

                    return { ...section, blocks: newBlocks };
                });
            });
        }
    };

    const handleDragEnd = (event) => {
        const { active, over } = event;
        setActiveDragItem(null);
        if (!over) return;

        if (active.data.current?.type === 'sidebar-item') {
            const blockType = active.data.current.blockType;
            const blockSubtype = active.data.current.blockSubtype;
            const newBlock = createBlock(blockType, blockSubtype);

            const overContainer = findContainer(over.id, sections);
            if (overContainer) {
                const overIndex = overContainer.list.findIndex(i => i.id === over.id);
                const newIndex = overIndex >= 0 ? overIndex + 1 : overContainer.list.length;

                // Recursive function to update nested containers
                const updateBlocksRecursively = (blocks, targetContainerId, newItem, insertIndex) => {
                    return blocks.map(block => {
                        if (block.id === targetContainerId) {
                            const newChildren = [...(block.children || [])];
                            newChildren.splice(insertIndex, 0, newItem);
                            return { ...block, children: newChildren };
                        }
                        if (block.type === 'container' && block.children) {
                            return {
                                ...block,
                                children: updateBlocksRecursively(block.children, targetContainerId, newItem, insertIndex)
                            };
                        }
                        return block;
                    });
                };

                setSections(prev => prev.map(section => {
                    if (overContainer.type === 'section' && section.id === overContainer.id) {
                        const newBlocks = [...section.blocks];
                        newBlocks.splice(newIndex, 0, newBlock);
                        return { ...section, blocks: newBlocks };
                    }

                    if (overContainer.type === 'container') {
                        return {
                            ...section,
                            blocks: updateBlocksRecursively(section.blocks, overContainer.id, newBlock, newIndex)
                        };
                    }

                    return section;
                }));
            }
            return;
        }

        const activeContainer = findContainer(active.id, sections);
        const overContainer = findContainer(over.id, sections);

        if (activeContainer && overContainer && activeContainer.id === overContainer.id) {
            const activeIndex = activeContainer.list.findIndex(i => i.id === active.id);
            const overIndex = overContainer.list.findIndex(i => i.id === over.id);

            if (activeIndex !== overIndex) {
                setSections(prev => prev.map(section => {
                    const updateList = (list) => arrayMove(list, activeIndex, overIndex);

                    if (activeContainer.type === 'section' && section.id === activeContainer.id) {
                        return { ...section, blocks: updateList(section.blocks) };
                    }

                    const newBlocks = section.blocks.map(b => {
                        if (activeContainer.type === 'container' && b.id === activeContainer.id) {
                            return { ...b, children: updateList(b.children) };
                        }
                        return b;
                    });

                    return { ...section, blocks: newBlocks };
                }));
            }
        }
    };


    useEffect(() => {
        if (projectId && pageId) {
            loadData();
        }
    }, [projectId, pageId]);

    const handleSectionsChange = (newSections) => {
        setHasUnsavedChanges(true);
        setSections(newSections);
    };

    const loadData = async () => {
        try {
            // 1. Fetch Project (for settings/FTP)
            const { data: project, error: projError } = await api
                .from('projects')
                .select('*')
                .eq('id', projectId)
                .single();

            if (projError) throw projError;
            setProjectData(project);

            // 2. Fetch Content (Page or Template)
            const table = isTemplate ? 'templates' : 'pages';
            const { data: contentData, error: contentError } = await api
                .from(table)
                .select('*')
                .eq('id', pageId)
                .single();

            if (contentError) throw contentError;

            setPageData(contentData);

            if (contentData?.content) {
                if (Array.isArray(contentData.content)) {
                    // Legacy Format
                    setSections(contentData.content);
                    setPageSettings(DEFAULT_PAGE_SETTINGS);
                    if (contentData.content[0]?.id) {
                        setActiveSelection({ type: 'section', id: contentData.content[0].id });
                    }
                } else if (contentData.content.sections) {
                    // New Format
                    setSections(contentData.content.sections);
                    setPageSettings(contentData.content.settings || DEFAULT_PAGE_SETTINGS);
                    if (contentData.content.sections[0]?.id) {
                        setActiveSelection({ type: 'section', id: contentData.content.sections[0].id });
                    }
                }
            } else {
                setSections(DEFAULT_SECTIONS);
                setPageSettings(DEFAULT_PAGE_SETTINGS);
            }
        } catch (error) {
            console.error('Error loading editor data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const table = isTemplate ? 'templates' : 'pages';
            const { error } = await api
                .from(table)
                .update({
                    content: { sections, settings: pageSettings },
                    updated_at: new Date()
                })
                .eq('id', pageId);

            if (error) throw error;

            // Update local state to sync sections & pageSettings
            setPageData(prev => ({
                ...prev,
                content: { sections, settings: pageSettings }
            }));

            // Also update project updated_at for sorting
            await api
                .from('projects')
                .update({ updated_at: new Date() })
                .eq('id', projectId);

            console.log(`${isTemplate ? 'Template' : 'Page'} saved successfully`);
            setHasUnsavedChanges(false);
        } catch (error) {
            console.error('Error saving:', error);
            alert('Erro ao salvar.');
        } finally {
            setSaving(false);
        }
    };

    const initiatePublish = () => {
        if (isTemplate) {
            alert('Templates são salvos automaticamente. Não é necessário publicar individualmente.');
            return;
        }

        if (!projectData?.domain) {
            alert('Por favor, configure o Domínio no painel do projeto antes de publicar.');
            return;
        }

        const skipWarning = localStorage.getItem('skipPublishWarning') === 'true';
        if (skipWarning) {
            performPublish();
        } else {
            setShowPublishModal(true);
        }
    };

    const performPublish = async () => {
        setShowPublishModal(false);
        setPublishing(true);
        setPublishProgress(0);
        setPublishLabel('Publicando...');

        if (dontShowAgain) {
            localStorage.setItem('skipPublishWarning', 'true');
        }

        try {
            const { publishSite } = await import('../utils/publishService');

            const result = await publishSite(projectData, {
                singlePageId: pageId,
                pageData: pageData,
                sections: sections,
                onProgress: (pct, label) => {
                    setPublishProgress(pct);
                    if (label) setPublishLabel(label);
                }
            });

            if (result.success) {
                let finalUrl = `http://${projectData.domain}/${pageData.slug}.html`;
                if (pageData.slug === 'index') {
                    finalUrl = `http://${projectData.domain}/index.html`;
                }
                setPublishedUrl(finalUrl);
                setShowSuccessModal(true);
            } else {
                throw new Error(result.message);
            }

        } catch (error) {
            console.error('Publishing error:', error);
            alert(`Erro ao publicar: ${error.message} (Verifique o servidor)`);
        } finally {
            setPublishing(false);
        }
    };

    if (loading) {
        return (
            <div className="h-screen w-screen flex items-center justify-center bg-slate-100 dark:bg-slate-900 transition-colors duration-200">
                <div className="flex flex-col items-center gap-2">
                    <LoadingSpinner />
                    <p className="text-slate-500 dark:text-slate-400 text-sm">Carregando editor...</p>
                </div>
            </div>
        );
    }

    return (
        <ErrorBoundary>
            <div className="flex flex-col h-screen w-screen bg-slate-100 dark:bg-slate-900 overflow-hidden font-sans transition-colors duration-200">
                <PublishOverlay visible={publishing} progress={publishProgress} label={publishLabel} />
                {/* Top Toolbar */}
                <div className="h-16 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between px-4 z-30 shadow-sm shrink-0">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => navigate(`/project/${projectId}`)}
                            className="px-3 py-2 rounded-[5px] text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all flex items-center gap-2 text-sm font-medium border border-transparent hover:border-slate-200 dark:hover:border-slate-600"
                        >
                            <ArrowLeft className="w-4 h-4" /> Voltar
                        </button>
                        <div className="h-6 w-px bg-slate-200 dark:bg-slate-700 mx-1"></div>
                        <div className="flex flex-col">
                            <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                {isTemplate ? `Editando Modelo (${pageData?.type})` : 'Editando Página'}
                            </span>
                            <div className="flex items-center gap-2">
                                <span className="text-sm font-bold text-slate-700 dark:text-white">{pageData?.title}</span>
                                {!isTemplate && (
                                    <span className="text-xs bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 px-1.5 py-0.5 rounded-[5px] font-mono">
                                        /{pageData?.slug}.html
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* View Mode Switcher */}
                    <div className="flex items-center bg-slate-100 dark:bg-slate-900 rounded-[5px] p-1 border border-slate-200 dark:border-slate-700">
                        <button
                            onClick={() => setViewMode('desktop')}
                            className={`p-2 rounded-[5px] transition-all flex items-center gap-2 text-sm font-medium ${viewMode === 'desktop' ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
                            title="Desktop View"
                        >
                            <Monitor className="w-4 h-4" />
                            <span className="hidden md:inline">Desktop</span>
                        </button>
                        <button
                            onClick={() => setViewMode('mobile')}
                            className={`p-2 rounded-[5px] transition-all flex items-center gap-2 text-sm font-medium ${viewMode === 'mobile' ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'}`}
                            title="Mobile View"
                        >
                            <Smartphone className="w-4 h-4" />
                            <span className="hidden md:inline">Mobile</span>
                        </button>
                    </div>

                    <div className="flex items-center gap-3">

                        <a
                            href={hasUnsavedChanges ? '#' : `/preview/${projectId}/${pageData?.slug}`}
                            target={hasUnsavedChanges ? undefined : "_blank"}
                            rel="noreferrer"
                            onClick={(e) => {
                                if (hasUnsavedChanges) {
                                    e.preventDefault();
                                    setConfirmation({
                                        isOpen: true,
                                        type: 'UNSAVED_CHANGES',
                                        title: 'Alterações não salvas',
                                        message: 'Você tem alterações pendentes. Deseja salvar antes de visualizar?',
                                        confirmText: 'Salvar e Prévia',
                                        cancelText: 'Cancelar',
                                        onConfirm: async () => {
                                            await handleSave();
                                            window.open(`/preview/${projectId}/${pageData?.slug}`, '_blank');
                                            setConfirmation({ isOpen: false });
                                        }
                                    });
                                }
                            }}
                            className={`px-4 py-2 rounded-[5px] font-medium transition-colors flex items-center gap-2 text-sm ${hasUnsavedChanges
                                ? 'text-slate-300 dark:text-slate-600 bg-slate-50 dark:bg-slate-900/50 cursor-not-allowed'
                                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'
                                }`}
                            title={hasUnsavedChanges ? "Salve para ver a prévia" : "Ver Prévia do Rascunho"}
                        >
                            <Eye className="w-4 h-4" /> <span className="hidden sm:inline">Prévia</span>
                        </a>
                        <button
                            onClick={handleSave}
                            disabled={saving}
                            className="bg-[#1b98e0] px-4 py-2 rounded-[5px] text-white hover:bg-[#1683c2] transition-all flex items-center gap-2 text-sm font-medium disabled:opacity-70 shadow-sm hover:shadow"
                        >
                            {saving ? <LoadingSpinner size="sm" /> : <Save className="w-4 h-4" />}
                            {saving ? 'Salvando...' : 'Salvar'}
                        </button>
                        {!isTemplate && (
                            <button
                                onClick={initiatePublish}
                                disabled={publishing || hasUnsavedChanges}
                                title={hasUnsavedChanges ? "Salve para publicar" : "Publicar site"}
                                className="bg-green-600 px-4 py-2 rounded-[5px] text-white hover:bg-green-700 transition-all flex items-center gap-2 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed shadow-sm hover:shadow"
                            >
                                {publishing ? <LoadingSpinner size="sm" /> : <UploadCloud className="w-4 h-4" />}
                                {publishing ? 'Publicando...' : 'Publicar'}
                            </button>
                        )}
                    </div>
                </div>

                {/* Publish Confirmation Modal */}
                {
                    showPublishModal && (
                        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
                            <div className="bg-white rounded-[5px] shadow-2xl max-w-sm w-full p-6 animate-in zoom-in duration-200">
                                <div className="flex items-center gap-3 mb-4 text-amber-600">
                                    <UploadCloud className="w-6 h-6" />
                                    <h3 className="text-lg font-bold text-slate-800">Confirmar Publicação</h3>
                                </div>

                                <p className="text-slate-600 dark:text-slate-400 mb-6 text-sm leading-relaxed">
                                    Você está prestes a publicar este site. Isso irá <strong>sobrescrever</strong> todos os arquivos HTML (incluindo <code>index.html</code>) no diretório do servidor.
                                </p>

                                <label className="flex items-center gap-2 mb-6 cursor-pointer group">
                                    <input
                                        type="checkbox"
                                        checked={dontShowAgain}
                                        onChange={(e) => setDontShowAgain(e.target.checked)}
                                        className="w-4 h-4 text-blue-600 rounded-[5px] border-slate-300 dark:border-slate-600 focus:ring-blue-500 bg-white dark:bg-slate-900"
                                    />
                                    <span className="text-sm text-slate-500 dark:text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200 select-none">Não mostrar esta mensagem novamente</span>
                                </label>

                                <div className="flex justify-end gap-3">
                                    <button
                                        onClick={() => setShowPublishModal(false)}
                                        className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-[5px] font-medium text-sm"
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        onClick={performPublish}
                                        className="px-4 py-2 bg-green-600 text-white rounded-[5px] font-medium hover:bg-green-700 text-sm shadow-sm"
                                    >
                                        Sim, Publicar
                                    </button>
                                </div>
                            </div>
                        </div>
                    )
                }

                <ConfirmationModal
                    isOpen={confirmation.isOpen}
                    onClose={() => setConfirmation({ isOpen: false })}
                    onConfirm={confirmation.onConfirm}
                    title={confirmation.title}
                    message={confirmation.message}
                    confirmText={confirmation.confirmText}
                    cancelText={confirmation.cancelText}
                    type={confirmation.type}
                />

                {/* Image Picker Modal */}
                <ImagePickerModal
                    isOpen={showImagePicker}
                    onClose={() => setShowImagePicker(false)}
                    projectId={projectId}
                    onSelect={handleImageSelected}
                />

                {/* Icon Picker Modal */}
                <IconPickerModal
                    isOpen={showIconPicker}
                    onClose={() => setShowIconPicker(false)}
                    onSelect={handleIconSelected}
                />



                {/* Success Modal */}
                {
                    showSuccessModal && (
                        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4">
                            <div className="bg-white dark:bg-slate-800 rounded-[5px] shadow-2xl max-w-sm w-full p-6 animate-in zoom-in duration-200 text-center border border-slate-200 dark:border-slate-700">
                                <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <Globe className="w-8 h-8" />
                                </div>
                                <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Sucesso!</h3>
                                <p className="text-slate-600 dark:text-slate-400 mb-6">
                                    Seu site foi publicado e já está online.
                                </p>
                                <div className="flex flex-col gap-3">
                                    {publishedUrl && (
                                        <a
                                            href={publishedUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="w-full px-4 py-2 bg-[#1b98e0] text-white rounded-[5px] font-medium hover:bg-[#1683c2] transition-colors"
                                        >
                                            Ver Site Online
                                        </a>
                                    )}
                                    <button
                                        onClick={() => setShowSuccessModal(false)}
                                        className="w-full px-4 py-2 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-[5px] font-medium transition-colors"
                                    >
                                        Fechar
                                    </button>
                                </div>
                            </div>
                        </div>
                    )
                }

                {/* Main Workspace */}
                <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter} // closestCenter works better for container drops
                    onDragStart={handleDragStart}
                    onDragOver={handleDragOverInternal}
                    onDragEnd={handleDragEnd}
                >
                    <div className="flex flex-1 overflow-hidden">
                        {/* Sidebar - Editor */}
                        <div className="w-[370px] h-full flex-shrink-0 border-r border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 z-20 flex flex-col shadow-[4px_0_24px_rgba(0,0,0,0.02)]">
                            <EditorPanel
                                sections={sections}
                                setSections={handleSectionsChange}
                                activeSelection={activeSelection}
                                setActiveSelection={setActiveSelection}
                                onPickImage={handlePickImage}
                                onPickIcon={handlePickIcon}
                                viewMode={viewMode}
                                templateType={isTemplate ? pageData?.type : null}
                                pageSettings={pageSettings}
                                setPageSettings={setPageSettings}
                                activeTab={activeTab}
                                setActiveTab={setActiveTab}
                                projectId={projectId}
                                projectColors={projectData?.project_colors || []}
                            />
                        </div>

                        {/* Main Content - Preview */}
                        <div className="flex-1 h-full bg-slate-100 dark:bg-slate-900 relative overflow-hidden flex flex-col items-center justify-center transition-colors duration-200">
                            <div className="absolute top-4 right-4 z-40 bg-white/80 dark:bg-slate-800/80 backdrop-blur px-3 py-1 rounded-full shadow-sm text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase flex items-center gap-2 pointer-events-none border border-white/50 dark:border-slate-700">
                                <PanelLeft className="w-3 h-3" /> Visualização
                            </div>
                            <PreviewPanel
                                sections={sections}
                                setSections={handleSectionsChange}
                                activeSelection={activeSelection}
                                setActiveSelection={setActiveSelection}
                                viewMode={viewMode}
                                projectId={projectId}
                                pageId={pageId}
                                pageSettings={pageSettings}
                                activeTab={activeTab}
                                setActiveTab={setActiveTab}
                            />
                        </div>
                    </div>

                    <DragOverlay>
                        {activeDragItem ? (
                            <div className="p-4 bg-white dark:bg-slate-800 border border-blue-500 rounded-[5px] shadow-2xl opacity-90 cursor-grabbing w-64 pointer-events-none flex items-center gap-3">
                                {/* Helper to render preview based on type */}
                                <span className="text-sm font-bold text-slate-700 dark:text-white">
                                    {activeDragItem.blockType === 'grid-2col' ? 'Grid 2 Colunas' : activeDragItem.blockType}
                                </span>
                            </div>
                        ) : null}
                    </DragOverlay>
                </DndContext>
            </div >
        </ErrorBoundary>
    );
}

export default Editor;
