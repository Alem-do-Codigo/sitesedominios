import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Plus, Trash2, Edit2, Layout, Sliders, Check, FileText, Star } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

// single_post allows multiple templates per project, but only one is used when
// publishing. Header/footer/popup don't need this: they're picked explicitly
// per-page (header_group/footer_group section) or per-button (popup), never ambiguous.
const SUPPORTS_DEFAULT = new Set(['single_post']);

const TemplateManager = ({ projectId, pages }) => {
    const navigate = useNavigate();
    const [templates, setTemplates] = useState([]);
    const [loading, setLoading] = useState(false);
    const [activeTab, setActiveTab] = useState('header'); // 'header' | 'footer'
    const [isCreating, setIsCreating] = useState(false);
    const [newTemplateName, setNewTemplateName] = useState('');

    useEffect(() => {
        fetchTemplates();
    }, [projectId, activeTab]);

    const fetchTemplates = async () => {
        setLoading(true);
        const { data, error } = await api
            .from('templates')
            .select('*')
            .eq('project_id', projectId)
            .eq('type', activeTab)
            .order('created_at', { ascending: true });

        if (error) {
            console.error('Error fetching templates:', error);
        } else {
            setTemplates(data || []);
        }
        setLoading(false);
    };

    const handleCreateTemplate = async () => {
        console.log('handleCreateTemplate called');
        console.log('State:', { newTemplateName, projectId, activeTab });

        if (!newTemplateName.trim()) {
            console.warn('Template name is empty');
            return;
        }

        const newTemplate = {
            project_id: projectId,
            name: newTemplateName,
            type: activeTab,
            content: [],
            conditions: [],
            // The first template of its type becomes the default automatically, so a
            // project with just one template (the common case) keeps working with no
            // extra step — only matters when there's more than one to choose from.
            is_default: SUPPORTS_DEFAULT.has(activeTab) && templates.length === 0
        };
        console.log('Attempting to insert:', newTemplate);

        const { data, error } = await api
            .from('templates')
            .insert(newTemplate)
            .select()
            .single();

        if (error) {
            console.error('Error creating template:', error.message, '| code:', error.code, '| details:', error.details, '| hint:', error.hint);
            alert('Erro ao criar modelo: ' + error.message);
        } else {
            console.log('Template created successfully:', data);
            setTemplates([...templates, data]);
            setIsCreating(false);
            setNewTemplateName('');
        }
    };

    const handleSetDefault = async (id) => {
        try {
            await api.from('templates').update({ is_default: false }).eq('project_id', projectId).eq('type', activeTab);
            const { error } = await api.from('templates').update({ is_default: true }).eq('id', id);
            if (error) throw error;
            setTemplates(prev => prev.map(t => ({ ...t, is_default: t.id === id })));
        } catch (error) {
            console.error('Error setting default template:', error);
            alert('Erro ao marcar como padrão.');
        }
    };

    const handleDeleteTemplate = async (id) => {
        if (!confirm('Tem certeza que deseja excluir este modelo?')) return;

        const { error } = await api
            .from('templates')
            .delete()
            .eq('id', id);

        if (error) {
            alert('Erro ao excluir modelo.');
        } else {
            setTemplates(templates.filter(t => t.id !== id));
        }
    };

    // --- Render ---

    return (
        <div className="relative flex min-h-[32rem] flex-col rounded-[5px] border border-slate-200 bg-white shadow-sm transition-colors dark:border-slate-700 dark:bg-slate-800 lg:h-[calc(100dvh-10rem)] lg:overflow-hidden">

            {/* Tabs */}
            <div className="flex shrink-0 overflow-x-auto border-b border-slate-200 dark:border-slate-700">
                <button
                    onClick={() => setActiveTab('header')}
                    className={`flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-4 py-4 text-sm font-medium transition-colors sm:px-6 ${activeTab === 'header' ? 'border-slate-800 dark:border-slate-200 text-slate-800 dark:text-white' : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
                >
                    <Layout className="w-4 h-4" /> Headers (Cabeçalhos)
                </button>
                <button
                    onClick={() => setActiveTab('footer')}
                    className={`flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-4 py-4 text-sm font-medium transition-colors sm:px-6 ${activeTab === 'footer' ? 'border-slate-800 dark:border-slate-200 text-slate-800 dark:text-white' : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
                >
                    <Layout className="w-4 h-4 rotate-180" /> Footers (Rodapés)
                </button>
                <button
                    onClick={() => setActiveTab('single_post')}
                    className={`flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-4 py-4 text-sm font-medium transition-colors sm:px-6 ${activeTab === 'single_post' ? 'border-slate-800 dark:border-slate-200 text-slate-800 dark:text-white' : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
                >
                    <FileText className="w-4 h-4" /> Single Post (Artigos)
                </button>
                <button
                    onClick={() => setActiveTab('popup')}
                    className={`flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-4 py-4 text-sm font-medium transition-colors sm:px-6 ${activeTab === 'popup' ? 'border-slate-800 dark:border-slate-200 text-slate-800 dark:text-white' : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
                >
                    <Layout className="w-4 h-4" /> Popups
                </button>
            </div>

            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900/50">
                <div className="text-sm text-slate-500 dark:text-slate-400">
                    Gerencie seus modelos de {activeTab === 'header' ? 'cabeçalho' : activeTab === 'footer' ? 'rodapé' : activeTab === 'popup' ? 'popup' : 'post'} e defina onde eles aparecem.
                </div>
                <button
                    onClick={() => setIsCreating(true)}
                    className="panel-button panel-button-primary"
                >
                    <Plus className="w-4 h-4" /> Novo {activeTab === 'header' ? 'Header' : activeTab === 'footer' ? 'Footer' : activeTab === 'popup' ? 'Popup' : 'Modelo de Post'}
                </button>
            </div>

            {/* Creation Bar */}
            {isCreating && (
                <div className="flex flex-col items-stretch gap-3 border-b border-blue-100 bg-blue-50 p-4 dark:border-blue-900/30 dark:bg-blue-900/20 sm:flex-row sm:items-center animate-in slide-in-from-top-2">
                    <input
                        autoFocus
                        type="text"
                        value={newTemplateName}
                        onChange={e => setNewTemplateName(e.target.value)}
                        placeholder={`Nome do ${activeTab}...`}
                        className="panel-input min-w-0 flex-1"
                        onKeyDown={e => e.key === 'Enter' && handleCreateTemplate()}
                    />
                    <div className="flex flex-wrap gap-2">
                        <button onClick={handleCreateTemplate} className="panel-button panel-button-primary">Criar</button>
                        <button onClick={() => setIsCreating(false)} className="panel-button panel-button-secondary">Cancelar</button>
                    </div>
                </div>
            )}

            {/* List */}
            <div className="flex-1 p-4 lg:overflow-y-auto sm:p-6">
                {loading ? (
                    <div className="text-center py-12 text-slate-400 dark:text-slate-500">Carregando modelos...</div>
                ) : templates.length === 0 ? (
                    <div className="text-center py-12 text-slate-400 dark:text-slate-500 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-[5px]">
                        Nenhum modelo de {activeTab} encontrado. Crie um para começar.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 sm:gap-6">
                        {templates.map(template => (
                            <div key={template.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-[5px] p-5 hover:shadow-md transition-shadow group relative">
                                <div className="flex justify-between items-start mb-4">
                                    <h3 className="font-semibold text-slate-800 dark:text-slate-200 truncate pr-8">{template.name || template.title}</h3>
                                    <div className="flex gap-2 absolute top-4 right-4 bg-white dark:bg-slate-800 pl-2">
                                        <button
                                            onClick={() => navigate(`/project/${projectId}/section-builder/${template.id}?type=template`)}
                                            className="p-1.5 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-[5px]"
                                            title="Editar no Construtor"
                                        >
                                            <Edit2 className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => handleDeleteTemplate(template.id)}
                                            className="p-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-[5px]"
                                            title="Excluir"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>

                                {SUPPORTS_DEFAULT.has(activeTab) && (
                                    template.is_default ? (
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[5px] bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 text-xs font-semibold">
                                            <Star className="w-3.5 h-3.5 fill-current" /> Padrão (usado ao publicar)
                                        </span>
                                    ) : (
                                        <button
                                            onClick={() => handleSetDefault(template.id)}
                                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[5px] bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                                        >
                                            <Star className="w-3.5 h-3.5" /> Marcar como padrão
                                        </button>
                                    )
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

        </div>
    );
};

export default TemplateManager;
