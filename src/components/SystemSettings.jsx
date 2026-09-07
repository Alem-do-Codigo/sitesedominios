import React, { useState } from 'react';
import { useTheme } from '../context/ThemeContext';
import { Save, CheckCircle, AlertCircle, Sun, Moon, Monitor, Clock } from 'lucide-react';
import LoadingSpinner from './LoadingSpinner';

const AUTOSAVE_KEY = 'blokix_autosave';

const loadAutoSave = () => {
    try {
        return JSON.parse(localStorage.getItem(AUTOSAVE_KEY) || '{"enabled":true,"interval":2}');
    } catch {
        return { enabled: true, interval: 2 };
    }
};

const SystemSettings = ({ onUpdate }) => {
    const [loading, setLoading] = useState(false);
    const [autoSave, setAutoSave] = useState(loadAutoSave);

    const { theme, toggleTheme } = useTheme();
    const [notification, setNotification] = useState(null);

    const showNotification = (message, type = 'success') => {
        setNotification({ message, type });
        setTimeout(() => setNotification(null), 4000);
    };

    // Digitar livremente (inclusive apagar tudo pra reescrever, ex: apagar "2" pra
    // digitar "10") não pode forçar o valor de volta pra 2 a cada tecla — só clampamos
    // pro intervalo válido (1-60) quando o campo perde o foco ou ao salvar. Caso
    // contrário o campo "pisca" pra 2 assim que fica vazio e atrapalha a digitação,
    // que é exatamente o sintoma "o auto-save volta pra 2 sozinho".
    const handleIntervalChange = (e) => {
        const raw = e.target.value;
        if (raw === '') {
            setAutoSave(prev => ({ ...prev, interval: '' }));
            return;
        }
        const parsed = parseInt(raw, 10);
        if (Number.isNaN(parsed)) return;
        setAutoSave(prev => ({ ...prev, interval: parsed }));
    };

    const handleIntervalBlur = () => {
        setAutoSave(prev => ({ ...prev, interval: Math.max(1, Math.min(60, parseInt(prev.interval, 10) || 2)) }));
    };

    const handleSave = (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const toPersist = { ...autoSave, interval: Math.max(1, Math.min(60, parseInt(autoSave.interval, 10) || 2)) };
            localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(toPersist));
            setAutoSave(toPersist);

            if (onUpdate) onUpdate();
            showNotification('Configurações de sistema salvas!', 'success');
        } catch (error) {
            console.error('Error saving system settings:', error);
            showNotification('Erro ao salvar: ' + error.message, 'error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="relative space-y-8 max-w-4xl animate-in fade-in slide-in-from-bottom-4 duration-500 text-slate-900 dark:text-white transition-colors duration-200">
            {/* Custom Notification Toast */}
            {notification && (
                <div className={`fixed top-6 right-6 z-[200] flex items-center gap-3 px-5 py-3 rounded-[5px] shadow-2xl border animate-in fade-in slide-in-from-right-8 duration-300 ${
                    notification.type === 'success'
                        ? 'bg-white border-green-100 text-green-800'
                        : 'bg-white border-red-100 text-red-800'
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

            {/* Main Card */}
            <div className="bg-white dark:bg-slate-800 rounded-[5px] shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden transition-colors duration-200">
                <div className="p-8 border-b border-slate-100 dark:border-slate-700">
                    <div className="flex items-center gap-4 mb-6">
                        <div className="bg-[#1b98e0] p-3 rounded-[5px] text-white">
                            <Monitor className="w-6 h-6" />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Ajustes do Sistema</h2>
                            <p className="text-slate-500 dark:text-slate-400 mt-1">
                                Gerencie as preferências de interface do painel administrativo.
                            </p>
                        </div>
                    </div>

                    {/* Tema Section */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-6 border-t border-slate-100 dark:border-slate-700">
                        <div className="flex items-center gap-4">
                            <div className={`p-3 rounded-[5px] ${theme === 'light' ? 'bg-orange-100 text-orange-600' : 'bg-indigo-900 text-indigo-300'}`}>
                                {theme === 'light' ? <Sun className="w-6 h-6" /> : <Moon className="w-6 h-6" />}
                            </div>
                            <div>
                                <h3 className="text-lg font-bold text-slate-800 dark:text-white">Aparência do Painel</h3>
                                <p className="text-slate-500 dark:text-slate-400 text-sm">
                                    Escolha entre o modo claro ou escuro para sua interface.
                                </p>
                            </div>
                        </div>

                        <button
                            onClick={toggleTheme}
                            className={`relative inline-flex h-9 w-16 shrink-0 items-center rounded-full transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${theme === 'dark' ? 'bg-indigo-600' : 'bg-slate-200'}`}
                        >
                            <span className="sr-only">Alternar tema</span>
                            <div className={`${theme === 'dark' ? 'translate-x-8 bg-indigo-950' : 'translate-x-1 bg-white'} flex h-7 w-7 transform items-center justify-center rounded-full shadow-md transition-all duration-300 ease-in-out`}>
                                {theme === 'dark' ? (
                                    <Moon size={14} className="text-indigo-300 fill-indigo-300" />
                                ) : (
                                    <Sun size={14} className="text-orange-500 fill-orange-500" />
                                )}
                            </div>
                        </button>
                    </div>

                    {/* Auto-save Section */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-6 border-t border-slate-100 dark:border-slate-700">
                        <div className="flex items-center gap-4">
                            <div className={`p-3 rounded-[5px] ${autoSave.enabled ? 'bg-green-100 text-green-600' : 'bg-slate-100 text-slate-400 dark:bg-slate-700 dark:text-slate-500'}`}>
                                <Clock className="w-6 h-6" />
                            </div>
                            <div>
                                <h3 className="text-lg font-bold text-slate-800 dark:text-white">Auto-save do Editor</h3>
                                <p className="text-slate-500 dark:text-slate-400 text-sm">
                                    Salva automaticamente suas edições em intervalos regulares.
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 flex-shrink-0">
                            {autoSave.enabled && (
                                <div className="flex items-center gap-2">
                                    <span className="text-sm text-slate-500 dark:text-slate-400 whitespace-nowrap">A cada</span>
                                    <input
                                        type="number"
                                        min="1"
                                        max="60"
                                        value={autoSave.interval}
                                        onChange={handleIntervalChange}
                                        onBlur={handleIntervalBlur}
                                        className="w-16 px-2 py-1.5 border border-slate-200 dark:border-slate-600 rounded-[5px] text-center text-sm font-semibold bg-white dark:bg-slate-700 text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                    <span className="text-sm text-slate-500 dark:text-slate-400">min</span>
                                </div>
                            )}

                            <button
                                type="button"
                                onClick={() => setAutoSave(prev => ({ ...prev, enabled: !prev.enabled }))}
                                className={`relative inline-flex h-9 w-16 shrink-0 items-center rounded-full transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-[#1b98e0] focus:ring-offset-2 ${autoSave.enabled ? 'bg-[#1b98e0]' : 'bg-slate-200 dark:bg-slate-600'}`}
                            >
                                <span className="sr-only">Ativar auto-save</span>
                                <div className={`${autoSave.enabled ? 'translate-x-8' : 'translate-x-1'} h-7 w-7 transform rounded-full bg-white shadow-md transition-all duration-300 ease-in-out`} />
                            </button>
                        </div>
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

export default SystemSettings;
