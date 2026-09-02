import React, { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Save, CheckCircle, AlertCircle, ChevronDown } from 'lucide-react';

const MUTUANTES = [
    'Banco Santander Totta, S.A.',
    'Unicre - Instituição Financeira de Crédito, S.A.',
    'Abanca Corporacíon Bancaria, S.A. - Sucursal em Portugal',
    'Caixa Geral de Depósitos, S.A.',
    'Novo Banco, S.A.',
    'Banco BNI Europa, S.A.',
    'Banco BPI, S.A.',
    'Bankinter, S.A. - Sucursal em Portugal',
    'Caixa Central de Crédito Agrícola Mútuo, CRL',
    'Banco Bilbao Vizcaya Argentaria, S.A. - Sucursal em Portugal',
    'Cofidis - Sucursal da S.A. francesa Cofidis',
    'Banco BIC Português, S.A.',
    'Banco Primus, S.A.',
    'Únion de Créditos Inmobiliarios, S.A. - Estabelecimiento Financiero de Crédito (Sociedad Unipersonal) - Sucursal em Portugal',
    'Banco CTT, S.A.'
];

const CONTRATOS = [
    'Crédito à habitação',
    'Crédito ao consumo',
];

const emptyForm = {
    numero_registo: '',
    categoria_atividade: '',
    mutuantes_vinculacao: [],
    regime_exclusividade: '',
    contratos_abrangidos: [],
};

const MultiCheckboxField = ({ label, options, value = [], onChange }) => {
    const [open, setOpen] = useState(false);

    const toggle = (option) => {
        if (value.includes(option)) {
            onChange(value.filter(v => v !== option));
        } else {
            onChange([...value, option]);
        }
    };

    const displayText = value.length === 0
        ? 'Selecione...'
        : value.length === 1
            ? value[0].length > 45 ? value[0].slice(0, 45) + '…' : value[0]
            : `${value.length} selecionados`;

    return (
        <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">{label}</label>
            <div className="relative">
                <button
                    type="button"
                    onClick={() => setOpen(o => !o)}
                    className="w-full flex items-center justify-between px-3 py-2.5 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-[5px] text-sm text-left focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                >
                    <span className={value.length === 0 ? 'text-slate-400' : 'text-slate-800 dark:text-white'}>
                        {displayText}
                    </span>
                    <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
                </button>

                {open && (
                    <div className="absolute z-20 mt-1 w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-[5px] shadow-lg max-h-64 overflow-y-auto">
                        {options.map(option => (
                            <label
                                key={option}
                                className="flex items-start gap-3 px-3 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer border-b border-slate-100 dark:border-slate-700 last:border-0"
                            >
                                <input
                                    type="checkbox"
                                    checked={value.includes(option)}
                                    onChange={() => toggle(option)}
                                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer flex-shrink-0"
                                />
                                <span className="text-sm text-slate-700 dark:text-slate-300 leading-snug">{option}</span>
                            </label>
                        ))}
                    </div>
                )}
            </div>
            {value.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                    {value.map(v => (
                        <span
                            key={v}
                            className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs rounded-full font-medium max-w-xs"
                        >
                            <span className="truncate">{v}</span>
                            <button
                                type="button"
                                onClick={() => toggle(v)}
                                className="flex-shrink-0 hover:text-blue-900"
                            >×</button>
                        </span>
                    ))}
                </div>
            )}
        </div>
    );
};

const IntermediarioForm = () => {
    const { user } = useAuth();
    const [form, setForm] = useState(emptyForm);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [status, setStatus] = useState(null); // 'success' | 'error'
    const [errorMsg, setErrorMsg] = useState('');
    const [existingId, setExistingId] = useState(null);

    useEffect(() => {
        if (!user) return;
        fetchData();
    }, [user]);

    const fetchData = async () => {
        setLoading(true);
        const { data } = await api
            .from('intermediario_credito_data')
            .select('*')
            .eq('user_id', user.id)
            .single();

        if (data) {
            setExistingId(data.id);
            setForm({
                numero_registo: data.numero_registo || '',
                categoria_atividade: data.categoria_atividade || '',
                mutuantes_vinculacao: data.mutuantes_vinculacao || [],
                regime_exclusividade: data.regime_exclusividade || '',
                contratos_abrangidos: data.contratos_abrangidos || [],
            });
        }
        setLoading(false);
    };

    const handleChange = (field, value) => {
        setForm(prev => ({ ...prev, [field]: value }));
        setStatus(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setStatus(null);

        const payload = {
            user_id: user.id,
            numero_registo: form.numero_registo || null,
            categoria_atividade: form.categoria_atividade || null,
            mutuantes_vinculacao: form.mutuantes_vinculacao,
            regime_exclusividade: form.regime_exclusividade || null,
            contratos_abrangidos: form.contratos_abrangidos,
            updated_at: new Date().toISOString(),
        };

        let error;
        if (existingId) {
            ({ error } = await api
                .from('intermediario_credito_data')
                .update(payload)
                .eq('id', existingId));
        } else {
            const { data, error: insertError } = await api
                .from('intermediario_credito_data')
                .insert([payload])
                .select()
                .single();
            error = insertError;
            if (data) setExistingId(data.id);
        }

        if (error) {
            setErrorMsg(error.message);
            setStatus('error');
        } else {
            setStatus('success');
        }
        setSaving(false);
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center py-16">
                <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl">
            {/* Número de Registo */}
            <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Número do Registo
                </label>
                <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={form.numero_registo}
                    onChange={e => {
                        const v = e.target.value.replace(/\D/g, '');
                        handleChange('numero_registo', v);
                    }}
                    placeholder="Ex: 12345"
                    className="w-full px-3 py-2.5 border border-slate-300 dark:border-slate-600 rounded-[5px] bg-white dark:bg-slate-700 text-slate-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                />
            </div>

            {/* Categoria */}
            <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Categoria em que exerce atividade
                </label>
                <select
                    value={form.categoria_atividade}
                    onChange={e => handleChange('categoria_atividade', e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-300 dark:border-slate-600 rounded-[5px] bg-white dark:bg-slate-700 text-slate-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                >
                    <option value="">Selecione...</option>
                    <option value="Vinculado">Vinculado</option>
                    <option value="Não vinculado">Não vinculado</option>
                </select>
            </div>

            {/* Mutuantes */}
            <MultiCheckboxField
                label="Identificação dos mutuantes ou grupos com quem mantém contrato de vinculação"
                options={MUTUANTES}
                value={form.mutuantes_vinculacao}
                onChange={v => handleChange('mutuantes_vinculacao', v)}
            />

            {/* Regime de exclusividade */}
            <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Regime de exclusividade
                </label>
                <select
                    value={form.regime_exclusividade}
                    onChange={e => handleChange('regime_exclusividade', e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-300 dark:border-slate-600 rounded-[5px] bg-white dark:bg-slate-700 text-slate-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                >
                    <option value="">Selecione...</option>
                    <option value="Sim">Sim</option>
                    <option value="Não">Não</option>
                </select>
            </div>

            {/* Contratos abrangidos */}
            <MultiCheckboxField
                label="Contratos de crédito abrangidos"
                options={CONTRATOS}
                value={form.contratos_abrangidos}
                onChange={v => handleChange('contratos_abrangidos', v)}
            />

            {/* Feedback */}
            {status === 'success' && (
                <div className="flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 px-4 py-3 rounded-[5px]">
                    <CheckCircle className="w-4 h-4 flex-shrink-0" />
                    Dados guardados com sucesso.
                </div>
            )}
            {status === 'error' && (
                <div className="flex items-center gap-2 text-sm text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 px-4 py-3 rounded-[5px]">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    Erro ao guardar: {errorMsg}
                </div>
            )}

            {/* Submit */}
            <div className="pt-2">
                <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#1b98e0] hover:bg-[#1683c2] disabled:bg-blue-400 text-white text-sm font-semibold rounded-[5px] transition-colors"
                >
                    <Save className="w-4 h-4" />
                    {saving ? 'A guardar...' : 'Guardar'}
                </button>
            </div>
        </form>
    );
};

export default IntermediarioForm;
