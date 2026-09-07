import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import BlogManager from '../components/BlogManager';
import FormManager from '../components/FormManager';
import LoadingSpinner from '../components/LoadingSpinner';
import MediaGallery from '../components/MediaGallery';
import MenuManager from '../components/MenuManager';
import TemplateManager from '../components/TemplateManager';
import ProjectSettings from './ProjectSettings';
import { publishSite, rollbackSite } from '../utils/publishService';
import { useMediaPreviews } from '../hooks/useMediaPreviews';
import { submissionDisplayRows } from '../utils/submissionDisplay';

const tabs = ['páginas', 'blog', 'menus', 'formulários', 'templates', 'media', 'submissões', 'publicação', 'definições'];

export default function ProjectDashboard() {
    const { projectId } = useParams();
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('páginas');
    const [data, setData] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    useMediaPreviews(projectId);

    const load = useCallback(async () => {
        setError('');
        const results = await Promise.all([
            api.from('projects').select('id,title,description').eq('id', projectId).single(),
            api.from('pages').select('id,title,slug,created_at').eq('project_id', projectId).order('created_at'),
            api.from('project_hosting').select('*').eq('project_id', projectId).maybeSingle(),
            api.from('deployments').select('*').eq('project_id', projectId).order('created_at', { ascending: false }),
            api.from('submissions').select('id,created_at,data,form:forms(title,schema)').eq('project_id', projectId).order('created_at', { ascending: false }),
        ]);
        const failure = results.find(result => result.error)?.error;
        if (failure) return setError(failure.message);
        setData({ project: results[0].data, pages: results[1].data || [], hosting: results[2].data, deployments: results[3].data || [], submissions: results[4].data || [] });
    }, [projectId]);

    useEffect(() => { load(); }, [load]);

    const createPage = async () => {
        const title = window.prompt('Título da página');
        if (!title?.trim()) return;
        const base = title.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'pagina';
        const slug = data.pages.some(page => page.slug === base) ? `${base}-${Date.now()}` : base;
        const result = await api.from('pages').insert({ project_id: projectId, title: title.trim(), slug }).select('id').single();
        if (result.error) return setError(result.error.message);
        navigate(`/project/${projectId}/section-builder/${result.data.id}`);
    };

    const deletePage = async (page) => {
        if (!window.confirm(`Apagar a página “${page.title}”?`)) return;
        setBusy(true);
        try {
            const result = await api.from('pages').delete().eq('id', page.id).eq('project_id', projectId);
            if (result.error) throw result.error;
            if (data.hosting) {
                const publication = await publishSite(data.project);
                if (!publication.success) throw new Error(publication.message || 'Não foi possível republicar o site.');
            }
            await load();
        } catch (cause) {
            setError(cause.message);
        } finally {
            setBusy(false);
        }
    };

    const run = async (action, successMessage) => {
        setBusy(true);
        setError('');
        setMessage('');
        try {
            const result = await action();
            if (result?.success === false || result?.status === 'error' || result?.status === 'ignored') {
                throw new Error(result?.message || result?.reason || 'Operação não concluída.');
            }
            setMessage(successMessage);
            await load();
        } catch (cause) {
            setError(cause.message);
        } finally {
            setBusy(false);
        }
    };

    if (!data && !error) return <div className="min-h-screen grid place-items-center"><LoadingSpinner /></div>;
    const { project, pages, hosting, deployments, submissions } = data || { project: null, pages: [], hosting: null, deployments: [], submissions: [] };

    return <main className="min-h-screen bg-slate-50 dark:bg-slate-900 p-6 md:p-10">
        <div className="max-w-6xl mx-auto">
            <button className="mb-6 underline" onClick={() => navigate('/dashboard')}>← Projetos</button>
            <header className="flex flex-wrap justify-between gap-4 mb-6">
                <div><h1 className="text-3xl font-bold text-slate-900 dark:text-white">{project?.title || 'Projeto'}</h1><p className="text-slate-500">{project?.description}</p></div>
                <button disabled={busy || !project} onClick={() => run(() => publishSite(project), 'Site publicado.')} className="px-5 py-3 rounded bg-blue-600 text-white disabled:opacity-50">{busy ? 'A processar…' : 'Publicar site'}</button>
            </header>
            {error && <p role="alert" className="mb-4 p-3 rounded bg-red-50 text-red-700">{error}</p>}
            {message && <p role="status" className="mb-4 p-3 rounded bg-blue-50 text-blue-800">{message}</p>}
            <nav aria-label="Gestão do projeto" className="flex gap-2 overflow-x-auto mb-6 pb-2">
                {tabs.map(tab => <button key={tab} onClick={() => setActiveTab(tab)} aria-current={activeTab === tab ? 'page' : undefined} className={`whitespace-nowrap px-4 py-2 rounded border ${activeTab === tab ? 'bg-blue-600 text-white' : 'bg-white dark:bg-slate-800'}`}>{tab[0].toUpperCase() + tab.slice(1)}</button>)}
            </nav>
            <section className="bg-white dark:bg-slate-800 p-6 rounded-lg">
                {activeTab === 'páginas' && <div className="grid gap-4">
                    <button onClick={createPage} className="justify-self-start px-4 py-2 rounded bg-blue-600 text-white">Nova página</button>
                    {pages.length ? pages.map(page => <div key={page.id} className="flex flex-wrap justify-between gap-3 border-b py-3"><div><strong>{page.title}</strong><p className="text-sm text-slate-500">/{page.slug}</p></div><div className="flex gap-3"><button className="underline" onClick={() => navigate(`/project/${projectId}/section-builder/${page.id}`)}>Editar</button><button className="underline text-red-600" disabled={busy} onClick={() => deletePage(page)}>Apagar</button></div></div>) : <p>Sem páginas.</p>}
                </div>}
                {activeTab === 'blog' && <BlogManager projectId={projectId} />}
                {activeTab === 'menus' && <MenuManager projectId={projectId} pages={pages} />}
                {activeTab === 'formulários' && <FormManager projectId={projectId} />}
                {activeTab === 'templates' && <TemplateManager projectId={projectId} pages={pages} />}
                {activeTab === 'media' && <MediaGallery projectId={projectId} />}
                {activeTab === 'definições' && <ProjectSettings />}
                {activeTab === 'submissões' && <div className="grid gap-4"><h2 className="font-semibold">Submissões</h2>{submissions.length ? submissions.map(item => <article key={item.id} className="border-b pb-4"><p className="font-medium">{item.form?.title || 'Formulário'} · {new Date(item.created_at).toLocaleString('pt-PT')}</p><dl className="mt-2 grid gap-1 text-sm">{submissionDisplayRows(item.data, item.form?.schema).map(row => <div key={row.key} className="grid grid-cols-[minmax(8rem,1fr)_2fr] gap-2"><dt className="font-medium">{row.label}</dt><dd className="break-words">{row.value}</dd></div>)}</dl></article>) : <p>Sem submissões.</p>}</div>}
                {activeTab === 'publicação' && <div className="grid gap-6"><section><h2 className="font-semibold mb-3">Hosting</h2>{hosting ? <div className="grid gap-2 text-sm"><p>Estado: <strong>{hosting.status}</strong></p><p>Nameservers: {hosting.nameservers?.join(', ') || '—'}</p><p>URL: {hosting.pages_url || '—'}</p><p>Domínio: {hosting.domain || '—'}</p>{hosting.last_error && <p className="text-red-600">{hosting.last_error}</p>}</div> : <p>Hosting ainda não configurado.</p>}</section><section><h2 className="font-semibold mb-3">Histórico de publicações</h2>{deployments.length ? deployments.map(item => <div key={item.id} className="flex justify-between border-b py-3"><span>{new Date(item.created_at).toLocaleString('pt-PT')} · {item.status}</span>{item.status === 'success' && <button className="underline" disabled={busy} onClick={() => run(() => rollbackSite(projectId, item.id), 'Rollback concluído.')}>Rollback</button>}</div>) : <p>Sem publicações.</p>}</section></div>}
            </section>
        </div>
    </main>;
}
