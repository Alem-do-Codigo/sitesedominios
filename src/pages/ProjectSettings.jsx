import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../lib/api';

export default function ProjectSettings() {
    const { projectId } = useParams();
    const [form, setForm] = useState({ title: '', description: '' });
    const [hosting, setHosting] = useState(null);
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
        setError('');
        setSaved(false);
        const { error: updateError } = await api
            .from('projects')
            .update({ title: form.title, description: form.description })
            .eq('id', projectId);
        if (updateError) return setError(updateError.message);
        setSaved(true);
    };

    return <main className="max-w-3xl mx-auto p-6">
        <h1 className="text-2xl font-bold mb-6">Definições do projeto</h1>
        <form onSubmit={save} className="grid gap-4 bg-white p-6 rounded-lg border">
            <label>Título<input required className="block w-full border rounded p-2" value={form.title} onChange={event => setForm({ ...form, title: event.target.value })}/></label>
            <label>Descrição<textarea className="block w-full border rounded p-2" value={form.description || ''} onChange={event => setForm({ ...form, description: event.target.value })}/></label>
            <button className="bg-blue-600 text-white rounded px-4 py-2 w-fit">Guardar</button>
            {saved && <p role="status">Guardado.</p>}
            {error && <p role="alert" className="text-red-700">{error}</p>}
        </form>
        {hosting && <section className="mt-6 p-6 rounded-lg border"><h2 className="font-semibold">Hosting</h2><p className="mt-2">{hosting.status} · {hosting.domain || hosting.pages_url || 'Domínio pendente'}</p></section>}
    </main>;
}
