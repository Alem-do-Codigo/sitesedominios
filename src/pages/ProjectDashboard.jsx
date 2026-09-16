import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
    BookOpen,
    CalendarDays,
    ClipboardList,
    ExternalLink,
    FileText,
    FolderOpen,
    Globe2,
    Image,
    Inbox,
    LayoutDashboard,
    LayoutTemplate,
    Menu,
    Monitor,
    Pencil,
    Plus,
    Rocket,
    RotateCcw,
    Settings,
    Trash2,
} from 'lucide-react';
import { api } from '../lib/api';
import BlogManager from '../components/BlogManager';
import ConfirmationModal from '../components/ConfirmationModal';
import FormManager from '../components/FormManager';
import LoadingSpinner from '../components/LoadingSpinner';
import MediaGallery from '../components/MediaGallery';
import MenuManager from '../components/MenuManager';
import PanelLayout from '../components/PanelLayout';
import SystemSettings from '../components/SystemSettings';
import TemplateManager from '../components/TemplateManager';
import ProjectSettings from './ProjectSettings';
import { publishSite, rollbackSite } from '../utils/publishService';
import { useMediaPreviews } from '../hooks/useMediaPreviews';
import { submissionDisplayRows } from '../utils/submissionDisplay';
import { normalizePanelLinkUrl } from '../utils/urlUtils';
import { resolveHomePage } from '../utils/projectSettings';

const tabDetails = {
    overview: ['Visão Geral', 'Resumo do projeto e da publicação.'],
    'páginas': ['Páginas', 'Crie e edite as páginas do site.'],
    menus: ['Menus', 'Organize a navegação do site.'],
    templates: ['Modelos Padrão', 'Gerencie os modelos reutilizáveis do projeto.'],
    'formulários': ['Formulários', 'Crie formulários e acompanhe a sua utilização.'],
    blog: ['Blog', 'Gerencie os artigos e categorias do site.'],
    media: ['Mídias', 'Gerencie as imagens disponíveis no projeto.'],
    'submissões': ['Submissões', 'Consulte as respostas enviadas pelos formulários.'],
    'publicação': ['Publicação', 'Publique o site e consulte o histórico.'],
    'definições': ['Configurações', 'Atualize os dados e o alojamento do projeto.'],
    sistema: ['Sistema', 'Ajuste as preferências deste painel.'],
};

const formatDate = value => value ? new Date(value).toLocaleString('pt-PT') : '—';
const formatDateOnly = value => value ? new Date(value).toLocaleDateString('pt-PT') : '—';

export default function ProjectDashboard() {
    const { projectId } = useParams();
    const navigate = useNavigate();
    const loadRequest = useRef(0);
    const busyRef = useRef(false);
    const [activeTab, setActiveTab] = useState('overview');
    const [data, setData] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [modal, setModal] = useState(null);
    const [modalError, setModalError] = useState('');
    useMediaPreviews(projectId);

    const load = useCallback(async () => {
        const request = ++loadRequest.current;
        setError('');
        try {
            const results = await Promise.all([
                api.from('projects').select('id,title,description,created_at,site_settings').eq('id', projectId).single(),
                api.from('pages').select('id,title,slug,created_at').eq('project_id', projectId).order('created_at'),
                api.from('project_hosting').select('*').eq('project_id', projectId).maybeSingle(),
                api.from('deployments').select('*').eq('project_id', projectId).order('created_at', { ascending: false }),
                api.from('submissions').select('id,created_at,data,form:forms(title,schema)').eq('project_id', projectId).order('created_at', { ascending: false }),
            ]);
            if (request !== loadRequest.current) return;
            const failure = results.find(result => result.error)?.error;
            if (failure) return setError(failure.message);
            setData({ project: results[0].data, pages: results[1].data || [], hosting: results[2].data, deployments: results[3].data || [], submissions: results[4].data || [] });
        } catch (cause) {
            if (request === loadRequest.current) setError(cause.message);
        }
    }, [projectId]);

    useEffect(() => {
        setData(null);
        load();
        return () => { loadRequest.current += 1; };
    }, [load]);

    const createPage = async title => {
        if (!title?.trim() || !data?.project || busyRef.current) return;
        busyRef.current = true;
        setBusy(true);
        setModalError('');
        try {
            const base = title.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'pagina';
            const slug = data.pages.some(page => page.slug === base) ? `${base}-${Date.now()}` : base;
            const result = await api.from('pages').insert({ project_id: projectId, title: title.trim(), slug }).select('id').single();
            if (result.error) throw result.error;
            navigate(`/project/${projectId}/section-builder/${result.data.id}`);
        } catch (cause) {
            setModalError(cause.message);
        } finally {
            busyRef.current = false;
            setBusy(false);
        }
    };

    const selectHomePage = page => run(async () => {
        const current = await api.from('projects').select('site_settings,updated_at').eq('id', projectId).single();
        if (current.error) throw current.error;
        const result = await api.from('projects')
            .update({ site_settings: { ...current.data.site_settings, homePageId: page.id } })
            .eq('id', projectId)
            .eq('updated_at', current.data.updated_at)
            .select('id')
            .maybeSingle();
        if (result.error) throw result.error;
        if (!result.data) throw new Error('O projeto foi alterado entretanto. Volte a selecionar a página inicial.');
    }, 'Página inicial guardada. Publique o site para aplicar a alteração.');

    const deletePage = async page => {
        if (!data?.project || busyRef.current) return;
        if (resolveHomePage(data.pages, data.project.site_settings?.homePageId)?.id === page.id) {
            setModal(null);
            setError('Escolha outra página inicial antes de apagar esta página.');
            return;
        }
        busyRef.current = true;
        setModal(null);
        setBusy(true);
        setError('');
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
            busyRef.current = false;
            setBusy(false);
        }
    };

    const run = async (action, successMessage) => {
        if (!data?.project || busyRef.current) return;
        busyRef.current = true;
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
            busyRef.current = false;
            setBusy(false);
        }
    };

    const navigation = [
        { id: 'overview', label: 'Visão Geral', icon: LayoutDashboard, onClick: () => setActiveTab('overview'), active: activeTab === 'overview' },
        { id: 'content', label: 'Conteúdo', heading: true },
        { id: 'páginas', label: 'Páginas', icon: FileText, onClick: () => setActiveTab('páginas'), active: activeTab === 'páginas' },
        { id: 'menus', label: 'Menus', icon: Menu, onClick: () => setActiveTab('menus'), active: activeTab === 'menus' },
        { id: 'templates', label: 'Modelos Padrão', icon: LayoutTemplate, onClick: () => setActiveTab('templates'), active: activeTab === 'templates' },
        { id: 'formulários', label: 'Formulários', icon: ClipboardList, onClick: () => setActiveTab('formulários'), active: activeTab === 'formulários' },
        { id: 'blog', label: 'Blog', icon: BookOpen, onClick: () => setActiveTab('blog'), active: activeTab === 'blog' },
        { id: 'media', label: 'Mídias', icon: Image, onClick: () => setActiveTab('media'), active: activeTab === 'media' },
        { id: 'submissões', label: 'Submissões', icon: Inbox, onClick: () => setActiveTab('submissões'), active: activeTab === 'submissões' },
    ];
    const footerNavigation = [
        { id: 'publicação', label: 'Publicação', icon: Rocket, onClick: () => setActiveTab('publicação'), active: activeTab === 'publicação' },
        { id: 'definições', label: 'Configurações', icon: Settings, onClick: () => setActiveTab('definições'), active: activeTab === 'definições' },
        { id: 'sistema', label: 'Sistema', icon: Monitor, onClick: () => setActiveTab('sistema'), active: activeTab === 'sistema' },
        { id: 'projects', label: 'Projetos', icon: FolderOpen, to: '/dashboard' },
    ];

    const { project, pages, hosting, deployments, submissions } = data || { project: null, pages: [], hosting: null, deployments: [], submissions: [] };
    const homePage = resolveHomePage(pages, project?.site_settings?.homePageId);
    const latestPublication = deployments.find(item => item.status === 'success');
    const publishedUrl = latestPublication ? normalizePanelLinkUrl(hosting?.status === 'active' && hosting.domain ? `https://${hosting.domain}` : hosting?.pages_url, '') : '';
    const [title, description] = tabDetails[activeTab];
    const publishButton = <button disabled={busy || !project} onClick={() => run(() => publishSite(project), 'Site publicado.')} className="panel-button panel-button-success disabled:opacity-50 disabled:cursor-not-allowed"><Rocket className="w-4 h-4" />{busy ? 'A processar…' : 'Publicar site'}</button>;

    return <PanelLayout navigation={navigation} footerNavigation={footerNavigation} navigationLabel="Gestão do projeto" headerActions={publishedUrl && <a href={publishedUrl} target="_blank" rel="noopener noreferrer" title="Abrir site publicado num novo separador" className="panel-button panel-button-primary shrink-0"><ExternalLink className="h-4 w-4" aria-hidden="true" />Ver site</a>}>
        <div className="max-w-7xl mx-auto">
            <header className="panel-page-header">
                <div>
                    <h1 className="panel-title">{title}</h1>
                    <p className="panel-subtitle mt-1">{project?.title ? `${project.title} · ${description}` : description}</p>
                </div>
                {activeTab === 'páginas' && <div className="flex flex-wrap gap-3">{publishButton}<button disabled={busy || !project} onClick={() => { setModalError(''); setModal({ type: 'create' }); }} className="panel-button panel-button-primary"><Plus className="w-4 h-4" />Nova página</button></div>}
                {activeTab === 'publicação' && publishButton}
            </header>

            {error && <p role="alert" className="mb-6 p-3 rounded-[5px] border border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">{error}</p>}
            {message && <p role="status" className="mb-6 p-3 rounded-[5px] border border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-300">{message}</p>}

            {!data && !error && <div className="grid min-h-64 place-items-center"><LoadingSpinner /></div>}
            {data && <>

            {activeTab === 'overview' && <div className="grid gap-5">
                <section className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Resumo do projeto">
                    <article className="panel-card p-5"><Globe2 className="mb-3 h-4 w-4 text-slate-400" /><p className="text-sm font-medium text-slate-500 dark:text-slate-400">Estado</p><p className="mt-1 font-semibold text-slate-900 dark:text-white">{latestPublication ? 'Publicado' : 'Não publicado'}</p></article>
                    <article className="panel-card p-5"><FileText className="mb-3 h-4 w-4 text-slate-400" /><p className="text-sm font-medium text-slate-500 dark:text-slate-400">Páginas</p><p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">{pages.length}</p></article>
                    <article className="panel-card p-5"><CalendarDays className="mb-3 h-4 w-4 text-slate-400" /><p className="text-sm font-medium text-slate-500 dark:text-slate-400">Criado</p><p className="mt-1 font-semibold text-slate-900 dark:text-white">{formatDateOnly(project?.created_at)}</p></article>
                    <article className="panel-card p-5"><Rocket className="mb-3 h-4 w-4 text-slate-400" /><p className="text-sm font-medium text-slate-500 dark:text-slate-400">Última publicação</p><p className="mt-1 font-semibold text-slate-900 dark:text-white">{formatDateOnly(latestPublication?.created_at)}</p></article>
                </section>
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <section className="panel-card p-6">
                        <div className="mb-4 flex items-center gap-2"><FileText className="h-4 w-4 text-slate-400" /><h2 className="text-sm font-medium text-slate-900 dark:text-white">Páginas do site</h2></div>
                        {pages.length ? <ul className="divide-y divide-slate-100 dark:divide-slate-700">{pages.slice(0, 4).map(page => <li key={page.id} className="flex items-center justify-between gap-3 py-3 text-sm"><span className="truncate font-medium text-slate-700 dark:text-slate-200">{page.title}</span><span className="truncate text-slate-400">/{page.slug}</span></li>)}</ul> : <p className="text-sm text-slate-500 dark:text-slate-400">Ainda não existem páginas.</p>}
                        <button onClick={() => setActiveTab('páginas')} className="panel-button panel-button-secondary mt-5">Gerir páginas</button>
                    </section>
                    <section className="panel-card p-6">
                        <div className="mb-4 flex items-center gap-2"><Rocket className="h-4 w-4 text-slate-400" /><h2 className="text-sm font-medium text-slate-900 dark:text-white">Publicação do site</h2></div>
                        <p className="text-sm text-slate-500 dark:text-slate-400">{latestPublication ? `Última publicação concluída em ${formatDate(latestPublication.created_at)}.` : 'O site ainda não tem uma publicação concluída.'}</p>
                        <div className="mt-5">{publishButton}</div>
                    </section>
                </div>
            </div>}

            {activeTab === 'páginas' && <section className="panel-card overflow-hidden">
                {pages.length > 0 && <p className="px-5 py-4 text-sm text-slate-600 dark:text-slate-300">{homePage ? 'A página inicial abre no endereço principal do site. Publique para aplicar alterações.' : 'Escolha uma página inicial para que o endereço principal do site abra corretamente.'}</p>}
                {pages.length ? <div className="overflow-x-auto"><table className="w-full text-left">
                    <thead className="bg-slate-50 dark:bg-slate-900/50 text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400"><tr><th className="px-5 py-3 font-semibold">Título</th><th className="px-5 py-3 font-semibold">Página inicial</th><th className="px-5 py-3 font-semibold">URL</th><th className="px-5 py-3 font-semibold">Criado</th><th className="px-5 py-3 font-semibold text-right">Ações</th></tr></thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-700">{pages.map(page => <tr key={page.id} className="text-sm text-slate-700 dark:text-slate-300"><td className="px-5 py-4 font-medium text-slate-900 dark:text-white">{page.title}</td><td className="px-5 py-4"><label className="inline-flex min-h-11 min-w-11 items-center justify-center"><input type="radio" name="home-page" aria-label={`Definir ${page.title} como página inicial`} className="h-4 w-4 accent-sky-600" checked={homePage?.id === page.id} disabled={busy} onChange={() => selectHomePage(page)} /></label></td><td className="px-5 py-4 text-slate-500 dark:text-slate-400">/{page.slug}{homePage?.id === page.id && <span className="block text-xs">Também em /</span>}</td><td className="px-5 py-4 whitespace-nowrap">{formatDate(page.created_at)}</td><td className="px-5 py-4"><div className="flex justify-end gap-2"><button className="panel-button panel-button-secondary px-3 py-2" onClick={() => navigate(`/project/${projectId}/section-builder/${page.id}`)}><Pencil className="w-4 h-4" />Editar</button><button className="panel-button px-3 py-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-50" disabled={busy || homePage?.id === page.id} title={homePage?.id === page.id ? 'Escolha outra página inicial antes de apagar esta página.' : undefined} onClick={() => setModal({ type: 'delete', page })}><Trash2 className="w-4 h-4" />Apagar</button></div></td></tr>)}</tbody>
                </table></div> : <div className="p-10 text-center"><FileText className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600" /><p className="mt-3 font-medium text-slate-800 dark:text-white">Sem páginas</p><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Crie a primeira página deste projeto.</p></div>}
            </section>}
            {activeTab === 'menus' && <MenuManager projectId={projectId} pages={pages} />}
            {activeTab === 'templates' && <TemplateManager projectId={projectId} pages={pages} />}
            {activeTab === 'formulários' && <FormManager projectId={projectId} />}
            {activeTab === 'blog' && <BlogManager projectId={projectId} />}
            {activeTab === 'media' && <MediaGallery projectId={projectId} />}
            {activeTab === 'submissões' && <section className="panel-card p-6 grid gap-4">{submissions.length ? submissions.map(item => <article key={item.id} className="border-b border-slate-200 dark:border-slate-700 last:border-0 pb-4 last:pb-0"><p className="font-medium text-slate-900 dark:text-white">{item.form?.title || 'Formulário'} · {formatDate(item.created_at)}</p><dl className="mt-2 grid gap-1 text-sm">{submissionDisplayRows(item.data, item.form?.schema).map(row => <div key={row.key} className="grid sm:grid-cols-[minmax(8rem,1fr)_2fr] gap-1 sm:gap-2"><dt className="font-medium text-slate-700 dark:text-slate-300">{row.label}</dt><dd className="break-words text-slate-600 dark:text-slate-400">{row.value}</dd></div>)}</dl></article>) : <p className="text-slate-500 dark:text-slate-400">Sem submissões.</p>}</section>}
            {activeTab === 'publicação' && <div className="grid lg:grid-cols-2 gap-6">
                <section className="panel-card p-6"><h2 className="font-semibold text-slate-900 dark:text-white">Hosting</h2>{hosting ? <dl className="mt-4 grid gap-3 text-sm text-slate-600 dark:text-slate-300"><div><dt className="text-slate-500 dark:text-slate-400">Estado</dt><dd className="font-medium">{hosting.status}</dd></div><div><dt className="text-slate-500 dark:text-slate-400">Nameservers</dt><dd>{hosting.nameservers?.join(', ') || '—'}</dd></div><div><dt className="text-slate-500 dark:text-slate-400">URL</dt><dd className="break-all">{hosting.pages_url || '—'}</dd></div><div><dt className="text-slate-500 dark:text-slate-400">Domínio</dt><dd>{hosting.domain || '—'}</dd></div>{hosting.last_error && <div><dt className="text-red-600 dark:text-red-400">Último erro</dt><dd className="text-red-600 dark:text-red-400">{hosting.last_error}</dd></div>}</dl> : <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Hosting ainda não configurado.</p>}</section>
                <section className="panel-card p-6"><h2 className="font-semibold text-slate-900 dark:text-white">Histórico de publicações</h2>{deployments.length ? <div className="mt-3 divide-y divide-slate-200 dark:divide-slate-700">{deployments.map(item => <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm text-slate-600 dark:text-slate-300"><span>{formatDate(item.created_at)} · {item.status}</span>{item.status === 'success' && <button className="panel-button panel-button-secondary px-3 py-2" disabled={busy} onClick={() => run(() => rollbackSite(projectId, item.id), 'Rollback concluído.')}><RotateCcw className="w-4 h-4" />Rollback</button>}</div>)}</div> : <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Sem publicações.</p>}</section>
            </div>}
            {activeTab === 'definições' && <ProjectSettings onHostingChange={hosting => setData(current => current?.project.id === projectId ? { ...current, hosting } : current)} />}
            {activeTab === 'sistema' && <SystemSettings />}
            </>}
        </div>

        <ConfirmationModal isOpen={modal?.type === 'create'} onClose={() => { setModal(null); setModalError(''); }} onConfirm={createPage} title="Nova página" message="Indique o título da página." confirmText="Criar página" type="info" isLoading={busy} errorMessage={modalError} showInput inputLabel="Título" inputPlaceholder="Ex.: Sobre nós" />
        <ConfirmationModal isOpen={modal?.type === 'delete'} onClose={() => setModal(null)} onConfirm={() => deletePage(modal.page)} title="Apagar página" message={`Tem a certeza de que pretende apagar “${modal?.page?.title || ''}”?`} confirmText="Apagar" isLoading={busy} />
    </PanelLayout>;
}
