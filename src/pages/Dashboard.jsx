import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { Plus, LogOut, FileCode, CheckCircle, AlertCircle, X, Shield, Edit, Check, Camera, Image as ImageIcon } from 'lucide-react';
import UserMenu from '../components/UserMenu';
import LoadingSpinner from '../components/LoadingSpinner';
import MediaGallery from '../components/MediaGallery';
import { normalizeImageUrl } from '../utils/urlUtils';

const Dashboard = () => {
    const { user, signOut } = useAuth();
    const navigate = useNavigate();
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);

    // New States
    const [userProfile, setUserProfile] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [projectName, setProjectName] = useState('');
    const [creating, setCreating] = useState(false);
    const [editingProjectId, setEditingProjectId] = useState(null);
    const [editTitle, setEditTitle] = useState('');
    const [savingEdit, setSavingEdit] = useState(false);
    const [mediaPicker, setMediaPicker] = useState({ isOpen: false, projectId: null });

    useEffect(() => {
        if (!user) return; // PrivateRoute already handles unauthenticated users

        // Redirect admin to admin panel
        if (user.role === 'admin' || user.access_level === 'admin') {
            navigate('/admin', { replace: true });
            return;
        }

        fetchData();
    }, [user]);

    const fetchData = async () => {
        const loadTimeout = setTimeout(() => {
            console.error('fetchData timeout');
            setLoading(false);
        }, 12000);
        try {
            setLoading(true);
            // Fetch Profile for Plan info
            const { data: profile } = await api
                .from('profiles')
                .select('*')
                .eq('id', user.id)
                .single();

            if (profile?.role === 'admin' || profile?.access_level === 'admin') {
                navigate('/admin', { replace: true });
                return;
            }

            setUserProfile(profile);

            // Fetch Projects
            const { data: projectsData, error } = await api
                .from('projects')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            if (projectsData && projectsData.length > 0) {
                navigate(`/project/${projectsData[0].id}`, { replace: true });
                return;
            } else {
                const newProject = {
                    title: 'Novo Projeto',
                    user_id: user.id,
                    content: [],
                    is_published: false
                };
                const { data: newProjData, error: createError } = await api
                    .from('projects')
                    .insert([newProject])
                    .select()
                    .single();

                if (createError) throw createError;
                navigate(`/project/${newProjData.id}`, { replace: true });
                return;
            }
        } catch (error) {
            console.error('Error fetching data:', error.message);
        } finally {
            clearTimeout(loadTimeout);
            setLoading(false);
        }
    };

    const canCreateProject = () => {
        if (!userProfile) return false;
        return projects.length === 0; // Plano Inicial limit: 1
    };

    const handleCreateProject = async (e, type = 'landing_page') => {
        if (e) e.preventDefault();

        if (!projectName.trim()) {
            return;
        }

        setCreating(true);
        try {
            const newProject = {
                title: projectName,
                user_id: user.id,
                content: [],
                is_published: false
            };

            const { data, error } = await api
                .from('projects')
                .insert([newProject])
                .select()
                .single();

            if (error) throw error;

            // Redirect to new Project Dashboard instead of Editor
            navigate(`/project/${data.id}`);
        } catch (error) {
            console.error('Error creating project:', error.message);
        } finally {
            setCreating(false);
            setShowModal(false);
        }
    };

    const handleLogout = async () => {
        await signOut();
        navigate('/login');
    };

    const handleStartEdit = (e, project) => {
        e.stopPropagation();
        setEditingProjectId(project.id);
        setEditTitle(project.title);
    };

    const handleCancelEdit = (e) => {
        if (e) e.stopPropagation();
        setEditingProjectId(null);
        setEditTitle('');
    };

    const handleSaveEdit = async (e, id) => {
        if (e) e.stopPropagation();
        if (!editTitle.trim()) return;

        setSavingEdit(true);
        try {
            const { error } = await api
                .from('projects')
                .update({ title: editTitle.trim() })
                .eq('id', id);

            if (error) throw error;

            setProjects(prev => prev.map(p => p.id === id ? { ...p, title: editTitle.trim() } : p));
            setEditingProjectId(null);
        } catch (error) {
            console.error('Error updating project:', error.message);
            alert('Erro ao atualizar projeto: ' + error.message);
        } finally {
            setSavingEdit(false);
        }
    };

    const handleUpdateThumbnail = async (projectId, url) => {
        if (!projectId || !url) {
            alert('Erro: ID do projeto ou URL da imagem não identificados.');
            return;
        }

        console.log('Iniciando atualização de miniatura:', { projectId, url });
        
        try {
            const { data, error } = await api
                .from('projects')
                .update({ thumbnail_url: url })
                .eq('id', projectId);

            if (error) {
                console.error('Erro da API ao atualizar miniatura:', error);
                throw error;
            }

            console.log('Miniatura atualizada com sucesso no banco:', data);
            
            // Atualizar o estado local
            setProjects(prev => {
                const updated = prev.map(p => p.id === projectId ? { ...p, thumbnail_url: url } : p);
                console.log('Estado de projetos atualizado localmente');
                return updated;
            });

            alert('Miniatura atualizada com sucesso!');
        } catch (error) {
            console.error('Falha na atualização da miniatura:', error.message);
            alert('Erro ao atualizar miniatura: ' + error.message);
        } finally {
            setMediaPicker({ isOpen: false, projectId: null });
        }
    };

    const getProjectStatus = (proj) => {
        if (!proj.is_published) return { label: 'Rascunho', color: 'bg-slate-100 text-slate-600' };
        
        const updatedAt = new Date(proj.updated_at);
        const publishedAt = proj.published_at ? new Date(proj.published_at) : null;
        
        // 2-second buffer to allow for DB updates to settle
        const isDirty = publishedAt && (updatedAt.getTime() > publishedAt.getTime() + 2000);
        
        if (isDirty) return { label: 'Não Publicado', color: 'bg-amber-100 text-amber-700 font-semibold' };
        return { label: 'Publicado', color: 'bg-green-100 text-green-700 font-semibold' };
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <LoadingSpinner />
            </div>
        );
    }

    const limitReached = !canCreateProject();

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-900 transition-colors duration-200 animate-in fade-in duration-300">
            <nav className="bg-white dark:bg-slate-800 shadow-sm border-b border-slate-200 dark:border-slate-700 px-8 py-4 flex justify-between items-center">
                <div className="flex items-center gap-3">
                    <img src="/blokix_logo_transparente_preto.png" alt="Logo" className="h-10 w-auto object-contain dark:hidden" />
                    <img src="/blokix_logo_transparente_branco.png" alt="Logo" className="h-10 w-auto object-contain hidden dark:block" />
                </div>

                <div className="hidden md:flex items-center gap-6">
                    <button onClick={() => navigate('/dashboard')} className="font-medium text-blue-600 dark:text-blue-400">
                        Projetos
                    </button>
                    <button onClick={() => navigate('/forms')} className="font-medium text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                        Formulários
                    </button>
                    {userProfile?.role === 'admin' && (
                        <button onClick={() => navigate('/admin')} className="font-medium text-slate-500 dark:text-slate-400 hover:text-purple-600 dark:hover:text-purple-400 transition-colors flex items-center gap-1">
                            <Shield className="w-4 h-4" />
                            Painel Admin
                        </button>
                    )}
                </div>

                <div className="flex items-center gap-4">
                    <UserMenu user={userProfile} onLogout={handleLogout} />
                </div>
            </nav>

            <main className="max-w-6xl mx-auto px-8 py-12">
                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-800 dark:text-white">Seus Projetos</h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
                            {limitReached ? <AlertCircle className="w-4 h-4 text-orange-500" /> : <CheckCircle className="w-4 h-4 text-green-500" />}
                            Plano Inicial: {projects.length} / 1 projeto utilizado
                        </p>
                    </div>

                    <button
                        onClick={() => setShowModal(true)}
                        disabled={limitReached}
                        className={`px-4 py-2 rounded-[5px] flex items-center gap-2 shadow-sm transition-all ${limitReached
                            ? 'bg-slate-300 cursor-not-allowed text-slate-500'
                            : 'bg-[#1b98e0] hover:bg-[#1683c2] text-white hover:shadow-md'
                            }`}
                        title={limitReached ? "Faça upgrade para criar mais projetos" : "Criar novo projeto"}
                    >
                        <Plus className="w-5 h-5" /> Criar Projeto
                    </button>
                </div>

                {projects.length === 0 ? (
                    <div className="text-center py-20 bg-white dark:bg-slate-800 rounded-[5px] shadow-sm border border-slate-200 dark:border-slate-700 border-dashed">
                        <div className="bg-blue-50 dark:bg-blue-900/30 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Plus className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                        </div>
                        <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-2">Nenhum projeto encontrado</h3>
                        <p className="text-slate-500 dark:text-slate-400 mb-6">Crie sua primeira landing page agora mesmo!</p>
                        <button
                            onClick={() => setShowModal(true)}
                            className="text-blue-600 dark:text-blue-400 font-medium hover:underline"
                        >
                            Começar agora
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {projects.map((project) => (
                            <div
                                key={project.id}
                                onClick={() => navigate(`/project/${project.id}`)}
                                className="bg-white dark:bg-slate-800 rounded-[5px] shadow-sm border border-slate-200 dark:border-slate-700 p-6 cursor-pointer hover:shadow-md hover:border-blue-300 transition-all group relative"
                            >
                                <div className="h-32 bg-slate-100 dark:bg-slate-700 rounded-[5px] mb-4 flex items-center justify-center group-hover:bg-blue-50 dark:group-hover:bg-slate-600 transition-colors relative overflow-hidden">
                                     {project.thumbnail_url ? (
                                        <img 
                                            src={normalizeImageUrl(project.thumbnail_url)} 
                                            alt={project.title} 
                                            className="w-full h-full object-cover"
                                        />
                                     ) : (
                                        <FileCode className="w-10 h-10 text-slate-400 dark:text-slate-500 group-hover:text-blue-500 dark:group-hover:text-blue-400" />
                                     )}
                                     <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setMediaPicker({ isOpen: true, projectId: project.id });
                                        }}
                                        className="absolute top-2 right-2 p-1.5 bg-white/90 dark:bg-slate-800/90 rounded-full shadow-sm text-slate-500 hover:text-blue-600 transition-all opacity-0 group-hover:opacity-100 backdrop-blur-sm"
                                        title="Alterar Miniatura"
                                     >
                                        <Camera className="w-4 h-4" />
                                     </button>
                                </div>
                                <div className="flex justify-between items-start mb-2 group/title">
                                    {editingProjectId === project.id ? (
                                        <div className="flex-1 flex gap-2" onClick={(e) => e.stopPropagation()}>
                                            <input
                                                type="text"
                                                autoFocus
                                                value={editTitle}
                                                onChange={(e) => setEditTitle(e.target.value)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') handleSaveEdit(null, project.id);
                                                    if (e.key === 'Escape') handleCancelEdit();
                                                }}
                                                className="flex-1 px-2 py-1 text-sm border border-blue-500 rounded-[5px] outline-none dark:bg-slate-700 dark:text-white"
                                            />
                                            <button
                                                onClick={(e) => handleSaveEdit(e, project.id)}
                                                className="p-1 text-green-600 hover:bg-green-50 rounded-[5px] transition-colors"
                                                disabled={savingEdit}
                                            >
                                                {savingEdit ? <LoadingSpinner size="sm" /> : <Check className="w-4 h-4" />}
                                            </button>
                                            <button
                                                onClick={handleCancelEdit}
                                                className="p-1 text-red-600 hover:bg-red-50 rounded-[5px] transition-colors"
                                            >
                                                <X className="w-4 h-4" />
                                            </button>
                                        </div>
                                    ) : (
                                        <>
                                            <h3 className="font-semibold text-slate-800 dark:text-white text-lg truncate flex-1">{project.title}</h3>
                                            <button
                                                onClick={(e) => handleStartEdit(e, project)}
                                                className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-[5px] transition-all"
                                                title="Renomear Projeto"
                                            >
                                                <Edit className="w-4 h-4" />
                                            </button>
                                        </>
                                    )}
                                </div>
                                <div className="flex justify-between items-center text-sm text-slate-500 dark:text-slate-400">
                                    <span>{new Date(project.created_at).toLocaleDateString()}</span>
                                    <span className={`px-2 py-0.5 rounded-full text-xs ${getProjectStatus(project).color}`}>
                                        {getProjectStatus(project).label}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>

            {/* Media Picker Modal */}
            {mediaPicker.isOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className="bg-white dark:bg-slate-800 rounded-[5px] shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col border border-slate-200 dark:border-slate-700">
                        <div className="p-4 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/50">
                            <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-2">
                                <ImageIcon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                                Escolher Miniatura do Projeto
                            </h3>
                            <button 
                                onClick={() => setMediaPicker({ isOpen: false, projectId: null })}
                                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full text-slate-400 transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="flex-1 overflow-y-auto p-4">
                            <MediaGallery 
                                projectId={mediaPicker.projectId} 
                                onSelect={(url) => handleUpdateThumbnail(mediaPicker.projectId, url)}
                                selectMode={true}
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Creating Project */}
            {showModal && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-slate-800 rounded-[5px] shadow-2xl w-full max-w-md p-6 relative animate-in fade-in zoom-in duration-200 border border-slate-200 dark:border-slate-700">
                        <button
                            onClick={() => setShowModal(false)}
                            className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                        >
                            <X className="w-5 h-5" />
                        </button>

                        <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-4">Novo Projeto</h2>

                        <form onSubmit={handleCreateProject}>
                            <div className="mb-6">
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Nome do Projeto</label>
                                <input
                                    type="text"
                                    autoFocus
                                    placeholder="Ex: Landing Page Natal"
                                    value={projectName}
                                    onChange={(e) => setProjectName(e.target.value)}
                                    className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-[5px] focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                                    required
                                />
                            </div>

                            <div className="flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-[5px] font-medium"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={creating || !projectName.trim()}
                                    className="px-4 py-2 bg-[#1b98e0] text-white rounded-[5px] font-medium hover:bg-[#1683c2] disabled:opacity-50 flex items-center gap-2"
                                >
                                    {creating && <LoadingSpinner size="sm" />}
                                    Criar Projeto
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Dashboard;
