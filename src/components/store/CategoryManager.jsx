import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../../lib/api';
import { Plus, Edit, Trash, X, Save, Search, ChevronRight, ChevronDown, GripVertical, FolderOpen, CornerDownRight } from 'lucide-react';
import ConfirmationModal from '../ConfirmationModal';
import LoadingSpinner from '../LoadingSpinner';

const CategoryManager = ({ projectId }) => {
    const { t } = useTranslation();
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [editingCategory, setEditingCategory] = useState(null); // null = list, {} = new/edit
    const [itemToDelete, setItemToDelete] = useState(null);

    useEffect(() => {
        fetchCategories();
    }, [projectId]);

    const fetchCategories = async () => {
        setLoading(true);
        const { data, error } = await api
            .from('categories')
            .select(`
                *,
                parent:parent_id (name)
            `)
            .eq('project_id', projectId)
            .order('name');

        if (data) setCategories(data);
        setLoading(false);
    };

    const confirmDelete = async () => {
        if (!itemToDelete) return;

        const { error } = await api.from('categories').delete().eq('id', itemToDelete.id);
        if (error) {
            alert(t('categoryManager.deleteError', { message: error.message }));
        } else {
            fetchCategories();
        }
        setItemToDelete(null);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        const payload = {
            project_id: projectId,
            name: editingCategory.name,
            slug: editingCategory.slug,
            parent_id: editingCategory.parent_id || null
        };

        let error;
        if (editingCategory.id) {
            const { error: err } = await api.from('categories').update(payload).eq('id', editingCategory.id);
            error = err;
        } else {
            const { error: err } = await api.from('categories').insert([payload]);
            error = err;
        }

        if (error) {
            alert(t('categoryManager.saveError', { message: error.message }));
        } else {
            setEditingCategory(null);
            fetchCategories();
        }
    };

    const [expandedCategories, setExpandedCategories] = useState({});

    const toggleExpand = (id) => {
        setExpandedCategories(prev => ({ ...prev, [id]: !prev[id] }));
    };

    // Group categories into tree
    const categoryTree = React.useMemo(() => {
        const tree = [];
        const map = {};

        // Initialize map and root items
        categories.forEach(cat => {
            map[cat.id] = { ...cat, children: [] };
        });

        categories.forEach(cat => {
            if (cat.parent_id && map[cat.parent_id]) {
                map[cat.parent_id].children.push(map[cat.id]);
            } else {
                tree.push(map[cat.id]);
            }
        });

        return tree;
    }, [categories]);

    // Flat, filtered list used when a search term is active (tree rendering is
    // skipped in that case — see renderCategoryItem below).
    const filteredCategories = React.useMemo(() => {
        if (!searchTerm) return [];
        const term = searchTerm.toLowerCase();
        return categories.filter(c => c.name.toLowerCase().includes(term));
    }, [categories, searchTerm]);

    const renderCategoryItem = (category, level = 0) => {
        const hasChildren = category.children && category.children.length > 0;
        const isExpanded = expandedCategories[category.id] !== false; // Default expanded? Or default collapsed. Let's say default expanded for now or standard.

        // Filter check: if searching, flatten and show matches, or show tree if matches?
        // Simple search: if search term, just show filtered flat list.
        if (searchTerm) {
            // Logic handled by filteredCategories below, but tree rendering is harder with search.
            // If search is active, we might want to revert to flat table or filter tree.
            // For simplicity, if search is active, we use the flat table logic?
            // Or just hide the tree view.
            return null;
        }

        return (
            <React.Fragment key={category.id}>
                <div
                    className={`group flex items-center gap-3 p-3 border-b border-slate-100 hover:bg-slate-50 transition-colors ${level > 0 ? 'bg-slate-50/50' : 'bg-white'}`}
                    style={{ paddingLeft: `${level * 24 + 12}px` }}
                >
                    {/* Drag Handle (Visual only for now) */}
                    <div className="text-slate-300 cursor-grab active:cursor-grabbing">
                        <GripVertical className="w-4 h-4" />
                    </div>

                    {/* Expand Toggle */}
                    <div className="w-6 flex justify-center shrink-0">
                        {hasChildren ? (
                            <button
                                onClick={() => toggleExpand(category.id)}
                                className="text-slate-400 hover:text-blue-600 transition-colors"
                            >
                                {expandedCategories[category.id] ? (
                                    <ChevronDown className="w-4 h-4" />
                                ) : (
                                    <ChevronRight className="w-4 h-4" />
                                )}
                            </button>
                        ) : (
                            level > 0 && <CornerDownRight className="w-4 h-4 text-slate-300" />
                        )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 flex items-center justify-between">
                        <div className="flex flex-col">
                            <span className={`text-sm font-medium ${level === 0 ? 'text-slate-800' : 'text-slate-600'}`}>
                                {category.name}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">
                                /{category.slug}
                            </span>
                        </div>

                        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                                onClick={() => setEditingCategory({ name: '', slug: '', parent_id: category.id })}
                                className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-[5px] transition-colors"
                                title={t('categoryManager.addSubcategory')}
                            >
                                <Plus className="w-4 h-4" />
                            </button>
                            <button
                                onClick={() => setEditingCategory(category)}
                                className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-[5px] transition-colors"
                            >
                                <Edit className="w-4 h-4" />
                            </button>
                            <button
                                onClick={() => checkDependency(category)}
                                className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-[5px] transition-colors"
                            >
                                <Trash className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>

                {hasChildren && expandedCategories[category.id] && (
                    <div className="border-l-2 border-slate-100 ml-6">
                        {category.children.map(child => renderCategoryItem(child, level + 1))}
                    </div>
                )}
            </React.Fragment>
        );
    };

    const [restrictionModal, setRestrictionModal] = useState(null); // { isOpen: boolean, message: string }

    const checkDependency = async (category) => {
        // Check products
        const { count, error } = await api
            .from('products')
            .select('*', { count: 'exact', head: true })
            .eq('category_id', category.id);

        if (error) {
            console.error(error);
            return;
        }

        if (count > 0) {
            setRestrictionModal({
                isOpen: true,
                message: t('categoryManager.cannotDeleteMessage', { name: category.name, count })
            });
        } else {
            // Check subcategories (Optional but good UX)
            // If we want to prevent deleting parents with children:
            /*
            const { count: childCount } = await api
                .from('categories')
                .select('*', { count: 'exact', head: true })
                .eq('parent_id', category.id);

            if (childCount > 0) { ... same logic ... }
            */
            // User only requested "if it is in a product", but logically if delete parent, what happens to child?
            // For now, strict "product" check as requested.
            setItemToDelete(category);
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-xl font-bold text-slate-800">{t('categoryManager.title')}</h2>
                    <p className="text-slate-500">{t('categoryManager.subtitle')}</p>
                </div>
                <button
                    onClick={() => setEditingCategory({ name: '', slug: '', parent_id: '' })}
                    className="flex items-center gap-2 px-4 py-2 bg-[#1b98e0] text-white rounded-[5px] hover:bg-[#1683c2] transition-colors shadow-sm"
                >
                    <Plus className="w-4 h-4" /> {t('categoryManager.newButton')}
                </button>
            </div>

            {editingCategory && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-[5px] shadow-xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="flex items-center justify-between p-4 border-b border-slate-100">
                            <h3 className="font-bold text-slate-800">
                                {editingCategory.id ? t('categoryManager.editTitle') : t('categoryManager.newTitle')}
                            </h3>
                            <button onClick={() => setEditingCategory(null)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleSave} className="p-4 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">{t('common.name')}</label>
                                <input
                                    type="text"
                                    value={editingCategory.name}
                                    onChange={e => {
                                        const slug = e.target.value.toLowerCase()
                                            .normalize('NFD').replace(/[̀-ͯ]/g, '')
                                            .replace(/[^a-z0-9]+/g, '-')
                                            .replace(/(^-|-$)+/g, '');
                                        setEditingCategory(prev => ({ ...prev, name: e.target.value, slug: !prev.id ? slug : prev.slug }));
                                    }}
                                    className="w-full p-2 border border-slate-200 rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">{t('common.slug')}</label>
                                <input
                                    type="text"
                                    value={editingCategory.slug}
                                    onChange={e => setEditingCategory(prev => ({ ...prev, slug: e.target.value }))}
                                    className="w-full p-2 border border-slate-200 rounded-[5px] bg-slate-50 focus:ring-2 focus:ring-blue-500 outline-none font-mono text-sm"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">{t('categoryManager.parentLabel')}</label>
                                <select
                                    value={editingCategory.parent_id || ''}
                                    onChange={e => setEditingCategory(prev => ({ ...prev, parent_id: e.target.value }))}
                                    className="w-full p-2 border border-slate-200 rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none"
                                >
                                    <option value="">{t('categoryManager.parentNone')}</option>
                                    {categories
                                        .filter(c => c.id !== editingCategory.id) // Avoid self-parenting
                                        .map(c => (
                                            <option key={c.id} value={c.id}>{c.name}</option>
                                        ))}
                                </select>
                            </div>
                            <div className="pt-4 flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setEditingCategory(null)}
                                    className="px-4 py-2 text-slate-600 hover:bg-slate-50 rounded-[5px]"
                                >
                                    {t('common.cancel')}
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 bg-[#1b98e0] text-white rounded-[5px] hover:bg-[#1683c2]"
                                >
                                    {t('common.save')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <div className="bg-white rounded-[5px] border border-slate-200 shadow-sm overflow-hidden min-h-[400px]">
                <div className="p-4 border-b border-slate-100 flex gap-4 bg-slate-50/50">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                            type="text"
                            placeholder={t('categoryManager.searchPlaceholder')}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white"
                        />
                    </div>
                </div>

                {loading ? (
                    <div className="p-12 flex justify-center text-slate-400">
                        <LoadingSpinner />
                    </div>
                ) : (
                    <div className="divide-y divide-slate-100">
                        {searchTerm ? (
                            // Flat list for search results
                            filteredCategories.length > 0 ? (
                                filteredCategories.map(item => (
                                    <div key={item.id} className="p-3 flex items-center justify-between hover:bg-slate-50">
                                        <div className="flex flex-col">
                                            <span className="font-medium text-slate-800">{item.name}</span>
                                            {item.parent && <span className="text-xs text-slate-400">{t('categoryManager.parentPrefix')}{item.parent.name}</span>}
                                        </div>
                                        <div className="flex gap-2">
                                            <button onClick={() => setEditingCategory(item)} className="p-1.5 text-slate-400 hover:text-blue-600"><Edit className="w-4 h-4" /></button>
                                            <button onClick={() => checkDependency(item)} className="p-1.5 text-slate-400 hover:text-red-600"><Trash className="w-4 h-4" /></button>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="p-8 text-center text-slate-400">{t('categoryManager.noResults')}</div>
                            )
                        ) : (
                            // Tree view
                            categoryTree.length > 0 ? (
                                categoryTree.map(cat => (
                                    <React.Fragment key={cat.id}>
                                        {/* Force expand top level items initially if we want */}
                                        {renderCategoryItem(cat)}
                                    </React.Fragment>
                                ))
                            ) : (
                                <div className="p-12 text-center flex flex-col items-center justify-center text-slate-400">
                                    <FolderOpen className="w-12 h-12 mb-3 opacity-20" />
                                    <p>{t('categoryManager.emptyState')}</p>
                                    <button
                                        onClick={() => setEditingCategory({ name: '', slug: '', parent_id: '' })}
                                        className="mt-4 text-blue-600 hover:underline text-sm font-medium"
                                    >
                                        {t('categoryManager.createFirst')}
                                    </button>
                                </div>
                            )
                        )}
                    </div>
                )}
            </div>

            <ConfirmationModal
                isOpen={!!itemToDelete}
                onClose={() => setItemToDelete(null)}
                onConfirm={confirmDelete}
                title={t('categoryManager.deleteTitle')}
                message={t('categoryManager.deleteMessage', { name: itemToDelete?.name })}
                confirmText={t('common.delete')}
                cancelText={t('common.cancel')}
                type="danger"
            />

            {/* Restriction Modal */}
            <ConfirmationModal
                isOpen={!!restrictionModal}
                onClose={() => setRestrictionModal(null)}
                onConfirm={() => setRestrictionModal(null)}
                title={t('categoryManager.cannotDeleteTitle')}
                message={restrictionModal?.message}
                confirmText={t('common.understood')}
                cancelText={null}
                type="warning"
            />
        </div>
    );
};

export default CategoryManager;
