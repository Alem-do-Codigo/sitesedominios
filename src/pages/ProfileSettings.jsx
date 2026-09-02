import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { User, Phone, Save, Trash2, AlertTriangle, Upload, ArrowLeft, Sun, Moon, Languages } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import ThemeToggle from '../components/ThemeToggle';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { useLanguage } from '../context/LanguageContext';

const ProfileSettings = () => {
    const { user, signOut, refreshUser } = useAuth();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState(null);

    // Form Data
    const [formData, setFormData] = useState({
        full_name: '',
        phone: '',
        avatar_url: ''
    });

    const [modalOpen, setModalOpen] = useState(false);
    const [deleteLoading, setDeleteLoading] = useState(false);
    const { theme, toggleTheme } = useTheme();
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
                    avatar_url: formData.avatar_url,
                    updated_at: new Date()
                })
                .eq('id', user.id);

            if (error) throw error;
            setMessage({ type: 'success', text: 'Perfil atualizado com sucesso!' });

            // Refresh auth context without reloading
            if (refreshUser) {
                await refreshUser();
            }

        } catch (error) {
            console.error('Error updating profile:', error);
            setMessage({ type: 'error', text: 'Erro ao atualizar perfil.' });
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteAccount = async () => {
        setDeleteLoading(true);
        try {
            // 1. Delete all projects (will cascade to pages and menus if configured, else manual)
            // Ideally schema has CASCADE on pages/menus from projects. 
            // We'll delete projects where user_id = user.id
            const { error: projectError } = await api
                .from('projects')
                .delete()
                .eq('user_id', user.id);

            if (projectError) throw projectError;

            // 2. Delete Profile Row (or wipe it if we can't delete)
            const { error: profileError } = await api
                .from('profiles')
                .delete()
                .eq('id', user.id);

            if (profileError) throw profileError;

            // 3. Sign Out
            await signOut();
            navigate('/login');
            alert('Sua conta foi excluída com sucesso.');

        } catch (error) {
            console.error('Error deleting account:', error);
            alert('Erro ao excluir conta: ' + error.message);
        } finally {
            setDeleteLoading(false);
            setModalOpen(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-900 py-12 px-4 sm:px-6 lg:px-8 transition-colors duration-200">
            <div className="max-w-3xl mx-auto">
                <div className="mb-6">
                    <Link to="/dashboard" className="flex items-center text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors gap-2 cursor-pointer w-fit">
                        <ArrowLeft size={20} />
                        <span>Voltar ao Dashboard</span>
                    </Link>
                </div>

                <div className="bg-white dark:bg-slate-800 rounded-[5px] shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden text-slate-900 dark:text-white transition-colors duration-200">
                    <div className="border-b border-slate-100 dark:border-slate-700 px-8 py-6">
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Minha Conta</h1>
                        <p className="text-slate-500 dark:text-slate-400 mt-1">Gerencie seus dados e preferências</p>
                    </div>

                    <div className="p-8 grid gap-10">
                        {/* Section 1: Meus Dados */}
                        <section>
                            <h2 className="text-lg font-semibold text-slate-800 dark:text-white mb-6 flex items-center gap-2">
                                <User className="text-blue-500" size={20} />
                                Meus Dados
                            </h2>

                            <form onSubmit={handleSave} className="space-y-6 max-w-lg">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nome Completo</label>
                                    <input
                                        type="text"
                                        name="full_name"
                                        value={formData.full_name}
                                        onChange={handleInputChange}
                                        className="w-full px-4 py-2 rounded-[5px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Telefone / Celular</label>
                                    <div className="relative">
                                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500" />
                                        <input
                                            type="tel"
                                            name="phone"
                                            value={formData.phone}
                                            onChange={handleInputChange}
                                            className="w-full pl-10 pr-4 py-2 rounded-[5px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                                            placeholder="(00) 00000-0000"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">URL do Avatar (Imagem)</label>
                                    <div className="relative">
                                        <Upload className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500" />
                                        <input
                                            type="text"
                                            name="avatar_url"
                                            value={formData.avatar_url}
                                            onChange={handleInputChange}
                                            className="w-full pl-10 pr-4 py-2 rounded-[5px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                                            placeholder="https://..."
                                        />
                                    </div>
                                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Cole a URL de uma imagem pública para usar como foto de perfil.</p>
                                </div>

                                {message && (
                                    <div className={`p-3 rounded-[5px] text-sm ${message.type === 'success' ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400' : 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400'}`}>
                                        {message.text}
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="px-6 py-2 bg-[#1b98e0] hover:bg-[#1683c2] text-white rounded-[5px] font-medium transition-all shadow-sm flex items-center gap-2 disabled:opacity-70"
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

                            <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-[5px] transition-colors duration-200">
                                <div>
                                    <h3 className="font-medium text-slate-900 dark:text-white">Tema do Sistema</h3>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">Alternar entre modo claro e escuro.</p>
                                </div>
                                <button
                                    onClick={toggleTheme}
                                    className="focus:outline-none"
                                >
                                    <ThemeToggle />
                                </button>
                            </div>
                        </section>

                        <div className="border-t border-slate-100 dark:border-slate-700"></div>

                        {/* Section: Idioma */}
                        <section>
                            <h2 className="text-lg font-semibold text-slate-800 dark:text-white mb-6 flex items-center gap-2">
                                <Languages className="text-blue-500" size={20} />
                                Idioma
                            </h2>

                            <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-[5px] transition-colors duration-200">
                                <div>
                                    <h3 className="font-medium text-slate-900 dark:text-white">Idioma do Painel</h3>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                        {language === 'pt-PT' ? 'Português (Portugal)' : 'Português (Brasil)'}
                                    </p>
                                </div>
                                <LanguageSwitcher />
                            </div>
                        </section>

                        <div className="border-t border-slate-100 dark:border-slate-700"></div>

                        {/* Section 2: Excluir Conta */}
                        <section>
                            <h2 className="text-lg font-semibold text-red-600 dark:text-red-500 mb-2 flex items-center gap-2">
                                <AlertTriangle size={20} />
                                Zona de Perigo
                            </h2>
                            <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">Ações irreversíveis relacionadas à sua conta.</p>

                            <div className="bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/20 rounded-[5px] p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                                <div>
                                    <h3 className="font-medium text-red-900 dark:text-red-400">Excluir Conta</h3>
                                    <p className="text-sm text-red-700 dark:text-red-500/80 mt-1">
                                        Isso apagará permanentemente todos os seus projetos, páginas e dados pessoais. <br />
                                        <span className="font-bold">Não é possível desfazer esta ação.</span>
                                    </p>
                                </div>
                                <button
                                    onClick={() => setModalOpen(true)}
                                    className="px-4 py-2 bg-white dark:bg-slate-800 border border-red-200 dark:border-red-900/30 text-red-600 dark:text-red-500 hover:bg-red-600 dark:hover:bg-red-600 hover:text-white dark:hover:text-white rounded-[5px] font-medium transition-colors text-sm whitespace-nowrap shadow-sm"
                                >
                                    Excluir minha conta
                                </button>
                            </div>
                        </section>
                    </div>
                </div>
            </div>

            {/* Confirmation Modal */}
            {modalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div className="bg-white dark:bg-slate-800 rounded-[5px] shadow-2xl w-full max-w-md p-6 animate-in fade-in zoom-in duration-200 border border-slate-100 dark:border-slate-700">
                        <div className="text-center">
                            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30 mb-4">
                                <Trash2 className="h-8 w-8 text-red-600 dark:text-red-500" />
                            </div>
                            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Tem certeza absoluta?</h3>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
                                Esta ação não pode ser desfeita. Isso excluirá permanentemente sua conta e removerá todos os seus dados dos nossos servidores.
                            </p>
                        </div>
                        <div className="mt-8 flex gap-3">
                            <button
                                type="button"
                                disabled={deleteLoading}
                                onClick={() => setModalOpen(false)}
                                className="flex-1 px-4 py-2 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium rounded-[5px] hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                disabled={deleteLoading}
                                onClick={handleDeleteAccount}
                                className="flex-1 px-4 py-2 bg-red-600 text-white font-medium rounded-[5px] hover:bg-red-700 transition-colors flex items-center justify-center gap-2"
                            >
                                {deleteLoading ? 'Excluindo...' : 'Sim, excluir tudo'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProfileSettings;
