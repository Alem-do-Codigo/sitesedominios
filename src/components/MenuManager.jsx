import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Plus, Trash2, Save, Link as LinkIcon, List, Check, GripVertical, ExternalLink, X, CheckCircle, AlertCircle, ArrowUpFromLine } from 'lucide-react';
import PublishOverlay from './PublishOverlay';

const MenuManager = ({ projectId, pages }) => {
    const [menus, setMenus] = useState([]);
    const [activeMenu, setActiveMenu] = useState(null);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [isPublishing, setIsPublishing] = useState(false);
    const [publishProgress, setPublishProgress] = useState(0);
    const [publishLabel, setPublishLabel] = useState('Republicando o site...');
    const [isCreating, setIsCreating] = useState(false);
    const [newMenuName, setNewMenuName] = useState('');
    const [notification, setNotification] = useState(null);

    const showNotification = (message, type = 'success') => {
        setNotification({ message, type });
        setTimeout(() => setNotification(null), 4000);
    };

    // Initial Fetch
    useEffect(() => {
        fetchMenus();
    }, [projectId]);

    const fetchMenus = async () => {
        setLoading(true);
        const { data, error } = await api
            .from('menus')
            .select('*')
            .eq('project_id', projectId)
            .order('created_at', { ascending: true });

        if (error) {
            console.error('Error fetching menus:', error);
            // alert('Erro ao carregar menus.'); // Suppress alert on init to avoid spam if auth fails silently
        } else {
            setMenus(data || []);
            // Select first menu if none selected yet
            if (data && data.length > 0 && !activeMenu) {
                setActiveMenu(data[0]);
            }
        }
        setLoading(false);
    };

    const handleCreateMenu = async () => {
        if (!newMenuName.trim()) return;

        const newMenu = {
            project_id: projectId,
            title: newMenuName,
            structure: []
        };

        const { data, error } = await api
            .from('menus')
            .insert(newMenu)
            .select()
            .single();

        if (error) {
            console.error('Error creating menu:', error);
            alert('Erro ao criar menu.');
        } else {
            setMenus([...menus, data]);
            setActiveMenu(data);
            setIsCreating(false);
            setNewMenuName('');
        }
    };

    const handleDeleteMenu = async (id) => {
        if (!confirm('Tem certeza que deseja excluir este menu?')) return;

        const { error } = await api
            .from('menus')
            .delete()
            .eq('id', id);

        if (error) {
            alert('Erro ao excluir menu.');
        } else {
            const newMenus = menus.filter(m => m.id !== id);
            setMenus(newMenus);
            setActiveMenu(newMenus.length > 0 ? newMenus[0] : null);
        }
    };

    const handleSaveMenu = async () => {
        if (!activeMenu) return;

        setSaving(true);
        const { error } = await api
            .from('menus')
            .update({
                title: activeMenu.title,
                structure: activeMenu.structure
            })
            .eq('id', activeMenu.id);

        if (error) {
            console.error('Save error:', error.message, '| code:', error.code, '| details:', error.details);
            showNotification('Erro ao salvar menu: ' + error.message, 'error');
            setSaving(false);
            return;
        }

        setMenus(menus.map(m => m.id === activeMenu.id ? activeMenu : m));

        // O menu é "assado" no HTML de cada página no momento da publicação, então uma
        // alteração aqui só aparece no site depois de republicar todas as páginas.
        try {
            const { data: project } = await api
                .from('projects')
                .select('*')
                .eq('id', projectId)
                .single();

            if (project) {
                setIsPublishing(true);
                setPublishProgress(0);
                setPublishLabel('Republicando o site...');
                const { publishSite } = await import('../utils/publishService');
                const result = await publishSite(project);
                if (result.success) {
                    showNotification('Menu salvo e site republicado com sucesso!');
                } else {
                    showNotification('Menu salvo, mas falhou ao republicar automaticamente: ' + result.message, 'error');
                }
            }
        } catch (republishErr) {
            console.error('Erro ao republicar após salvar menu:', republishErr);
            showNotification('Menu salvo, mas falhou ao republicar automaticamente: ' + republishErr.message, 'error');
        } finally {
            setIsPublishing(false);
        }

        setSaving(false);
    };

    // --- Structure Helpers ---

    const addLink = () => {
        const newItem = {
            id: Math.random().toString(36).substr(2, 9),
            label: 'Novo Link',
            type: 'custom', // 'custom' or 'page'
            url: '#',
            target: '_self'
        };
        setActiveMenu({
            ...activeMenu,
            structure: [...(activeMenu.structure || []), newItem]
        });
    };

    const updateLink = (id, key, value) => {
        const newStructure = activeMenu.structure.map(item => {
            if (item.id === id) return { ...item, [key]: value };
            return item;
        });
        setActiveMenu({ ...activeMenu, structure: newStructure });
    };

    const removeLink = (id) => {
        setActiveMenu({
            ...activeMenu,
            structure: activeMenu.structure.filter(item => item.id !== id)
        });
    };

    const moveLink = (index, direction) => {
        const newStructure = [...activeMenu.structure];
        const [movedItem] = newStructure.splice(index, 1);
        newStructure.splice(index + direction, 0, movedItem);
        setActiveMenu({ ...activeMenu, structure: newStructure });
    };

    // --- Submenu Helpers ---
    // Só um nível de submenu é suportado (Produtos > Banana), tanto no preview do editor
    // quanto no HTML publicado — por isso as ações abaixo nunca deixam um item aninhado
    // carregar seus próprios filhos.

    const addSubLink = (parentId) => {
        const newItem = {
            id: Math.random().toString(36).substr(2, 9),
            label: 'Novo Subitem',
            type: 'custom',
            url: '#',
            target: '_self'
        };
        setActiveMenu({
            ...activeMenu,
            structure: activeMenu.structure.map(item =>
                item.id === parentId
                    ? { ...item, children: [...(item.children || []), newItem] }
                    : item
            )
        });
    };

    const updateSubLink = (parentId, childId, key, value) => {
        setActiveMenu({
            ...activeMenu,
            structure: activeMenu.structure.map(item =>
                item.id === parentId
                    ? { ...item, children: (item.children || []).map(c => c.id === childId ? { ...c, [key]: value } : c) }
                    : item
            )
        });
    };

    const removeSubLink = (parentId, childId) => {
        setActiveMenu({
            ...activeMenu,
            structure: activeMenu.structure.map(item =>
                item.id === parentId
                    ? { ...item, children: (item.children || []).filter(c => c.id !== childId) }
                    : item
            )
        });
    };

    const moveSubLink = (parentId, childIndex, direction) => {
        setActiveMenu({
            ...activeMenu,
            structure: activeMenu.structure.map(item => {
                if (item.id !== parentId) return item;
                const children = [...item.children];
                const [moved] = children.splice(childIndex, 1);
                children.splice(childIndex + direction, 0, moved);
                return { ...item, children };
            })
        });
    };

    // Sobe um subitem de volta para o nível principal do menu, logo depois do pai.
    const promoteSubLink = (parentId, childId) => {
        const structure = activeMenu.structure;
        const parentIndex = structure.findIndex(i => i.id === parentId);
        if (parentIndex === -1) return;
        const parent = structure[parentIndex];
        const child = (parent.children || []).find(c => c.id === childId);
        if (!child) return;

        const newStructure = [...structure];
        newStructure[parentIndex] = { ...parent, children: parent.children.filter(c => c.id !== childId) };
        newStructure.splice(parentIndex + 1, 0, child);
        setActiveMenu({ ...activeMenu, structure: newStructure });
    };

    // Move um item principal existente para dentro de outro, virando um subitem dele.
    const demoteToChildOf = (itemId, newParentId) => {
        if (!newParentId || itemId === newParentId) return;
        const item = activeMenu.structure.find(i => i.id === itemId);
        if (!item) return;

        const withoutItem = activeMenu.structure.filter(i => i.id !== itemId);
        const newStructure = withoutItem.map(i =>
            i.id === newParentId
                ? { ...i, children: [...(i.children || []), item] }
                : i
        );
        setActiveMenu({ ...activeMenu, structure: newStructure });
    };

    // --- Location Helpers ---

    // --- Location Helpers Removed (Handled by Theme Builder Templates now) ---

    return (
        <>
        <PublishOverlay visible={isPublishing} progress={publishProgress} label={publishLabel} />
        {notification && (
            <div className={`fixed inset-x-4 top-4 z-[200] flex items-center gap-3 rounded-[5px] border px-4 py-3 shadow-2xl sm:inset-x-auto sm:right-6 sm:top-6 sm:px-5 animate-in fade-in slide-in-from-right-8 duration-300 ${
                notification.type === 'success'
                    ? 'bg-white dark:bg-slate-800 border-green-100 dark:border-green-900/30 text-green-800 dark:text-green-200'
                    : 'bg-white dark:bg-slate-800 border-red-100 dark:border-red-900/30 text-red-800 dark:text-red-200'
            }`}>
                {notification.type === 'success' ? (
                    <div className="bg-green-100 dark:bg-green-900/30 p-1.5 rounded-full text-green-600 dark:text-green-400">
                        <CheckCircle className="w-5 h-5" />
                    </div>
                ) : (
                    <div className="bg-red-100 dark:bg-red-900/30 p-1.5 rounded-full text-red-600 dark:text-red-400">
                        <AlertCircle className="w-5 h-5" />
                    </div>
                )}
                <span className="font-semibold text-sm">{notification.message}</span>
            </div>
        )}
        <div className="flex min-h-[32rem] flex-col rounded-[5px] border border-slate-200 bg-white shadow-sm transition-colors dark:border-slate-700 dark:bg-slate-800 lg:h-[calc(100dvh-10rem)] lg:flex-row lg:overflow-hidden">
            {/* Sidebar List */}
            <div className="flex w-full shrink-0 flex-col border-b border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900/50 lg:w-64 lg:border-b-0 lg:border-r">
                <div className="p-4 border-b border-slate-200 dark:border-slate-700 space-y-3">
                    <h3 className="font-semibold text-slate-700 dark:text-slate-300">Meus Menus</h3>

                    {!isCreating ? (
                        <button
                            onClick={() => setIsCreating(true)}
                            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-[#1b98e0] text-white rounded-[5px] text-sm hover:bg-[#1683c2] transition-colors"
                        >
                            <Plus className="w-4 h-4" /> Novo Menu
                        </button>
                    ) : (
                        <div className="flex flex-col gap-2">
                            <input
                                type="text"
                                autoFocus
                                value={newMenuName}
                                onChange={(e) => setNewMenuName(e.target.value)}
                                placeholder="Nome do menu..."
                                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
                                onKeyDown={(e) => e.key === 'Enter' && handleCreateMenu()}
                            />
                            <div className="flex gap-2">
                                <button
                                    onClick={handleCreateMenu}
                                    className="flex-1 px-3 py-2 bg-[#1b98e0] text-white rounded-[5px] text-xs font-medium hover:bg-[#1683c2]"
                                >
                                    Criar
                                </button>
                                <button
                                    onClick={() => setIsCreating(false)}
                                    className="px-3 py-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-[5px] text-xs font-medium hover:bg-slate-200 dark:hover:bg-slate-700"
                                >
                                    Cancelar
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                <div className="max-h-48 flex-1 space-y-1 overflow-y-auto p-2 lg:max-h-none">
                    {loading && <div className="p-4 text-center text-slate-400 text-sm">Carregando...</div>}

                    {!loading && menus.length === 0 && (
                        <div className="p-4 text-center text-slate-400 text-sm italic">
                            Nenhum menu criado.
                        </div>
                    )}

                    {menus.map(menu => (
                        <button
                            key={menu.id}
                            onClick={() => setActiveMenu(menu)}
                            className={`w-full text-left px-3 py-2 rounded-[5px] text-sm font-medium flex items-center justify-between group ${activeMenu?.id === menu.id ? 'bg-white dark:bg-slate-800 shadow-sm text-blue-600 dark:text-blue-400' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                                }`}
                        >
                            <span className="truncate">{menu.title}</span>
                            {activeMenu?.id === menu.id && <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>}
                        </button>
                    ))}
                </div>
            </div>

            {/* Main Editor */}
            <div className="flex min-w-0 flex-1 flex-col bg-white dark:bg-slate-800">
                {!activeMenu ? (
                    <div className="flex-1 flex items-center justify-center text-slate-400 dark:text-slate-500">
                        Selecione ou crie um menu para editar sua estrutura. (Conteúdo)
                    </div>
                ) : (
                    <>
                        <div className="sticky top-0 z-10 flex flex-wrap items-end gap-4 border-b border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800 sm:p-6">
                            <div className="min-w-0 flex-1 basis-64 max-w-md">
                                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-1">Nome do Menu</label>
                                <input
                                    type="text"
                                    value={activeMenu.title}
                                    onChange={(e) => setActiveMenu({ ...activeMenu, title: e.target.value })}
                                    className="w-full h-10 px-3 border border-slate-300 dark:border-slate-700 rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none font-medium bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
                                />
                            </div>
                            <div className="flex flex-wrap gap-2 sm:flex-shrink-0">
                                <button
                                    onClick={() => handleDeleteMenu(activeMenu.id)}
                                    className="h-10 px-5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-[5px] text-sm font-medium flex items-center gap-2 transition-colors border border-transparent hover:border-red-200 dark:hover:border-red-900/50"
                                >
                                    <Trash2 className="w-4 h-4" /> Excluir
                                </button>
                                <button
                                    onClick={handleSaveMenu}
                                    disabled={saving}
                                    className="h-10 px-7 bg-[#1b98e0] text-white rounded-[5px] text-sm font-medium flex items-center gap-2 hover:bg-[#1683c2] transition-colors disabled:opacity-75"
                                >
                                    {saving ? 'Salvando...' : <><Save className="w-4 h-4" /> Salvar Alterações</>}
                                </button>
                            </div>
                        </div>

                        <div className="mx-auto w-full max-w-4xl flex-1 p-4 lg:overflow-y-auto sm:p-8">

                            <div className="mb-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                                <div>
                                    <h4 className="font-semibold text-slate-800 dark:text-white text-lg flex items-center gap-2">
                                        <List className="w-5 h-5 text-slate-500 dark:text-slate-400" /> Estrutura do Menu
                                    </h4>
                                    <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Adicione os links que estarão disponíveis neste menu.</p>
                                </div>
                                <button onClick={addLink} className="px-4 py-2 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-[5px] font-medium hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors flex items-center gap-2 text-sm">
                                    <Plus className="w-4 h-4" /> Adicionar Link
                                </button>
                            </div>

                            <div className="space-y-3">
                                {(activeMenu.structure || []).length === 0 && (
                                    <div className="flex flex-col items-center rounded-[5px] border-2 border-dashed border-slate-200 p-6 text-center text-slate-400 dark:border-slate-700 dark:text-slate-500 sm:p-12">
                                        <LinkIcon className="w-8 h-8 mb-2 opacity-50" />
                                        <p>Este menu ainda não tem links.</p>
                                    </div>
                                )}

                                {(activeMenu.structure || []).map((item, index) => (
                                    <div key={item.id} className="bg-slate-50 dark:bg-slate-900/50 rounded-[5px] border border-slate-200 dark:border-slate-700 group hover:border-blue-200 dark:hover:border-blue-900 transition-colors">
                                        <div className="flex items-start gap-2 p-3 sm:gap-3 sm:p-4">
                                        <div className="flex flex-col gap-1 pt-2 text-slate-400">
                                            <button
                                                onClick={() => index > 0 && moveLink(index, -1)}
                                                disabled={index === 0}
                                                className="hover:text-blue-600 disabled:opacity-30 disabled:cursor-not-allowed"
                                            >
                                                <ChevronUp className="w-4 h-4" />
                                            </button>
                                            <GripVertical className="w-4 h-4 cursor-grab" />
                                            <button
                                                onClick={() => index < activeMenu.structure.length - 1 && moveLink(index, 1)}
                                                disabled={index === activeMenu.structure.length - 1}
                                                className="hover:text-blue-600 disabled:opacity-30 disabled:cursor-not-allowed"
                                            >
                                                <ChevronDown className="w-4 h-4" />
                                            </button>
                                        </div>

                                        <div className="flex-1 min-w-0 grid grid-cols-12 gap-4">
                                            <div className="col-span-12 md:col-span-6">
                                                <label className="text-[10px] font-bold text-slate-400 uppercase mb-1 block">Rótulo / Texto</label>
                                                <input
                                                    type="text"
                                                    value={item.label}
                                                    onChange={(e) => updateLink(item.id, 'label', e.target.value)}
                                                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-[5px] bg-white dark:bg-slate-900 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900/20 outline-none transition-all text-slate-700 dark:text-slate-200"
                                                    placeholder="Ex: Home"
                                                />
                                            </div>

                                            <div className="col-span-12 md:col-span-6 min-w-0">
                                                <div className="text-[10px] font-bold text-slate-400 uppercase mb-1 flex justify-between">
                                                    <span>Destino</span>
                                                    <div className="flex gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={(e) => { e.preventDefault(); updateLink(item.id, 'type', 'custom'); }}
                                                            className={`text-[9px] px-1.5 py-0.5 rounded-[5px] ${item.type !== 'page' ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300' : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                                                        >
                                                            URL
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={(e) => { e.preventDefault(); updateLink(item.id, 'type', 'page'); }}
                                                            className={`text-[9px] px-1.5 py-0.5 rounded-[5px] ${item.type === 'page' ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300' : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                                                        >
                                                            Página
                                                        </button>
                                                    </div>
                                                </div>

                                                <div className="flex gap-2 min-w-0">
                                                    {item.type === 'page' ? (
                                                        <select
                                                            value={pages.find(p => `/${p.slug}` === item.url || `/${p.slug}.html` === item.url)?.id || ''}
                                                            onChange={(e) => {
                                                                const page = pages.find(p => p.id === e.target.value);
                                                                if (page) {
                                                                    updateLink(item.id, 'url', page.slug === 'index' ? '/' : `/${page.slug}.html`);
                                                                    if (item.label === 'Novo Link' || !item.label) {
                                                                        updateLink(item.id, 'label', page.title);
                                                                    }
                                                                }
                                                            }}
                                                            className="flex-1 min-w-0 px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-[5px] bg-white dark:bg-slate-900 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900/20 outline-none transition-all text-slate-700 dark:text-slate-200"
                                                        >
                                                            <option value="">Selecione uma página...</option>
                                                            {pages.map(page => (
                                                                <option key={page.id} value={page.id}>{page.title} ({page.slug})</option>
                                                            ))}
                                                        </select>
                                                    ) : (
                                                        <input
                                                            type="text"
                                                            value={item.url}
                                                            onChange={(e) => updateLink(item.id, 'url', e.target.value)}
                                                            className="flex-1 min-w-0 px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-[5px] bg-white dark:bg-slate-900 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900/20 outline-none transition-all text-slate-700 dark:text-slate-200"
                                                            placeholder="Ex: #home ou https://..."
                                                        />
                                                    )}

                                                    <button
                                                        onClick={() => updateLink(item.id, 'target', item.target === '_blank' ? '_self' : '_blank')}
                                                        className={`px-3 rounded-[5px] border transition-all flex items-center justify-center ${item.target === '_blank' ? 'bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                                                        title={item.target === '_blank' ? 'Abre em nova aba' : 'Abre na mesma aba'}
                                                    >
                                                        <ExternalLink className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>

                                        <button
                                            onClick={() => removeLink(item.id)}
                                            className="mt-6 p-2 text-slate-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-[5px] transition-colors border border-transparent hover:border-red-100 dark:hover:border-red-900/50"
                                            title="Remover Link"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>

                                    {/* Submenu (dropdown de um nível: Produtos > Banana, Maçã, Laranja) */}
                                        <div className="space-y-2 pb-4 pl-4 pr-3 sm:pl-11 sm:pr-4">
                                        {(item.children || []).map((child, cIdx) => (
                                            <div key={child.id} className="flex gap-2 items-start bg-white dark:bg-slate-800 border border-dashed border-slate-300 dark:border-slate-600 rounded-[5px] p-3">
                                                <div className="flex flex-col gap-0.5 pt-1 text-slate-400">
                                                    <button
                                                        onClick={() => cIdx > 0 && moveSubLink(item.id, cIdx, -1)}
                                                        disabled={cIdx === 0}
                                                        className="hover:text-blue-600 disabled:opacity-30 disabled:cursor-not-allowed"
                                                        title="Mover para cima"
                                                    >
                                                        <ChevronUp className="w-3.5 h-3.5" />
                                                    </button>
                                                    <button
                                                        onClick={() => cIdx < item.children.length - 1 && moveSubLink(item.id, cIdx, 1)}
                                                        disabled={cIdx === item.children.length - 1}
                                                        className="hover:text-blue-600 disabled:opacity-30 disabled:cursor-not-allowed"
                                                        title="Mover para baixo"
                                                    >
                                                        <ChevronDown className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>

                                                <div className="grid min-w-0 flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
                                                    <div className="min-w-0">
                                                        <label className="text-[10px] font-bold text-slate-400 uppercase mb-1 block">Rótulo</label>
                                                        <input
                                                            type="text"
                                                            value={child.label}
                                                            onChange={(e) => updateSubLink(item.id, child.id, 'label', e.target.value)}
                                                            className="w-full px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-[5px] bg-white dark:bg-slate-900 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900/20 outline-none transition-all text-slate-700 dark:text-slate-200"
                                                            placeholder="Ex: Banana"
                                                        />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <label className="text-[10px] font-bold text-slate-400 uppercase mb-1 block">Destino</label>
                                                        <div className="flex gap-1.5 min-w-0">
                                                            {child.type === 'page' ? (
                                                                <select
                                                                    value={pages.find(p => `/${p.slug}` === child.url || `/${p.slug}.html` === child.url)?.id || ''}
                                                                    onChange={(e) => {
                                                                        const page = pages.find(p => p.id === e.target.value);
                                                                        if (page) {
                                                                            updateSubLink(item.id, child.id, 'url', page.slug === 'index' ? '/' : `/${page.slug}.html`);
                                                                            if (child.label === 'Novo Subitem' || !child.label) {
                                                                                updateSubLink(item.id, child.id, 'label', page.title);
                                                                            }
                                                                        }
                                                                    }}
                                                                    className="flex-1 min-w-0 px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-[5px] bg-white dark:bg-slate-900 focus:border-blue-500 dark:focus:border-blue-400 outline-none transition-all text-slate-700 dark:text-slate-200"
                                                                >
                                                                    <option value="">Selecione...</option>
                                                                    {pages.map(page => (
                                                                        <option key={page.id} value={page.id}>{page.title}</option>
                                                                    ))}
                                                                </select>
                                                            ) : (
                                                                <input
                                                                    type="text"
                                                                    value={child.url}
                                                                    onChange={(e) => updateSubLink(item.id, child.id, 'url', e.target.value)}
                                                                    className="flex-1 min-w-0 px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-[5px] bg-white dark:bg-slate-900 focus:border-blue-500 dark:focus:border-blue-400 outline-none transition-all text-slate-700 dark:text-slate-200"
                                                                    placeholder="Ex: #home ou https://..."
                                                                />
                                                            )}
                                                            <button
                                                                type="button"
                                                                onClick={() => updateSubLink(item.id, child.id, 'type', child.type === 'page' ? 'custom' : 'page')}
                                                                className="text-[9px] px-1.5 rounded-[5px] border border-slate-300 dark:border-slate-700 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex-shrink-0"
                                                                title={child.type === 'page' ? 'Usando página' : 'Usando URL'}
                                                            >
                                                                {child.type === 'page' ? 'Pág' : 'URL'}
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="flex flex-col gap-1 pt-1">
                                                    <button
                                                        onClick={() => promoteSubLink(item.id, child.id)}
                                                        className="p-1.5 text-slate-400 dark:text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-[5px] transition-colors"
                                                        title="Tornar item principal"
                                                    >
                                                        <ArrowUpFromLine className="w-3.5 h-3.5" />
                                                    </button>
                                                    <button
                                                        onClick={() => removeSubLink(item.id, child.id)}
                                                        className="p-1.5 text-slate-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-[5px] transition-colors"
                                                        title="Remover Subitem"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            </div>
                                        ))}

                                        <div className="flex items-center gap-2 flex-wrap">
                                            <button
                                                onClick={() => addSubLink(item.id)}
                                                className="text-xs px-2.5 py-1.5 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-[5px] font-medium hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors flex items-center gap-1.5"
                                            >
                                                <Plus className="w-3 h-3" /> Adicionar Submenu
                                            </button>

                                            {!(item.children && item.children.length > 0) && activeMenu.structure.length > 1 && (
                                                <select
                                                    value=""
                                                    onChange={(e) => e.target.value && demoteToChildOf(item.id, e.target.value)}
                                                    className="text-xs px-2 py-1.5 border border-slate-300 dark:border-slate-700 rounded-[5px] bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 outline-none"
                                                >
                                                    <option value="">Mover para dentro de...</option>
                                                    {activeMenu.structure.filter(i => i.id !== item.id).map(i => (
                                                        <option key={i.id} value={i.id}>{i.label}</option>
                                                    ))}
                                                </select>
                                            )}
                                        </div>
                                    </div>
                                  </div>
                                ))}
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
        </>
    );
};

// Icons (Add ChevronUp/Down if I used SVG before) - Wait, I used SVG code.
// I will import lucide icons for consistency.
import { ChevronUp, ChevronDown } from 'lucide-react';

export default MenuManager;
