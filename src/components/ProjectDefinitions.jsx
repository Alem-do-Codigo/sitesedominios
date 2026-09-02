import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Palette, Plus, Save, CheckCircle, AlertCircle, Trash2, Type } from 'lucide-react';
import LoadingSpinner from './LoadingSpinner';

const ProjectDefinitions = ({ project, onUpdate }) => {
    const [loading, setLoading] = useState(false);
    const [notification, setNotification] = useState(null);
    const [colors, setColors] = useState(['', '', '', '', '', '', '', '']);
    const [primaryFont, setPrimaryFont] = useState('Roboto');
    const [secondaryFont, setSecondaryFont] = useState('Roboto');

    const FONT_OPTIONS = [
        'Inter', 'Roboto', 'Open Sans', 'Montserrat', 'Poppins', 
        'Playfair Display', 'Lora', 'Oswald', 'Merriweather'
    ];

    useEffect(() => {
        if (project) {
            if (project.project_colors && Array.isArray(project.project_colors)) {
                const pColors = [...project.project_colors];
                while(pColors.length < 8) pColors.push('');
                setColors(pColors.slice(0, 8));
            }
            if (project.primary_font) setPrimaryFont(project.primary_font);
            if (project.secondary_font) setSecondaryFont(project.secondary_font);
        }
    }, [project]);

    const showNotification = (message, type = 'success') => {
        setNotification({ message, type });
        setTimeout(() => setNotification(null), 4000);
    };

    const handleColorChange = (index, value) => {
        const newColors = [...colors];
        newColors[index] = value;
        setColors(newColors);
    };

    const handleSave = async () => {
        setLoading(true);
        try {
            const { error } = await api
                .from('projects')
                .update({ 
                    project_colors: colors,
                    primary_font: primaryFont,
                    secondary_font: secondaryFont
                })
                .eq('id', project.id);

            if (error) throw error;
            if (onUpdate) onUpdate();
            showNotification('Definições salvas com sucesso!', 'success');
        } catch (error) {
            console.error('Error saving project definitions:', error);
            showNotification('Erro ao salvar: ' + error.message, 'error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-4xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
            {/* Custom Notification Toast */}
            {notification && (
                <div className={`fixed top-6 right-6 z-[200] flex items-center gap-3 px-5 py-3 rounded-[5px] shadow-2xl border animate-in fade-in slide-in-from-right-8 duration-300 ${
                    notification.type === 'success' 
                        ? 'bg-white dark:bg-slate-800 border-green-100 dark:border-green-900/30 text-green-800 dark:text-green-200' 
                        : 'bg-white dark:bg-slate-800 border-red-100 dark:border-red-900/30 text-red-800 dark:text-red-200'
                }`}>
                    {notification.type === 'success' ? (
                        <div className="bg-green-100 p-1.5 rounded-full text-green-600">
                            <CheckCircle className="w-5 h-5" />
                        </div>
                    ) : (
                        <div className="bg-red-100 p-1.5 rounded-full text-red-600">
                            <AlertCircle className="w-5 h-5" />
                        </div>
                    )}
                    <span className="font-semibold text-sm">{notification.message}</span>
                </div>
            )}

            {/* Typography Section */}
            <div className="bg-white dark:bg-slate-800 rounded-[5px] shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden transition-colors">
                <div className="p-8 border-b border-slate-100 dark:border-slate-700 bg-slate-50/30 dark:bg-slate-900/50">
                    <div className="flex items-start gap-4">
                        <div className="bg-indigo-600 p-3 rounded-[5px] text-white">
                            <Type className="w-6 h-6" />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Tipografia do Projeto</h2>
                            <p className="text-slate-500 dark:text-slate-400 mt-1">
                                Defina as fontes principais do seu projeto. A fonte primária é ideal para títulos de grande destaque, 
                                enquanto a secundária garante legibilidade para textos longos e descrições.
                            </p>
                        </div>
                    </div>
                </div>

                <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Primary Font */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="bg-blue-50 dark:bg-blue-900/30 w-7 h-7 flex items-center justify-center rounded-full text-blue-600 dark:text-blue-400 flex-shrink-0">
                                <span className="font-black text-xs">P</span>
                            </div>
                            <label className="text-sm font-bold text-slate-800 dark:text-white">Fonte Primária (Títulos)</label>
                        </div>
                        <select 
                            value={primaryFont}
                            onChange={(e) => setPrimaryFont(e.target.value)}
                            className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-[5px] focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 dark:focus:ring-indigo-900/20 outline-none transition-all font-medium text-slate-700 dark:text-slate-200"
                        >
                            {FONT_OPTIONS.map(f => <option key={f} value={f}>{f}</option>)}
                        </select>
                        <p className="text-[11px] text-slate-400">Usada geralmente em títulos e cabeçalhos.</p>
                    </div>

                    {/* Secondary Font */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="bg-green-50 dark:bg-green-900/30 w-7 h-7 flex items-center justify-center rounded-full text-green-600 dark:text-green-400 flex-shrink-0">
                                <span className="font-black text-xs">S</span>
                            </div>
                            <label className="text-sm font-bold text-slate-800 dark:text-white">Fonte Secundária (Textos)</label>
                        </div>
                        <select 
                            value={secondaryFont}
                            onChange={(e) => setSecondaryFont(e.target.value)}
                            className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-[5px] focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 dark:focus:ring-indigo-900/20 outline-none transition-all font-medium text-slate-700 dark:text-slate-200"
                        >
                            {FONT_OPTIONS.map(f => <option key={f} value={f}>{f}</option>)}
                        </select>
                        <p className="text-[11px] text-slate-400">Usada em parágrafos, botões e descrições.</p>
                    </div>
                </div>
            </div>

            {/* Colors Section */}
            <div className="bg-white dark:bg-slate-800 rounded-[5px] shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden transition-colors">
                <div className="p-8 border-b border-slate-100 dark:border-slate-700 bg-slate-50/30 dark:bg-slate-900/50">
                    <div className="flex items-start gap-4">
                        <div className="bg-[#1b98e0] p-3 rounded-[5px] text-white">
                            <Palette className="w-6 h-6" />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Cores Padrão do Projeto</h2>
                            <p className="text-slate-500 dark:text-slate-400 mt-1">
                                Defina até 8 cores globais que estarão disponíveis como atalhos rápidos dentro do editor de páginas. 
                                Isso ajuda a manter a consistência visual em todo o site.
                            </p>
                        </div>
                    </div>
                </div>

                <div className="p-8">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                        {colors.map((color, idx) => (
                            <div key={idx} className="space-y-3">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Cor #{idx + 1}</label>
                                <div className="flex items-center gap-3">
                                    <div className="relative w-12 h-12 flex-shrink-0 group">
                                        <input 
                                            type="color"
                                            value={color || '#f1f5f9'}
                                            onChange={(e) => handleColorChange(idx, e.target.value)}
                                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                        />
                                        <div 
                                            className="w-full h-full rounded-full border-2 border-slate-100 dark:border-slate-700 shadow-sm transition-transform group-hover:scale-110"
                                            style={{ background: color || '#f1f5f9' }}
                                        >
                                            {!color && (
                                                <div className="w-full h-full flex items-center justify-center text-slate-300">
                                                    <Plus size={16} />
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex-1">
                                        <input 
                                            type="text"
                                            value={color || ''}
                                            onChange={(e) => handleColorChange(idx, e.target.value)}
                                            placeholder="#000000"
                                            className="w-full text-xs font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-[5px] px-2 py-1.5 focus:border-indigo-500 outline-none transition-all text-slate-700 dark:text-slate-200"
                                        />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="mt-12 flex items-center border-t border-slate-100 dark:border-slate-700 pt-8">
                        <button
                            onClick={() => setColors(['', '', '', '', '', '', '', ''])}
                            className="flex items-center gap-2 text-red-500 hover:text-red-600 text-sm font-bold transition-colors"
                        >
                            <Trash2 className="w-4 h-4" /> Limpar Todas
                        </button>
                    </div>
                </div>
            </div>

            {/* Save Button Bar */}
            <div className="flex justify-end gap-3">
                <button
                    onClick={handleSave}
                    disabled={loading}
                    className="flex items-center gap-2 px-8 py-3 bg-[#1b98e0] text-white rounded-[5px] hover:bg-[#1683c2] transition-all font-bold disabled:opacity-50"
                >
                    {loading ? <LoadingSpinner size="sm" /> : <Save className="w-5 h-5" />}
                    Salvar
                </button>
            </div>
        </div>
    );
};

export default ProjectDefinitions;
