import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import LoadingSpinner from '../components/LoadingSpinner';
import PublishOverlay from '../components/PublishOverlay';
import {
    ArrowLeft,
    Settings,
    Layout,
    ExternalLink,
    Edit,
    Globe,
    FileText,
    Plus,
    Home,
    Trash2,
    Image as ImageIcon,
    List,
    Upload,
    Copy,
    BookOpen,
    Eye,
    X,
    ShieldCheck,
    Lock,
    ShoppingBag,
    Palette,
    Monitor,
    Calendar,
    Clock,
    Briefcase,
    Bell
} from 'lucide-react';
import ProjectSettings from './ProjectSettings';
import SystemSettings from '../components/SystemSettings';
import ProjectDefinitions from '../components/ProjectDefinitions';

import MediaGallery from '../components/MediaGallery';
import MenuManager from '../components/MenuManager';
import TemplateManager from '../components/TemplateManager';
import BlogManager from '../components/BlogManager';
import FormManager from '../components/FormManager';
import UserMenu from '../components/UserMenu';
import PlanActivationPopup from '../components/PlanActivationPopup';
import ConfirmationModal from '../components/ConfirmationModal';
import IntermediarioForm from '../components/IntermediarioForm';
import { publishSite } from '../utils/publishService';


const ConfigurationNotice = ({ onConfigure }) => (
    <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-[5px] p-6 mb-8 flex items-start gap-4 animate-in fade-in slide-in-from-top-4 duration-500">
        <div className="bg-amber-100 dark:bg-amber-900/30 p-2.5 rounded-[5px] text-amber-600 dark:text-amber-400">
            <ShieldCheck className="w-6 h-6" />
        </div>
        <div className="flex-1">
            <h3 className="font-bold text-amber-900 dark:text-amber-200 leading-tight">Configuração de Domínio Pendente</h3>
            <p className="text-amber-800 dark:text-amber-300 text-sm mt-1 leading-relaxed">
                O <strong>Domínio</strong> é necessário para publicar seu site na internet. Você pode criar e editar páginas livremente, mas elas não estarão online até que você configure o domínio.
            </p>
            <button
                onClick={onConfigure}
                className="mt-4 text-xs font-bold uppercase tracking-wider bg-amber-200 dark:bg-amber-800 hover:bg-amber-300 dark:hover:bg-amber-700 text-amber-900 dark:text-amber-100 px-4 py-2 rounded-[5px] transition-colors flex items-center gap-2"
            >
                <Settings className="w-3.5 h-3.5" /> Configurar Agora
            </button>
        </div>
    </div>
);


const ProjectDashboard = () => {
    // ...
    // ...



    const { projectId } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const { user, signOut } = useAuth();
    const [project, setProject] = useState(null);
    const [userProfile, setUserProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState(location.state?.activeTab || 'overview'); // 'overview' | 'settings' | 'analytics' | 'templates'
    const [mediaPicker, setMediaPicker] = useState({ isOpen: false, onSelect: null });

    const isConfigured = true; // Removido bloqueio das abas
    const canPublish = !!project?.domain;

    useEffect(() => {
        if (user && projectId) {
            fetchProject();
            fetchPages();
            fetchProfile();
        }
    }, [user, projectId]);

    const fetchProfile = async () => {
        const { data } = await api.from('profiles').select('*').eq('id', user.id).single();
        setUserProfile(data);
    };

    const handleLogout = async () => {
        await signOut();
        navigate('/login');
    };

    const [pages, setPages] = useState([]);
    const [creatingPage, setCreatingPage] = useState(false);
    const [isPublishing, setIsPublishing] = useState(false);
    const [publishProgress, setPublishProgress] = useState(0);
    const [publishLabel, setPublishLabel] = useState('Publicando...');
    const [isActionLoading, setIsActionLoading] = useState(false);
    const [confirmation, setConfirmation] = useState({ isOpen: false, type: null, data: null, message: null });


    const fetchPages = async () => {
        const { data, error } = await api
            .from('pages')
            .select('*')
            .eq('project_id', projectId)
            .order('slug', { ascending: true }); // index first usually

        if (error) console.error('Error fetching pages:', error);
        else setPages(data || []);
    };



    // --- Action Handlers ---

    const handleAction = (type, data = null) => {
        setConfirmation({ isOpen: true, type, data });
    };

    const executeAction = async (inputValue) => {
        const { type, data } = confirmation;

        if (type === 'SUCCESS_FEEDBACK') {
            setConfirmation({ isOpen: false, type: null, data: null });
            return;
        }

        setIsActionLoading(true);
        try {
            let successMessage = null;

            switch (type) {
                case 'PUBLISH_SITE':
                    await performPublish();
                    break;
                case 'SET_HOME':
                    await performSetHome(data.id);
                    successMessage = 'Home atualizada e site republicado com sucesso!';
                    break;
                case 'DELETE_PAGE':
                    await performDeletePage(data.id);
                    break;
                case 'DUPLICATE_PAGE':
                    await performDuplicatePage(data);
                    break;
                case 'RENAME_TITLE':
                    await performRenameTitle(data.id, inputValue);
                    break;
                case 'RENAME_SLUG':
                    await performRenameSlug(data.id, inputValue);
                    break;
                case 'CREATE_PAGE':
                    const newPage = await performCreatePage(inputValue);
                    if (newPage) {
                        navigate(`/project/${projectId}/section-builder/${newPage.id}`);
                    }
                    break;
            }

            if (successMessage) {
                setConfirmation({
                    isOpen: true,
                    type: 'SUCCESS_FEEDBACK',
                    data: null,
                    message: successMessage
                });
            } else {
                setConfirmation({ isOpen: false, type: null, data: null });
            }

        } catch (err) {
            console.error(err);
            // Optionally stay open or show error
            alert('Erro ao executar ação: ' + err.message); // Fallback for now
            setConfirmation({ isOpen: false, type: null, data: null });
        } finally {
            setIsActionLoading(false);
        }
    };

    const performCreatePage = async (title) => {
        if (!title) return;

        setCreatingPage(true);
        const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

        try {
            const { data, error } = await api.from('pages').insert({
                project_id: projectId,
                title,
                slug,
                content: { sections: [] }
            }).select().single();

            if (error) throw error;
            fetchPages();
            return data;
        } catch (error) {
            console.error('Create page error:', error);
            throw error;
        } finally {
            setCreatingPage(false);
        }
    };

    const handleCreatePage = () => {
        handleAction('CREATE_PAGE');
    };

    const performPublish = async () => {
        setIsPublishing(true);
        setIsActionLoading(true);
        setPublishProgress(0);
        setPublishLabel('Publicando...');

        try {
            const result = await publishSite(project, {
                onProgress: (pct, label) => {
                    setPublishProgress(pct);
                    if (label) setPublishLabel(label);
                }
            });
            if (result.success) {
                const now = new Date().toISOString();
                await api.from('projects').update({
                    is_published: true,
                    published_at: now
                }).eq('id', project.id);

                // A full-site publish writes every page's HTML to the server, so also
                // stamp each page's own seo_settings.last_published_at — otherwise the
                // page editor's own "Publicado" badge (tracked independently) keeps
                // showing "Não Publicado" even though the file is already live.
                await Promise.all(
                    pages.map((p) =>
                        api.from('pages').update({
                            seo_settings: { ...(p.seo_settings || {}), last_published_at: now }
                        }).eq('id', p.id)
                    )
                );
                setPages(prev => prev.map((p) => ({
                    ...p,
                    seo_settings: { ...(p.seo_settings || {}), last_published_at: now }
                })));

                setProject(prev => ({
                    ...prev,
                    is_published: true,
                    published_at: now,
                    updated_at: now // Reset dirty state on successful publish
                }));

                setConfirmation({
                    isOpen: true,
                    type: 'SUCCESS_FEEDBACK',
                    message: 'Site publicado com sucesso! Seus arquivos já estão no servidor local.'
                });
            } else {
                alert(`Erro na publicação: ${result.message}`);
                setConfirmation({ isOpen: false, type: null, data: null });
            }
        } catch (error) {
            console.error('Publish error:', error);
            alert('Erro ao publicar site.');
            setConfirmation({ isOpen: false, type: null, data: null });
        } finally {
            setIsPublishing(false);
            setIsActionLoading(false);
        }
    };

    const handlePublish = async () => {
        handleAction('PUBLISH_SITE');
    };

    const performSetHome = async (pageId) => {
        try {
            // 1. Find current index page
            const currentHome = pages.find(p => p.slug === 'index');
            const targetPage = pages.find(p => p.id === pageId);

            if (!targetPage) return;

            // 2. Rename current home if exists
            if (currentHome) {
                const newSlug = currentHome.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
                const { error: renameError } = await api
                    .from('pages')
                    .update({ slug: newSlug + '-old' })
                    .eq('id', currentHome.id);
                if (renameError) throw renameError;
            }

            // 3. Rename target to index
            const { error: updateError } = await api
                .from('pages')
                .update({ slug: 'index' })
                .eq('id', pageId);

            if (updateError) throw updateError;

            // 4. Fix potential conflict (if swapped)
            if (currentHome) {
                const newSlug = currentHome.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
                await api
                    .from('pages')
                    .update({ slug: newSlug })
                    .eq('id', currentHome.id);
            }

            fetchPages();

            // 5. Full Republish
            if (project.domain) {
                setIsPublishing(true);
                setPublishProgress(0);
                setPublishLabel('Republicando o site...');
                try {
                    const result = await publishSite(project, {
                        onProgress: (pct, label) => {
                            setPublishProgress(pct);
                            if (label) setPublishLabel(label);
                        }
                    });
                    if (!result.success) throw new Error(`Home atualizada, mas erro na publicação: ${result.message}`);
                } finally {
                    setIsPublishing(false);
                }
            }

        } catch (error) {
            console.error('Error setting home:', error);
            throw error;
        }
    };

    const handleSetHome = (pageId) => {
        handleAction('SET_HOME', { id: pageId });
    };

    const performDeletePage = async (pageId) => {
        try {
            const pageToDelete = pages.find(p => p.id === pageId);
            const slug = pageToDelete?.slug;

            const { error } = await api.from('pages').delete().eq('id', pageId);
            if (error) throw error;
            setPages(prev => prev.filter(p => p.id !== pageId));

            // Remove o arquivo físico correspondente se houver domínio configurado
            if (project?.domain && slug) {
                const token = localStorage.getItem('auth_token');
                try {
                    await fetch('/api/publish/delete-page', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            ...(token ? { 'Authorization': `Bearer ${token}` } : {})
                        },
                        body: JSON.stringify({
                            domain: project.domain,
                            slug: slug
                        })
                    });
                } catch (err) {
                    console.error('Error calling delete-page API:', err);
                }
            }
        } catch (error) {
            console.error('Error deleting page:', error);
            alert('Erro ao excluir página.');
        }
    };

    const handleDeletePage = (pageId, pageTitle) => {
        handleAction('DELETE_PAGE', { id: pageId, title: pageTitle });
    };

    const performDuplicatePage = async (page) => {
        const newTitle = `${page.title} (Cópia)`;
        const baseSlug = page.slug === 'index' ? 'home' : page.slug;
        const newSlug = `${baseSlug}-copy-${Date.now().toString().slice(-4)}`;

        try {
            const { data, error } = await api
                .from('pages')
                .insert([{
                    project_id: projectId,
                    title: newTitle,
                    slug: newSlug,
                    content: page.content
                }])
                .select()
                .single();

            if (error) throw error;
            setPages(prev => [...prev, data]);
        } catch (error) {
            console.error('Error duplicating page:', error);
            alert(`Erro ao duplicar página: ${error.message}`);
        }
    };

    const handleDuplicatePage = (page) => {
        handleAction('DUPLICATE_PAGE', page);
    };

    const performRenameTitle = async (pageId, newTitle) => {
        if (!newTitle) return;
        try {
            const { error } = await api
                .from('pages')
                .update({ title: newTitle })
                .eq('id', pageId);

            if (error) throw error;
            setPages(prev => prev.map(p => p.id === pageId ? { ...p, title: newTitle } : p));
        } catch (error) {
            console.error('Error renaming page:', error);
            alert('Erro ao renomear página.');
        }
    };

    const handleRenameTitle = (pageId, currentTitle) => {
        handleAction('RENAME_TITLE', { id: pageId, title: currentTitle });
    };

    const performRenameSlug = async (pageId, newSlug) => {
        if (!newSlug) return;
        if (!/^[a-z0-9-]+$/.test(newSlug)) {
            alert('Slug inválido. Use apenas letras minúsculas, números e hífens.');
            return;
        }

        try {
            const { error } = await api
                .from('pages')
                .update({ slug: newSlug })
                .eq('id', pageId);

            if (error) {
                if (error.code === '23505') {
                    alert('Este slug já está em uso neste projeto.');
                    return;
                }
                throw error;
            }
            setPages(prev => prev.map(p => p.id === pageId ? { ...p, slug: newSlug } : p));
        } catch (error) {
            console.error('Error renaming slug:', error);
            alert('Erro ao renomear slug.');
        }
    };

    const handleRenameSlug = (pageId, currentSlug) => {
        handleAction('RENAME_SLUG', { id: pageId, slug: currentSlug });
    };


    const openMediaPicker = (onSelectCallback) => {
        setMediaPicker({ isOpen: true, onSelect: onSelectCallback });
    };

    const handleMediaSelect = (url) => {
        if (mediaPicker.onSelect) {
            mediaPicker.onSelect(url);
        }
        setMediaPicker({ isOpen: false, onSelect: null });
    };

    const fetchProject = async () => {
        const loadTimeout = setTimeout(() => {
            console.error('fetchProject timeout');
            setLoading(false);
        }, 12000);
        try {
            const { data, error } = await api
                .from('projects')
                .select('*')
                .eq('id', projectId)
                .eq('user_id', user.id) // Security check
                .single();

            if (error) throw error;
            setProject(data);
        } catch (err) {
            console.error('Error fetching project:', err);
            navigate('/dashboard'); // Fallback if not found or unauthorized
        } finally {
            clearTimeout(loadTimeout);
            setLoading(false);
        }
    };

    const getProjectStatus = (proj) => {
        if (!proj.is_published) return { label: 'Rascunho', color: 'bg-slate-100 text-slate-600' };
        
        // Use updated_at vs published_at to determine if there are unpublished changes
        const updatedAt = new Date(proj.updated_at);
        const publishedAt = proj.published_at ? new Date(proj.published_at) : null;
        
        // If publishedAt is missing but is_published is true, treat as "published" but potentially dirty
        // We add a 2-second buffer to avoid false positives due to network latency/triggers
        const isDirty = publishedAt && (updatedAt.getTime() > publishedAt.getTime() + 2000);
        
        if (isDirty) {
            return { label: 'Não Publicado', color: 'bg-amber-100 text-amber-700' };
        }
        return { label: 'Publicado', color: 'bg-green-100 text-green-700' };
    };

    if (loading || !userProfile) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <LoadingSpinner />
            </div>
        );
    }

    if (!project) return null;

    return (
        <div className="min-h-screen bg-[#F4F7FB] dark:bg-slate-900 transition-colors duration-200 flex animate-in fade-in duration-300">
            <PublishOverlay visible={isPublishing} progress={publishProgress} label={publishLabel} />
            {userProfile.plan_status !== 'active' && <PlanActivationPopup />}
            {/* Sidebar */}
            <aside className="w-64 bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 h-screen fixed left-0 top-0 flex flex-col">
                {/* Logo */}
                <div className="p-5 border-b border-slate-100 dark:border-slate-700 flex-shrink-0">
                    <img src="/blokix_logo_transparente_preto.png" alt="Blokix" className="h-8 w-auto object-contain dark:hidden" />
                    <img src="/blokix_logo_transparente_branco.png" alt="Blokix" className="h-8 w-auto object-contain hidden dark:block" />
                </div>

                {/* Navegação — rolável */}
                <nav className="flex-1 overflow-y-auto p-3 space-y-1">
                    <button
                        onClick={() => setActiveTab('overview')}
                        className={`w-full text-left px-3 py-2.5 rounded-[5px] font-medium flex items-center gap-3 transition-colors text-sm ${activeTab === 'overview' ? 'bg-[#1b98e0]/10 text-[#1b98e0]' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                    >
                        <Layout className="w-4 h-4 flex-shrink-0" /> Visão Geral
                    </button>

                    {/* CONTEÚDO */}
                    <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider px-3 pt-4 pb-1.5">Conteúdo</p>
                    <button
                        onClick={() => setActiveTab('pages')}
                        className={`w-full text-left px-3 py-2.5 rounded-[5px] font-medium flex items-center justify-between transition-colors text-sm ${activeTab === 'pages' ? 'bg-[#1b98e0]/10 text-[#1b98e0]' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                    >
                        <div className="flex items-center gap-3">
                            <FileText className="w-4 h-4 flex-shrink-0" /> Páginas
                        </div>
                        {pages.length > 0 && (
                            <span className="text-xs bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 min-w-[20px] h-5 px-1 flex items-center justify-center rounded-full">{pages.length}</span>
                        )}
                    </button>

                    <button
                        onClick={() => setActiveTab('menus')}
                        className={`w-full text-left px-3 py-2.5 rounded-[5px] font-medium flex items-center gap-3 transition-colors text-sm ${activeTab === 'menus' ? 'bg-[#1b98e0]/10 text-[#1b98e0]' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                    >
                        <List className="w-4 h-4 flex-shrink-0" /> Menus
                    </button>

                    <button
                        onClick={() => setActiveTab('templates')}
                        className={`w-full text-left px-3 py-2.5 rounded-[5px] font-medium flex items-center gap-3 transition-colors text-sm ${activeTab === 'templates' ? 'bg-[#1b98e0]/10 text-[#1b98e0]' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                    >
                        <Layout className="w-4 h-4 flex-shrink-0" /> Modelos Padrão
                    </button>

                    <button
                        onClick={() => setActiveTab('forms')}
                        className={`w-full text-left px-3 py-2.5 rounded-[5px] font-medium flex items-center gap-3 transition-colors text-sm ${activeTab === 'forms' ? 'bg-[#1b98e0]/10 text-[#1b98e0]' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                    >
                        <FileText className="w-4 h-4 flex-shrink-0" /> Formulários
                    </button>

                    <button
                        onClick={() => setActiveTab('blog')}
                        className={`w-full text-left px-3 py-2.5 rounded-[5px] font-medium flex items-center gap-3 transition-colors text-sm ${activeTab === 'blog' ? 'bg-[#1b98e0]/10 text-[#1b98e0]' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                    >
                        <BookOpen className="w-4 h-4 flex-shrink-0" /> Blog
                    </button>

                    <button
                        onClick={() => setActiveTab('media')}
                        className={`w-full text-left px-3 py-2.5 rounded-[5px] font-medium flex items-center gap-3 transition-colors text-sm ${activeTab === 'media' ? 'bg-[#1b98e0]/10 text-[#1b98e0]' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                    >
                        <ImageIcon className="w-4 h-4 flex-shrink-0" /> Mídias
                    </button>

                    {/* MÓDULOS ATIVOS */}
                    {(() => {
                        const mods = userProfile?.active_modules?.split(',').map(m => m.trim()) || [];
                        const hasIntermediario = mods.includes('intermediario_creditos');
                        const hasLojaVirtual = mods.includes('loja_virtual');
                        if (!hasIntermediario && !hasLojaVirtual) return null;
                        return (
                            <>
                                <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider px-3 pt-4 pb-1.5">Módulos</p>
                                {hasIntermediario && (
                                    <button
                                        onClick={() => setActiveTab('intermediario_creditos')}
                                        className={`w-full text-left px-3 py-2.5 rounded-[5px] font-medium flex items-center gap-3 transition-colors text-sm ${activeTab === 'intermediario_creditos' ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                                    >
                                        <Briefcase className="w-4 h-4 flex-shrink-0" /> Intermediário de Créditos
                                    </button>
                                )}
                                {hasLojaVirtual && (
                                    <button
                                        onClick={() => navigate(`/project/${projectId}/store`)}
                                        className={`w-full text-left px-3 py-2.5 rounded-[5px] font-medium flex items-center gap-3 transition-colors text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700`}
                                    >
                                        <ShoppingBag className="w-4 h-4 flex-shrink-0" /> Loja Virtual
                                    </button>
                                )}
                            </>
                        );
                    })()}
                </nav>

                {/* Rodapé fixo da sidebar */}
                <div className="flex-shrink-0 p-3 border-t border-slate-100 dark:border-slate-700 space-y-0.5">
                    <button
                        onClick={() => setActiveTab('settings')}
                        className={`w-full text-left px-3 py-2.5 rounded-[5px] font-medium flex items-center gap-3 transition-colors text-sm ${activeTab === 'settings' ? 'bg-[#1b98e0]/10 text-[#1b98e0]' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                    >
                        <Settings className="w-4 h-4 flex-shrink-0" /> Configurações
                    </button>
                    <button
                        onClick={() => setActiveTab('project_defs')}
                        className={`w-full text-left px-3 py-2.5 rounded-[5px] font-medium flex items-center gap-3 transition-colors text-sm ${activeTab === 'project_defs' ? 'bg-[#1b98e0]/10 text-[#1b98e0]' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                    >
                        <Palette className="w-4 h-4 flex-shrink-0" /> Definições Globais
                    </button>
                    <button
                        onClick={() => setActiveTab('system')}
                        className={`w-full text-left px-3 py-2.5 rounded-[5px] font-medium flex items-center gap-3 transition-colors text-sm ${activeTab === 'system' ? 'bg-[#1b98e0]/10 text-[#1b98e0]' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                    >
                        <Monitor className="w-4 h-4 flex-shrink-0" /> Sistema
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="ml-64 flex-1 flex flex-col h-screen bg-[#F4F7FB] dark:bg-slate-900 transition-colors duration-200">

                {/* Top Bar */}
                <div className="sticky top-0 z-40 flex items-center justify-end gap-2 px-10 h-14 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex-shrink-0">
                    <button
                        type="button"
                        className="p-2 rounded-[5px] text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                        title="Notificações"
                    >
                        <Bell className="w-5 h-5" />
                    </button>
                    <UserMenu user={userProfile || user} onLogout={handleLogout} />
                </div>

                <div className="flex-1 overflow-y-auto p-10">

                {activeTab === 'overview' ? (
                    <>
                        {!canPublish && (
                            <ConfigurationNotice onConfigure={() => setActiveTab('settings')} />
                        )}

                        <header className="flex justify-between items-center mb-8">
                            <div>
                                <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Visão Geral</h2>
                                <p className="text-slate-500 dark:text-slate-400">Gerencie seu website</p>
                            </div>
                            {/* Actions */}
                            <div className="flex gap-3">
                                {project.slug && (
                                    <a
                                        href={`/preview/${project.id}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="flex items-center gap-2 px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-[5px] text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-200 dark:hover:border-blue-800 transition-all bg-white dark:bg-slate-800"
                                        title="Visualizar como o site está ficando"
                                    >
                                        <Eye className="w-4 h-4" /> Visualizar Rascunho
                                    </a>
                                )}
                                {project.is_published && project.slug && (
                                    <a
                                        href={`/${project.slug}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="flex items-center gap-2 px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-[5px] text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-200 dark:hover:border-blue-800 transition-all bg-white dark:bg-slate-800"
                                    >
                                        <ExternalLink className="w-4 h-4" /> Ver Online
                                    </a>
                                )}
                            </div>
                        </header>

                        {/* Stats Cards */}
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                            {/* Status */}
                            <div className="bg-white dark:bg-slate-800 p-5 rounded-[5px] border border-slate-200 dark:border-slate-700 flex items-center gap-4">
                                <div className={`p-3 rounded-[5px] flex-shrink-0 ${getProjectStatus(project).label === 'Publicado' ? 'bg-green-100 dark:bg-green-900/30' : getProjectStatus(project).label === 'Não Publicado' ? 'bg-amber-100 dark:bg-amber-900/30' : 'bg-slate-100 dark:bg-slate-700'}`}>
                                    <Globe className={`w-5 h-5 ${getProjectStatus(project).label === 'Publicado' ? 'text-green-600 dark:text-green-400' : getProjectStatus(project).label === 'Não Publicado' ? 'text-amber-600 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'}`} />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mb-0.5">Status</p>
                                    <p className={`text-base font-bold truncate ${getProjectStatus(project).label === 'Publicado' ? 'text-green-600 dark:text-green-400' : getProjectStatus(project).label === 'Não Publicado' ? 'text-amber-600 dark:text-amber-400' : 'text-slate-800 dark:text-white'}`}>
                                        {getProjectStatus(project).label === 'Publicado' ? 'Online' : getProjectStatus(project).label}
                                    </p>
                                </div>
                            </div>

                            {/* Páginas */}
                            <div className="bg-white dark:bg-slate-800 p-5 rounded-[5px] border border-slate-200 dark:border-slate-700 flex items-center gap-4">
                                <div className="p-3 rounded-[5px] bg-blue-100 dark:bg-blue-900/30 flex-shrink-0">
                                    <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                                </div>
                                <div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mb-0.5">Páginas</p>
                                    <p className="text-2xl font-bold text-slate-800 dark:text-white">{pages.length}</p>
                                </div>
                            </div>

                            {/* Criado em */}
                            <div className="bg-white dark:bg-slate-800 p-5 rounded-[5px] border border-slate-200 dark:border-slate-700 flex items-center gap-4">
                                <div className="p-3 rounded-[5px] bg-purple-100 dark:bg-purple-900/30 flex-shrink-0">
                                    <Calendar className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mb-0.5">Criado em</p>
                                    <p className="text-sm font-bold text-slate-800 dark:text-white">{new Date(project.created_at).toLocaleDateString()}</p>
                                </div>
                            </div>

                            {/* Última edição */}
                            <div className="bg-white dark:bg-slate-800 p-5 rounded-[5px] border border-slate-200 dark:border-slate-700 flex items-center gap-4">
                                <div className="p-3 rounded-[5px] bg-orange-100 dark:bg-orange-900/30 flex-shrink-0">
                                    <Clock className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mb-0.5">Última edição</p>
                                    <p className="text-sm font-bold text-slate-800 dark:text-white">{new Date(project.updated_at).toLocaleDateString()}</p>
                                </div>
                            </div>
                        </div>

                        {/* Ações Rápidas */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            {/* Páginas Recentes */}
                            <div className="bg-white dark:bg-slate-800 rounded-[5px] border border-slate-200 dark:border-slate-700 p-5">
                                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-2">
                                    <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" /> Páginas do Site
                                </h3>
                                {pages.length > 0 ? (
                                    <div className="space-y-1">
                                        {pages.slice(0, 4).map(page => (
                                            <a
                                                key={page.id}
                                                href={`/project/${project.id}/${page.content?.sections ? 'section-builder' : page.content?.html ? 'page-editor' : 'editor'}/${page.id}`}
                                                className="flex items-center justify-between py-2.5 px-3 rounded-[5px] hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors group"
                                            >
                                                <div className="flex items-center gap-2.5 text-sm text-slate-600 dark:text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 min-w-0">
                                                    <div className={`w-7 h-7 rounded-[5px] flex items-center justify-center flex-shrink-0 ${page.slug === 'index' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'}`}>
                                                        {page.slug === 'index' ? <Home className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
                                                    </div>
                                                    <span className="truncate font-medium">{page.title}</span>
                                                </div>
                                                <Edit className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 group-hover:text-blue-500 flex-shrink-0 ml-2" />
                                            </a>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-sm text-slate-400 dark:text-slate-500 italic py-4 text-center">Nenhuma página criada ainda.</p>
                                )}
                                <button
                                    onClick={() => setActiveTab('pages')}
                                    className="mt-3 w-full text-center text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline py-1"
                                >
                                    {pages.length > 4 ? `Ver todas (${pages.length}) →` : 'Gerenciar páginas →'}
                                </button>
                            </div>

                            {/* Publicação */}
                            <div className="bg-white dark:bg-slate-800 rounded-[5px] border border-slate-200 dark:border-slate-700 p-5">
                                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-2">
                                    <Globe className="w-4 h-4 text-green-600 dark:text-green-400" /> Publicação do Site
                                </h3>
                                <div className={`flex items-start gap-3 p-3 rounded-[5px] mb-4 ${getProjectStatus(project).label === 'Publicado' ? 'bg-green-50 dark:bg-green-900/20' : getProjectStatus(project).label === 'Não Publicado' ? 'bg-amber-50 dark:bg-amber-900/20' : 'bg-slate-50 dark:bg-slate-700/50'}`}>
                                    <Globe className={`w-4 h-4 mt-0.5 flex-shrink-0 ${getProjectStatus(project).label === 'Publicado' ? 'text-green-600 dark:text-green-400' : getProjectStatus(project).label === 'Não Publicado' ? 'text-amber-600 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'}`} />
                                    <p className={`text-xs leading-relaxed ${getProjectStatus(project).label === 'Publicado' ? 'text-green-700 dark:text-green-300' : getProjectStatus(project).label === 'Não Publicado' ? 'text-amber-700 dark:text-amber-300' : 'text-slate-600 dark:text-slate-400'}`}>
                                        {!canPublish
                                            ? 'Configure o domínio nas Configurações para poder publicar.'
                                            : getProjectStatus(project).label === 'Publicado'
                                            ? 'Seu site está publicado e acessível ao público.'
                                            : 'Há alterações que ainda não foram publicadas.'}
                                    </p>
                                </div>
                                {canPublish ? (
                                    <button
                                        onClick={handlePublish}
                                        disabled={isPublishing}
                                        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-green-600 text-white rounded-[5px] hover:bg-green-700 font-medium transition-all disabled:opacity-75 text-sm"
                                    >
                                        {isPublishing ? <LoadingSpinner size="sm" /> : <Upload className="w-4 h-4" />}
                                        {isPublishing ? 'Publicando...' : 'Publicar Site'}
                                    </button>
                                ) : (
                                    <button
                                        onClick={() => setActiveTab('settings')}
                                        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-amber-500 text-white rounded-[5px] hover:bg-amber-600 font-medium transition-all text-sm"
                                    >
                                        <Settings className="w-4 h-4" /> Configurar Domínio
                                    </button>
                                )}
                                {project.is_published && project.domain && (
                                    <a
                                        href={`http://${project.domain}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="mt-2 w-full flex items-center justify-center gap-2 px-4 py-2 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 rounded-[5px] hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors text-sm"
                                    >
                                        <ExternalLink className="w-4 h-4" /> Ver Site Online
                                    </a>
                                )}
                            </div>
                        </div>
                    </>
                ) : activeTab === 'pages' ? (
                    <div className="max-w-5xl">
                        <header className="flex justify-between items-center mb-8">
                            <div>
                                <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Páginas do Site</h2>
                                <p className="text-slate-500 dark:text-slate-400">Gerencie a estrutura do seu site</p>
                            </div>
                            <div className="flex gap-3">
                                <button
                                    onClick={handlePublish}
                                    disabled={isPublishing || !canPublish}
                                    className={`flex items-center gap-2 px-6 py-2 rounded-[5px] transition-all font-medium disabled:opacity-75 ${!canPublish ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed' : 'bg-green-600 text-white hover:bg-green-700'}`}
                                    title={!canPublish ? 'Configuração de domínio necessária para publicar' : ''}
                                >
                                    {isPublishing ? <LoadingSpinner size="sm" /> : <Upload className="w-4 h-4" />}
                                    {isPublishing ? 'Publicando...' : 'Publicar Site'}
                                </button>
                                <button
                                    onClick={handleCreatePage}
                                    disabled={creatingPage}
                                    className="flex items-center gap-2 px-4 py-2 bg-[#1b98e0] text-white rounded-[5px] hover:bg-[#1683c2] transition-all font-medium disabled:opacity-50"
                                >
                                    {creatingPage ? <LoadingSpinner size="sm" /> : <Plus className="w-4 h-4" />}
                                    Nova Página
                                </button>
                            </div>
                        </header>

                        <div className="bg-white dark:bg-slate-800 rounded-[5px] border border-slate-200 dark:border-slate-700 overflow-hidden">
                            <div className="grid grid-cols-12 gap-4 p-4 bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase">
                                <div className="col-span-5">Página</div>
                                <div className="col-span-3">Slug (URL)</div>
                                <div className="col-span-2">Última Edição</div>
                                <div className="col-span-2 text-right">Ações</div>
                            </div>

                            <div className="divide-y divide-slate-100 dark:divide-slate-700">
                                {pages.map(page => (
                                    <div key={page.id} className="grid grid-cols-12 gap-4 p-4 items-center hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors">
                                        <div className="col-span-5 flex items-center gap-3">
                                            <div className={`p-2 rounded-[5px] ${page.slug === 'index' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'}`}>
                                                {page.slug === 'index' ? <Home className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
                                            </div>
                                            <div>
                                                <h4
                                                    className="font-medium text-slate-800 dark:text-white cursor-pointer hover:text-blue-600 dark:hover:text-blue-400 hover:underline flex items-center gap-2"
                                                    onClick={() => handleRenameTitle(page.id, page.title)}
                                                    title="Clique para renomear"
                                                >
                                                    {page.title}
                                                    <Edit className="w-3 h-3 text-slate-400 dark:text-slate-500 opacity-50" />
                                                </h4>
                                                {page.slug === 'index' && <span className="text-xs text-blue-600 dark:text-blue-400 font-medium bg-blue-50 dark:bg-blue-900/20 px-2 py-0.5 rounded-full">Página Inicial</span>}
                                            </div>
                                        </div>
                                        <div className="col-span-3">
                                            <code className="text-xs bg-slate-100 dark:bg-slate-900 px-2 py-1 rounded-[5px] text-slate-600 dark:text-slate-400">/{page.slug}.html</code>
                                        </div>
                                        <div className="col-span-2 text-sm text-slate-500 dark:text-slate-400">
                                            {new Date(page.updated_at).toLocaleDateString()}
                                        </div>
                                        <div className="col-span-2 flex justify-end gap-2">
                                            {page.slug !== 'index' && (
                                                <button
                                                    onClick={() => handleSetHome(page.id)}
                                                    className="p-2 text-slate-400 dark:text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-[5px] transition-colors"
                                                    title="Definir como Home"
                                                >
                                                    <Home className="w-4 h-4" />
                                                </button>
                                            )}
                                            {page.slug !== 'index' && (
                                                <button
                                                    onClick={() => handleRenameSlug(page.id, page.slug)}
                                                    className="p-2 text-slate-400 dark:text-slate-500 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/30 rounded-[5px] transition-colors"
                                                    title="Alterar Slug"
                                                >
                                                    <Edit className="w-4 h-4" />
                                                </button>
                                            )}
                                            <button
                                                onClick={() => handleDuplicatePage(page)}
                                                className="p-2 text-slate-400 dark:text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-[5px] transition-colors"
                                                title="Duplicar"
                                            >
                                                <Copy className="w-4 h-4" />
                                            </button>
                                            {page.slug !== 'index' && (
                                                <button
                                                    onClick={() => handleDeletePage(page.id, page.title)}
                                                    className="p-2 text-slate-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-[5px] transition-colors"
                                                    title="Excluir"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            )}
                                            <Link
                                                to={`/project/${project.id}/${page.content?.sections ? 'section-builder' : page.content?.html ? 'page-editor' : 'editor'}/${page.id}`}
                                                className="p-2 text-slate-400 dark:text-slate-500 hover:text-green-600 dark:hover:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/30 rounded-[5px] transition-colors"
                                                title="Editar Conteúdo"
                                            >
                                                <FileText className="w-4 h-4" />
                                            </Link>
                                        </div>
                                    </div>
                                ))}
                                {pages.length === 0 && (
                                    <div className="p-8 text-center text-slate-500 dark:text-slate-400 italic">
                                        Nenhuma página encontrada. Clique em "Nova Página" para começar.
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                ) : activeTab === 'media' ? (
                    <div className="max-w-6xl">
                        <header className="mb-8">
                            <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Mídias do Projeto</h2>
                            <p className="text-slate-500 dark:text-slate-400">Gerencie imagens e arquivos</p>
                        </header>
                        <MediaGallery projectId={projectId} />
                    </div>
                ) : activeTab === 'templates' ? (
                    <div className="max-w-6xl">
                        <header className="mb-8">
                            <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Modelos Padrão</h2>
                            <p className="text-slate-500 dark:text-slate-400">Crie modelos de cabeçalho e rodapé para usar em todo o site.</p>
                        </header>
                        <TemplateManager projectId={projectId} pages={pages} />
                    </div>
                ) : activeTab === 'blog' ? (
                    <div className="max-w-6xl">
                        <header className="mb-8">
                            <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Blog / Notícias</h2>
                            <p className="text-slate-500 dark:text-slate-400">Gerencie os posts e artigos do seu site.</p>
                        </header>
                        <BlogManager projectId={projectId} openMediaPicker={openMediaPicker} />
                    </div>
                ) : activeTab === 'menus' ? (
                    <div className="max-w-6xl">
                        <header className="mb-8">
                            <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Menus</h2>
                            <p className="text-slate-500 dark:text-slate-400">Gerencie a estrutura de links para usar nos seus Widgets de Menu.</p>
                        </header>
                        <MenuManager projectId={projectId} pages={pages} />
                    </div>
                ) : activeTab === 'forms' ? (
                    <div className="max-w-6xl">
                        <FormManager projectId={projectId} />
                    </div>
                ) : activeTab === 'settings' ? (
                    <div className="max-w-4xl">
                        <header className="mb-8">
                            <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Configurações do Projeto</h2>
                            <p className="text-slate-500 dark:text-slate-400">Gerencie conexões e preferências</p>
                        </header>

                        <ProjectSettings 
                            project={project} 
                            onUpdate={fetchProject} 
                            openMediaPicker={openMediaPicker}
                        />
                    </div>
                ) : activeTab === 'project_defs' ? (
                    <div className="max-w-4xl">
                        <header className="mb-8">
                            <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Definições Globais</h2>
                            <p className="text-slate-500 dark:text-slate-400">Configure padrões visuais e comportamentais globais</p>
                        </header>

                        <ProjectDefinitions 
                            project={project} 
                            onUpdate={fetchProject} 
                        />
                    </div>
                ) : activeTab === 'system' ? (
                    <div className="max-w-4xl">
                        <header className="mb-8">
                            <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Sistema</h2>
                            <p className="text-slate-500 dark:text-slate-400">Preferências da interface do painel</p>
                        </header>

                        <SystemSettings
                            onUpdate={fetchProject}
                        />
                    </div>
                ) : activeTab === 'intermediario_creditos' ? (
                    <div className="max-w-2xl">
                        <header className="mb-8">
                            <div className="flex items-center gap-3 mb-1">
                                <Briefcase className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                                <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Intermediário de Créditos</h2>
                            </div>
                            <p className="text-slate-500 dark:text-slate-400">Informações regulatórias do intermediário de crédito.</p>
                        </header>
                        <IntermediarioForm />
                    </div>
                ) : !isConfigured ? (
                    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center max-w-lg mx-auto animate-in fade-in zoom-in-95 duration-500">
                        <div className="w-24 h-24 bg-amber-100 rounded-[5px] flex items-center justify-center mb-8">
                            <Lock className="w-10 h-10 text-amber-600" />
                        </div>
                        <h2 className="text-3xl font-black text-slate-800 mb-4 tracking-tight">Acesso Bloqueado</h2>
                        <p className="text-slate-600 mb-10 leading-relaxed text-lg">
                            Para garantir que o conteúdo do seu site fique seguro no seu próprio servidor,
                            é necessário configurar a conexão de <strong>FTP</strong> primeiro.
                        </p>
                        <div className="flex flex-col sm:flex-row gap-4 w-full">
                            <button
                                onClick={() => setActiveTab('settings')}
                                className="flex-1 bg-[#1b98e0] text-white px-8 py-4 rounded-[5px] font-bold hover:bg-[#1683c2] hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3"
                            >
                                <Settings className="w-5 h-5" />
                                Configurar Infraestrutura
                            </button>
                            <button
                                onClick={() => setActiveTab('overview')}
                                className="flex-1 bg-white text-slate-600 border border-slate-200 px-8 py-4 rounded-[5px] font-bold hover:bg-slate-50 transition-all flex items-center justify-center gap-3"
                            >
                                <Layout className="w-5 h-5" />
                                Voltar ao Início
                            </button>
                        </div>
                    </div>
                ) : null}
                </div>
            </main>

            {confirmation.isOpen && (
                <ConfirmationModal
                    isOpen={confirmation.isOpen}
                    isLoading={isActionLoading}
                    onClose={() => !isActionLoading && setConfirmation({ ...confirmation, isOpen: false })}
                    onConfirm={executeAction}
                    title={
                        confirmation.type === 'DELETE_PAGE' ? 'Excluir Página' :
                            confirmation.type === 'DUPLICATE_PAGE' ? 'Duplicar Página' :
                                confirmation.type === 'RENAME_TITLE' ? 'Renomear Página' :
                                    confirmation.type === 'RENAME_SLUG' ? 'Alterar Slug' :
                                        confirmation.type === 'PUBLISH_SITE' ? 'Confirmar Publicação' :
                                            confirmation.type === 'SET_HOME' ? 'Definir como Home' :
                                                confirmation.type === 'SUCCESS_FEEDBACK' ? 'Sucesso' : ''
                    }
                    message={
                        confirmation.type === 'SUCCESS_FEEDBACK' ? (confirmation.message || 'Operação realizada com sucesso.') :
                            confirmation.type === 'DELETE_PAGE' ? `Tem certeza que deseja excluir a página "${confirmation.data?.title}"? Esta ação não pode ser desfeita.` :
                                confirmation.type === 'DUPLICATE_PAGE' ? `Deseja criar uma cópia da página "${confirmation.data?.title}"?` :
                                    confirmation.type === 'PUBLISH_SITE' ? 'Você está prestes a publicar este site. Isso irá sobrescrever todos os arquivos HTML no servidor.' :
                                        confirmation.type === 'SET_HOME' ? 'Atenção: Alterar a página inicial requer a republicação COMPLETA do site. Deseja continuar?' :
                                            ''
                    }
                    type={
                        confirmation.type === 'DELETE_PAGE' ? 'danger' :
                            confirmation.type === 'PUBLISH_SITE' || confirmation.type === 'SUCCESS_FEEDBACK' ? 'success' :
                                confirmation.type === 'SET_HOME' ? 'warning' :
                                    'info'
                    }
                    confirmText={
                        confirmation.type === 'DELETE_PAGE' ? 'Sim, Excluir' :
                            confirmation.type === 'DUPLICATE_PAGE' ? 'Sim, Duplicar' :
                                confirmation.type === 'PUBLISH_SITE' ? 'Sim, Publicar' :
                                    confirmation.type === 'SUCCESS_FEEDBACK' ? 'OK' :
                                        'Confirmar'
                    }
                    cancelText={confirmation.type === 'SUCCESS_FEEDBACK' ? null : 'Cancelar'}
                    showInput={confirmation.type === 'RENAME_TITLE' || confirmation.type === 'RENAME_SLUG' || confirmation.type === 'CREATE_PAGE'}
                    initialInputValue={
                        confirmation.type === 'RENAME_TITLE' ? confirmation.data?.title :
                            confirmation.type === 'RENAME_SLUG' ? confirmation.data?.slug : ''
                    }
                    inputLabel={
                        confirmation.type === 'RENAME_TITLE' || confirmation.type === 'CREATE_PAGE' ? 'Nome da Página' :
                            confirmation.type === 'RENAME_SLUG' ? 'Slug (URL)' : ''
                    }
                    inputPlaceholder={
                        confirmation.type === 'RENAME_TITLE' || confirmation.type === 'CREATE_PAGE' ? 'Ex: Fale Conosco' :
                            confirmation.type === 'RENAME_SLUG' ? 'Ex: fale-conosco' : ''
                    }
                />
            )}

            {/* Page Type Choice Modal */}
            {/* Global Media Picker Modal */}
            {mediaPicker.isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-[5px] w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                            <h3 className="font-bold text-lg text-slate-800">Selecionar Imagem</h3>
                            <button
                                onClick={() => setMediaPicker({ isOpen: false, onSelect: null })}
                                className="p-2 hover:bg-slate-200 rounded-full text-slate-500 transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="flex-1 overflow-y-auto p-6">
                            <MediaGallery
                                projectId={projectId}
                                selectMode={true}
                                onSelect={handleMediaSelect}
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProjectDashboard;
