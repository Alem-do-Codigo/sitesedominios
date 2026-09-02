import React, { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { api } from '../../lib/api';
import { ChevronRight, ChevronLeft, CheckCircle, UploadCloud, X } from 'lucide-react';
import LoadingSpinner from '../LoadingSpinner';

// customStyles values are numbers (px) that can legitimately be 0 (e.g. "no border") —
// a plain `value ? ... : undefined` check would treat 0 as "unset" and fall back to the
// Tailwind default instead of actually rendering the zero.
const px = (value) => (value !== undefined && value !== null ? `${value}px` : undefined);

const extractTypography = (styles, prefix) => {
    if (!styles) return {};
    return {
        fontFamily: styles[`${prefix}FontFamily`],
        fontSize: styles[`${prefix}FontSize`],
        fontWeight: styles[`${prefix}FontWeight`],
        lineHeight: styles[`${prefix}LineHeight`],
        letterSpacing: styles[`${prefix}LetterSpacing`],
        wordSpacing: styles[`${prefix}WordSpacing`],
        textTransform: styles[`${prefix}TextTransform`],
        fontStyle: styles[`${prefix}FontStyle`],
        textDecoration: styles[`${prefix}TextDecoration`],
    };
};

const FieldRenderer = ({ field, value, onChange, error, formId, customStyles }) => {
    const [uploading, setUploading] = useState(false);
    const handleChange = (val) => onChange(field.id, val);

    const baseClasses = `w-full px-4 py-3 rounded-lg border ${error ? 'border-red-500 ring-2 ring-red-100' : 'border-slate-300 focus:border-purple-500 focus:ring-2 focus:ring-purple-100'} outline-none transition-all`;

    const inputStyle = customStyles ? {
        backgroundColor: customStyles.inputBgColor,
        color: customStyles.inputTextColor,
        borderColor: error ? undefined : customStyles.inputBorderColor,
        borderWidth: px(customStyles.inputBorderWidth),
        borderStyle: customStyles.inputBorderWidth !== undefined ? 'solid' : undefined,
        borderRadius: px(customStyles.inputRadius),
        paddingTop: px(customStyles.inputPaddingY),
        paddingBottom: px(customStyles.inputPaddingY),
        paddingLeft: px(customStyles.inputPaddingX),
        paddingRight: px(customStyles.inputPaddingX),
        ...extractTypography(customStyles, 'input')
    } : {};

    switch (field.type) {
        case 'phone':
            const handlePhoneChange = (e) => {
                let val = e.target.value.replace(/\D/g, '');
                if (field.mask) {
                    val = val.replace(/^(\d{2})(\d)/g, '($1) $2');
                    val = val.replace(/(\d)(\d{4})$/, '$1-$2');
                }
                handleChange(val);
            };
            return (
                <input
                    type="tel"
                    placeholder={field.placeholder}
                    value={value || ''}
                    onChange={handlePhoneChange}
                    maxLength={15}
                    className={baseClasses}
                    style={inputStyle}
                />
            );
        case 'text':
        case 'email':
        case 'number':
        case 'date':
            return (
                <input
                    type={field.type}
                    placeholder={field.placeholder}
                    value={value || ''}
                    onChange={(e) => handleChange(e.target.value)}
                    className={baseClasses}
                    style={inputStyle}
                />
            );
        case 'textarea':
            return (
                <textarea
                    placeholder={field.placeholder}
                    value={value || ''}
                    onChange={(e) => handleChange(e.target.value)}
                    className={`${baseClasses} min-h-[120px]`}
                    style={inputStyle}
                />
            );
        case 'select':
            return (
                <select
                    value={value || ''}
                    onChange={(e) => handleChange(e.target.value)}
                    className={baseClasses}
                    style={inputStyle}
                >
                    <option value="">{field.placeholder || 'Selecione...'}</option>
                    {field.options?.map((opt, i) => (
                        <option key={i} value={opt.value}>{opt.label}</option>
                    ))}
                </select>
            );
        case 'radio':
            return (
                <div className="space-y-3">
                    {field.options?.map((opt, i) => (
                        <label key={i} className={`flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-slate-50 transition-colors ${value === opt.value ? 'border-purple-500 bg-purple-50' : 'border-slate-200'}`}>
                            <input
                                type="radio"
                                name={field.id}
                                value={opt.value}
                                checked={value === opt.value}
                                onChange={(e) => handleChange(e.target.value)}
                                className="w-5 h-5 text-purple-600 focus:ring-purple-500"
                            />
                            <span className="text-slate-700">{opt.label}</span>
                        </label>
                    ))}
                </div>
            );
        case 'checkbox':
            const currentValues = Array.isArray(value) ? value : [];
            const toggleValue = (val) => {
                if (currentValues.includes(val)) {
                    handleChange(currentValues.filter(v => v !== val));
                } else {
                    handleChange([...currentValues, val]);
                }
            };

            return (
                <div className="space-y-3">
                    {field.options?.map((opt, i) => (
                        <label key={i} className={`flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-slate-50 transition-colors ${currentValues.includes(opt.value) ? 'border-purple-500 bg-purple-50' : 'border-slate-200'}`}>
                            <input
                                type="checkbox"
                                value={opt.value}
                                checked={currentValues.includes(opt.value)}
                                onChange={() => toggleValue(opt.value)}
                                className="w-5 h-5 text-purple-600 rounded-lg focus:ring-purple-500"
                            />
                            <span className="text-slate-700">{opt.label}</span>
                        </label>
                    ))}
                </div>
            );
        case 'file':
            return (
                <div className="space-y-2">
                    <label className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer hover:bg-slate-50 transition-colors ${error ? 'border-red-400 bg-red-50' : 'border-slate-300'} ${uploading ? 'opacity-50 cursor-not-allowed' : ''}`}>
                        <div className="flex flex-col items-center justify-center pt-5 pb-6">
                            {uploading ? (
                                <LoadingSpinner />
                            ) : (
                                <UploadCloud className={`w-8 h-8 mb-3 ${error ? 'text-red-500' : 'text-slate-400'}`} />
                            )}
                            <p className="mb-1 text-sm text-slate-500"><span className="font-semibold">{uploading ? 'Enviando...' : 'Clique para enviar'}</span> {(!uploading && 'ou arraste')}</p>
                            <p className="text-xs text-slate-500">
                                {field.accept || 'Todos os arquivos'} (Max {field.maxSize || 5}MB)
                            </p>
                        </div>
                        <input
                            type="file"
                            className="hidden"
                            accept={field.accept}
                            disabled={uploading}
                            onChange={async (e) => {
                                const file = e.target.files[0];
                                if (!file) return;

                                const maxSize = (field.maxSize || 5) * 1024 * 1024;
                                if (file.size > maxSize) {
                                    alert(`Arquivo muito grande. Máximo: ${field.maxSize || 5}MB`);
                                    return;
                                }

                                try {
                                    setUploading(true);
                                    const fileExt = file.name.split('.').pop();
                                    const fileName = `${Math.random().toString(36).substring(2)}_${Date.now()}.${fileExt}`;
                                    const filePath = `${formId || 'temp'}/${fileName}`;

                                    const { error: uploadError } = await api.storage
                                        .from('form-uploads')
                                        .upload(filePath, file);

                                    if (uploadError) throw uploadError;

                                    const { data } = api.storage.from('form-uploads').getPublicUrl(filePath);

                                    handleChange({
                                        name: file.name,
                                        url: data.publicUrl,
                                        size: file.size,
                                        type: file.type
                                    });

                                } catch (err) {
                                    console.error('Upload failed:', err);
                                    alert('Falha no upload do arquivo.');
                                } finally {
                                    setUploading(false);
                                }
                            }}
                        />
                    </label>
                    {value && (
                        <div className="text-xs text-green-600 flex items-center gap-1 bg-green-50 p-2 rounded-lg border border-green-100">
                            <CheckCircle size={12} />
                            <a href={value.url} target="_blank" rel="noopener noreferrer" className="hover:underline flex-1 truncate">
                                {value.name}
                            </a>
                            <button
                                onClick={(e) => {
                                    e.preventDefault();
                                    handleChange(null);
                                }}
                                className="text-red-500 hover:text-red-700 ml-2"
                            >
                                x
                            </button>
                        </div>
                    )}
                </div>
            );
        default:
            return null;
    }
};

const LegalTextModal = ({ open, title, html, onClose }) => (
    <Dialog.Root open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
        <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100]" />
            <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white rounded-xl shadow-2xl z-[101] w-[92vw] max-w-lg max-h-[80vh] overflow-y-auto p-6">
                <div className="flex items-center justify-between mb-4">
                    <Dialog.Title className="text-lg font-bold text-slate-800">{title}</Dialog.Title>
                    <Dialog.Close className="text-slate-400 hover:text-slate-600" aria-label="Fechar">
                        <X className="w-5 h-5" />
                    </Dialog.Close>
                </div>
                <div
                    className="text-sm text-slate-600 leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: html || '<p>Conteúdo não configurado.</p>' }}
                />
            </Dialog.Content>
        </Dialog.Portal>
    </Dialog.Root>
);

const FormRenderer = ({ form, mode = 'classic', onSubmit, customStyles, legalContent }) => {
    const [answers, setAnswers] = useState({});
    const [errors, setErrors] = useState({});
    const [step, setStep] = useState(0);
    const [submitting, setSubmitting] = useState(false);
    const [success, setSuccess] = useState(false);
    const [consentChecked, setConsentChecked] = useState(false);
    const [consentError, setConsentError] = useState(false);
    const [legalModal, setLegalModal] = useState(null); // 'privacy' | 'terms' | null
    const [instanceId] = useState(() => `fr-${Math.random().toString(36).slice(2)}`);

    const schema = form.schema || [];
    const settings = form.settings || {};

    const handleFieldChange = (fieldId, value) => {
        setAnswers(prev => ({ ...prev, [fieldId]: value }));
        if (errors[fieldId]) {
            setErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[fieldId];
                return newErrors;
            });
        }
    };

    const validateField = (field) => {
        const val = answers[field.id];

        if (field.required) {
            if (!val || (Array.isArray(val) && val.length === 0)) {
                return 'Este campo é obrigatório';
            }
        }

        if (val) {
            if (field.type === 'email') {
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!emailRegex.test(val)) return 'Email inválido';
            }
            if (field.type === 'phone' && val.length < 14) {
                return 'Telefone inválido';
            }
        }

        return null;
    };

    const handleSubmit = async () => {
        const currentFields = mode === 'step' ? [schema[step]] : schema;
        const newErrors = {};
        let hasError = false;

        currentFields.forEach(field => {
            const error = validateField(field);
            if (error) {
                newErrors[field.id] = error;
                hasError = true;
            }
        });

        if (hasError) {
            setErrors(prev => ({ ...prev, ...newErrors }));
            return;
        }

        if (mode === 'step' && step < schema.length - 1) {
            setStep(s => s + 1);
            return;
        }

        if (!consentChecked) {
            setConsentError(true);
            return;
        }

        setSubmitting(true);
        try {
            const processedAnswers = { ...answers };

            const { error } = await api
                .from('submissions')
                .insert([{
                    form_id: form.id,
                    data: processedAnswers
                }]);

            if (error) throw error;

            if (settings.webhookUrl) {
                try {
                    await fetch(settings.webhookUrl, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            form_id: form.id,
                            submitted_at: new Date().toISOString(),
                            data: processedAnswers
                        })
                    });
                } catch (webhookError) {
                    console.warn('Webhook failed:', webhookError);
                }
            }

            if (settings.redirectUrl) {
                window.location.href = settings.redirectUrl;
            } else {
                setSuccess(true);
            }

            if (onSubmit) onSubmit(processedAnswers);
        } catch (error) {
            console.error('Submission error:', error);
            alert('Erro ao enviar formulário. Tente novamente.');
        } finally {
            setSubmitting(false);
        }
    };

    const handlePrev = () => {
        if (step > 0) setStep(s => s - 1);
    };

    if (success) {
        return (
            <div className="text-center py-12 animate-in fade-in zoom-in duration-300">
                <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                    <CheckCircle className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-bold text-slate-800 mb-2">Obrigado!</h3>
                <p className="text-slate-600">{settings.successMessage || 'Sua resposta foi enviada com sucesso.'}</p>
            </div>
        );
    }

    const currentFields = mode === 'step' ? [schema[step]] : schema;

    const hasPlaceholderStyle = !!(customStyles?.placeholderColor || customStyles?.placeholderFont || customStyles?.placeholderWeight);
    const hasButtonHover = !!(customStyles?.buttonHoverBgColor || customStyles?.buttonHoverTextColor);

    return (
        <div className={`w-full max-w-lg mx-auto ${instanceId}`}>
            {(hasPlaceholderStyle || hasButtonHover) && (
                <style dangerouslySetInnerHTML={{ __html: `
                    ${hasPlaceholderStyle ? `
                    .${instanceId} input::placeholder, .${instanceId} textarea::placeholder {
                        color: ${customStyles.placeholderColor || '#94a3b8'};
                        font-family: ${customStyles.placeholderFont || 'inherit'};
                        font-weight: ${customStyles.placeholderWeight || 'inherit'};
                    }` : ''}
                    ${hasButtonHover ? `
                    .${instanceId} .fr-submit-btn:hover {
                        background-color: ${customStyles.buttonHoverBgColor || customStyles.buttonBgColor} !important;
                        color: ${customStyles.buttonHoverTextColor || customStyles.buttonTextColor} !important;
                    }` : ''}
                `}} />
            )}
            {mode === 'step' && (
                <div className="mb-6">
                    <div className="h-1 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                            className="h-full bg-purple-600 transition-all duration-300"
                            style={{ width: `${((step + 1) / schema.length) * 100}%` }}
                        />
                    </div>
                </div>
            )}

            <div
                className={mode === 'step' ? 'min-h-[300px]' : ''}
                style={{ display: 'flex', flexDirection: 'column', gap: customStyles?.fieldsGap !== undefined ? `${customStyles.fieldsGap}px` : '24px' }}
            >
                {currentFields.map(field => (
                    <div key={field.id} className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                        <label
                            className="block text-sm font-semibold text-slate-700 mb-2"
                            style={customStyles ? {
                                color: customStyles.labelColor,
                                marginBottom: px(customStyles.labelMarginBottom),
                                ...extractTypography(customStyles, 'label')
                            } : {}}
                        >
                            {field.label}
                            {field.required && <span className="text-red-500 ml-1">*</span>}
                        </label>
                        <FieldRenderer
                            field={field}
                            value={answers[field.id]}
                            onChange={handleFieldChange}
                            error={errors[field.id]}
                            formId={form.id}
                            customStyles={customStyles}
                        />
                        {errors[field.id] && (
                            <p className="text-xs text-red-500 mt-1">{errors[field.id]}</p>
                        )}
                    </div>
                ))}
            </div>

            <div className="mt-8 flex justify-between gap-4">
                {mode === 'step' && step > 0 && (
                    <button
                        onClick={handlePrev}
                        className="px-6 py-2.5 text-slate-600 font-medium hover:bg-slate-100 rounded-lg transition-colors flex items-center gap-2"
                    >
                        <ChevronLeft size={18} />
                        Voltar
                    </button>
                )}

                <button
                    onClick={handleSubmit}
                    disabled={submitting}
                    className={`
                        fr-submit-btn px-8 py-2.5 bg-purple-600 text-white font-bold rounded-lg shadow-lg hover:bg-purple-700 hover:shadow-xl hover:-translate-y-0.5 transition-all flex items-center gap-2 disabled:opacity-70 disabled:transform-none
                        ${mode === 'step' ? 'ml-auto' : 'w-full justify-center'}
                    `}
                    style={customStyles ? {
                        backgroundColor: customStyles.buttonBgColor,
                        color: customStyles.buttonTextColor,
                        borderRadius: px(customStyles.buttonRadius),
                        width: customStyles.buttonWidth === '100%' ? '100%' : undefined,
                        paddingTop: px(customStyles.buttonPaddingY),
                        paddingBottom: px(customStyles.buttonPaddingY),
                        ...extractTypography(customStyles, 'button')
                    } : {}}
                >
                    {customStyles?.buttonText || settings.submitText || 'Enviar'}
                </button>
            </div>

            {(mode !== 'step' || step === schema.length - 1) && (
                <div className="mt-4">
                    <label
                        className="flex items-start gap-2 cursor-pointer select-none"
                        style={{
                            color: customStyles?.consentTextColor || '#64748b',
                            fontSize: px(customStyles?.consentFontSize) || '12px',
                            fontWeight: customStyles?.consentFontWeight || '400',
                        }}
                    >
                        <input
                            type="checkbox"
                            checked={consentChecked}
                            onChange={(e) => {
                                setConsentChecked(e.target.checked);
                                if (e.target.checked) setConsentError(false);
                            }}
                            className="mt-0.5 w-4 h-4 rounded border-slate-300 text-purple-600 focus:ring-purple-500 flex-shrink-0"
                        />
                        <span>
                            Li e aceito as{' '}
                            <button
                                type="button"
                                onClick={(e) => { e.preventDefault(); setLegalModal('privacy'); }}
                                className="underline hover:opacity-80"
                                style={{ color: customStyles?.consentLinkColor || '#9333ea' }}
                            >
                                Políticas de Privacidade
                            </button>{' '}
                            e os{' '}
                            <button
                                type="button"
                                onClick={(e) => { e.preventDefault(); setLegalModal('terms'); }}
                                className="underline hover:opacity-80"
                                style={{ color: customStyles?.consentLinkColor || '#9333ea' }}
                            >
                                Termos de Uso
                            </button>
                        </span>
                    </label>
                    {consentError && (
                        <p className="text-xs text-red-500 mt-1 ml-6">Você precisa aceitar os termos para continuar.</p>
                    )}
                </div>
            )}

            <LegalTextModal
                open={legalModal === 'privacy'}
                title="Política de Privacidade"
                html={legalContent?.privacyPolicyContent}
                onClose={() => setLegalModal(null)}
            />
            <LegalTextModal
                open={legalModal === 'terms'}
                title="Termos de Uso"
                html={legalContent?.termsOfUseContent}
                onClose={() => setLegalModal(null)}
            />
        </div>
    );
};

export default FormRenderer;
