import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { KeyRound, Pencil, RefreshCw, Save, Search, ShieldCheck, X } from 'lucide-react';
import ConfirmationModal from './ConfirmationModal';
import { api } from '../lib/api';
import { adminUserRows, profileUpdatePayload } from '../utils/adminUsers';
import { listAdminUsers, promoteAdminUser } from '../utils/publishService';

// ponytail: one Auth page covers the current scale; add server-side search/pagination above 100 users.
const AUTH_USER_LIMIT = 100;

const roleLabels = {
    admin: { label: 'Administrador', className: 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200' },
    client: { label: 'Cliente', className: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200' },
    protected: { label: 'Protegido', className: 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-300' },
};

export default function AdminUsersPanel({ profiles, onProfileUpdated, currentUserId, loading = false }) {
    const [accounts, setAccounts] = useState([]);
    const [authTotal, setAuthTotal] = useState(0);
    const [authLoading, setAuthLoading] = useState(true);
    const [authError, setAuthError] = useState('');
    const [query, setQuery] = useState('');
    const [roleFilter, setRoleFilter] = useState('all');
    const [editingId, setEditingId] = useState(null);
    const [draft, setDraft] = useState({ full_name: '', company_name: '', phone: '' });
    const [saving, setSaving] = useState(false);
    const [pending, setPending] = useState({});
    const [promotion, setPromotion] = useState(null);
    const [feedback, setFeedback] = useState(null);

    const loadAccounts = useCallback(async () => {
        setAuthLoading(true);
        setAuthError('');
        try {
            const result = await listAdminUsers({ perPage: AUTH_USER_LIMIT });
            setAccounts(result?.users || []);
            setAuthTotal(result?.pagination?.total || result?.users?.length || 0);
        } catch {
            setAccounts([]);
            setAuthTotal(0);
            setAuthError('Não foi possível consultar os acessos Auth. Os perfis continuam disponíveis para edição.');
        } finally {
            setAuthLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!loading) loadAccounts();
    }, [loadAccounts, loading]);

    const rows = useMemo(() => adminUserRows({
        users: accounts,
        profiles,
        query,
        role: roleFilter,
    }), [accounts, profiles, query, roleFilter]);

    const edit = profile => {
        setEditingId(profile.id);
        setDraft({
            full_name: profile.full_name || '',
            company_name: profile.company_name || '',
            phone: profile.phone || '',
        });
        setFeedback(null);
    };

    const save = async event => {
        event.preventDefault();
        setSaving(true);
        setFeedback(null);
        try {
            const payload = profileUpdatePayload(draft);
            const { data, error } = await api.from('profiles')
                .update(payload)
                .eq('id', editingId)
                .select('id,email,full_name,company_name,phone,created_at')
                .single();
            if (error) throw new Error('Não foi possível atualizar o perfil.');
            onProfileUpdated(data);
            setEditingId(null);
            setFeedback({ type: 'success', text: `Perfil de ${data.email} atualizado.` });
        } catch (cause) {
            setFeedback({ type: 'error', text: cause.message || 'Não foi possível atualizar o perfil.' });
        } finally {
            setSaving(false);
        }
    };

    const runAction = async (account, task) => {
        setPending(current => ({ ...current, [account.id]: true }));
        setFeedback(null);
        try {
            return await task();
        } catch (cause) {
            setFeedback({ type: 'error', text: cause.message || 'Não foi possível concluir a operação.' });
            return null;
        } finally {
            setPending(current => {
                const next = { ...current };
                delete next[account.id];
                return next;
            });
        }
    };

    const recoverPassword = async account => {
        const sent = await runAction(account, async () => {
            const { error } = await api.auth.resetPasswordForEmail(account.email, {
                redirectTo: `${window.location.origin}/update-password`,
            });
            if (error) throw new Error('Não foi possível enviar a recuperação de password.');
            return true;
        });
        if (sent) setFeedback({ type: 'success', text: `Email de recuperação enviado para ${account.email}.` });
    };

    const promote = async account => {
        const result = await runAction(account, () => promoteAdminUser(account.id));
        setPromotion(null);
        if (!result?.user) return;
        setAccounts(current => current.map(item => item.id === account.id ? result.user : item));
        setFeedback({ type: 'success', text: `${account.email} foi promovido. O novo acesso entra em vigor numa nova sessão.` });
    };

    const isLoading = loading || authLoading;

    return (
        <>
            <section id="utilizadores" className="overflow-hidden rounded-[5px] border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
                <div className="flex flex-col gap-4 border-b border-slate-200 p-5 dark:border-slate-700 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                        <h2 className="text-lg font-semibold">Utilizadores e acessos</h2>
                        <p className="text-sm text-slate-500 dark:text-slate-400">Edite contactos, envie recuperação de password e atribua acessos. Promoções não podem ser revertidas e a eliminação segura de contas não está disponível neste painel.</p>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-[minmax(240px,1fr)_160px_auto]">
                        <label className="grid gap-1 text-sm font-medium" htmlFor="user-search">
                            Pesquisar
                            <span className="relative">
                                <Search aria-hidden="true" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                <input id="user-search" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Nome, email, empresa ou telefone" className="w-full rounded-[5px] border border-slate-300 bg-white py-2 pl-9 pr-3 font-normal text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white" />
                            </span>
                        </label>
                        <label className="grid gap-1 text-sm font-medium" htmlFor="role-filter">
                            Acesso
                            <select id="role-filter" value={roleFilter} onChange={event => setRoleFilter(event.target.value)} className="rounded-[5px] border border-slate-300 bg-white px-3 py-2 font-normal text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white">
                                <option value="all">Todos</option>
                                <option value="admin">Administradores</option>
                                <option value="client">Clientes</option>
                                <option value="protected">Protegidos</option>
                            </select>
                        </label>
                        <button type="button" onClick={loadAccounts} disabled={authLoading} className="self-end rounded-[5px] border border-slate-300 p-2.5 text-slate-600 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700" aria-label="Atualizar acessos" title="Atualizar acessos">
                            <RefreshCw aria-hidden="true" className={`h-5 w-5 ${authLoading ? 'animate-spin' : ''}`} />
                        </button>
                    </div>
                </div>

                <div className="px-5 pt-4 text-sm text-slate-500 dark:text-slate-400">{rows.length} utilizadores visíveis</div>
                {authTotal > accounts.length && <p className="mx-5 mt-3 rounded-[5px] border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">A mostrar os primeiros {accounts.length} de {authTotal} utilizadores Auth.</p>}
                {authError && <p role="alert" className="mx-5 mt-3 rounded-[5px] border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">{authError}</p>}
                {feedback && <p role={feedback.type === 'error' ? 'alert' : 'status'} className={`mx-5 mt-3 rounded-[5px] border p-3 text-sm ${feedback.type === 'error' ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200' : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'}`}>{feedback.text}</p>}

                <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[1040px] text-left text-sm">
                        <caption className="sr-only">Utilizadores, dados de perfil e nível de acesso</caption>
                        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-900/50 dark:text-slate-400">
                            <tr>
                                <th scope="col" className="px-5 py-3">Utilizador</th>
                                <th scope="col" className="px-5 py-3">Contacto</th>
                                <th scope="col" className="px-5 py-3">Acesso</th>
                                <th scope="col" className="px-5 py-3 text-right">Ações</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                            {isLoading ? (
                                <tr><td colSpan="4" className="px-5 py-10 text-center text-slate-500">A carregar utilizadores…</td></tr>
                            ) : rows.length === 0 ? (
                                <tr><td colSpan="4" className="px-5 py-10 text-center text-slate-500">{query || roleFilter !== 'all' ? 'Nenhum utilizador corresponde aos filtros.' : 'Ainda não existem utilizadores.'}</td></tr>
                            ) : rows.map(account => {
                                const profile = account.profile;
                                const role = roleLabels[account.role] || roleLabels.protected;
                                const rowBusy = Boolean(pending[account.id]);
                                if (editingId === account.id && profile) return (
                                    <tr key={account.id}>
                                        <td colSpan="4" className="p-5">
                                            <form onSubmit={save} className="grid gap-4 lg:grid-cols-3 lg:items-end">
                                                <label className="grid gap-1 font-medium" htmlFor={`profile-name-${account.id}`}>
                                                    Nome completo
                                                    <input id={`profile-name-${account.id}`} required autoFocus value={draft.full_name} onChange={event => setDraft(current => ({ ...current, full_name: event.target.value }))} className="rounded-[5px] border border-slate-300 bg-white px-3 py-2 font-normal text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white" />
                                                </label>
                                                <label className="grid gap-1 font-medium" htmlFor={`profile-company-${account.id}`}>
                                                    Empresa
                                                    <input id={`profile-company-${account.id}`} value={draft.company_name} onChange={event => setDraft(current => ({ ...current, company_name: event.target.value }))} className="rounded-[5px] border border-slate-300 bg-white px-3 py-2 font-normal text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white" />
                                                </label>
                                                <div className="flex items-end gap-2">
                                                    <label className="grid min-w-0 flex-1 gap-1 font-medium" htmlFor={`profile-phone-${account.id}`}>
                                                        Telefone
                                                        <input id={`profile-phone-${account.id}`} type="tel" value={draft.phone} onChange={event => setDraft(current => ({ ...current, phone: event.target.value }))} className="rounded-[5px] border border-slate-300 bg-white px-3 py-2 font-normal text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white" />
                                                    </label>
                                                    <button type="submit" disabled={saving} className="rounded-[5px] bg-blue-600 p-2.5 text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50" aria-label={`Guardar perfil de ${account.email}`} title="Guardar">
                                                        <Save aria-hidden="true" className="h-4 w-4" />
                                                    </button>
                                                    <button type="button" disabled={saving} onClick={() => setEditingId(null)} className="rounded-[5px] border border-slate-300 p-2.5 text-slate-600 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700" aria-label="Cancelar edição" title="Cancelar">
                                                        <X aria-hidden="true" className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            </form>
                                        </td>
                                    </tr>
                                );
                                return (
                                    <tr key={account.id} className="align-top hover:bg-slate-50/70 dark:hover:bg-slate-900/30">
                                        <td className="px-5 py-4">
                                            <p className="font-medium text-slate-900 dark:text-white">{profile?.full_name || 'Sem nome'} {account.id === currentUserId && <span className="font-normal text-slate-400">(sessão atual)</span>}</p>
                                            <p className="mt-1 text-slate-500 dark:text-slate-400">{account.email || 'Email indisponível'}</p>
                                        </td>
                                        <td className="px-5 py-4">
                                            <p>{profile?.company_name || 'Sem empresa'}</p>
                                            <p className="mt-1 text-slate-500 dark:text-slate-400">{profile?.phone || 'Sem telefone'}</p>
                                        </td>
                                        <td className="px-5 py-4">
                                            <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${role.className}`}>{role.label}</span>
                                            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{account.hasAuth ? (account.emailConfirmedAt ? 'Email confirmado' : 'Convite pendente') : 'Conta Auth indisponível'}</p>
                                        </td>
                                        <td className="px-5 py-4">
                                            <div className="flex flex-wrap justify-end gap-2">
                                                {profile && <button type="button" disabled={saving || rowBusy} onClick={() => edit(profile)} className="inline-flex items-center gap-2 rounded-[5px] border border-slate-300 px-3 py-2 font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700"><Pencil aria-hidden="true" className="h-4 w-4" />Editar</button>}
                                                {account.hasAuth && account.role !== 'protected' && <button type="button" disabled={rowBusy} onClick={() => recoverPassword(account)} className="inline-flex items-center gap-2 rounded-[5px] border border-slate-300 px-3 py-2 font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700"><KeyRound aria-hidden="true" className="h-4 w-4" />Recuperar password</button>}
                                                {account.role === 'client' && <button type="button" disabled={rowBusy} onClick={() => setPromotion(account)} className="inline-flex items-center gap-2 rounded-[5px] border border-blue-200 px-3 py-2 font-medium text-blue-700 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-blue-900 dark:text-blue-300 dark:hover:bg-blue-950/40"><ShieldCheck aria-hidden="true" className="h-4 w-4" />Promover</button>}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </section>

            <ConfirmationModal
                isOpen={Boolean(promotion)}
                onClose={() => setPromotion(null)}
                onConfirm={() => promote(promotion)}
                title="Promover a administrador?"
                message={promotion ? `Vai dar acesso administrativo a ${promotion.email}. Esta promoção não pode ser revertida neste painel.` : ''}
                confirmText="Promover"
                type="warning"
                isLoading={promotion ? Boolean(pending[promotion.id]) : false}
            />
        </>
    );
}
