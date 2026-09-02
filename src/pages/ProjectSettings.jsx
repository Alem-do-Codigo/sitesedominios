import React, { useState, useEffect } from 'react';
import { useTheme } from '../context/ThemeContext';
import { api, API_BASE_URL } from '../lib/api';
import { Save, Server, CheckCircle, AlertCircle, Database, Globe, ShieldCheck, Zap, Image as ImageIcon, X, Target, Cookie, FileText, MessageCircle } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import ColorInput from '../components/ColorInput';
import RichTextEditor from '../components/RichTextEditor';

const DEFAULT_COOKIE_CONSENT = {
    enabled: false,
    iconUrl: '',
    bgColor: '#0f172a',
    borderColor: '#f5b400',
    textColor: '#ffffff',
    linkColor: '#f5b400',
    buttonBgColor: '#f5b400',
    buttonTextColor: '#1e293b',
    policyLinkUrl: '',
};

const DEFAULT_WHATSAPP_WIDGET = {
    enabled: false,
    phone: '',
    iconUrl: '',
    message: '',
};

const Switch = ({ checked, onChange, label }) => (
    <label className="flex items-center gap-2 cursor-pointer flex-shrink-0 select-none">
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            onClick={() => onChange(!checked)}
            className={`inline-flex h-6 w-11 items-center rounded-full p-0.5 transition-colors ${checked ? 'bg-[#1b98e0]' : 'bg-slate-300 dark:bg-slate-600'}`}
        >
            <span
                className={`h-5 w-5 rounded-full bg-white transition-transform ${checked ? 'translate-x-5' : 'translate-x-0'}`}
            />
        </button>
        {label && <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">{label}</span>}
    </label>
);

const ProjectSettings = ({ project, onUpdate, openMediaPicker }) => {
    const [loading, setLoading] = useState(false);
    const [testLoading, setTestLoading] = useState({ db: false });
    const [testResult, setTestResult] = useState({ db: null });

    const [formData, setFormData] = useState({
        domain: project?.domain || '',
        db_host: project?.db_host || '',
        db_user: project?.db_user || '',
        db_password: project?.db_password || '',
        db_name: project?.db_name || '',
        db_port: project?.db_port || '3306',
        favicon: project?.favicon || '',
        meta_pixel_id: project?.meta_pixel_id || '',
        cookie_consent: { ...DEFAULT_COOKIE_CONSENT, ...(project?.cookie_consent || {}) },
        privacy_policy_content: project?.privacy_policy_content || '',
        terms_of_use_content: project?.terms_of_use_content || '',
        cookie_policy_content: project?.cookie_policy_content || '',
        custom_legal_title: project?.custom_legal_title || 'Texto Personalizável',
        custom_legal_content: project?.custom_legal_content || '',
        legal_link_color: project?.legal_link_color || '',
        whatsapp_widget: { ...DEFAULT_WHATSAPP_WIDGET, ...(project?.whatsapp_widget || {}) },
    });

    const { theme, toggleTheme } = useTheme();

    // Update local state when project prop changes (important for first load and after save)
    useEffect(() => {
        if (project) {
            setFormData({
                domain: project.domain || '',
                db_host: project.db_host || '',
                db_user: project.db_user || '',
                db_password: project.db_password || '',
                db_name: project.db_name || '',
                db_port: project.db_port || '3306',
                favicon: project.favicon || '',
                meta_pixel_id: project.meta_pixel_id || '',
                cookie_consent: { ...DEFAULT_COOKIE_CONSENT, ...(project.cookie_consent || {}) },
                privacy_policy_content: project.privacy_policy_content || '',
                terms_of_use_content: project.terms_of_use_content || '',
                cookie_policy_content: project.cookie_policy_content || '',
                custom_legal_title: project.custom_legal_title || 'Texto Personalizável',
                custom_legal_content: project.custom_legal_content || '',
                legal_link_color: project.legal_link_color || '',
                whatsapp_widget: { ...DEFAULT_WHATSAPP_WIDGET, ...(project.whatsapp_widget || {}) },
            });
        }
    }, [project]);

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    };

    const handleCookieChange = (field, value) => {
        setFormData(prev => ({ ...prev, cookie_consent: { ...prev.cookie_consent, [field]: value } }));
    };

    const handleWhatsappChange = (field, value) => {
        setFormData(prev => ({ ...prev, whatsapp_widget: { ...prev.whatsapp_widget, [field]: value } }));
    };

    const [notification, setNotification] = useState(null);

    const showNotification = (message, type = 'success') => {
        setNotification({ message, type });
        setTimeout(() => setNotification(null), 4000);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const { error } = await api
                .from('projects')
                .update(formData)
                .eq('id', project.id);

            if (error) throw error;
            if (onUpdate) onUpdate();
            showNotification('Configurações salvas com sucesso!', 'success');
        } catch (error) {
            console.error('Error saving settings:', error);
            showNotification('Erro ao salvar: ' + error.message, 'error');
        } finally {
            setLoading(false);
        }
    };

    // FTP foi removido, teste não aplicável mais

    const testDB = async () => {
        setTestLoading(prev => ({ ...prev, db: true }));
        setTestResult(prev => ({ ...prev, db: null }));
        try {
            const response = await fetch(`${API_BASE_URL}/api/db/test`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    host: formData.db_host,
                    user: formData.db_user,
                    password: formData.db_password,
                    database: formData.db_name,
                    port: formData.db_port
                })
            });
            const result = await response.json();
            setTestResult(prev => ({
                ...prev,
                db: { success: result.success, message: result.message }
            }));
        } catch (error) {
            setTestResult(prev => ({
                ...prev,
                db: { success: false, message: 'Erro na requisição ao servidor.' }
            }));
        } finally {
            setTestLoading(prev => ({ ...prev, db: false }));
        }
    };

    const isConfigured = !!formData.domain;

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

            {/* Header / Intro */}
            <div className="bg-white dark:bg-slate-800 rounded-[5px] shadow-sm border border-slate-200 dark:border-slate-700 p-8 transition-colors duration-200">
                <div className="flex items-start gap-4">
                    <div className="bg-[#1b98e0] p-3 rounded-[5px] text-white">
                        <Globe className="w-6 h-6" />
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Domínio do Site</h2>
                        <p className="text-slate-500 dark:text-slate-400 mt-1">
                            Configure o domínio que apontará para este projeto.
                            Esta configuração é <strong>obrigatória</strong> para que o site seja publicado.
                            Para alterar o domínio, entre em contato com o suporte técnico.
                        </p>
                    </div>
                </div>

                {!isConfigured && (
                    <div className="mt-6 flex items-center gap-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 p-4 rounded-[5px] text-amber-800 dark:text-amber-200 text-sm">
                        <AlertCircle className="w-5 h-5 flex-shrink-0" />
                        <p>Atenção: Você precisa preencher o Domínio abaixo antes de publicar.</p>
                    </div>
                )}

                {/* Integrated Domain Form Fields */}
                <div className="mt-8 pt-8 border-t border-slate-100 dark:border-slate-700">
                    <div className="space-y-4 max-w-lg">
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Domínio Personalizado</label>
                            <input
                                type="text" name="domain" value={formData.domain} disabled readOnly
                                placeholder="ex: meudominio.com.br"
                                title="Para alterar o domínio, entre em contato com o suporte técnico."
                                className="w-full px-4 py-2.5 rounded-[5px] border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-not-allowed outline-none"
                            />
                            <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">Lembre-se de apontar o DNS (Tipo A) do seu domínio para o IP do nosso servidor.</p>
                            <p className="text-xs text-slate-400 dark:text-slate-500">Para alterar o domínio, entre em contato com o suporte técnico.</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-[5px] shadow-sm border border-slate-200 dark:border-slate-700 p-8 transition-colors duration-200">
                <div className="flex items-center gap-3 mb-6">
                    <div className="bg-white dark:bg-slate-900 p-2 rounded-[5px] shadow-sm border border-slate-100 dark:border-slate-700">
                        <ImageIcon className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                    </div>
                    <h3 className="font-bold text-slate-800 dark:text-white">Favicon do Site</h3>
                </div>
                
                <div className="flex items-center gap-6">
                    <div className="w-16 h-16 bg-slate-50 dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-700 rounded-[5px] flex items-center justify-center overflow-hidden flex-shrink-0">
                        {formData.favicon ? (
                            <img src={formData.favicon} alt="Favicon Preview" className="w-full h-full object-contain" />
                        ) : (
                            <ImageIcon className="w-6 h-6 text-slate-300 dark:text-slate-600" />
                        )}
                    </div>
                    
                    <div className="flex-1 space-y-2">
                        <div className="flex gap-2">
                            <button
                                type="button"
                                onClick={() => openMediaPicker((url) => setFormData(prev => ({ ...prev, favicon: url })))}
                                className="px-4 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-[5px] text-sm font-semibold transition-all"
                            >
                                Escolher Imagem
                            </button>
                            {formData.favicon && (
                                <button
                                    type="button"
                                    onClick={() => setFormData(prev => ({ ...prev, favicon: '' }))}
                                    className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-[5px] transition-all"
                                    title="Remover favicon"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            )}
                        </div>
                        <p className="text-xs text-slate-400 dark:text-slate-500">Recomendado: 32x32px ou 16x16px (PNG ou ICO).</p>
                    </div>
                </div>
            </div>

            {/* Meta Pixel do Facebook */}
            <div className="bg-white dark:bg-slate-800 rounded-[5px] shadow-sm border border-slate-200 dark:border-slate-700 p-8 transition-colors duration-200">
                <div className="flex items-start gap-4 mb-6">
                    <div className="bg-[#1b98e0] p-3 rounded-[5px] text-white flex-shrink-0">
                        <Target className="w-6 h-6" />
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-slate-800 dark:text-white">Meta Pixel (Facebook/Instagram)</h3>
                        <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">
                            Cole aqui apenas o <strong>ID numérico</strong> do seu Pixel. O código de rastreamento será injetado automaticamente em todas as páginas publicadas, habilitando o evento <strong>PageView</strong> global.
                        </p>
                    </div>
                </div>

                <div className="space-y-4 max-w-lg">
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">ID do Pixel do Meta</label>
                        <input
                            type="text"
                            name="meta_pixel_id"
                            value={formData.meta_pixel_id}
                            onChange={handleChange}
                            placeholder="Ex: 123456789012345"
                            className="w-full px-4 py-2.5 rounded-[5px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:border-blue-500 focus:ring-4 focus:ring-blue-50/50 dark:focus:ring-blue-900/20 transition-all outline-none font-mono"
                        />
                        <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">
                            Encontre o ID no Gerenciador de Eventos do Meta &rarr; Fontes de Dados &rarr; seu Pixel.
                        </p>
                    </div>

                    {formData.meta_pixel_id && (
                        <div className="flex items-start gap-2 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-[5px] p-3 text-green-800 dark:text-green-200 text-xs">
                            <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                            <p>Pixel <strong>{formData.meta_pixel_id}</strong> será injetado em todas as páginas na próxima publicação. Para eventos específicos por página (Lead, Purchase), use a aba <strong>Scripts</strong> nas configurações de cada página.</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Aviso de Cookies (LGPD) */}
            <div className="bg-white dark:bg-slate-800 rounded-[5px] shadow-sm border border-slate-200 dark:border-slate-700 p-8 transition-colors duration-200">
                <div className="flex items-start gap-4 mb-6">
                    <div className="bg-amber-500 p-3 rounded-[5px] text-white flex-shrink-0">
                        <Cookie className="w-6 h-6" />
                    </div>
                    <div className="flex-1">
                        <div className="flex items-center justify-between gap-4">
                            <h3 className="text-xl font-bold text-slate-800 dark:text-white">Aviso de Cookies (LGPD)</h3>
                            <Switch
                                checked={formData.cookie_consent.enabled}
                                onChange={(v) => handleCookieChange('enabled', v)}
                                label="Ativado"
                            />
                        </div>
                        <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">
                            O aviso aparece uma vez para cada visitante do site publicado. Após aceitar, some e fica apenas um ícone flutuante no canto da tela, que reabre o aviso se clicado.
                        </p>
                    </div>
                </div>

                <div className="space-y-6 max-w-2xl">
                    <div className="flex items-center gap-6">
                        <div className="w-16 h-16 bg-slate-50 dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-700 rounded-[5px] flex items-center justify-center overflow-hidden flex-shrink-0">
                            {formData.cookie_consent.iconUrl ? (
                                <img src={formData.cookie_consent.iconUrl} alt="Ícone de Cookies" className="w-full h-full object-contain" />
                            ) : (
                                <Cookie className="w-6 h-6 text-slate-300 dark:text-slate-600" />
                            )}
                        </div>
                        <div className="flex-1 space-y-2">
                            <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Ícone do Aviso</label>
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={() => openMediaPicker((url) => handleCookieChange('iconUrl', url))}
                                    className="px-4 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-[5px] text-sm font-semibold transition-all"
                                >
                                    Escolher Imagem
                                </button>
                                {formData.cookie_consent.iconUrl && (
                                    <button
                                        type="button"
                                        onClick={() => handleCookieChange('iconUrl', '')}
                                        className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-[5px] transition-all"
                                        title="Remover ícone"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                            <p className="text-xs text-slate-400 dark:text-slate-500">Se não escolher uma imagem, usamos um ícone de cookie padrão.</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        <ColorInput label="Cor de Fundo" value={formData.cookie_consent.bgColor} onChange={(c) => handleCookieChange('bgColor', c)} />
                        <ColorInput label="Cor da Borda" value={formData.cookie_consent.borderColor} onChange={(c) => handleCookieChange('borderColor', c)} />
                        <ColorInput label="Cor do Texto" value={formData.cookie_consent.textColor} onChange={(c) => handleCookieChange('textColor', c)} />
                        <ColorInput label="Cor do Link" value={formData.cookie_consent.linkColor} onChange={(c) => handleCookieChange('linkColor', c)} />
                        <ColorInput label="Fundo do Botão" value={formData.cookie_consent.buttonBgColor} onChange={(c) => handleCookieChange('buttonBgColor', c)} />
                        <ColorInput label="Texto do Botão" value={formData.cookie_consent.buttonTextColor} onChange={(c) => handleCookieChange('buttonTextColor', c)} />
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Link da Política de Cookies</label>
                        <input
                            type="text"
                            value={formData.cookie_consent.policyLinkUrl}
                            onChange={(e) => handleCookieChange('policyLinkUrl', e.target.value)}
                            placeholder="Ex: https://meusite.com.br/politica-de-cookies.html"
                            className="w-full px-4 py-2.5 rounded-[5px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:border-blue-500 focus:ring-4 focus:ring-blue-50/50 dark:focus:ring-blue-900/20 transition-all outline-none"
                        />
                        <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">
                            URL para onde o link "Política de Cookies" do aviso irá apontar.
                        </p>
                    </div>
                </div>
            </div>

            {/* Botão Flutuante do WhatsApp */}
            <div className="bg-white dark:bg-slate-800 rounded-[5px] shadow-sm border border-slate-200 dark:border-slate-700 p-8 transition-colors duration-200">
                <div className="flex items-start gap-4 mb-6">
                    <div className="bg-green-500 p-3 rounded-[5px] text-white flex-shrink-0">
                        <MessageCircle className="w-6 h-6" />
                    </div>
                    <div className="flex-1">
                        <div className="flex items-center justify-between gap-4">
                            <h3 className="text-xl font-bold text-slate-800 dark:text-white">Atendimento via WhatsApp</h3>
                            <Switch
                                checked={formData.whatsapp_widget.enabled}
                                onChange={(v) => handleWhatsappChange('enabled', v)}
                                label="Ativado"
                            />
                        </div>
                        <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">
                            Exibe um botão flutuante no canto direito de todas as páginas publicadas, que abre uma conversa no WhatsApp com o número informado.
                        </p>
                    </div>
                </div>

                <div className="space-y-6 max-w-2xl">
                    <div className="flex items-center gap-6">
                        <div className="w-16 h-16 bg-slate-50 dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-700 rounded-[5px] flex items-center justify-center overflow-hidden flex-shrink-0">
                            {formData.whatsapp_widget.iconUrl ? (
                                <img src={formData.whatsapp_widget.iconUrl} alt="Ícone do WhatsApp" className="w-full h-full object-contain" />
                            ) : (
                                <MessageCircle className="w-6 h-6 text-slate-300 dark:text-slate-600" />
                            )}
                        </div>
                        <div className="flex-1 space-y-2">
                            <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Ícone do Botão</label>
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={() => openMediaPicker((url) => handleWhatsappChange('iconUrl', url))}
                                    className="px-4 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-[5px] text-sm font-semibold transition-all"
                                >
                                    Escolher Imagem
                                </button>
                                {formData.whatsapp_widget.iconUrl && (
                                    <button
                                        type="button"
                                        onClick={() => handleWhatsappChange('iconUrl', '')}
                                        className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-[5px] transition-all"
                                        title="Remover ícone"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                            <p className="text-xs text-slate-400 dark:text-slate-500">Se não escolher uma imagem, usamos o ícone padrão do WhatsApp.</p>
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Número do WhatsApp</label>
                        <input
                            type="text"
                            value={formData.whatsapp_widget.phone}
                            onChange={(e) => handleWhatsappChange('phone', e.target.value)}
                            placeholder="Ex: 55 11 91234-5678"
                            className="w-full max-w-sm px-4 py-2.5 rounded-[5px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:border-blue-500 focus:ring-4 focus:ring-blue-50/50 dark:focus:ring-blue-900/20 transition-all outline-none"
                        />
                        <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">
                            Informe com o código do país (Ex: 55 para Brasil), DDD e número. Apenas os números importam, pode formatar como quiser.
                        </p>
                    </div>

                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Mensagem Padrão</label>
                        <input
                            type="text"
                            value={formData.whatsapp_widget.message}
                            onChange={(e) => handleWhatsappChange('message', e.target.value)}
                            placeholder="Ex: Olá! Vim através do site e gostaria de mais informações."
                            className="w-full max-w-sm px-4 py-2.5 rounded-[5px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:border-blue-500 focus:ring-4 focus:ring-blue-50/50 dark:focus:ring-blue-900/20 transition-all outline-none"
                        />
                        <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">
                            Texto que já vem preenchido quando o visitante clica no botão e abre a conversa no WhatsApp.
                        </p>
                    </div>
                </div>
            </div>

            {/* Textos Legais */}
            <div className="bg-white dark:bg-slate-800 rounded-[5px] shadow-sm border border-slate-200 dark:border-slate-700 p-8 transition-colors duration-200">
                <div className="flex items-start gap-4 mb-6">
                    <div className="bg-indigo-600 p-3 rounded-[5px] text-white flex-shrink-0">
                        <FileText className="w-6 h-6" />
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-slate-800 dark:text-white">Textos Legais</h3>
                        <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">
                            Conteúdo da Política de Privacidade, Termos de Uso e um texto personalizável. Esses textos poderão ser exibidos no site através de seções de Texto Personalizado.
                        </p>
                    </div>
                </div>

                <div className="space-y-8">
                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Política de Privacidade</label>
                        <RichTextEditor
                            value={formData.privacy_policy_content}
                            onChange={(html) => setFormData(prev => ({ ...prev, privacy_policy_content: html }))}
                        />
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Termos de Uso</label>
                        <RichTextEditor
                            value={formData.terms_of_use_content}
                            onChange={(html) => setFormData(prev => ({ ...prev, terms_of_use_content: html }))}
                        />
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Política de Cookies</label>
                        <RichTextEditor
                            value={formData.cookie_policy_content}
                            onChange={(html) => setFormData(prev => ({ ...prev, cookie_policy_content: html }))}
                        />
                    </div>

                    <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Título do Texto Personalizável</label>
                        <input
                            type="text"
                            name="custom_legal_title"
                            value={formData.custom_legal_title}
                            onChange={handleChange}
                            placeholder="Ex: Política de Trocas e Devoluções"
                            className="w-full max-w-lg px-4 py-2.5 rounded-[5px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:border-blue-500 focus:ring-4 focus:ring-blue-50/50 dark:focus:ring-blue-900/20 transition-all outline-none"
                        />
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Conteúdo Personalizável</label>
                        <RichTextEditor
                            value={formData.custom_legal_content}
                            onChange={(html) => setFormData(prev => ({ ...prev, custom_legal_content: html }))}
                        />
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-700 max-w-xs">
                        <ColorInput
                            label="Cor dos Links"
                            value={formData.legal_link_color}
                            onChange={(v) => setFormData(prev => ({ ...prev, legal_link_color: v }))}
                        />
                        <p className="text-xs text-slate-400 dark:text-slate-500 -mt-1.5">
                            Aplicada aos links dentro desses textos quando exibidos no site (ex: no popup de Política/Termos do formulário de contato).
                        </p>
                    </div>
                </div>
            </div>

            <form onSubmit={handleSave}>
                {/* Save Button Bar */}
                <div className="flex justify-end gap-3 mt-4">
                    <button
                        type="submit" disabled={loading}
                        className="flex items-center gap-2 px-8 py-3 bg-[#1b98e0] text-white rounded-[5px] hover:bg-[#1683c2] transition-all font-bold disabled:opacity-50"
                    >
                        {loading ? <LoadingSpinner size="sm" /> : <Save className="w-5 h-5" />}
                        Salvar
                    </button>
                </div>
            </form>
        </div>
    );
};

export default ProjectSettings;
