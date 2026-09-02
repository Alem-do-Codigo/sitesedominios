import React from 'react';
import { Trash2, Copy, Plus, X } from 'lucide-react';

const PropertyPanel = ({ field, onChange, onDelete, onDuplicate }) => {
    if (!field) {
        return (
            <div className="p-6 text-center text-slate-400 mt-10">
                <p>Selecione um campo para editar suas propriedades.</p>
            </div>
        );
    }

    const handleChange = (key, value) => {
        onChange(field.id, { [key]: value });
    };

    const handleOptionChange = (index, key, value) => {
        const newOptions = [...(field.options || [])];
        newOptions[index] = { ...newOptions[index], [key]: value };
        handleChange('options', newOptions);
    };

    const addOption = () => {
        const newOptions = [...(field.options || []), { label: `Opção ${field.options?.length + 1 || 1}`, value: `opt${Date.now()}` }];
        handleChange('options', newOptions);
    };

    const removeOption = (index) => {
        const newOptions = field.options.filter((_, i) => i !== index);
        handleChange('options', newOptions);
    };

    return (
        <div className="flex flex-col h-full bg-white dark:bg-slate-800 border-l border-slate-200 dark:border-slate-700">
            <div className="p-4 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center">
                <h2 className="font-semibold text-slate-800 dark:text-white">Editar Campo</h2>
                <div className="flex gap-2">
                    <button onClick={() => onDuplicate(field)} className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-[5px] text-slate-500">
                        <Copy size={16} />
                    </button>
                    <button onClick={() => onDelete(field.id)} className="p-1.5 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-[5px] text-red-500">
                        <Trash2 size={16} />
                    </button>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-6">
                {/* Common Props */}
                <div className="space-y-3">
                    <div>
                        <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Rótulo (Label)</label>
                        <input
                            type="text"
                            value={field.label || ''}
                            onChange={(e) => handleChange('label', e.target.value)}
                            className="w-full px-3 py-2 border border-slate-200 rounded-[5px] text-sm focus:outline-none focus:border-purple-500 dark:bg-slate-900 dark:border-slate-700 dark:text-white"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Placeholder</label>
                        <input
                            type="text"
                            value={field.placeholder || ''}
                            onChange={(e) => handleChange('placeholder', e.target.value)}
                            className="w-full px-3 py-2 border border-slate-200 rounded-[5px] text-sm focus:outline-none focus:border-purple-500 dark:bg-slate-900 dark:border-slate-700 dark:text-white"
                        />
                    </div>
                </div>

                {/* Type Specific Props */}
                {['select', 'radio', 'checkbox'].includes(field.type) && (
                    <div>
                        <div className="flex justify-between items-center mb-2">
                            <label className="block text-xs font-semibold text-slate-500 uppercase">Opções</label>
                            <button onClick={addOption} className="text-xs text-purple-600 hover:text-purple-700 font-medium flex items-center gap-1">
                                <Plus size={12} /> Adicionar
                            </button>
                        </div>
                        <div className="space-y-2">
                            {field.options?.map((opt, idx) => (
                                <div key={idx} className="flex gap-2">
                                    <input
                                        type="text"
                                        value={opt.label}
                                        onChange={(e) => handleOptionChange(idx, 'label', e.target.value)}
                                        className="flex-1 px-2 py-1.5 border border-slate-200 rounded-[5px] text-sm focus:outline-none focus:border-purple-500 dark:bg-slate-900 dark:border-slate-700 dark:text-white"
                                        placeholder="Rótulo"
                                    />
                                    <button onClick={() => removeOption(idx)} className="text-slate-400 hover:text-red-500 p-1">
                                        <X size={14} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {field.type === 'file' && (
                    <div className="space-y-3">
                        <label className="block text-xs font-semibold text-slate-500 uppercase">Configurações de Arquivo</label>
                        <div>
                            <label className="block text-xs text-slate-400 mb-1">Tipos permitidos (ex: image/*, .pdf)</label>
                            <input
                                type="text"
                                value={field.accept || ''}
                                onChange={(e) => handleChange('accept', e.target.value)}
                                className="w-full px-3 py-2 border border-slate-200 rounded-[5px] text-sm focus:outline-none focus:border-purple-500 dark:bg-slate-900 dark:border-slate-700 dark:text-white"
                                placeholder="image/*"
                            />
                        </div>
                        <div>
                            <label className="block text-xs text-slate-400 mb-1">Tamanho Máximo (MB)</label>
                            <input
                                type="number"
                                value={field.maxSize || 5}
                                onChange={(e) => handleChange('maxSize', parseInt(e.target.value))}
                                className="w-full px-3 py-2 border border-slate-200 rounded-[5px] text-sm focus:outline-none focus:border-purple-500 dark:bg-slate-900 dark:border-slate-700 dark:text-white"
                            />
                        </div>
                    </div>
                )}

                {field.type === 'phone' && (
                    <div>
                        <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Máscara</label>
                        <input
                            type="text"
                            value={field.mask || ''}
                            onChange={(e) => handleChange('mask', e.target.value)}
                            className="w-full px-3 py-2 border border-slate-200 rounded-[5px] text-sm focus:outline-none focus:border-purple-500 dark:bg-slate-900 dark:border-slate-700 dark:text-white"
                            placeholder="(99) 99999-9999"
                        />
                    </div>
                )}

                <div className="border-t border-slate-100 dark:border-slate-700 pt-4">
                    <label className="flex items-center gap-2 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={field.required || false}
                            onChange={(e) => handleChange('required', e.target.checked)}
                            className="rounded-[5px] border-slate-300 text-purple-600 focus:ring-purple-500"
                        />
                        <span className="text-sm text-slate-700 dark:text-slate-300">Campo Obrigatório</span>
                    </label>
                </div>
            </div>
        </div>
    );
};

export default PropertyPanel;
