import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ExternalLink, FolderOpen, RefreshCw, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import AdminUsersPanel from '../components/AdminUsersPanel';
import UserMenu from '../components/UserMenu';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { adminProjectRows } from '../utils/adminProjectRows';
import { configureDomain, inviteAdminUser } from '../utils/publishService';
import { normalizePanelLinkUrl } from '../utils/urlUtils';

const hostingLabels = {
    active: { label: 'Ativo', className: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900' },
    pending_dns: { label: 'DNS pendente', className: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900' },
    error: { label: 'Erro', className: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900' },
    not_configured: { label: 'Não configurado', className: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:border-slate-600' },
};

export default function AdminDashboard() {
    const { user, signOut } = useAuth();
    const navigate = useNavigate();
    const [profiles, setProfiles] = useState([]);
    const [projects, setProjects] = useState([]);
    const [hosting, setHosting] = useState([]);
    const [form, setForm] = useState({ email: '', fullName: '', siteTitle: '' });
    const [domains, setDomains] = useState({});
    const [query, setQuery] = useState('');
    const [hostingStatus, setHostingStatus] = useState('all');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [loading, setLoading] = useState(true);

    const load = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const results = await Promise.all([
                api.from('profiles').select('id,email,full_name,company_name,phone,created_at').order('created_at', { ascending: false }),
                api.from('projects').select('id,title,user_id,description,created_at').order('created_at', { ascending: false }),
                api.from('project_hosting').select('*'),
            ]);
            const failure = results.find(result => result.error)?.error;
            if (failure) throw failure;
            setProfiles(results[0].data || []);
            setProjects(results[1].data || []);
            setHosting(results[2].data || []);
        } catch (cause) {
            setError(cause.message || 'Não foi possível carregar a administração.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const rows = useMemo(() => adminProjectRows({
        profiles,
        projects,
        hosting,
        query,
        hostingStatus,
    }), [profiles, projects, hosting, query, hostingStatus]);

    const invite = async event => {
        event.preventDefault();
        setBusy(true);
        setError('');
        setMessage('');
        try {
            await inviteAdminUser(form.email, form.fullName, form.siteTitle);
            setMessage('Convite enviado e projeto criado.');
            setForm({ email: '', fullName: '', siteTitle: '' });
            await load();
        } catch (cause) {
            setError(cause.message);
        } finally {
            setBusy(false);
        }
    };

    const saveDomain = async (projectId, domain) => {
        setBusy(true);
        setError('');
        setMessage('');
        try {
            await configureDomain(projectId, domain);
            setMessage('Domínio configurado; confirme os nameservers apresentados.');
            setDomains(current => {
                const next = { ...current };
                delete next[projectId];
                return next;
            });
            await load();
        } catch (cause) {
            setError(cause.message);
        } finally {
            setBusy(false);
        }
    };

    const logout = async () => {
        await signOut();
        navigate('/login');
    };

    return (
        <main className="min-h-screen bg-slate-50 p-4 text-slate-900 transition-colors dark:bg-slate-900 dark:text-white sm:p-6 md:p-10">
            <div className="mx-auto grid max-w-7xl gap-6">
                <header className="flex flex-col gap-4 border-b border-slate-200 pb-5 dark:border-slate-700 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-4">
                        <img src="/blokix_logo_transparente_preto.png" alt="Blokix" className="h-10 w-auto object-contain dark:hidden" />
                        <img src="/blokix_logo_transparente_branco.png" alt="Blokix" className="hidden h-10 w-auto object-contain dark:block" />
                        <div>
                            <h1 className="text-2xl font-bold">Administração</h1>
                            <p className="text-sm text-slate-500 dark:text-slate-400">Clientes, projetos e alojamento</p>
                        </div>
                    </div>
                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                        <a href="#utilizadores" className="rounded-[5px] border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800">
                            Utilizadores
                        </a>
                        <a href="#novo-cliente" className="rounded-[5px] bg-[#1b98e0] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1683c2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2">
                            Novo cliente
                        </a>
                        <UserMenu user={user} hideAccountLink roleLabelOverride="Administrador" onLogout={logout} />
                    </div>
                </header>

                {message && <p role="status" className="rounded-[5px] border border-blue-200 bg-blue-50 p-3 text-blue-800 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200">{message}</p>}
                {error && <p role="alert" className="rounded-[5px] border border-red-200 bg-red-50 p-3 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">{error}</p>}

                <section id="novo-cliente" className="rounded-[5px] border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800">
                    <div className="mb-4">
                        <h2 className="text-lg font-semibold">Convidar novo cliente</h2>
                        <p className="text-sm text-slate-500 dark:text-slate-400">O convite cria o primeiro projeto com acesso de cliente.</p>
                    </div>
                    <form onSubmit={invite} className="grid gap-4 md:grid-cols-4 md:items-end">
                        <label className="grid gap-1 text-sm font-medium" htmlFor="invite-email">
                            Email
                            <input id="invite-email" required type="email" value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} className="rounded-[5px] border border-slate-300 bg-white px-3 py-2.5 font-normal text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white" />
                        </label>
                        <label className="grid gap-1 text-sm font-medium" htmlFor="invite-name">
                            Nome completo
                            <input id="invite-name" required value={form.fullName} onChange={event => setForm({ ...form, fullName: event.target.value })} className="rounded-[5px] border border-slate-300 bg-white px-3 py-2.5 font-normal text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white" />
                        </label>
                        <label className="grid gap-1 text-sm font-medium" htmlFor="invite-site-title">
                            Título do site
                            <input id="invite-site-title" required value={form.siteTitle} onChange={event => setForm({ ...form, siteTitle: event.target.value })} className="rounded-[5px] border border-slate-300 bg-white px-3 py-2.5 font-normal text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white" />
                        </label>
                        <button type="submit" disabled={busy} className="rounded-[5px] bg-blue-600 px-4 py-2.5 font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
                            {busy ? 'A processar…' : 'Enviar convite'}
                        </button>
                    </form>
                </section>

                <AdminUsersPanel
                    profiles={profiles}
                    loading={loading}
                    currentUserId={user?.id}
                    onProfileUpdated={updated => setProfiles(current => current.map(profile => profile.id === updated.id ? updated : profile))}
                />

                <section className="overflow-hidden rounded-[5px] border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
                    <div className="flex flex-col gap-4 border-b border-slate-200 p-5 dark:border-slate-700 lg:flex-row lg:items-end lg:justify-between">
                        <div>
                            <h2 className="text-lg font-semibold">Clientes e projetos</h2>
                            <p className="text-sm text-slate-500 dark:text-slate-400">{rows.length} de {projects.length} projetos</p>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-[minmax(220px,1fr)_190px_auto]">
                            <label className="grid gap-1 text-sm font-medium" htmlFor="project-search">
                                Pesquisar
                                <span className="relative">
                                    <Search aria-hidden="true" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                    <input id="project-search" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Cliente, projeto ou domínio" className="w-full rounded-[5px] border border-slate-300 bg-white py-2 pl-9 pr-3 font-normal text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white" />
                                </span>
                            </label>
                            <label className="grid gap-1 text-sm font-medium" htmlFor="hosting-status">
                                Alojamento
                                <select id="hosting-status" value={hostingStatus} onChange={event => setHostingStatus(event.target.value)} className="rounded-[5px] border border-slate-300 bg-white px-3 py-2 font-normal text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white">
                                    <option value="all">Todos</option>
                                    <option value="active">Ativo</option>
                                    <option value="pending_dns">DNS pendente</option>
                                    <option value="error">Com erro</option>
                                    <option value="not_configured">Não configurado</option>
                                </select>
                            </label>
                            <button type="button" onClick={load} disabled={loading || busy} className="self-end rounded-[5px] border border-slate-300 p-2.5 text-slate-600 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700" aria-label="Atualizar lista" title="Atualizar lista">
                                <RefreshCw aria-hidden="true" className={`h-5 w-5 ${loading ? 'animate-spin' : ''}`} />
                            </button>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[960px] text-left text-sm">
                            <caption className="sr-only">Clientes, projetos e respetivo estado de alojamento</caption>
                            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-900/50 dark:text-slate-400">
                                <tr>
                                    <th scope="col" className="px-5 py-3">Cliente</th>
                                    <th scope="col" className="px-5 py-3">Projeto</th>
                                    <th scope="col" className="px-5 py-3">Alojamento</th>
                                    <th scope="col" className="px-5 py-3">Domínio</th>
                                    <th scope="col" className="px-5 py-3 text-right">Ações</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                                {loading ? (
                                    <tr><td colSpan="5" className="px-5 py-10 text-center text-slate-500">A carregar projetos…</td></tr>
                                ) : rows.length === 0 ? (
                                    <tr><td colSpan="5" className="px-5 py-10 text-center text-slate-500">{projects.length ? 'Nenhum projeto corresponde à pesquisa.' : 'Ainda não existem projetos associados.'}</td></tr>
                                ) : rows.map(({ project, client, host }) => {
                                    const status = hostingLabels[host?.status || 'not_configured'];
                                    const pagesUrl = normalizePanelLinkUrl(host?.pages_url, '');
                                    const domain = domains[project.id] ?? host?.domain ?? '';
                                    return (
                                        <tr key={project.id} className="align-top hover:bg-slate-50/70 dark:hover:bg-slate-900/30">
                                            <td className="px-5 py-4">
                                                <p className="font-medium text-slate-900 dark:text-white">{client?.full_name || 'Sem nome'}</p>
                                                <p className="mt-1 text-slate-500 dark:text-slate-400">{client?.email || 'Email indisponível'}</p>
                                            </td>
                                            <td className="px-5 py-4">
                                                <p className="font-medium text-slate-900 dark:text-white">{project.title}</p>
                                                {project.description && <p className="mt-1 max-w-xs truncate text-slate-500 dark:text-slate-400">{project.description}</p>}
                                            </td>
                                            <td className="px-5 py-4">
                                                <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${status.className}`}>{status.label}</span>
                                                {host?.nameservers?.length > 0 && <p className="mt-2 max-w-xs text-xs text-slate-500 dark:text-slate-400">{host.nameservers.join(', ')}</p>}
                                            </td>
                                            <td className="px-5 py-4">
                                                <div className="flex max-w-xs gap-2">
                                                    <input aria-label={`Domínio de ${project.title}`} value={domain} onChange={event => setDomains(current => ({ ...current, [project.id]: event.target.value }))} placeholder="exemplo.pt" className="min-w-0 flex-1 rounded-[5px] border border-slate-300 bg-white px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white" />
                                                    <button type="button" disabled={busy || !domain.trim()} onClick={() => saveDomain(project.id, domain)} className="rounded-[5px] border border-slate-300 px-3 py-2 font-medium transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-600 dark:hover:bg-slate-700">
                                                        Guardar
                                                    </button>
                                                </div>
                                            </td>
                                            <td className="px-5 py-4">
                                                <div className="flex justify-end gap-2">
                                                    {pagesUrl && (
                                                        <a href={pagesUrl} target="_blank" rel="noreferrer" className="rounded-[5px] border border-slate-300 p-2 text-slate-600 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700" aria-label={`Abrir site de ${project.title}`} title="Abrir site">
                                                            <ExternalLink aria-hidden="true" className="h-4 w-4" />
                                                        </a>
                                                    )}
                                                    <button type="button" onClick={() => navigate(`/project/${project.id}`)} className="inline-flex items-center gap-2 rounded-[5px] bg-slate-900 px-3 py-2 font-medium text-white transition-colors hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200">
                                                        <FolderOpen aria-hidden="true" className="h-4 w-4" />
                                                        Abrir projeto
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        </main>
    );
}
