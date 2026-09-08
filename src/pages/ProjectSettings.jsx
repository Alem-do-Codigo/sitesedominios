import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Image as ImageIcon, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { configureDomain } from '../utils/publishService';
import { defaultProjectSettings, validateProjectSettings } from '../utils/projectSettings';
import { FONT_LIST, ensureGoogleFontsLoaded } from '../utils/fontList';
import { previewMediaUrl, registerMediaPreview } from '../utils/mediaRefs';
import ColorInput from '../components/ColorInput';
import RichTextEditor from '../components/RichTextEditor';
import ImagePickerModal from '../components/ImagePickerModal';
import { sanitizeLegalHtml } from '../utils/sanitizePanelHtml';

const fieldClass = 'panel-input min-w-0';
const projectFonts = FONT_LIST.filter(({ value }) => value && !['Primary', 'Secondary'].includes(value));
const legalFields = [
    ['privacyPolicyContent', 'Política de privacidade'],
    ['cookiePolicyContent', 'Política de cookies'],
    ['termsOfUseContent', 'Termos de utilização'],
];
const faviconMimeTypes = ['image/png', 'image/x-icon', 'image/vnd.microsoft.icon'];

const sanitizeLegalInput = (value) => ({
    ...value,
    ...Object.fromEntries(legalFields.map(([key]) => [key, sanitizeLegalHtml(value?.[key])])),
});

const snapshot = (form, settings) => JSON.stringify({ form, settings });

export default function ProjectSettings({ onHostingChange }) {
    const { projectId } = useParams();
    return <Settings key={projectId} projectId={projectId} onHostingChange={onHostingChange} />;
}

function Settings({ projectId, onHostingChange }) {
    const [form, setForm] = useState({ title: '', description: '' });
    const [settings, setSettings] = useState(defaultProjectSettings());
    const [media, setMedia] = useState([]);
    const [previewRevision, setPreviewRevision] = useState(0);
    const [hosting, setHosting] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [error, setError] = useState('');
    const [conflict, setConflict] = useState(false);
    const [domain, setDomain] = useState('');
    const [configuring, setConfiguring] = useState(false);
    const [domainError, setDomainError] = useState('');
    const [domainMessage, setDomainMessage] = useState('');
    const [mediaTarget, setMediaTarget] = useState(null);
    const loadedVersion = useRef(null);
    const loadedSnapshot = useRef('');
    const requestSequence = useRef(0);
    const mounted = useRef(false);

    const trackingEnabled = Boolean(settings.ga4MeasurementId || settings.metaPixelId);
    const currentSnapshot = useMemo(() => snapshot(form, settings), [form, settings]);
    const dirty = Boolean(loadedSnapshot.current) && currentSnapshot !== loadedSnapshot.current;

    const update = (key, value) => {
        setSaved(false);
        setSettings((previous) => ({ ...previous, [key]: value }));
    };

    const updateNested = (group, key, value) => {
        setSaved(false);
        setSettings((previous) => ({
            ...previous,
            [group]: { ...previous[group], [key]: value },
        }));
    };

    const load = useCallback(async () => {
        const sequence = ++requestSequence.current;
        setLoading(true);
        setError('');
        setConflict(false);

        try {
            const [projectResult, hostingResult, mediaResult] = await Promise.all([
                api.from('projects').select('title,description,site_settings,updated_at').eq('id', projectId).single(),
                api.from('project_hosting').select('*').eq('project_id', projectId).maybeSingle(),
                api.from('media').select('project_id,file_path,mime_type').eq('project_id', projectId),
            ]);
            const failure = projectResult.error || hostingResult.error || mediaResult.error;
            if (failure) throw failure;

            const paths = (mediaResult.data || []).map(({ file_path: filePath }) => filePath).filter(Boolean);
            if (paths.length) {
                const { data: previews } = await api.storage.from('uploads').createSignedUrls(paths, 3600);
                (previews || []).forEach((item, index) => registerMediaPreview(item.path || paths[index], item.signedUrl));
            }

            if (!mounted.current || sequence !== requestSequence.current) return;
            const nextForm = {
                title: projectResult.data?.title || '',
                description: projectResult.data?.description || '',
            };
            const nextSettings = validateProjectSettings(
                sanitizeLegalInput(projectResult.data?.site_settings || {}),
                { projectId, media: mediaResult.data || [] },
            );
            setForm(nextForm);
            setSettings(nextSettings);
            setMedia(mediaResult.data || []);
            setPreviewRevision((value) => value + 1);
            setHosting(hostingResult.data);
            setDomain(hostingResult.data?.domain || '');
            loadedVersion.current = projectResult.data?.updated_at || null;
            loadedSnapshot.current = snapshot(nextForm, nextSettings);
            setSaved(false);
        } catch (cause) {
            if (!mounted.current || sequence !== requestSequence.current) return;
            loadedVersion.current = null;
            loadedSnapshot.current = '';
            setError(cause.message || 'Não foi possível carregar as definições.');
        } finally {
            if (mounted.current && sequence === requestSequence.current) setLoading(false);
        }
    }, [projectId]);

    useEffect(() => {
        mounted.current = true;
        ensureGoogleFontsLoaded();
        load();
        return () => {
            mounted.current = false;
            requestSequence.current += 1;
        };
    }, [load]);

    const save = async (event) => {
        event.preventDefault();
        if (loading || saving || !loadedVersion.current || !dirty) return;
        setSaving(true);
        setError('');
        setConflict(false);
        setSaved(false);

        try {
            const cleanSettings = sanitizeLegalInput({
                ...settings,
                cookieConsent: {
                    ...settings.cookieConsent,
                    enabled: trackingEnabled || settings.cookieConsent.enabled,
                },
            });
            const normalized = validateProjectSettings(cleanSettings, { projectId, media });
            const result = await api
                .from('projects')
                .update({ title: form.title, description: form.description, site_settings: normalized })
                .eq('id', projectId)
                .eq('updated_at', loadedVersion.current)
                .select('updated_at')
                .maybeSingle();
            if (!mounted.current) return;
            if (result.error) throw result.error;
            if (!result.data) {
                setConflict(true);
                throw new Error('Este projeto foi alterado entretanto. Pode recarregar a versão mais recente.');
            }
            loadedVersion.current = result.data.updated_at;
            loadedSnapshot.current = snapshot(form, normalized);
            setSettings(normalized);
            setSaved(true);
        } catch (cause) {
            if (mounted.current) setError(cause.message || 'Não foi possível guardar as definições.');
        } finally {
            if (mounted.current) setSaving(false);
        }
    };

    const saveDomain = async (event) => {
        event.preventDefault();
        if (loading || configuring || !domain.trim()) return;
        setConfiguring(true);
        setDomainError('');
        setDomainMessage('');
        try {
            const result = await configureDomain(projectId, domain);
            if (!mounted.current) return;
            const next = {
                ...hosting,
                domain: result.domain,
                status: result.status,
                nameservers: result.nameservers,
                pages_url: result.pagesUrl,
                last_error: null,
            };
            setHosting(next);
            setDomain(result.domain);
            onHostingChange?.(next);
            setDomainMessage(result.status === 'active'
                ? 'Domínio ativo. Publique o site para atualizar os seus endereços.'
                : 'Domínio guardado. Configure os nameservers indicados e volte a verificar a ligação.');
        } catch (cause) {
            if (mounted.current) setDomainError(cause.message || 'Não foi possível configurar o domínio.');
        } finally {
            if (mounted.current) setConfiguring(false);
        }
    };

    const selectMedia = async (filePath) => {
        let selected = media.find((item) => item.file_path === filePath);
        if (!selected) {
            const { data, error: mediaError } = await api
                .from('media')
                .select('project_id,file_path,mime_type')
                .eq('project_id', projectId)
                .eq('file_path', filePath)
                .maybeSingle();
            if (!mounted.current) return;
            if (mediaError || !data) {
                setError(mediaError?.message || 'Não foi possível validar a imagem selecionada.');
                return;
            }
            selected = data;
            setMedia((current) => [...current, data]);
        }
        if (mediaTarget === 'favicon') {
            if (!selected || !faviconMimeTypes.includes(String(selected.mime_type || '').toLowerCase())) {
                setError('O favicon tem de ser um ficheiro PNG ou ICO.');
                return;
            }
            update('favicon', filePath);
        } else if (mediaTarget === 'cookieIcon') {
            updateNested('cookieConsent', 'iconUrl', filePath);
        } else if (mediaTarget === 'whatsappIcon') {
            updateNested('whatsappWidget', 'iconUrl', filePath);
        }
        setMediaTarget(null);
    };

    if (loading && !loadedVersion.current) {
        return <section className="panel-card p-6" role="status">A carregar definições…</section>;
    }

    return (
        <section className="max-w-4xl grid gap-6 pb-8">
            <form onSubmit={save} className="grid gap-6">
                <fieldset disabled={saving || loading} className="grid min-w-0 gap-6">
                <div className="panel-card p-6 grid gap-5">
                    <div>
                        <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Definições globais</h1>
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Estas opções aplicam-se ao site publicado e ao editor.</p>
                    </div>
                    <label className="grid gap-2 text-sm font-medium">
                        Título
                        <input required className={fieldClass} value={form.title} onChange={(event) => { setSaved(false); setForm({ ...form, title: event.target.value }); }} />
                    </label>
                    <label className="grid gap-2 text-sm font-medium">
                        Descrição
                        <textarea rows="3" className={`${fieldClass} resize-y`} value={form.description} onChange={(event) => { setSaved(false); setForm({ ...form, description: event.target.value }); }} />
                    </label>
                </div>

                <div className="panel-card p-6 grid gap-5">
                    <h2 className="font-semibold">Tipografia e cores</h2>
                    <div className="grid gap-4 sm:grid-cols-2">
                        {[
                            ['primaryFont', 'Fonte primária'],
                            ['secondaryFont', 'Fonte secundária'],
                        ].map(([key, label]) => (
                            <div key={key} className="grid gap-2 text-sm font-medium">
                                <label htmlFor={key}>{label}</label>
                                <select id={key} className={fieldClass} value={settings[key]} onChange={(event) => update(key, event.target.value)}>
                                    {projectFonts.map((font) => <option key={font.value} value={font.value}>{font.label}</option>)}
                                </select>
                                <span style={{ fontFamily: settings[key] }} className="text-base font-normal">Pré-visualização: Aa 123</span>
                            </div>
                        ))}
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                        {settings.projectColors.map((value, index) => (
                            <div key={index} className="flex items-end gap-2">
                                <ColorInput label={`Cor ${index + 1}`} value={value} showOpacity={false} presets={settings.projectColors} onChange={(next) => update('projectColors', settings.projectColors.map((color, colorIndex) => colorIndex === index ? next : color))} />
                                <button type="button" className="panel-button mb-3" aria-label={`Limpar cor ${index + 1}`} disabled={!value} onClick={() => update('projectColors', settings.projectColors.map((color, colorIndex) => colorIndex === index ? '' : color))}>
                                    <Trash2 size={15} aria-hidden="true" />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="panel-card p-6 grid gap-4">
                    <div>
                        <h2 className="font-semibold">Favicon</h2>
                        <p className="mt-1 text-sm text-slate-600">Use PNG ou ICO. Recomenda-se 32 × 32 px.</p>
                    </div>
                    {settings.favicon ? (
                        <div className="flex items-center gap-4">
                            <img key={previewRevision} src={previewMediaUrl(settings.favicon)} alt="Pré-visualização do favicon" className="h-12 w-12 rounded border object-contain" />
                            <button type="button" className="panel-button" onClick={() => update('favicon', '')}><Trash2 size={15} aria-hidden="true" /> Remover</button>
                        </div>
                    ) : <p className="text-sm text-slate-500">Nenhum favicon selecionado.</p>}
                    <button type="button" className="panel-button panel-button-primary w-fit" onClick={() => setMediaTarget('favicon')}><ImageIcon size={16} aria-hidden="true" /> Selecionar imagem</button>
                </div>

                <div className="panel-card p-6 grid gap-5">
                    <div>
                        <h2 className="font-semibold">Consentimento de cookies</h2>
                        <p className="mt-1 text-sm text-slate-600">O aviso fica ativo automaticamente quando existem medições configuradas.</p>
                    </div>
                    <label className="flex items-center gap-3 text-sm font-medium">
                        <input type="checkbox" checked={trackingEnabled || settings.cookieConsent.enabled} disabled={trackingEnabled} onChange={(event) => updateNested('cookieConsent', 'enabled', event.target.checked)} /> Ativar aviso de cookies
                    </label>
                    <div className="grid gap-3 sm:grid-cols-2">
                        {[
                            ['bgColor', 'Fundo'], ['borderColor', 'Borda'], ['textColor', 'Texto'],
                            ['linkColor', 'Links'], ['buttonBgColor', 'Fundo do botão'], ['buttonTextColor', 'Texto do botão'],
                        ].map(([key, label]) => <ColorInput key={key} label={label} value={settings.cookieConsent[key]} onChange={(value) => updateNested('cookieConsent', key, value)} />)}
                    </div>
                    <label className="grid gap-2 text-sm font-medium">
                        URL da política
                        <input type="url" className={fieldClass} value={settings.cookieConsent.policyLinkUrl} onChange={(event) => updateNested('cookieConsent', 'policyLinkUrl', event.target.value)} placeholder="https://…" />
                    </label>
                    <ImageChoice label="Ícone do aviso" hint="16 × 16 px é suficiente." value={settings.cookieConsent.iconUrl} previewRevision={previewRevision} onPick={() => setMediaTarget('cookieIcon')} onClear={() => updateNested('cookieConsent', 'iconUrl', '')} />
                </div>

                <div className="panel-card p-6 grid gap-5">
                    <div><h2 className="font-semibold">WhatsApp</h2><p className="mt-1 text-sm text-slate-600">Mostra um botão flutuante no site publicado.</p></div>
                    <label className="flex items-center gap-3 text-sm font-medium"><input type="checkbox" checked={settings.whatsappWidget.enabled} onChange={(event) => updateNested('whatsappWidget', 'enabled', event.target.checked)} /> Ativar botão WhatsApp</label>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <label className="grid gap-2 text-sm font-medium">Telefone internacional
                            <input type="tel" autoComplete="tel" className={fieldClass}
                                value={settings.whatsappWidget.phone ? `+${settings.whatsappWidget.phone}` : ''}
                                onChange={(event) => updateNested('whatsappWidget', 'phone', event.target.value.replace(/\D/g, ''))}
                                placeholder="+351…" />
                        </label>
                        <label className="grid gap-2 text-sm font-medium">Mensagem<input className={fieldClass} value={settings.whatsappWidget.message} onChange={(event) => updateNested('whatsappWidget', 'message', event.target.value)} /></label>
                    </div>
                    <ImageChoice label="Ícone do WhatsApp" hint="16 × 16 px é suficiente." value={settings.whatsappWidget.iconUrl} previewRevision={previewRevision} onPick={() => setMediaTarget('whatsappIcon')} onClear={() => updateNested('whatsappWidget', 'iconUrl', '')} />
                </div>

                <div className="panel-card p-6 grid gap-5">
                    <h2 className="font-semibold">Textos legais</h2>
                    {legalFields.map(([key, label]) => (
                        <RichTextEditor key={key} label={label} value={settings[key]} onChange={(value) => update(key, sanitizeLegalHtml(value))} projectColors={settings.projectColors} />
                    ))}
                    <ColorInput label="Cor dos links legais" value={settings.legalLinkColor} showOpacity={false} onChange={(value) => update('legalLinkColor', value)} />
                </div>

                <div className="panel-card p-6 grid gap-4">
                    <h2 className="font-semibold">Medição</h2>
                    <label className="grid gap-2 text-sm font-medium">Google Analytics 4<input className={fieldClass} value={settings.ga4MeasurementId} onChange={(event) => update('ga4MeasurementId', event.target.value.trim())} placeholder="G-XXXXXXXXXX" /></label>
                    <label className="grid gap-2 text-sm font-medium">Meta Pixel<input className={fieldClass} value={settings.metaPixelId} onChange={(event) => update('metaPixelId', event.target.value.trim())} placeholder="1234567890" /></label>
                    {trackingEnabled && <p className="text-sm text-amber-700" role="status">O aviso de cookies permanece ativo enquanto houver medições configuradas.</p>}
                </div>

                <button disabled={loading || saving || !loadedVersion.current || !dirty} className="panel-button panel-button-primary w-fit disabled:opacity-50 disabled:cursor-not-allowed">{saving ? 'A guardar…' : 'Guardar definições'}</button>
                {saved && <p role="status" className="text-sm text-green-700">Guardado. Publique o site para aplicar as alterações.</p>}
                {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
                {conflict && <button type="button" className="panel-button w-fit" onClick={load}>Recarregar versão mais recente</button>}
                </fieldset>
            </form>

            <form onSubmit={saveDomain} className="panel-card p-6 grid gap-4" aria-labelledby="domain-heading">
                <div>
                    <h2 id="domain-heading" className="font-semibold text-slate-900 dark:text-white">Domínio próprio</h2>
                    <p id="domain-help" className="mt-2 text-sm text-slate-600 dark:text-slate-300">Ligue um domínio que já possui, como minhaempresa.pt. A configuração inclui www e exige alterar os nameservers no fornecedor onde registou o domínio.</p>
                </div>
                <label className="grid gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">Domínio<input name="domain" required maxLength={253} disabled={loading || configuring} aria-describedby="domain-help" autoCapitalize="none" spellCheck={false} placeholder="minhaempresa.pt" className={fieldClass} value={domain} onChange={(event) => { setDomain(event.target.value); setDomainError(''); setDomainMessage(''); }} /></label>
                <p className="text-sm text-slate-600 dark:text-slate-300">Antes de mudar os nameservers, confirme que os registos DNS existentes, incluindo os do email, estão preservados. Se precisar de ajuda, contacte o suporte.</p>
                {hosting?.domain && <p className="text-sm text-slate-600 dark:text-slate-300">Para trocar um domínio já associado, contacte o suporte.</p>}
                <button disabled={loading || configuring || !domain.trim()} className="panel-button panel-button-primary w-fit disabled:opacity-50 disabled:cursor-not-allowed">{configuring ? 'A verificar…' : hosting?.domain === domain.trim().toLowerCase() ? 'Verificar ligação' : 'Configurar domínio'}</button>
                {hosting && (
                    <div className="grid gap-3 text-sm text-slate-600 dark:text-slate-300">
                        <p>Estado: <strong>{({ active: 'Ativo', pending_dns: 'DNS pendente', error: 'Erro na configuração' })[hosting.status] || 'Não configurado'}</strong>{hosting.domain && ` · ${hosting.domain}`}</p>
                        {hosting.nameservers?.length > 0 && (
                            <div>
                                <p className="font-medium">Nameservers a configurar</p>
                                <ul className="mt-2 grid gap-1">{hosting.nameservers.map((server) => <li key={server} className="break-all font-mono">{server}</li>)}</ul>
                                <p className="mt-2">Depois de guardar a alteração no fornecedor, aguarde a propagação e carregue em Verificar ligação.</p>
                            </div>
                        )}
                        {hosting.pages_url && <p className="break-all">Endereço provisório: {hosting.pages_url}</p>}
                        {hosting.last_error && <p role="alert" className="text-red-700 dark:text-red-400">{hosting.last_error}</p>}
                    </div>
                )}
                {domainMessage && <p role="status" className="text-sm text-green-700 dark:text-green-400">{domainMessage}</p>}
                {domainError && <p role="alert" className="text-sm text-red-700 dark:text-red-400">{domainError}</p>}
            </form>

            <ImagePickerModal
                isOpen={Boolean(mediaTarget)}
                onClose={() => setMediaTarget(null)}
                projectId={projectId}
                acceptedMimeTypes={mediaTarget === 'favicon' ? faviconMimeTypes : undefined}
                onSelect={selectMedia}
            />
        </section>
    );
}

function ImageChoice({ label, hint, value, previewRevision, onPick, onClear }) {
    return (
        <div className="grid gap-2">
            <span className="text-sm font-medium">{label}</span>
            {hint && <span className="text-xs text-slate-500">{hint}</span>}
            {value && (
                <div className="flex items-center gap-3">
                    <img key={previewRevision} src={previewMediaUrl(value)} alt={`Pré-visualização de ${label.toLowerCase()}`} className="h-9 w-9 rounded border object-contain" />
                    <button type="button" className="panel-button" onClick={onClear}>Remover</button>
                </div>
            )}
            <button type="button" className="panel-button w-fit" onClick={onPick}><ImageIcon size={15} aria-hidden="true" /> {value ? 'Alterar imagem' : 'Escolher imagem'}</button>
        </div>
    );
}
