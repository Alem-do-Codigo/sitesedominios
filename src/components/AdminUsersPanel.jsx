import React, { useMemo, useState } from 'react';
import { Pencil, Save, Search, X } from 'lucide-react';
import { api } from '../lib/api';
import { adminProfileRows, profileUpdatePayload } from '../utils/adminUsers';

export default function AdminUsersPanel({ profiles, onProfileUpdated, loading = false }) {
    const [query, setQuery] = useState('');
    const [editingId, setEditingId] = useState(null);
    const [draft, setDraft] = useState({ full_name: '', company_name: '', phone: '' });
    const [saving, setSaving] = useState(false);
    const [feedback, setFeedback] = useState(null);
    const rows = useMemo(() => adminProfileRows(profiles, query), [profiles, query]);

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

    return (
        <section id="utilizadores" className="overflow-hidden rounded-[5px] border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
            <div className="flex flex-col gap-4 border-b border-slate-200 p-5 dark:border-slate-700 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h2 className="text-lg font-semibold">Utilizadores e contactos</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Edite apenas os dados de perfil autorizados.</p>
                </div>
                <label className="grid gap-1 text-sm font-medium" htmlFor="user-search">
                    Pesquisar
                    <span className="relative">
                        <Search aria-hidden="true" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input id="user-search" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Nome, email, empresa ou telefone" className="w-full min-w-64 rounded-[5px] border border-slate-300 bg-white py-2 pl-9 pr-3 font-normal text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white" />
                    </span>
                </label>
            </div>

            {feedback && <p role={feedback.type === 'error' ? 'alert' : 'status'} className={`m-5 rounded-[5px] border p-3 text-sm ${feedback.type === 'error' ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200' : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'}`}>{feedback.text}</p>}

            <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                    <caption className="sr-only">Utilizadores e respetivos dados de perfil</caption>
                    <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-900/50 dark:text-slate-400">
                        <tr>
                            <th scope="col" className="px-5 py-3">Utilizador</th>
                            <th scope="col" className="px-5 py-3">Contacto</th>
                            <th scope="col" className="px-5 py-3 text-right">Ações</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                        {loading ? (
                            <tr><td colSpan="3" className="px-5 py-10 text-center text-slate-500">A carregar utilizadores…</td></tr>
                        ) : rows.length === 0 ? (
                            <tr><td colSpan="3" className="px-5 py-10 text-center text-slate-500">{query ? 'Nenhum utilizador corresponde à pesquisa.' : 'Ainda não existem utilizadores.'}</td></tr>
                        ) : rows.map(profile => editingId === profile.id ? (
                            <tr key={profile.id}>
                                <td colSpan="3" className="p-5">
                                    <form onSubmit={save} className="grid gap-4 lg:grid-cols-3 lg:items-end">
                                        <label className="grid gap-1 font-medium" htmlFor={`profile-name-${profile.id}`}>
                                            Nome completo
                                            <input id={`profile-name-${profile.id}`} required autoFocus value={draft.full_name} onChange={event => setDraft(current => ({ ...current, full_name: event.target.value }))} className="rounded-[5px] border border-slate-300 bg-white px-3 py-2 font-normal text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white" />
                                        </label>
                                        <label className="grid gap-1 font-medium" htmlFor={`profile-company-${profile.id}`}>
                                            Empresa
                                            <input id={`profile-company-${profile.id}`} value={draft.company_name} onChange={event => setDraft(current => ({ ...current, company_name: event.target.value }))} className="rounded-[5px] border border-slate-300 bg-white px-3 py-2 font-normal text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white" />
                                        </label>
                                        <div className="flex items-end gap-2">
                                            <label className="grid min-w-0 flex-1 gap-1 font-medium" htmlFor={`profile-phone-${profile.id}`}>
                                                Telefone
                                                <input id={`profile-phone-${profile.id}`} type="tel" value={draft.phone} onChange={event => setDraft(current => ({ ...current, phone: event.target.value }))} className="rounded-[5px] border border-slate-300 bg-white px-3 py-2 font-normal text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white" />
                                            </label>
                                            <button type="submit" disabled={saving} className="rounded-[5px] bg-blue-600 p-2.5 text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50" aria-label={`Guardar perfil de ${profile.email}`} title="Guardar">
                                                <Save aria-hidden="true" className="h-4 w-4" />
                                            </button>
                                            <button type="button" disabled={saving} onClick={() => setEditingId(null)} className="rounded-[5px] border border-slate-300 p-2.5 text-slate-600 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700" aria-label="Cancelar edição" title="Cancelar">
                                                <X aria-hidden="true" className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </form>
                                </td>
                            </tr>
                        ) : (
                            <tr key={profile.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/30">
                                <td className="px-5 py-4">
                                    <p className="font-medium text-slate-900 dark:text-white">{profile.full_name || 'Sem nome'}</p>
                                    <p className="mt-1 text-slate-500 dark:text-slate-400">{profile.email}</p>
                                </td>
                                <td className="px-5 py-4">
                                    <p>{profile.company_name || 'Sem empresa'}</p>
                                    <p className="mt-1 text-slate-500 dark:text-slate-400">{profile.phone || 'Sem telefone'}</p>
                                </td>
                                <td className="px-5 py-4 text-right">
                                    <button type="button" disabled={saving} onClick={() => edit(profile)} className="inline-flex items-center gap-2 rounded-[5px] border border-slate-300 px-3 py-2 font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700">
                                        <Pencil aria-hidden="true" className="h-4 w-4" />
                                        Editar perfil
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </section>
    );
}
