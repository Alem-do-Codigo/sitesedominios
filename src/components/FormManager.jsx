import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { Plus, FileText, Calendar, Trash2, Edit2 } from 'lucide-react';
import LoadingSpinner from './LoadingSpinner';

const FormManager = ({ projectId }) => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [forms, setForms] = useState([]);
    const [loading, setLoading] = useState(true);
    const [creating, setCreating] = useState(false);

    const [deleteModal, setDeleteModal] = useState({ show: false, formId: null });

    const fetchForms = useCallback(async () => {
        try {
            setLoading(true);
            const { data, error } = await api
                .from('forms')
                .select('*')
                .eq('project_id', projectId)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setForms(data || []);
        } catch (error) {
            console.error('Error fetching forms:', error.message);
        } finally {
            setLoading(false);
        }
    }, [projectId]);

    useEffect(() => {
        if (user) fetchForms();
    }, [user, fetchForms]);

    const handleCreateForm = async () => {
        setCreating(true);
        try {
            const newForm = {
                project_id: projectId,
                title: 'Novo Formulário Sem Título',
                schema: [],
                settings: {}
            };

            const { data, error } = await api
                .from('forms')
                .insert([newForm])
                .select()
                .single();

            if (error) throw error;
            navigate(`/forms/builder/${data.id}`, { state: { projectId } });
        } catch (error) {
            console.error('Error creating form:', error.message);
            alert('Erro ao criar formulário');
        } finally {
            setCreating(false);
        }
    };

    const handleDeleteClick = (e, id) => {
        e.stopPropagation();
        setDeleteModal({ show: true, formId: id });
    };

    const confirmDelete = async () => {
        if (!deleteModal.formId) return;

        try {
            const { error } = await api
                .from('forms')
                .delete()
                .eq('id', deleteModal.formId);

            if (error) throw error;
            setForms(prev => prev.filter(f => f.id !== deleteModal.formId));
        } catch (error) {
            console.error('Error deleting form:', error.message);
            alert('Erro ao excluir formulário');
        } finally {
            setDeleteModal({ show: false, formId: null });
        }
    };

    return (
        <div className="max-w-6xl">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Meus Formulários</h2>
                    <p className="text-slate-500 dark:text-slate-400 mt-1">Gerencie seus formulários de captura e pesquisas.</p>
                </div>
                <button
                    onClick={handleCreateForm}
                    disabled={creating}
                    className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-[5px] shadow-sm flex items-center gap-2 transition-all disabled:opacity-70"
                >
                    {creating ? <LoadingSpinner size="sm" /> : <Plus className="w-5 h-5" />}
                    Criar Formulário
                </button>
            </div>

            {loading ? (
                <div className="flex justify-center py-20">
                    <LoadingSpinner />
                </div>
            ) : forms.length === 0 ? (
                <div className="text-center py-20 bg-white dark:bg-slate-800 rounded-[5px] shadow-sm border border-slate-200 dark:border-slate-700 border-dashed">
                    <div className="bg-purple-50 dark:bg-slate-700 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                        <FileText className="w-8 h-8 text-purple-600 dark:text-purple-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-2">Nenhum formulário criado</h3>
                    <p className="text-slate-500 dark:text-slate-400 mb-6">Comece criando seu primeiro formulário personalizado.</p>
                    <button
                        onClick={handleCreateForm}
                        className="text-purple-600 dark:text-purple-400 font-medium hover:underline"
                    >
                        Criar agora
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {forms.map(form => (
                        <div
                            key={form.id}
                            onClick={() => navigate(`/forms/builder/${form.id}`, { state: { projectId } })}
                            className="bg-white dark:bg-slate-800 rounded-[5px] shadow-sm border border-slate-200 dark:border-slate-700 p-6 cursor-pointer hover:shadow-md hover:border-purple-300 dark:hover:border-purple-500 transition-all group relative"
                        >
                            <div className="flex justify-between items-start mb-4">
                                <div className="p-3 bg-purple-50 dark:bg-slate-700 rounded-[5px] group-hover:bg-purple-100 dark:group-hover:bg-slate-600 transition-colors">
                                    <FileText className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                                </div>
                                <div className="flex gap-2" onClick={e => e.stopPropagation()}>
                                    <button
                                        onClick={() => navigate(`/forms/builder/${form.id}`, { state: { projectId } })}
                                        className="p-1.5 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-[5px]"
                                        title="Editar"
                                    >
                                        <Edit2 className="w-4 h-4" />
                                    </button>
                                    <button
                                        onClick={(e) => handleDeleteClick(e, form.id)}
                                        className="p-1.5 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-[5px]"
                                        title="Excluir"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>

                            <h3 className="font-semibold text-slate-800 dark:text-white text-lg mb-1 truncate">{form.title}</h3>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4 line-clamp-2">{form.description || 'Sem descrição'}</p>

                            <div className="flex items-center gap-4 text-xs text-slate-400 dark:text-slate-500 mt-auto pt-4 border-t border-slate-100 dark:border-slate-700">
                                <div className="flex items-center gap-1">
                                    <Calendar className="w-3 h-3" />
                                    {new Date(form.created_at).toLocaleDateString()}
                                </div>
                                <div className={`px-2 py-0.5 rounded-full ${form.is_published ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400'}`}>
                                    {form.is_published ? 'Publicado' : 'Rascunho'}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {deleteModal.show && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white dark:bg-slate-800 rounded-[5px] shadow-2xl w-full max-w-sm p-6 relative animate-in zoom-in-95 duration-200">
                        <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-2">Excluir Formulário?</h3>
                        <p className="text-slate-500 dark:text-slate-400 mb-6">Esta ação não pode ser desfeita. Todos os dados e respostas serão perdidos.</p>

                        <div className="flex justify-end gap-3">
                            <button
                                onClick={() => setDeleteModal({ show: false, formId: null })}
                                className="px-4 py-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700 rounded-[5px] font-medium transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={confirmDelete}
                                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-[5px] font-medium transition-colors"
                            >
                                Sim, excluir
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default FormManager;
