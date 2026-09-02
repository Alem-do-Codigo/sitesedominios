import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Trash2, GripVertical, Copy } from 'lucide-react';
import { getFieldConfig } from './FieldTypes';

const SortableField = ({ field, index, isSelected, onSelect, onDelete, onDuplicate }) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging
    } = useSortable({ id: field.id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
    };

    const config = getFieldConfig(field.type);
    const Icon = config?.icon;

    return (
        <div
            ref={setNodeRef}
            style={style}
            onClick={(e) => {
                e.preventDefault(); // Prevent standard label clicks
                onSelect(field);
            }}
            className={`
                group relative mb-4 p-4 rounded-[5px] border-2 transition-all cursor-pointer bg-white dark:bg-slate-800
                ${isSelected
                    ? 'border-purple-500 shadow-md ring-1 ring-purple-500/20'
                    : 'border-slate-200 dark:border-slate-700 hover:border-purple-300 dark:hover:border-slate-600'
                }
            `}
        >
            {/* Drag Handle */}
            <div
                {...attributes}
                {...listeners}
                className="absolute left-2 top-1/2 -translate-y-1/2 p-2 text-slate-300 hover:text-slate-600 cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity"
            >
                <GripVertical size={20} />
            </div>

            <div className="pl-8 pr-12">
                {/* Field Header */}
                <div className="flex items-center gap-2 mb-2 pointer-events-none">
                    {Icon && <Icon size={16} className="text-slate-400" />}
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                        {field.label}
                        {field.required && <span className="text-red-500 ml-1">*</span>}
                    </label>
                </div>

                {/* Field Preview (Non-interactive) */}
                <div className="pointer-events-none opacity-80">
                    {field.type === 'text' && <input type="text" placeholder={field.placeholder} disabled className="w-full px-3 py-2 border border-slate-300 rounded-[5px] bg-slate-50 dark:bg-slate-900 dark:border-slate-700" />}
                    {field.type === 'email' && <input type="email" placeholder={field.placeholder} disabled className="w-full px-3 py-2 border border-slate-300 rounded-[5px] bg-slate-50 dark:bg-slate-900 dark:border-slate-700" />}
                    {field.type === 'textarea' && <textarea placeholder={field.placeholder} disabled className="w-full px-3 py-2 border border-slate-300 rounded-[5px] bg-slate-50 dark:bg-slate-900 dark:border-slate-700 h-20" />}
                    {field.type === 'select' && (
                        <select disabled className="w-full px-3 py-2 border border-slate-300 rounded-[5px] bg-slate-50 dark:bg-slate-900 dark:border-slate-700">
                            <option>{field.placeholder || 'Selecione...'}</option>
                        </select>
                    )}
                    {(field.type === 'radio' || field.type === 'checkbox') && (
                        <div className="space-y-2">
                            {field.options?.map((opt, i) => (
                                <div key={i} className="flex items-center gap-2">
                                    <div className={`w-4 h-4 border border-slate-300 rounded-[5px] ${field.type === 'radio' ? 'rounded-full' : 'rounded-[5px]'}`}></div>
                                    <span className="text-sm text-slate-600 dark:text-slate-400">{opt.label}</span>
                                </div>
                            ))}
                        </div>
                    )}
                    {field.type === 'file' && (
                        <div className="border border-dashed border-slate-300 rounded-[5px] p-4 text-center text-slate-400 text-sm">
                            Clique ou arraste para fazer upload
                        </div>
                    )}
                </div>
            </div>

            {/* Actions (Top right) */}
            <div className="absolute right-2 top-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                    onClick={(e) => { e.stopPropagation(); onDuplicate(field); }}
                    className="p-1.5 text-slate-400 hover:text-blue-500 hover:bg-blue-50 rounded-[5px]"
                    title="Duplicar"
                >
                    <Copy size={16} />
                </button>
                <button
                    onClick={(e) => { e.stopPropagation(); onDelete(field.id); }}
                    className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-[5px]"
                    title="Excluir"
                >
                    <Trash2 size={16} />
                </button>
            </div>
        </div>
    );
};

export default SortableField;
