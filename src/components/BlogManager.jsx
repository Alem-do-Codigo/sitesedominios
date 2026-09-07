import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { buildBlogPostPayload } from '../utils/blogPayload';
import { normalizeImageUrl } from '../utils/urlUtils';
import { Plus, Trash2, Edit2, FileText, Search, ExternalLink, Image as ImageIcon, Tag, FolderOpen, Upload } from 'lucide-react';
import ConfirmationModal from './ConfirmationModal';

const BlogManager = ({ projectId, openMediaPicker }) => {
    const [view, setView] = useState('posts'); // 'posts' | 'categories'

    // Posts State
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [isEditing, setIsEditing] = useState(false);
    const [currentPost, setCurrentPost] = useState(null);

    // Categories State
    const [categories, setCategories] = useState([]);
    const [categoriesLoading, setCategoriesLoading] = useState(false);
    const [isEditingCategory, setIsEditingCategory] = useState(false);
    const [currentCategory, setCurrentCategory] = useState(null);

    // Confirmation State
    const [confirmation, setConfirmation] = useState({ isOpen: false, type: null, data: null });

    useEffect(() => {
        if (projectId) {
            fetchPosts();
            fetchCategories();
        }
    }, [projectId]);

    // --- FETCHING ---
    const fetchPosts = async () => {
        setLoading(true);
        const [postsRes, catsRes] = await Promise.all([
            api.from('posts').select('*').eq('project_id', projectId).order('created_at', { ascending: false }),
            api.from('categories').select('id, name, color').eq('project_id', projectId),
        ]);

        if (postsRes.error) {
            console.error('Error fetching posts:', postsRes.error);
        } else {
            const catsMap = {};
            (catsRes.data || []).forEach(c => { catsMap[c.id] = c; });
            const mapped = (postsRes.data || []).map(p => ({
                ...p,
                categories: catsMap[p.category_id] || null,
            }));
            setPosts(mapped);
        }
        setLoading(false);
    };

    const fetchCategories = async () => {
        setCategoriesLoading(true);
        const { data, error } = await api
            .from('categories')
            .select('*')
            .eq('project_id', projectId)
            .order('name', { ascending: true });

        if (error) console.error('Error fetching categories:', error);
        else setCategories(data || []);
        setCategoriesLoading(false);
    };

    // --- POST ACTIONS ---
    const handleCreateClick = () => {
        setCurrentPost({
            title: '',
            slug: '',
            excerpt: '',
            thumbnail_url: '',
            content: '',
            status: 'draft',
            category_id: '',
            published_at: '',
        });
        setIsEditing(true);
    };

    const handleEditClick = (post) => {
        setCurrentPost(post);
        setIsEditing(true);
    };

    const handleDeleteClick = (post) => {
        setConfirmation({
            isOpen: true,
            type: 'DELETE_POST',
            data: post,
            message: `Tem certeza que deseja excluir o post "${post.title}"?`
        });
    };

    const executeDelete = async () => {
        try {
            const table = confirmation.type === 'DELETE_POST' ? 'posts' : 'categories';
            const { error } = await api.from(table).delete().eq('id', confirmation.data.id);
            if (error) throw error;

            if (confirmation.type === 'DELETE_POST') {
                setPosts(posts.filter(p => p.id !== confirmation.data.id));
            } else {
                setCategories(categories.filter(c => c.id !== confirmation.data.id));
                // Refresh posts as they might have had this category
                fetchPosts();
            }
            setConfirmation({ isOpen: false, type: null, data: null });
        } catch (error) {
            alert('Erro ao excluir: ' + error.message);
        }
    };

    const handleSavePost = async (e) => {
        e.preventDefault();

        try {
            const postData = buildBlogPostPayload(currentPost, projectId);
            const catObj = categories.find(c => c.id === postData.category_id) || null;
            if (postData.id) {
                const { categories: _, ...cleanData } = postData;
                const { error, data } = await api
                    .from('posts')
                    .update(cleanData)
                    .eq('id', postData.id)
                    .select('*')
                    .single();
                if (error) throw error;
                const result = { ...data, categories: catObj };
                setPosts(posts.map(p => p.id === postData.id ? result : p));
            } else {
                const { error, data } = await api
                    .from('posts')
                    .insert([postData])
                    .select('*')
                    .single();
                if (error) throw error;
                const result = { ...data, categories: catObj };
                setPosts([result, ...posts]);
            }
            setIsEditing(false);
        } catch (error) {
            console.error('Error saving post:', error);
            alert('Erro ao salvar post: ' + error.message);
        }
    };

    // --- CATEGORY ACTIONS ---
    const handleCreateCategory = () => {
        setCurrentCategory({ name: '', slug: '', color: '#3b82f6' });
        setIsEditingCategory(true);
    };

    const handleEditCategory = (cat) => {
        setCurrentCategory(cat);
        setIsEditingCategory(true);
    };

    const handleDeleteCategory = (cat) => {
        setConfirmation({
            isOpen: true,
            type: 'DELETE_CATEGORY',
            data: cat,
            message: `Tem certeza que deseja excluir a categoria "${cat.name}"? Posts associados ficarão sem categoria.`
        });
    };

    const handleSaveCategory = async (e) => {
        e.preventDefault();
        const catData = { ...currentCategory, project_id: projectId };

        if (!catData.slug) {
            catData.slug = catData.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
        }

        try {
            if (catData.id) {
                const { error, data } = await api.from('categories').update(catData).eq('id', catData.id).select().single();
                if (error) throw error;
                setCategories(categories.map(c => c.id === catData.id ? data : c));
            } else {
                const { error, data } = await api.from('categories').insert([catData]).select().single();
                if (error) throw error;
                setCategories([...categories, data]);
            }
            setIsEditingCategory(false);
            // Refresh posts to update UI if category names changed (though usually unnecessary for slug/color)
            fetchPosts();
        } catch (error) {
            alert('Erro ao salvar categoria: ' + error.message);
        }
    };

    const filteredPosts = posts.filter(p => p.title.toLowerCase().includes(searchTerm.toLowerCase()));

    // Um post "Publicado" com published_at no futuro fica Agendado: só vai ao ar quando o
    // site for republicado depois dessa data (ver filtro em utils/publishService.js).
    const getPostBadge = (post) => {
        if (post.status !== 'published') {
            return { label: 'Rascunho', className: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700' };
        }
        if (post.published_at && new Date(post.published_at).getTime() > Date.now()) {
            return { label: 'Agendado', className: 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800' };
        }
        return { label: 'Publicado', className: 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 border-green-200 dark:border-green-800' };
    };

    // Formata em horário local (não UTC) pro valor de um <input type="datetime-local">.
    const toLocalDatetimeValue = (date) => {
        const pad = (n) => String(n).padStart(2, '0');
        return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
    };

    // updated_at pode vir vazio (posts nunca editados); cai pra created_at e evita "Invalid Date".
    const formatListDate = (post) => {
        const raw = post.updated_at || post.created_at;
        if (!raw) return '';
        const date = new Date(raw);
        return isNaN(date.getTime()) ? '' : date.toLocaleDateString();
    };

    return (
        <div className="relative flex min-h-[32rem] flex-col rounded-[5px] border border-slate-200 bg-white shadow-sm transition-colors dark:border-slate-700 dark:bg-slate-800 lg:h-[calc(100dvh-10rem)] lg:overflow-hidden">

            {/* Toolbar */}
            <div className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900/50 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
                    <div className="flex overflow-x-auto rounded-[5px] bg-slate-200 p-1 dark:bg-slate-700">
                        <button
                            onClick={() => setView('posts')}
                            className={`shrink-0 whitespace-nowrap rounded-[5px] px-4 py-1.5 text-sm font-medium transition-all ${view === 'posts' ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'}`}
                        >
                            <FileText className="w-4 h-4 inline mr-2" /> Posts
                        </button>
                        <button
                            onClick={() => setView('categories')}
                            className={`shrink-0 whitespace-nowrap rounded-[5px] px-4 py-1.5 text-sm font-medium transition-all ${view === 'categories' ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'}`}
                        >
                            <Tag className="w-4 h-4 inline mr-2" /> Categorias
                        </button>
                    </div>

                    {view === 'posts' && (
                    <div className="relative w-full min-w-0 sm:w-64">
                            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                            <input
                                type="text"
                                placeholder="Buscar posts..."
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 rounded-[5px] border border-slate-200 dark:border-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
                            />
                        </div>
                    )}
                </div>

                <button
                    onClick={view === 'posts' ? handleCreateClick : handleCreateCategory}
                    className="panel-button panel-button-primary self-start sm:self-auto"
                >
                    <Plus className="w-4 h-4" /> {view === 'posts' ? 'Novo Post' : 'Nova Categoria'}
                </button>
            </div>

            {/* CONTENT */}
            <div className="flex-1 p-4 lg:overflow-y-auto sm:p-6">
                {view === 'posts' ? (
                    loading ? (
                        <div className="text-center py-12 text-slate-400 dark:text-slate-500">Carregando posts...</div>
                    ) : filteredPosts.length === 0 ? (
                        <div className="text-center py-12 text-slate-400 dark:text-slate-500 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-[5px]">
                            Nenhum post encontrado.
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-4">
                            {filteredPosts.map(post => (
                            <div key={post.id} className="group flex flex-col gap-4 rounded-[5px] border border-slate-200 bg-white p-4 transition-shadow hover:shadow-md dark:border-slate-700 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex min-w-0 items-center gap-4">
                                        <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-[5px] flex-shrink-0 flex items-center justify-center overflow-hidden border border-slate-200 dark:border-slate-700">
                                            {post.thumbnail_url ? (
                                                <div className="h-10 w-16 rounded-[5px] bg-slate-100 dark:bg-slate-800 overflow-hidden flex-shrink-0">
                                                    <img src={normalizeImageUrl(post.thumbnail_url)} alt="" className="w-full h-full object-cover" />
                                                </div>
                                            ) : (
                                                <ImageIcon className="w-6 h-6 text-slate-300 dark:text-slate-600" />
                                            )}
                                        </div>
                                    <div className="min-w-0">
                                        <div className="mb-1 flex flex-wrap items-center gap-2">
                                            <h3 className="min-w-0 break-words text-lg font-semibold text-slate-800 dark:text-slate-200">{post.title}</h3>
                                                {post.categories && (
                                                    <span
                                                        className="text-[10px] items-center px-1.5 py-0.5 rounded-[5px] uppercase font-bold tracking-wider"
                                                        style={{ backgroundColor: `${post.categories.color}20`, color: post.categories.color }}
                                                    >
                                                        {post.categories.name}
                                                    </span>
                                                )}
                                            </div>
                                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                                                {(() => {
                                                    const badge = getPostBadge(post);
                                                    return (
                                                        <span className={`px-2 py-0.5 rounded-full border ${badge.className}`}>
                                                            {badge.label}
                                                        </span>
                                                    );
                                                })()}
                                                <span>/{post.slug}</span>
                                                <span>{formatListDate(post)}</span>
                                            </div>
                                        </div>
                                    </div>
                                <div className="flex gap-2 self-end sm:self-auto">
                                        <button onClick={() => handleEditClick(post)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-[5px] transition-colors cursor-pointer" title="Editar"><Edit2 className="w-4 h-4" /></button>
                                        <button onClick={() => handleDeleteClick(post)} className="p-2 text-red-600 hover:bg-red-50 rounded-[5px] transition-colors cursor-pointer" title="Excluir"><Trash2 className="w-4 h-4" /></button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )
                ) : (
                    /* CATEGORIES VIEW */
                    categoriesLoading ? (
                        <div className="text-center py-12 text-slate-400 dark:text-slate-500">Carregando categorias...</div>
                    ) : categories.length === 0 ? (
                        <div className="text-center py-12 text-slate-400 dark:text-slate-500 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-[5px]">
                            Nenhuma categoria encontrada.
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {categories.map(cat => (
                            <div key={cat.id} className="flex min-w-0 items-center justify-between gap-3 rounded-[5px] border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
                                <div className="flex min-w-0 items-center gap-3">
                                        <div className="w-4 h-4 rounded-full" style={{ backgroundColor: cat.color }} />
                                    <div className="min-w-0">
                                        <h4 className="truncate font-semibold text-slate-800 dark:text-slate-200">{cat.name}</h4>
                                        <code className="block truncate text-xs text-slate-400 dark:text-slate-500">{cat.slug}</code>
                                        </div>
                                    </div>
                                    <div className="flex gap-1">
                                        <button onClick={() => handleEditCategory(cat)} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-[5px] transition-colors cursor-pointer"><Edit2 className="w-3.5 h-3.5" /></button>
                                        <button onClick={() => handleDeleteCategory(cat)} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-[5px] transition-colors cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )
                )}
            </div>

            {/* POST EDIT MODAL */}
            {isEditing && (
                <div className="absolute inset-0 z-50 bg-slate-900/30 backdrop-blur-sm flex justify-end">
                <div className="flex h-full w-full max-w-[calc(100vw-1rem)] flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-800 sm:max-w-2xl animate-in slide-in-from-right duration-300">
                        <form onSubmit={handleSavePost} className="flex flex-col h-full">
                        <div className="flex items-center justify-between gap-4 border-b border-slate-100 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900/50 sm:p-6">
                                <h2 className="text-xl font-bold text-slate-800 dark:text-white">{currentPost.id ? 'Editar Post' : 'Novo Post'}</h2>
                                <button type="button" onClick={() => setIsEditing(false)} className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300">Fechar</button>
                            </div>
                        <div className="flex-1 space-y-6 overflow-y-auto p-4 sm:p-6">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Título do Post</label>
                                    <input
                                        type="text" required value={currentPost.title}
                                        onChange={e => {
                                            const title = e.target.value;
                                            const slug = (!currentPost.id || !currentPost.slug) ? title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '') : currentPost.slug;
                                            setCurrentPost({ ...currentPost, title, slug });
                                        }}
                                        className="w-full px-4 py-2 rounded-[5px] border border-slate-300 dark:border-slate-600 focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
                                        placeholder="Digite o título..."
                                    />
                                </div>
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Slug (URL)</label>
                                        <input type="text" required value={currentPost.slug} onChange={e => setCurrentPost({ ...currentPost, slug: e.target.value })} className="w-full px-4 py-2 rounded-[5px] border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900/50 text-slate-600 dark:text-slate-400" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Status</label>
                                        <select
                                            value={currentPost.status}
                                            onChange={e => {
                                                const newStatus = e.target.value;
                                                const autoDate = newStatus === 'published' && !currentPost.published_at
                                                    ? toLocalDatetimeValue(new Date())
                                                    : currentPost.published_at;
                                                setCurrentPost({ ...currentPost, status: newStatus, published_at: autoDate });
                                            }}
                                            className="w-full px-4 py-2 rounded-[5px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
                                        >
                                            <option value="draft">Rascunho</option>
                                            <option value="published">Publicado</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Data de Publicação</label>
                                        <input
                                            type="datetime-local"
                                            value={currentPost.published_at ? toLocalDatetimeValue(new Date(currentPost.published_at)) : ''}
                                            onChange={e => setCurrentPost({ ...currentPost, published_at: e.target.value })}
                                            className="w-full px-4 py-2 rounded-[5px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
                                        />
                                        <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Preenchida automaticamente ao publicar. Uma data futura agenda o post; normalmente fica online até dois minutos depois da hora escolhida.</p>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Categoria</label>
                                    <select
                                        value={currentPost.category_id || ''}
                                        onChange={e => setCurrentPost({ ...currentPost, category_id: e.target.value })}
                                        className="w-full px-4 py-2 rounded-[5px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
                                    >
                                        <option value="">Sem Categoria</option>
                                        {categories.map(cat => (
                                            <option key={cat.id} value={cat.id}>{cat.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Imagem de Destaque</label>
                                    <div className="flex flex-col gap-2 sm:flex-row">
                                        <input
                                            type="text" readOnly value={currentPost.thumbnail_url || ''}
                                            className="min-w-0 flex-1 px-4 py-2 rounded-[5px] border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400" placeholder="Selecione uma imagem..."
                                        />
                                        <button
                                            type="button"
                                            onClick={() => openMediaPicker && openMediaPicker((url) => setCurrentPost(prev => ({ ...prev, thumbnail_url: url })))}
                                            className="px-4 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-[5px] hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center gap-2"
                                        >
                                            <ImageIcon className="w-4 h-4" /> Galeria
                                        </button>
                                    </div>
                                    {currentPost.thumbnail_url && (
                                        <div className="mt-3 h-40 bg-slate-100 rounded-[5px] overflow-hidden flex items-center justify-center relative group">
                                            <img src={normalizeImageUrl(currentPost.thumbnail_url)} className="w-full h-full object-cover" alt="Preview" />
                                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button type="button" onClick={() => setCurrentPost({ ...currentPost, thumbnail_url: '' })} className="p-2 bg-red-600 text-white rounded-full hover:bg-red-700 transition-colors cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Resumo</label>
                                    <textarea rows={3} value={currentPost.excerpt || ''} onChange={e => setCurrentPost({ ...currentPost, excerpt: e.target.value })} className="w-full px-4 py-2 rounded-[5px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Conteúdo</label>
                                    <textarea rows={12} value={typeof currentPost.content === 'string' ? currentPost.content : JSON.stringify(currentPost.content, null, 2)} onChange={e => setCurrentPost({ ...currentPost, content: e.target.value })} className="w-full px-4 py-2 rounded-[5px] border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-mono text-sm" />
                                </div>
                            </div>
                            <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900/50 sm:p-6">
                                <button type="button" onClick={() => setIsEditing(false)} className="px-6 py-2 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-[5px] font-medium">Cancelar</button>
                                <button type="submit" className="px-6 py-2 bg-[#1b98e0] text-white hover:bg-[#1683c2] rounded-[5px] font-medium shadow-sm">Salvar Post</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* CATEGORY EDIT MODAL */}
            {isEditingCategory && (
                <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-900/30 p-3 backdrop-blur-sm sm:p-4">
                    <div className="max-h-full w-full max-w-md overflow-y-auto rounded-[5px] border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-800 animate-in zoom-in-95 duration-200">
                        <form onSubmit={handleSaveCategory}>
                            <div className="p-4 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-900/50 rounded-t-xl">
                                <h3 className="font-bold text-slate-800 dark:text-white">{currentCategory.id ? 'Editar Categoria' : 'Nova Categoria'}</h3>
                                <button type="button" onClick={() => setIsEditingCategory(false)}><Trash2 className="w-5 h-5 opacity-0" /></button> {/* Hidden spacer or close icon */}
                            </div>
                            <div className="p-6 space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nome</label>
                                    <input
                                        type="text" required value={currentCategory.name}
                                        onChange={e => {
                                            const name = e.target.value;
                                            const slug = (!currentCategory.id || !currentCategory.slug) ? name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '') : currentCategory.slug;
                                            setCurrentCategory({ ...currentCategory, name, slug });
                                        }}
                                        className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-[5px] focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Slug</label>
                                    <input type="text" required value={currentCategory.slug} onChange={e => setCurrentCategory({ ...currentCategory, slug: e.target.value })} className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-[5px] bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Cor da Etiqueta</label>
                                    <div className="flex gap-2">
                                        <input type="color" value={currentCategory.color} onChange={e => setCurrentCategory({ ...currentCategory, color: e.target.value })} className="h-10 w-20 rounded-[5px] cursor-pointer bg-transparent" />
                                        <input type="text" value={currentCategory.color} onChange={e => setCurrentCategory({ ...currentCategory, color: e.target.value })} className="flex-1 px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-[5px] font-mono uppercase bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200" />
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-wrap justify-end gap-2 rounded-b-[5px] border-t border-slate-100 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900/50">
                                <button type="button" onClick={() => setIsEditingCategory(false)} className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-[5px]">Cancelar</button>
                                <button type="submit" className="px-4 py-2 bg-[#1b98e0] text-white rounded-[5px] hover:bg-[#1683c2]">Salvar</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {confirmation.isOpen && (
                <ConfirmationModal
                    isOpen={confirmation.isOpen}
                    onClose={() => setConfirmation({ ...confirmation, isOpen: false })}
                    onConfirm={executeDelete}
                    title={confirmation.type === 'DELETE_POST' ? "Excluir Post" : "Excluir Categoria"}
                    message={confirmation.message}
                    type="danger"
                    confirmText="Sim, Excluir"
                />
            )}
        </div>
    );
};

export default BlogManager;
