import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import MediaGallery from '../components/MediaGallery';
import {
    ArrowLeft, Save, Pencil, ImageIcon, X, Check,
    Eye, EyeOff, Undo2, Type, Image as ImageLucide
} from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import { useMediaPreviews } from '../hooks/useMediaPreviews';
import { sanitizePanelHtml } from '../utils/sanitizePanelHtml';

const PageEditor = () => {
    const { projectId, pageId } = useParams();
    useMediaPreviews(projectId);
    const navigate = useNavigate();

    const [page, setPage] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [hasChanges, setHasChanges] = useState(false);

    // Edit states
    const [editingElement, setEditingElement] = useState(null); // { id, type, value }
    const [editText, setEditText] = useState('');
    const [showMediaPicker, setShowMediaPicker] = useState(false);
    const [mediaCallback, setMediaCallback] = useState(null);
    const [showOverlays, setShowOverlays] = useState(true);
    const [previewMode, setPreviewMode] = useState('desktop'); // desktop | mobile

    // HTML content ref
    const contentRef = useRef(null);
    const [htmlContent, setHtmlContent] = useState('');
    const [cssContent, setCssContent] = useState('');

    // Load page data
    useEffect(() => {
        loadPage();
    }, [pageId]);

    const loadPage = async () => {
        try {
            const { data, error } = await api
                .from('pages')
                .select('*')
                .eq('id', pageId)
                .single();

            if (error) throw error;
            setPage(data);

            const content = typeof data.content === 'string'
                ? JSON.parse(data.content)
                : data.content;

            if (content?.html) {
                setHtmlContent(content.html);
                setCssContent(content.css || '');
            } else {
                setHtmlContent('<div style="padding: 60px; text-align: center; color: #94a3b8;"><h2>Página sem conteúdo HTML</h2><p>Esta página ainda não possui conteúdo visual. Solicite ao administrador que crie o conteúdo.</p></div>');
                setCssContent('');
            }
        } catch (err) {
            console.error('Error loading page:', err);
        } finally {
            setLoading(false);
        }
    };

    // Save page
    const handleSave = async () => {
        setSaving(true);
        try {
            // Get current HTML from the rendered content
            const currentHtml = contentRef.current
                ? contentRef.current.innerHTML
                : htmlContent;

            const { error } = await api
                .from('pages')
                .update({
                    content: { html: currentHtml, css: cssContent }
                })
                .eq('id', pageId);

            if (error) throw error;
            setHtmlContent(currentHtml);
            setHasChanges(false);
        } catch (err) {
            alert('Erro ao salvar: ' + (err.message || JSON.stringify(err)));
        } finally {
            setSaving(false);
        }
    };

    // Handle clicking on an editable element
    const handleEditableClick = useCallback((e) => {
        const el = e.target.closest('[data-editable-id]');
        if (!el) return;

        e.preventDefault();
        e.stopPropagation();

        const id = el.getAttribute('data-editable-id');
        const type = el.getAttribute('data-editable-type') || 'text';

        if (type === 'image') {
            setMediaCallback(() => (url) => {
                el.setAttribute('src', url);
                // Also update inline style if it's a background image
                if (el.style.backgroundImage) {
                    el.style.backgroundImage = `url(${url})`;
                }
                setHasChanges(true);
                setShowMediaPicker(false);
                setMediaCallback(null);
            });
            setShowMediaPicker(true);
        } else {
            // Text editing
            const currentText = el.tagName === 'INPUT' || el.tagName === 'TEXTAREA'
                ? el.value
                : el.innerHTML;
            setEditingElement({ id, type, element: el });
            setEditText(currentText);
        }
    }, []);

    // Save text edit
    const saveTextEdit = () => {
        if (editingElement?.element) {
            editingElement.element.innerHTML = editText;
            setHasChanges(true);
        }
        setEditingElement(null);
        setEditText('');
    };

    // Cancel text edit
    const cancelTextEdit = () => {
        setEditingElement(null);
        setEditText('');
    };

    // Setup overlay icons on editable elements
    useEffect(() => {
        if (!contentRef.current || !showOverlays) return;

        const container = contentRef.current;
        const editables = container.querySelectorAll('[data-editable-id]');

        // Add edit overlay styles
        editables.forEach(el => {
            el.style.position = el.style.position || 'relative';
            el.style.cursor = 'pointer';

            // Add hover effect
            el.addEventListener('mouseenter', () => {
                el.style.outline = '2px solid var(--primary-color)';
                el.style.outlineOffset = '2px';
            });
            el.addEventListener('mouseleave', () => {
                el.style.outline = 'none';
            });
        });

        // Click handler
        container.addEventListener('click', handleEditableClick);

        return () => {
            container.removeEventListener('click', handleEditableClick);
            editables.forEach(el => {
                el.style.outline = 'none';
                el.style.cursor = '';
            });
        };
    }, [htmlContent, showOverlays, handleEditableClick]);

    // Inject overlay icons into editable elements
    useEffect(() => {
        if (!contentRef.current || !showOverlays) return;

        const container = contentRef.current;

        // Remove existing overlay icons
        container.querySelectorAll('.edit-overlay-icon').forEach(el => el.remove());

        const editables = container.querySelectorAll('[data-editable-id]');
        editables.forEach(el => {
            // Ensure relative positioning
            const computedPos = window.getComputedStyle(el).position;
            if (computedPos === 'static') {
                el.style.position = 'relative';
            }

            const type = el.getAttribute('data-editable-type') || 'text';
            const icon = document.createElement('div');
            icon.className = 'edit-overlay-icon';
            icon.style.cssText = `
                position: absolute;
                top: 4px;
                right: 4px;
                width: 28px;
                height: 28px;
                background: ${type === 'image' ? '#8b5cf6' : 'var(--primary-color)'};
                border-radius: 6px;
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                z-index: 10;
                box-shadow: 0 2px 8px rgba(0,0,0,0.15);
                transition: transform 0.15s, opacity 0.15s;
                opacity: 0;
                pointer-events: none;
            `;
            icon.innerHTML = type === 'image'
                ? '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>'
                : '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>';

            el.appendChild(icon);

            // Show icon on hover
            el.addEventListener('mouseenter', () => {
                icon.style.opacity = '1';
                icon.style.pointerEvents = 'auto';
            });
            el.addEventListener('mouseleave', () => {
                icon.style.opacity = '0';
                icon.style.pointerEvents = 'none';
            });
        });

        return () => {
            container.querySelectorAll('.edit-overlay-icon').forEach(el => el.remove());
        };
    }, [htmlContent, showOverlays]);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <LoadingSpinner />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-100 flex flex-col">
            {/* Top Toolbar */}
            <header className="bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between shadow-sm sticky top-0 z-40">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => navigate(`/project/${projectId}`)}
                        className="flex items-center gap-2 text-slate-600 hover:text-slate-800 transition-colors"
                    >
                        <ArrowLeft className="w-5 h-5" />
                        <span className="font-medium">Voltar</span>
                    </button>
                    <div className="h-6 w-px bg-slate-200"></div>
                    <div>
                        <h1 className="font-semibold text-slate-800">{page?.title || 'Editor'}</h1>
                        <p className="text-xs text-slate-400">/{page?.slug}.html</p>
                    </div>
                </div>

                <div className="flex bg-slate-100 p-1 rounded-[5px] gap-1">
                    <button
                        onClick={() => setPreviewMode('desktop')}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-[5px] text-xs font-semibold transition-all ${previewMode === 'desktop'
                            ? 'bg-white text-blue-600 shadow-sm'
                            : 'text-slate-500 hover:text-slate-700'
                            }`}
                    >
                        <Layout className="w-3.5 h-3.5" /> Desktop
                    </button>
                    <button
                        onClick={() => setPreviewMode('mobile')}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-[5px] text-xs font-semibold transition-all ${previewMode === 'mobile'
                            ? 'bg-white text-blue-600 shadow-sm'
                            : 'text-slate-500 hover:text-slate-700'
                            }`}
                    >
                        <ImageIcon className="w-3.5 h-3.5" /> Mobile
                    </button>
                </div>

                <div className="flex items-center gap-3">
                    {hasChanges && (
                        <span className="text-xs text-amber-600 bg-amber-50 px-2 py-1 rounded-full font-medium">
                            Alterações não salvas
                        </span>
                    )}
                    <button
                        onClick={() => setShowOverlays(!showOverlays)}
                        className={`flex items-center gap-2 px-3 py-2 rounded-[5px] text-sm font-medium transition-colors ${showOverlays
                            ? 'bg-blue-50 text-blue-600'
                            : 'bg-slate-100 text-slate-500'
                            }`}
                        title={showOverlays ? 'Ocultar marcadores' : 'Mostrar marcadores'}
                    >
                        {showOverlays ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                        Edição
                    </button>
                    <button
                        onClick={() => window.open(`/preview/${projectId}${page?.slug === 'index' ? '' : '/' + page?.slug}`, '_blank')}
                        className="flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-200 rounded-[5px] text-sm font-medium transition-colors"
                        title="Visualizar rascunho em tempo real"
                    >
                        <Eye className="w-4 h-4" />
                        Prévia
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={saving || !hasChanges}
                        className="flex items-center gap-2 px-4 py-2 bg-[#1b98e0] hover:bg-[#1683c2] text-white rounded-[5px] text-sm font-medium transition-colors disabled:opacity-50"
                    >
                        {saving ? <LoadingSpinner size="sm" /> : <Save className="w-4 h-4" />}
                        {saving ? 'Salvando...' : 'Salvar'}
                    </button>
                </div>
            </header>

            {/* Legend bar */}
            {showOverlays && (
                <div className="bg-slate-50 border-b border-slate-200 px-6 py-2 flex items-center gap-6 text-xs text-slate-500">
                    <span className="flex items-center gap-1.5">
                        <span className="w-4 h-4 bg-blue-500 rounded-[5px] flex items-center justify-center">
                            <Pencil className="w-2.5 h-2.5 text-white" />
                        </span>
                        Editar texto
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="w-4 h-4 bg-purple-500 rounded-[5px] flex items-center justify-center">
                            <ImageIcon className="w-2.5 h-2.5 text-white" />
                        </span>
                        Trocar imagem
                    </span>
                    <span className="text-slate-400 ml-auto">Passe o mouse sobre os elementos para editar</span>
                </div>
            )}

            {/* Page Content */}
            <div className="flex-1 flex justify-center overflow-auto p-6">
                <div
                    className={`bg-white shadow-lg rounded-[5px] overflow-hidden transition-all duration-300 ease-in-out ${previewMode === 'mobile' ? 'max-w-[375px] w-full border-[12px] border-slate-800' : 'w-full max-w-[1400px]'
                        }`}
                    style={{ minHeight: '400px' }}
                >
                    {cssContent && (
                        <style>{cssContent}</style>
                    )}
                    <div
                        ref={contentRef}
                        className="page-content"
                        dangerouslySetInnerHTML={{ __html: sanitizePanelHtml(htmlContent) }}
                    />
                </div>
            </div>

            {/* Text Edit Modal */}
            {editingElement && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div className="bg-white rounded-[5px] shadow-2xl w-full max-w-lg p-6">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                                <Type className="w-5 h-5 text-blue-600" />
                                Editar Texto
                            </h3>
                            <button onClick={cancelTextEdit} className="text-slate-400 hover:text-slate-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="mb-4">
                            <label className="block text-sm font-medium text-slate-600 mb-1">
                                ID: <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded-[5px]">{editingElement.id}</code>
                            </label>
                            <textarea
                                value={editText}
                                onChange={(e) => setEditText(e.target.value)}
                                rows={editText.length > 100 ? 6 : 3}
                                className="w-full px-4 py-3 border border-slate-200 rounded-[5px] focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y text-slate-700"
                                autoFocus
                            />
                            <p className="text-xs text-slate-400 mt-1">Você pode usar HTML básico: &lt;strong&gt;, &lt;em&gt;, &lt;br&gt;, &lt;a&gt;</p>
                        </div>
                        <div className="flex gap-3">
                            <button
                                onClick={cancelTextEdit}
                                className="flex-1 px-4 py-2.5 text-slate-600 hover:bg-slate-100 rounded-[5px] font-medium border border-slate-200 transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={saveTextEdit}
                                className="flex-1 px-4 py-2.5 bg-[#1b98e0] hover:bg-[#1683c2] text-white rounded-[5px] font-medium transition-colors flex items-center justify-center gap-2"
                            >
                                <Check className="w-4 h-4" />
                                Aplicar
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Media Picker Modal */}
            {showMediaPicker && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div className="bg-white rounded-[5px] shadow-2xl w-full max-w-4xl max-h-[85vh] overflow-hidden flex flex-col">
                        <div className="flex justify-between items-center p-4 border-b border-slate-200">
                            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                                <ImageIcon className="w-5 h-5 text-purple-600" />
                                Escolher Imagem
                            </h3>
                            <button
                                onClick={() => { setShowMediaPicker(false); setMediaCallback(null); }}
                                className="text-slate-400 hover:text-slate-600"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="flex-1 overflow-auto p-4">
                            <MediaGallery
                                projectId={projectId}
                                onSelect={(url) => {
                                    if (mediaCallback) mediaCallback(url);
                                }}
                                selectMode={true}
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PageEditor;
