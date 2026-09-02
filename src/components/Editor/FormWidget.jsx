import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import FormRenderer from '../FormBuilder/FormRenderer';
import { AlertCircle } from 'lucide-react';

const FormWidget = ({ block }) => {
    const [formId, setFormId] = useState(block.content?.formId || '');
    const [form, setForm] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (block.content?.formId) {
            setFormId(block.content.formId);
            fetchForm(block.content.formId);
        }
    }, [block.content?.formId]);

    const fetchForm = async (id) => {
        if (!id) return;
        setLoading(true);
        setError(null);
        try {
            const { data, error } = await api
                .from('forms')
                .select('*')
                .eq('id', id)
                .single();

            if (error) throw error;
            setForm(data);
        } catch (err) {
            console.error('Error loading form:', err);
            setError('Formulário não encontrado ou erro ao carregar.');
        } finally {
            setLoading(false);
        }
    };

    if (!formId) {
        return (
            <div className="w-full p-6 border-2 border-dashed border-slate-300 rounded-lg bg-slate-50 flex flex-col items-center justify-center text-slate-500 gap-2">
                <span className="font-semibold">Widget de Formulário</span>
                <span className="text-sm">Selecione um formulário nas configurações ao lado para exibir aqui.</span>
            </div>
        );
    }

    if (loading) return <div className="p-4 text-center text-slate-500">Carregando formulário...</div>;

    if (error) {
        return (
            <div className="w-full p-4 border border-red-200 bg-red-50 text-red-600 rounded-lg flex items-center gap-2 text-sm">
                <AlertCircle className="w-4 h-4" />
                {error}
            </div>
        );
    }

    if (!form) return null;

    return (
        <div className="w-full">
            <FormRenderer form={form} isPreview={true} customStyles={block.styles} />
        </div>
    );
};

export default FormWidget;
