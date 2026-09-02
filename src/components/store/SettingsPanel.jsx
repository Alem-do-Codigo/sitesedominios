import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { Save, Eye, EyeOff, Store, ShoppingBag, CheckCircle, AlertCircle, Truck, CreditCard, MapPin, Plus, Trash2 } from 'lucide-react';
import LoadingSpinner from '../LoadingSpinner';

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

const inputClass = "w-full px-4 py-2.5 rounded-[5px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:border-blue-500 focus:ring-4 focus:ring-blue-50/50 dark:focus:ring-blue-900/20 transition-all outline-none";
const labelClass = "text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider";

const SettingsPanel = ({ projectId }) => {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showStripeKey, setShowStripeKey] = useState(false);
    const [notification, setNotification] = useState(null);
    const [settings, setSettings] = useState({
        currency: 'BRL',
        shipping_origin_cep: '',
        store_mode: 'vitrine',
        delivery_cep_ranges: [],
        payment_providers: {
            pix: { enabled: true, key: '' },
            stripe: { enabled: false, secret_key: '' }
        }
    });

    useEffect(() => {
        fetchSettings();
    }, [projectId]);

    const fetchSettings = async () => {
        try {
            const { data, error } = await api
                .from('store_settings')
                .select('*')
                .eq('project_id', projectId)
                .single();

            if (error && error.code !== 'PGRST116') throw error; // PGRST116 is "no rows found"

            if (data) {
                setSettings({
                    ...settings,
                    ...data,
                    // Ensure deep merge for JSON fields if they are missing keys
                    delivery_cep_ranges: Array.isArray(data.delivery_cep_ranges) ? data.delivery_cep_ranges : [],
                    payment_providers: {
                        ...settings.payment_providers,
                        ...(data.payment_providers || {})
                    }
                });
            }
        } catch (error) {
            console.error('Error fetching settings:', error);
        } finally {
            setLoading(false);
        }
    };

    const addCepRange = () => {
        setSettings({ ...settings, delivery_cep_ranges: [...(settings.delivery_cep_ranges || []), { from: '', to: '' }] });
    };
    const updateCepRange = (index, field, value) => {
        const ranges = [...(settings.delivery_cep_ranges || [])];
        ranges[index] = { ...ranges[index], [field]: value };
        setSettings({ ...settings, delivery_cep_ranges: ranges });
    };
    const removeCepRange = (index) => {
        setSettings({ ...settings, delivery_cep_ranges: (settings.delivery_cep_ranges || []).filter((_, i) => i !== index) });
    };

    const showNotification = (message, type = 'success') => {
        setNotification({ message, type });
        setTimeout(() => setNotification(null), 4000);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);

        try {
            // Upsert based on project_id unique constraint
            const { error } = await api
                .from('store_settings')
                .upsert({
                    project_id: projectId,
                    currency: settings.currency,
                    shipping_origin_cep: settings.shipping_origin_cep,
                    store_mode: settings.store_mode,
                    delivery_cep_ranges: settings.delivery_cep_ranges,
                    payment_providers: settings.payment_providers,
                    updated_at: new Date()
                }, { onConflict: 'project_id' });

            if (error) throw error;
            showNotification('Configurações salvas com sucesso!', 'success');
        } catch (error) {
            console.error('Error saving settings:', error);
            showNotification('Erro ao salvar: ' + error.message, 'error');
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="p-8 text-center text-slate-500">Carregando configurações...</div>;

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

            {/* Modo da Loja */}
            <div className="bg-white dark:bg-slate-800 rounded-[5px] shadow-sm border border-slate-200 dark:border-slate-700 p-8 transition-colors duration-200">
                <div className="flex items-start gap-4 mb-6">
                    <div className="bg-[#1b98e0] p-3 rounded-[5px] text-white flex-shrink-0">
                        <ShoppingBag className="w-6 h-6" />
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-slate-800 dark:text-white">Modo da Loja</h3>
                        <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">
                            Define como os produtos aparecem no site e o que o formulário de produto mostra.
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <button
                        type="button"
                        onClick={() => setSettings({ ...settings, store_mode: 'vitrine' })}
                        className={`p-4 rounded-[5px] border-2 text-left transition-all ${settings.store_mode === 'vitrine' ? 'border-[#1b98e0] bg-[#1b98e0]/5' : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'}`}
                    >
                        <Store className={`w-5 h-5 mb-2 ${settings.store_mode === 'vitrine' ? 'text-[#1b98e0]' : 'text-slate-400'}`} />
                        <p className="font-semibold text-sm text-slate-800 dark:text-white">Vitrine</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Mostra links para Mercado Livre, Shopee etc. O botão redireciona pra fora.</p>
                    </button>
                    <button
                        type="button"
                        onClick={() => setSettings({ ...settings, store_mode: 'loja' })}
                        className={`p-4 rounded-[5px] border-2 text-left transition-all ${settings.store_mode === 'loja' ? 'border-[#1b98e0] bg-[#1b98e0]/5' : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'}`}
                    >
                        <ShoppingBag className={`w-5 h-5 mb-2 ${settings.store_mode === 'loja' ? 'text-[#1b98e0]' : 'text-slate-400'}`} />
                        <p className="font-semibold text-sm text-slate-800 dark:text-white">Loja Virtual</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Vende direto pelo site com carrinho, Pix e cartão.</p>
                    </button>
                </div>
            </div>

            {/* Logística e Envio */}
            <div className="bg-white dark:bg-slate-800 rounded-[5px] shadow-sm border border-slate-200 dark:border-slate-700 p-8 transition-colors duration-200">
                <div className="flex items-start gap-4 mb-6">
                    <div className="bg-[#1b98e0] p-3 rounded-[5px] text-white flex-shrink-0">
                        <Truck className="w-6 h-6" />
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-slate-800 dark:text-white">Logística e Envio</h3>
                        <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">
                            Usado para calcular o frete das encomendas via Correios.
                        </p>
                    </div>
                </div>

                <div className="space-y-1.5 max-w-lg">
                    <label className={labelClass}>CEP de Origem (Para cálculo de frete)</label>
                    <input
                        type="text"
                        value={settings.shipping_origin_cep || ''}
                        onChange={(e) => setSettings({ ...settings, shipping_origin_cep: e.target.value })}
                        placeholder="Ex: 01001-000"
                        className={inputClass}
                    />
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">Este CEP será usado como base para calcular o frete dos correios.</p>
                </div>
            </div>

            {/* Área de Entrega */}
            <div className="bg-white dark:bg-slate-800 rounded-[5px] shadow-sm border border-slate-200 dark:border-slate-700 p-8 transition-colors duration-200">
                <div className="flex items-start gap-4 mb-6">
                    <div className="bg-[#1b98e0] p-3 rounded-[5px] text-white flex-shrink-0">
                        <MapPin className="w-6 h-6" />
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-slate-800 dark:text-white">Área de Entrega</h3>
                        <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">
                            Cadastre as faixas de CEP para onde sua loja entrega. Se nenhuma faixa for cadastrada, a loja entrega para qualquer CEP. No site publicado, o visitante pode digitar o CEP no cabeçalho e conferir na hora se sua região é atendida (essa opção só aparece pra quem ainda não está logado).
                        </p>
                    </div>
                </div>

                <div className="space-y-3">
                    {(settings.delivery_cep_ranges || []).map((range, index) => (
                        <div key={index} className="flex items-end gap-3">
                            <div className="flex-1 space-y-1.5">
                                <label className={labelClass}>CEP Inicial</label>
                                <input
                                    type="text"
                                    value={range.from || ''}
                                    onChange={(e) => updateCepRange(index, 'from', e.target.value)}
                                    placeholder="Ex: 01000-000"
                                    className={inputClass}
                                />
                            </div>
                            <div className="flex-1 space-y-1.5">
                                <label className={labelClass}>CEP Final</label>
                                <input
                                    type="text"
                                    value={range.to || ''}
                                    onChange={(e) => updateCepRange(index, 'to', e.target.value)}
                                    placeholder="Ex: 05999-999"
                                    className={inputClass}
                                />
                            </div>
                            <button
                                type="button"
                                onClick={() => removeCepRange(index)}
                                className="h-[46px] px-3 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-[5px] transition-all flex-shrink-0"
                                title="Remover faixa"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>
                    ))}

                    <button
                        type="button"
                        onClick={addCepRange}
                        className="flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-[5px] text-sm font-semibold transition-all"
                    >
                        <Plus className="w-4 h-4" /> Adicionar Faixa
                    </button>
                </div>
            </div>

            {/* Pagamento */}
            <div className="bg-white dark:bg-slate-800 rounded-[5px] shadow-sm border border-slate-200 dark:border-slate-700 p-8 transition-colors duration-200">
                <div className="flex items-start gap-4 mb-6">
                    <div className="bg-[#1b98e0] p-3 rounded-[5px] text-white flex-shrink-0">
                        <CreditCard className="w-6 h-6" />
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-slate-800 dark:text-white">Pagamento</h3>
                        <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">
                            Formas de pagamento aceitas no checkout da sua loja.
                        </p>
                    </div>
                </div>

                <div className="space-y-6">
                    {/* PIX */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between gap-4">
                            <h4 className="font-bold text-slate-800 dark:text-white">Pix</h4>
                            <Switch
                                checked={!!settings.payment_providers.pix?.enabled}
                                onChange={(v) => setSettings({
                                    ...settings,
                                    payment_providers: {
                                        ...settings.payment_providers,
                                        pix: { ...settings.payment_providers.pix, enabled: v }
                                    }
                                })}
                                label="Ativado"
                            />
                        </div>
                        {settings.payment_providers.pix?.enabled && (
                            <div className="space-y-1.5 max-w-lg">
                                <label className={labelClass}>Chave Pix</label>
                                <input
                                    type="text"
                                    value={settings.payment_providers.pix?.key || ''}
                                    onChange={(e) => setSettings({
                                        ...settings,
                                        payment_providers: {
                                            ...settings.payment_providers,
                                            pix: { ...settings.payment_providers.pix, key: e.target.value }
                                        }
                                    })}
                                    placeholder="CPF, Email ou Aleatória"
                                    className={inputClass}
                                />
                            </div>
                        )}
                    </div>

                    <div className="border-t border-slate-100 dark:border-slate-700" />

                    {/* Stripe */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between gap-4">
                            <h4 className="font-bold text-slate-800 dark:text-white">Cartão de Crédito (Stripe)</h4>
                            <Switch
                                checked={!!settings.payment_providers.stripe?.enabled}
                                onChange={(v) => setSettings({
                                    ...settings,
                                    payment_providers: {
                                        ...settings.payment_providers,
                                        stripe: { ...settings.payment_providers.stripe, enabled: v }
                                    }
                                })}
                                label="Ativado"
                            />
                        </div>
                        {settings.payment_providers.stripe?.enabled && (
                            <div className="space-y-1.5 max-w-lg">
                                <label className={labelClass}>Chave Secreta (Secret Key)</label>
                                <div className="relative">
                                    <input
                                        type={showStripeKey ? 'text' : 'password'}
                                        value={settings.payment_providers.stripe?.secret_key || ''}
                                        onChange={(e) => setSettings({
                                            ...settings,
                                            payment_providers: {
                                                ...settings.payment_providers,
                                                stripe: { ...settings.payment_providers.stripe, secret_key: e.target.value }
                                            }
                                        })}
                                        placeholder="sk_live_... ou sk_test_..."
                                        autoComplete="off"
                                        className={`${inputClass} pr-10 font-mono text-sm`}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowStripeKey(v => !v)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                                    >
                                        {showStripeKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                                <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">
                                    Encontre em sua conta Stripe em Desenvolvedores &rarr; Chaves de API. Fica visível apenas para você.
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <form onSubmit={handleSave}>
                <div className="flex justify-end gap-3 mt-4">
                    <button
                        type="submit"
                        disabled={saving}
                        className="flex items-center gap-2 px-8 py-3 bg-[#1b98e0] text-white rounded-[5px] hover:bg-[#1683c2] transition-all font-bold disabled:opacity-50"
                    >
                        {saving ? <LoadingSpinner size="sm" /> : <Save className="w-5 h-5" />}
                        Salvar
                    </button>
                </div>
            </form>
        </div>
    );
};

export default SettingsPanel;
