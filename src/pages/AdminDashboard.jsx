import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';
import { configureDomain, inviteAdminUser } from '../utils/publishService';

export default function AdminDashboard() {
    const [profiles, setProfiles] = useState([]);
    const [projects, setProjects] = useState([]);
    const [hosting, setHosting] = useState([]);
    const [form, setForm] = useState({ email: '', fullName: '', siteTitle: '' });
    const [domains, setDomains] = useState({});
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    const load = useCallback(async () => {
        const results = await Promise.all([
            api.from('profiles').select('id,email,full_name').order('created_at', { ascending: false }),
            api.from('projects').select('id,title,user_id').order('created_at', { ascending: false }),
            api.from('project_hosting').select('*'),
        ]);
        const failure = results.find(result => result.error)?.error;
        if (failure) throw failure;
        setProfiles(results[0].data || []);
        setProjects(results[1].data || []);
        setHosting(results[2].data || []);
    }, []);

    useEffect(() => {
        load().catch(cause => setError(cause.message));
    }, [load]);

    const invite = async event => {
        event.preventDefault();
        setBusy(true);
        setError('');
        setMessage('');
        try {
            await inviteAdminUser(form.email, form.fullName, form.siteTitle);
            setMessage('Convite enviado.');
            setForm({ email: '', fullName: '', siteTitle: '' });
            await load();
        } catch (cause) {
            setError(cause.message);
        } finally {
            setBusy(false);
        }
    };

    const saveDomain = async projectId => {
        setBusy(true);
        setError('');
        setMessage('');
        try {
            await configureDomain(projectId, domains[projectId]);
            setMessage('Domínio configurado; confirme os nameservers apresentados.');
            await load();
        } catch (cause) {
            setError(cause.message);
        } finally {
            setBusy(false);
        }
    };

    return <main className="min-h-screen bg-slate-50 dark:bg-slate-900 p-6 md:p-10">
        <div className="max-w-6xl mx-auto grid gap-6">
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Administração</h1>
            {message && <p role="status" className="p-3 rounded bg-blue-50 text-blue-800">{message}</p>}
            {error && <p role="alert" className="p-3 rounded bg-red-50 text-red-700">{error}</p>}
            <form onSubmit={invite} className="bg-white dark:bg-slate-800 p-6 rounded-lg grid md:grid-cols-4 gap-3">
                <input required type="email" placeholder="Email" aria-label="Email" value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} className="border rounded px-3 py-2"/>
                <input required placeholder="Nome completo" aria-label="Nome completo" value={form.fullName} onChange={event => setForm({ ...form, fullName: event.target.value })} className="border rounded px-3 py-2"/>
                <input required placeholder="Título do site" aria-label="Título do site" value={form.siteTitle} onChange={event => setForm({ ...form, siteTitle: event.target.value })} className="border rounded px-3 py-2"/>
                <button disabled={busy} className="bg-blue-600 text-white rounded px-4 disabled:opacity-50">Enviar convite</button>
            </form>
            <section className="bg-white dark:bg-slate-800 p-6 rounded-lg">
                <h2 className="font-semibold mb-4">Clientes, projetos e hosting</h2>
                {projects.map(project => {
                    const host = hosting.find(item => item.project_id === project.id);
                    return <div key={project.id} className="border-b py-3">
                        <strong>{project.title}</strong>
                        <span className="ml-3 text-slate-500">{profiles.find(profile => profile.id === project.user_id)?.email || '—'}</span>
                        <p className="text-sm mt-1">{host?.status || 'sem hosting'} · {host?.pages_url || '—'} · {host?.nameservers?.join(', ') || 'nameservers pendentes'}</p>
                        <div className="flex gap-2 mt-2">
                            <input aria-label={`Domínio de ${project.title}`} value={domains[project.id] || ''} onChange={event => setDomains({ ...domains, [project.id]: event.target.value })} placeholder="www.exemplo.pt" className="border rounded px-3 py-2"/>
                            <button disabled={busy || !domains[project.id]?.trim()} onClick={() => saveDomain(project.id)} className="border rounded px-3 disabled:opacity-50">Configurar domínio</button>
                        </div>
                    </div>;
                })}
            </section>
        </div>
    </main>;
}
