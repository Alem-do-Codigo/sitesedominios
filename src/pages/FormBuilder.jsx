import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { api } from '../lib/api';
import { ArrowLeft, Save, Share2, Settings, Plus, CheckCircle, AlertCircle, X } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragOverlay } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { FIELD_TYPES } from '../components/FormBuilder/FieldTypes';
import SortableField from '../components/FormBuilder/FormCanvasItem';
import PropertyPanel from '../components/FormBuilder/PropertyPanel';

// Generate simple ID
const generateId = () => Math.random().toString(36).substr(2, 9);

const FormBuilder = () => {
    const { formId } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const projectId = location.state?.projectId;
    const [loading, setLoading] = useState(true);
    const [form, setForm] = useState(null);
    const [saving, setSaving] = useState(false);

    // Initial state matching the schema
    const [schema, setSchema] = useState([]);
    const [settings, setSettings] = useState({});

    // Modals
    const [showSettings, setShowSettings] = useState(false);

    // Selection State
    const [selectedFieldId, setSelectedFieldId] = useState(null);
    const selectedField = schema.find(f => f.id === selectedFieldId);

    // Notification Toast
    const [notification, setNotification] = useState(null);
    const showNotification = (message, type = 'success') => {
        setNotification({ message, type });
        setTimeout(() => setNotification(null), 4000);
    };

    // Sensors for DnD
    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    useEffect(() => {
        fetchForm();
    }, [formId]);

    const fetchForm = async () => {
        try {
            setLoading(true);
            const { data, error } = await api
                .from('forms')
                .select('*')
                .eq('id', formId)
                .single();

            if (error) throw error;
            setForm(data);
            setSchema(data.schema || []);
            setSettings(data.settings || {});
        } catch (error) {
            console.error('Error fetching form:', error);
            navigate('/forms');
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const { error } = await api
                .from('forms')
                .update({
                    title: form.title,
                    description: form.description,
                    schema,
                    settings,
                    // Não existe fluxo separado de "publicar" pra formulários — salvar já
                    // deixa ele pronto pra uso (tanto embutido numa seção de Contato quanto
                    // no link público avulso, que exige is_published pra funcionar).
                    is_published: true,
                    updated_at: new Date()
                })
                .eq('id', formId);

            if (error) throw error;
            setForm(prev => ({ ...prev, is_published: true }));
            showNotification('Formulário salvo com sucesso!');
        } catch (error) {
            console.error('Error saving form:', error);
            showNotification('Erro ao salvar formulário', 'error');
        } finally {
            setSaving(false);
        }
    };

    // --- Actions ---

    const addField = (type) => {
        const fieldConfig = FIELD_TYPES.find(f => f.type === type);
        const newField = {
            id: generateId(),
            type,
            ...fieldConfig.defaultProps
        };
        setSchema([...schema, newField]);
        setSelectedFieldId(newField.id);
    };

    const updateField = (id, updates) => {
        setSchema(schema.map(f => f.id === id ? { ...f, ...updates } : f));
    };

    const deleteField = (id) => {
        setSchema(schema.filter(f => f.id !== id));
        if (selectedFieldId === id) setSelectedFieldId(null);
    };

    const duplicateField = (field) => {
        const newField = {
            ...field,
            id: generateId(),
            label: `${field.label} (Cópia)`
        };
        setSchema([...schema, newField]);
        setSelectedFieldId(newField.id);
    };

    // --- DnD Handlers ---
    const handleDragEnd = (event) => {
        const { active, over } = event;
        if (active.id !== over.id) {
            setSchema((items) => {
                const oldIndex = items.findIndex(i => i.id === active.id);
                const newIndex = items.findIndex(i => i.id === over.id);
                return arrayMove(items, oldIndex, newIndex);
            });
        }
    };

    const handleBack = () => {
        if (projectId) {
            navigate(`/project/${projectId}`, { state: { activeTab: 'forms' } });
        } else {
            navigate(-1);
        }
    };

    if (loading) return <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900"><LoadingSpinner /></div>;

    return (
        <div className="h-screen flex flex-col bg-slate-50 dark:bg-slate-900 overflow-hidden text-slate-800 dark:text-white">
            {/* Top Bar */}
            <header className="h-14 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between px-4 z-10 shrink-0">
                <div className="flex items-center gap-4">
                    <button onClick={handleBack} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors">
                        <ArrowLeft className="w-5 h-5 text-slate-500 dark:text-slate-400" />
                    </button>
                    <div>
                        <h1 className="font-semibold text-sm md:text-base truncate max-w-[200px]">{form.title}</h1>
                        <span className="text-xs text-slate-400 flex items-center gap-1">
                            {saving ? 'Salvando...' : 'Salvo'}
                        </span>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setShowSettings(true)}
                        className="px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-[5px] text-slate-600 dark:text-slate-300 text-sm font-medium transition-colors"
                    >
                        Configurações
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-[5px] text-sm font-medium transition-colors flex items-center gap-2 disabled:opacity-70"
                    >
                        <Save className="w-4 h-4" />
                        Salvar
                    </button>
                </div>
            </header>

            {/* Main Workspace */}
            <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
            >
                <div className="flex-1 flex overflow-hidden">
                    {/* Left Sidebar: Toolbox */}
                    <aside className="w-[280px] bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 flex flex-col overflow-y-auto">
                        <div className="p-4 border-b border-slate-100 dark:border-slate-700">
                            <h2 className="text-xs font-bold uppercase text-slate-400 tracking-wider mb-4">Elementos</h2>
                            <div className="grid grid-cols-2 gap-2">
                                {FIELD_TYPES.map((field) => (
                                    <button
                                        key={field.type}
                                        onClick={() => addField(field.type)}
                                        className="p-3 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-[5px] cursor-pointer hover:border-purple-500 hover:shadow-sm transition-all flex flex-col items-center gap-2 h-20 justify-center group"
                                    >
                                        <field.icon size={20} className="text-slate-500 group-hover:text-purple-600 dark:text-slate-400 dark:group-hover:text-purple-400" />
                                        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">{field.label}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    </aside>

                    {/* Center: Canvas */}
                    <main className="flex-1 bg-slate-100 dark:bg-slate-900 overflow-y-auto p-8 flex justify-center" onClick={() => setSelectedFieldId(null)}>
                        <div
                            className="w-full max-w-2xl min-h-[500px] bg-white dark:bg-slate-800 rounded-[5px] shadow-sm border border-slate-200 dark:border-slate-700 p-8 h-fit pb-32"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="text-center mb-8 border-b border-dashed border-slate-200 dark:border-slate-700 pb-8 hover:bg-slate-50 dark:hover:bg-slate-700/50 cursor-pointer rounded-[5px] p-4 -mx-4 transition-colors" onClick={() => setShowSettings(true)}>
                                <h2 className="text-3xl font-bold text-slate-800 dark:text-white mb-2">{form.title}</h2>
                                <p className="text-slate-500 dark:text-slate-400">{form.description || 'Adicione uma descrição'}</p>
                            </div>

                            <div className="space-y-4">
                                <SortableContext
                                    items={schema.map(f => f.id)}
                                    strategy={verticalListSortingStrategy}
                                >
                                    {schema.length === 0 ? (
                                        <div className="h-40 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-[5px] flex flex-col items-center justify-center text-slate-400 text-sm gap-4">
                                            <p>Seu formulário está vazio</p>
                                            <p className="text-xs bg-slate-100 dark:bg-slate-700 px-3 py-1 rounded-[5px]">Clique nos elementos à esquerda para adicionar</p>
                                        </div>
                                    ) : (
                                        schema.map((field, index) => (
                                            <SortableField
                                                key={field.id}
                                                field={field}
                                                index={index}
                                                isSelected={selectedFieldId === field.id}
                                                onSelect={(f) => setSelectedFieldId(f.id)}
                                                onDelete={deleteField}
                                                onDuplicate={duplicateField}
                                            />
                                        ))
                                    )}
                                </SortableContext>
                            </div>
                        </div>
                    </main>

                    {/* Right Sidebar: Properties */}
                    <aside className="w-[300px] bg-white dark:bg-slate-800 border-l border-slate-200 dark:border-slate-700 flex flex-col">
                        <PropertyPanel
                            field={selectedField}
                            onChange={updateField}
                            onDelete={deleteField}
                            onDuplicate={duplicateField}
                        />
                    </aside>
                </div>
            </DndContext>

            {/* Settings Modal */}
            {showSettings && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div className="bg-white dark:bg-slate-800 rounded-[5px] shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-200">
                        <div className="p-6 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center">
                            <h2 className="text-lg font-bold text-slate-800 dark:text-white">Configurações do Formulário</h2>
                            <button onClick={() => setShowSettings(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                                <span className="sr-only">Fechar</span>
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
                            {/* General */}
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Título do Formulário</label>
                                    <input
                                        type="text"
                                        value={form.title}
                                        onChange={(e) => setForm({ ...form, title: e.target.value })}
                                        className="w-full px-3 py-2 border border-slate-200 rounded-[5px] dark:bg-slate-900 dark:border-slate-700 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Descrição</label>
                                    <textarea
                                        value={form.description || ''}
                                        onChange={(e) => setForm({ ...form, description: e.target.value })}
                                        className="w-full px-3 py-2 border border-slate-200 rounded-[5px] dark:bg-slate-900 dark:border-slate-700 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none h-24"
                                    />
                                </div>
                            </div>

                            <hr className="border-slate-100 dark:border-slate-700" />

                            {/* Submission Settings */}
                            <div className="space-y-4">
                                <h3 className="text-sm font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider">Envio</h3>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Texto do Botão</label>
                                    <input
                                        type="text"
                                        value={settings.submitText || 'Enviar'}
                                        onChange={(e) => setSettings({ ...settings, submitText: e.target.value })}
                                        className="w-full px-3 py-2 border border-slate-200 rounded-[5px] dark:bg-slate-900 dark:border-slate-700 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Mensagem de Sucesso</label>
                                    <textarea
                                        value={settings.successMessage || 'Sua resposta foi enviada com sucesso.'}
                                        onChange={(e) => setSettings({ ...settings, successMessage: e.target.value })}
                                        className="w-full px-3 py-2 border border-slate-200 rounded-[5px] dark:bg-slate-900 dark:border-slate-700 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none h-20"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Redirecionar após envio (URL)</label>
                                    <input
                                        type="url"
                                        placeholder="https://..."
                                        value={settings.redirectUrl || ''}
                                        onChange={(e) => setSettings({ ...settings, redirectUrl: e.target.value })}
                                        className="w-full px-3 py-2 border border-slate-200 rounded-[5px] dark:bg-slate-900 dark:border-slate-700 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none"
                                    />
                                </div>
                            </div>

                            <hr className="border-slate-100 dark:border-slate-700" />

                            {/* Integrations */}
                            <div className="space-y-4">
                                <h3 className="text-sm font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider">Integrações</h3>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">E-mail de Notificação</label>
                                    <input
                                        type="email"
                                        placeholder="voce@exemplo.com"
                                        value={settings.notifyEmail || ''}
                                        onChange={(e) => setSettings({ ...settings, notifyEmail: e.target.value })}
                                        className="w-full px-3 py-2 border border-slate-200 rounded-[5px] dark:bg-slate-900 dark:border-slate-700 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none"
                                    />
                                    <p className="text-xs text-slate-400 mt-1">Avisaremos este e-mail a cada nova resposta recebida.</p>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Webhook URL</label>
                                    <input
                                        type="url"
                                        placeholder="https://hooks.zapier.com/..."
                                        value={settings.webhookUrl || ''}
                                        onChange={(e) => setSettings({ ...settings, webhookUrl: e.target.value })}
                                        className="w-full px-3 py-2 border border-slate-200 rounded-[5px] dark:bg-slate-900 dark:border-slate-700 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none"
                                    />
                                    <p className="text-xs text-slate-400 mt-1">Enviaremos um POST com o JSON dos dados para esta URL após cada envio.</p>
                                </div>
                            </div>
                        </div>

                        <div className="p-6 border-t border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 flex justify-end">
                            <button
                                onClick={() => setShowSettings(false)}
                                className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-[5px] transition-colors"
                            >
                                Concluído
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Floating Notification Toast */}
            {notification && (
                <div className={`fixed top-6 right-6 z-[99999] flex items-center gap-3 px-6 py-4 rounded-[5px] shadow-2xl bg-white dark:bg-slate-800 border animate-in fade-in slide-in-from-right-4 duration-300 ${
                    notification.type === 'success'
                        ? 'border-green-100 dark:border-green-900/30 text-green-800 dark:text-green-200'
                        : 'border-red-100 dark:border-red-900/30 text-red-800 dark:text-red-200'
                }`}>
                    {notification.type === 'success' ? (
                        <div className="p-2 rounded-full bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400">
                            <CheckCircle className="w-5 h-5" />
                        </div>
                    ) : (
                        <div className="p-2 rounded-full bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400">
                            <AlertCircle className="w-5 h-5" />
                        </div>
                    )}
                    <span className="text-sm font-semibold">{notification.message}</span>
                    <button
                        onClick={() => setNotification(null)}
                        className="ml-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
            )}
        </div>
    );
};

export default FormBuilder;
