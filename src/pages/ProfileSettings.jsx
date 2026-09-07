import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { User, Phone, Save, Upload, Sun, Moon, Languages } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import LanguageSwitcher from '../components/LanguageSwitcher';
import PanelLayout from '../components/PanelLayout';
import { useLanguage } from '../context/LanguageContext';

const ProfileSettings = () => {
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState(null);

    // Form Data
    const [formData, setFormData] = useState({
        full_name: '',
        phone: '',
        avatar_url: ''
    });

    const { theme } = useTheme();
    const { language } = useLanguage();

    useEffect(() => {
        if (user) {
            setFormData({
                full_name: user.full_name || '',
                phone: user.phone || '',
                avatar_url: user.avatar_url || ''
            });
        }
    }, [user]);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage(null);

        try {
            const { error } = await api
                .from('profiles')
                .update({
                    full_name: formData.full_name,
                    phone: formData.phone,
                    avatar_url: formData.avatar_url
                })
                .eq('id', user.id);

            if (error) throw error;
            setMessage({ type: 'success', text: 'Perfil atualizado com sucesso!' });

        } catch (error) {
            console.error('Error updating profile:', error);
            setMessage({ type: 'error', text: 'Erro ao atualizar perfil.' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <PanelLayout>
            <div className="mx-auto max-w-3xl">
                <header className="panel-page-header">
                    <div>
                        <h1 className="panel-title">Minha Conta</h1>
                        <p className="panel-subtitle mt-1">Gerencie seus dados e preferências</p>
                    </div>
                </header>

                <div className="panel-card overflow-hidden text-slate-900 dark:text-white">

                    <div className="p-8 grid gap-10">
                        {/* Section 1: Meus Dados */}
                        <section>
                            <h2 className="text-lg font-semibold text-slate-800 dark:text-white mb-6 flex items-center gap-2">
                                <User className="text-blue-500" size={20} />
                                Meus Dados
                            </h2>

                            <form onSubmit={handleSave} className="space-y-6 max-w-lg">
                                <div>
                                    <label htmlFor="profile-full-name" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nome Completo</label>
                                    <input
                                        id="profile-full-name"
                                        type="text"
                                        name="full_name"
                                        value={formData.full_name}
                                        onChange={handleInputChange}
                                        className="panel-input w-full"
                                    />
                                </div>

                                <div>
                                    <label htmlFor="profile-phone" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Telefone / Celular</label>
                                    <div className="relative">
                                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500" />
                                        <input
                                            id="profile-phone"
                                            type="tel"
                                            name="phone"
                                            value={formData.phone}
                                            onChange={handleInputChange}
                                            className="panel-input w-full pl-10"
                                            placeholder="(00) 00000-0000"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="profile-avatar-url" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">URL do Avatar (Imagem)</label>
                                    <div className="relative">
                                        <Upload className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500" />
                                        <input
                                            id="profile-avatar-url"
                                            type="text"
                                            name="avatar_url"
                                            value={formData.avatar_url}
                                            onChange={handleInputChange}
                                            className="panel-input w-full pl-10"
                                            placeholder="https://..."
                                        />
                                    </div>
                                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Cole a URL de uma imagem pública para usar como foto de perfil.</p>
                                </div>

                                {message && (
                                    <div role={message.type === 'error' ? 'alert' : 'status'} className={`p-3 rounded-[5px] text-sm ${message.type === 'success' ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400' : 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400'}`}>
                                        {message.text}
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="panel-button panel-button-primary"
                                >
                                    {loading ? 'Salvando...' : (
                                        <>
                                            <Save size={18} />
                                            Salvar Alterações
                                        </>
                                    )}
                                </button>
                            </form>
                        </section>

                        <div className="border-t border-slate-100 dark:border-slate-700"></div>

                        {/* Section: Aparência */}
                        <section>
                            <h2 className="text-lg font-semibold text-slate-800 dark:text-white mb-6 flex items-center gap-2">
                                {theme === 'light' ? <Sun className="text-orange-500" size={20} /> : <Moon className="text-blue-500" size={20} />}
                                Aparência
                            </h2>

                            <div className="flex items-center justify-between gap-4 rounded-[5px] border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900">
                                <div>
                                    <h3 className="font-medium text-slate-900 dark:text-white">Tema do Sistema</h3>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">Alternar entre modo claro e escuro.</p>
                                </div>
                                <ThemeToggle />
                            </div>
                        </section>

                        <div className="border-t border-slate-100 dark:border-slate-700"></div>

                        {/* Section: Idioma */}
                        <section>
                            <h2 className="text-lg font-semibold text-slate-800 dark:text-white mb-6 flex items-center gap-2">
                                <Languages className="text-blue-500" size={20} />
                                Idioma
                            </h2>

                            <div className="flex items-center justify-between gap-4 rounded-[5px] border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900">
                                <div>
                                    <h3 className="font-medium text-slate-900 dark:text-white">Idioma do Painel</h3>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                        {language === 'pt-PT' ? 'Português (Portugal)' : 'Português (Brasil)'}
                                    </p>
                                </div>
                                <LanguageSwitcher />
                            </div>
                        </section>

                    </div>
                </div>
            </div>
        </PanelLayout>
    );
};

export default ProfileSettings;
