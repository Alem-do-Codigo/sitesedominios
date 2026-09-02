import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../lib/api';
import FormRenderer from '../components/FormBuilder/FormRenderer';
import LoadingSpinner from '../components/LoadingSpinner';

const PublicFormView = () => {
    const { formId } = useParams();
    const [form, setForm] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchForm = async () => {
            try {
                const { data, error } = await api
                    .from('forms')
                    .select('*')
                    .eq('id', formId)
                    .single();

                if (error) throw error;
                if (!data.is_published) throw new Error('Este formulário não está disponível ou não foi publicado.');

                setForm(data);
            } catch (err) {
                console.error(err);
                setError(err.message || 'Erro ao carregar formulário');
            } finally {
                setLoading(false);
            }
        };

        fetchForm();
    }, [formId]);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <LoadingSpinner />
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
                <div className="bg-white p-8 rounded-lg shadow-lg text-center max-w-md w-full border-t-4 border-red-500">
                    <h1 className="text-xl font-bold text-slate-800 mb-2">Ops! Algo deu errado.</h1>
                    <p className="text-slate-500">{error}</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl p-8 md:p-12 border-t-8 border-purple-600">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-slate-900 mb-2">{form.title}</h1>
                    {form.description && <p className="text-slate-600">{form.description}</p>}
                </div>

                <FormRenderer
                    form={form}
                    mode={form.settings?.mode || 'classic'}
                />

                <div className="mt-12 pt-6 border-t border-slate-100 text-center text-xs text-slate-400">
                    Powered by <strong>Blokix</strong>
                </div>
            </div>
        </div>
    );
};

export default PublicFormView;
