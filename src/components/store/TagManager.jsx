import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../../lib/api';
import { Plus, Edit, Trash, X, Save, Search } from 'lucide-react';
import ConfirmationModal from '../ConfirmationModal';
import LoadingSpinner from '../LoadingSpinner';

const TagManager = ({ projectId }) => {
    const { t } = useTranslation();
    const [tags, setTags] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [editingTag, setEditingTag] = useState(null);
    const [itemToDelete, setItemToDelete] = useState(null);

    useEffect(() => {
        fetchTags();
    }, [projectId]);

    const fetchTags = async () => {
        setLoading(true);
        const { data, error } = await api
            .from('tags')
            .select('*')
            .eq('project_id', projectId)
            .order('name');

        if (data) setTags(data);
        setLoading(false);
    };

    const confirmDelete = async () => {
        if (!itemToDelete) return;

        const { error } = await api.from('tags').delete().eq('id', itemToDelete.id);
        if (error) {
            alert(t('tagManager.deleteError', { message: error.message }));
        } else {
            fetchTags();
        }
        setItemToDelete(null);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        const payload = {
            project_id: projectId,
            name: editingTag.name,
            slug: editingTag.slug,
            color: editingTag.color || '#0f172a'
        };

        let error;
        if (editingTag.id) {
            const { error: err } = await api.from('tags').update(payload).eq('id', editingTag.id);
            error = err;
        } else {
            const { error: err } = await api.from('tags').insert([payload]);
            error = err;
        }

        if (error) {
            alert(t('tagManager.saveError', { message: error.message }));
        } else {
            setEditingTag(null);
            fetchTags();
        }
    };

    const filteredTags = tags.filter(tag =>
        tag.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-xl font-bold text-slate-800">{t('tagManager.title')}</h2>
                    <p className="text-slate-500">{t('tagManager.subtitle')}</p>
                </div>
                <button
                    onClick={() => setEditingTag({ name: '', slug: '', color: '#0f172a' })}
                    className="flex items-center gap-2 px-4 py-2 bg-[#1b98e0] text-white rounded-[5px] hover:bg-[#1683c2] transition-colors shadow-sm"
                >
                    <Plus className="w-4 h-4" /> {t('tagManager.newButton')}
                </button>
            </div>

            {editingTag && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-[5px] shadow-xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="flex items-center justify-between p-4 border-b border-slate-100">
                            <h3 className="font-bold text-slate-800">
                                {editingTag.id ? t('tagManager.editTitle') : t('tagManager.newTitle')}
                            </h3>
                            <button onClick={() => setEditingTag(null)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleSave} className="p-4 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">{t('common.name')}</label>
                                <input
                                    type="text"
                                    value={editingTag.name}
                                    onChange={e => {
                                        const slug = e.target.value.toLowerCase()
                                            .normalize('NFD').replace(/[̀-ͯ]/g, '')
                                            .replace(/[^a-z0-9]+/g, '-')
                                            .replace(/(^-|-$)+/g, '');
                                        setEditingTag(prev => ({ ...prev, name: e.target.value, slug: !prev.id ? slug : prev.slug }));
                                    }}
                                    placeholder={t('tagManager.namePlaceholder')}
                                    className="w-full p-2 border border-slate-200 rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">{t('common.slug')}</label>
                                <input
                                    type="text"
                                    value={editingTag.slug}
                                    onChange={e => setEditingTag(prev => ({ ...prev, slug: e.target.value }))}
                                    className="w-full p-2 border border-slate-200 rounded-[5px] bg-slate-50 focus:ring-2 focus:ring-blue-500 outline-none font-mono text-sm"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">{t('tagManager.colorLabel')}</label>
                                <div className="flex items-center gap-3">
                                    <input
                                        type="color"
                                        value={editingTag.color || '#0f172a'}
                                        onChange={e => setEditingTag(prev => ({ ...prev, color: e.target.value }))}
                                        className="h-10 w-16 rounded-[5px] cursor-pointer bg-transparent border border-slate-200"
                                    />
                                    <span
                                        className="px-3 py-1 rounded-full text-xs font-bold text-white"
                                        style={{ backgroundColor: editingTag.color || '#0f172a' }}
                                    >
                                        {editingTag.name || t('tagManager.previewFallback')}
                                    </span>
                                </div>
                            </div>
                            <div className="pt-4 flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setEditingTag(null)}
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

            <div className="bg-white rounded-[5px] border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex gap-4">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                            type="text"
                            placeholder={t('tagManager.searchPlaceholder')}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-[5px] focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                        />
                    </div>
                </div>

                {loading ? (
                    <div className="p-12 flex justify-center text-slate-400">
                        <LoadingSpinner />
                    </div>
                ) : (
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-100">
                            <tr>
                                <th className="px-4 py-3">{t('tagManager.tableTag')}</th>
                                <th className="px-4 py-3">{t('common.slug')}</th>
                                <th className="px-4 py-3 text-right">{t('common.actions')}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filteredTags.length > 0 ? (
                                filteredTags.map(item => (
                                    <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                                        <td className="px-4 py-3">
                                            <span
                                                className="px-3 py-1 rounded-full text-xs font-bold text-white inline-block"
                                                style={{ backgroundColor: item.color || '#0f172a' }}
                                            >
                                                {item.name}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-slate-500 font-mono text-xs">{item.slug}</td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <button
                                                    onClick={() => setEditingTag(item)}
                                                    className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-[5px] transition-colors"
                                                >
                                                    <Edit className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => setItemToDelete(item)}
                                                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-[5px] transition-colors"
                                                >
                                                    <Trash className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="3" className="px-4 py-12 text-center text-slate-400">
                                        {t('tagManager.noResults')}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                )}
            </div>

            <ConfirmationModal
                isOpen={!!itemToDelete}
                onClose={() => setItemToDelete(null)}
                onConfirm={confirmDelete}
                title={t('tagManager.deleteTitle')}
                message={t('tagManager.deleteMessage', { name: itemToDelete?.name })}
                confirmText={t('common.delete')}
                cancelText={t('common.cancel')}
                type="danger"
            />
        </div>
    );
};

export default TagManager;
