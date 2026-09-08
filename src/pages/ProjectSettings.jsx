import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { configureDomain } from '../utils/publishService';

export default function ProjectSettings({ onHostingChange }) {
    const { projectId } = useParams();
    return <Settings key={projectId} projectId={projectId} onHostingChange={onHostingChange} />;
}

function Settings({ projectId, onHostingChange }) {
    const [form, setForm] = useState({ title: '', description: '' });
    const [hosting, setHosting] = useState(null);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [error, setError] = useState('');
    const [domain, setDomain] = useState('');
    const [loading, setLoading] = useState(true);
    const [configuring, setConfiguring] = useState(false);
    const [domainError, setDomainError] = useState('');
    const [domainMessage, setDomainMessage] = useState('');
    const mounted = useRef(false);

    useEffect(() => {
        mounted.current = true;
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
                setDomain(hostingResult.data?.domain || '');
                setLoading(false);
            }
        }).catch(cause => {
            if (active) setError(cause.message);
        });
        return () => { active = false; mounted.current = false; };
    }, [projectId]);

    const saveDomain = async event => {
        event.preventDefault();
        if (loading || configuring || !domain.trim()) return;
        setConfiguring(true);
        setDomainError('');
        setDomainMessage('');
        try {
            const result = await configureDomain(projectId, domain);
            if (!mounted.current) return;
            const next = { ...hosting, domain: result.domain, status: result.status, nameservers: result.nameservers, pages_url: result.pagesUrl, last_error: null };
            setHosting(next);
            setDomain(result.domain);
            setDomainMessage(result.status === 'active' ? 'Domínio ativo. Publique o site para atualizar os seus endereços.' : 'Domínio guardado. Configure os nameservers indicados e volte a verificar a ligação.');
            onHostingChange?.(next);
        } catch (cause) {
            if (mounted.current) setDomainError(cause.message || 'Não foi possível configurar o domínio.');
        } finally {
            if (mounted.current) setConfiguring(false);
        }
    };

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
        <form onSubmit={saveDomain} className="panel-card p-6 grid gap-4" aria-labelledby="domain-heading">
            <div>
                <h2 id="domain-heading" className="font-semibold text-slate-900 dark:text-white">Domínio próprio</h2>
                <p id="domain-help" className="mt-2 text-sm text-slate-600 dark:text-slate-300">Ligue um domínio que já possui, como minhaempresa.pt. A configuração inclui www e exige alterar os nameservers no fornecedor onde registou o domínio.</p>
            </div>
            <label className="grid gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">Domínio
                <input name="domain" required maxLength={253} disabled={loading || configuring} aria-describedby="domain-help" autoCapitalize="none" spellCheck={false} placeholder="minhaempresa.pt" className="panel-input min-w-0" value={domain} onChange={event => { setDomain(event.target.value); setDomainError(''); setDomainMessage(''); }} />
            </label>
            <p className="text-sm text-slate-600 dark:text-slate-300">Antes de mudar os nameservers, confirme que os registos DNS existentes, incluindo os do email, estão preservados. Se precisar de ajuda, contacte o suporte.</p>
            {hosting?.domain && <p className="text-sm text-slate-600 dark:text-slate-300">Para trocar um domínio já associado, contacte o suporte.</p>}
            <button disabled={loading || configuring || !domain.trim()} className="panel-button panel-button-primary w-fit disabled:opacity-50 disabled:cursor-not-allowed">{configuring ? 'A verificar…' : hosting?.domain === domain.trim().toLowerCase() ? 'Verificar ligação' : 'Configurar domínio'}</button>
            {loading && !error && <p role="status" className="text-sm text-slate-500">A carregar configuração…</p>}
            {hosting && <div className="grid gap-3 text-sm text-slate-600 dark:text-slate-300">
                <p>Estado: <strong>{({ active: 'Ativo', pending_dns: 'DNS pendente', error: 'Erro na configuração' })[hosting.status] || 'Não configurado'}</strong>{hosting.domain && ` · ${hosting.domain}`}</p>
                {hosting.nameservers?.length > 0 && <div><p className="font-medium">Nameservers a configurar</p><ul className="mt-2 grid gap-1">{hosting.nameservers.map(server => <li key={server} className="break-all font-mono">{server}</li>)}</ul><p className="mt-2">Depois de guardar a alteração no fornecedor, aguarde a propagação e carregue em Verificar ligação.</p></div>}
                {hosting.pages_url && <p className="break-all">Endereço provisório: {hosting.pages_url}</p>}
                {hosting.last_error && <p role="alert" className="text-red-700 dark:text-red-400">{hosting.last_error}</p>}
            </div>}
            {domainMessage && <p role="status" className="text-sm text-green-700 dark:text-green-400">{domainMessage}</p>}
            {domainError && <p role="alert" className="text-sm text-red-700 dark:text-red-400">{domainError}</p>}
        </form>
    </section>;
}
