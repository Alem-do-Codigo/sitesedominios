import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../lib/api';

export default function ProjectSettings() {
    const { projectId } = useParams();
    const [form, setForm] = useState({ title: '', description: '' });
    const [hosting, setHosting] = useState(null);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;
        Promise.all([
            api.from('projects').select('title,description').eq('id', projectId).single(),
            api.from('project_hosting').select('*').eq('project_id', projectId).maybeSingle(),
        ]).then(([projectResult, hostingResult]) => {
            const failure = projectResult.error || hostingResult.error;
            if (failure) throw failure;
            if (active) {
                setForm(projectResult.data || { title: '', description: '' });
                setHosting(hostingResult.data);
            }
        }).catch(cause => {
            if (active) setError(cause.message);
        });
        return () => { active = false; };
    }, [projectId]);

    const save = async event => {
        event.preventDefault();
        setSaving(true);
        setError('');
        setSaved(false);
        try {
            const { error: updateError } = await api
                .from('projects')
                .update({ title: form.title, description: form.description })
                .eq('id', projectId);
            if (updateError) throw updateError;
            setSaved(true);
        } catch (cause) {
            setError(cause.message);
        } finally {
            setSaving(false);
        }
    };

    return <section className="max-w-3xl grid gap-6">
        <form onSubmit={save} className="panel-card p-6 grid gap-5">
            <label className="grid gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">Título<input required className="panel-input" value={form.title} onChange={event => setForm({ ...form, title: event.target.value })} /></label>
            <label className="grid gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">Descrição<textarea rows="4" className="panel-input resize-y" value={form.description || ''} onChange={event => setForm({ ...form, description: event.target.value })} /></label>
            <button disabled={saving} className="panel-button panel-button-primary w-fit disabled:opacity-50 disabled:cursor-not-allowed">{saving ? 'A guardar…' : 'Guardar'}</button>
            {saved && <p role="status" className="text-sm text-green-700 dark:text-green-400">Guardado.</p>}
            {error && <p role="alert" className="text-sm text-red-700 dark:text-red-400">{error}</p>}
        </form>
        {hosting && <section className="panel-card p-6"><h2 className="font-semibold text-slate-900 dark:text-white">Hosting</h2><p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{hosting.status} · {hosting.domain || hosting.pages_url || 'Domínio pendente'}</p></section>}
    </section>;
}
