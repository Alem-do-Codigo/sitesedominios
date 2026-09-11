import { normalizeBankName, getFilenameFromUrl } from './urlUtils.js';
import { resolveFontTokens } from './fontList.js';
import { getVideoEmbedUrl, parseVideoSource } from './video.js';

const getImageSeoAttributes = (url, mediaMetadata, altFallback = '') => {
    if (!url) return '';
    const filename = getFilenameFromUrl(url);
    const meta = mediaMetadata?.[filename] || {};
    const alt = meta.alt_text || altFallback || '';
    const title = meta.title || filename || '';
    return `alt="${alt.replace(/"/g, '&quot;')}" title="${title.replace(/"/g, '&quot;')}"`;
};

const escAttr = (str) => String(str ?? '').replace(/"/g, '&quot;');
const escVideoAttr = (str) => String(str ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

// Renders a picked form (context.forms + data.formId) into a real static <form>
// plus a vanilla-JS submit handler that POSTs to the public submit-form function —
// the published site has no React/Supabase-JS runtime, so this can't reuse FormRenderer.jsx.
const renderContactFormFields = (form, context, sectionUid, style = {}) => {
    if (!form) {
        return `<div style="width:100%; min-height:200px; display:flex; align-items:center; justify-content:center; border:2px dashed rgba(0,0,0,0.15); border-radius:12px; color:#94a3b8; font-size:14px; text-align:center; padding:24px;">Formulário não configurado.</div>`;
    }

    const schema = Array.isArray(form.schema) ? form.schema : [];
    const settings = form.settings || {};

    const inputBorderWidth = style.formInputBorderWidth ? (parseInt(style.formInputBorderWidth) || 0) : 1;
    const inputBorderColor = style.formInputBorderColor || '#cbd5e1';
    const inputRadius = style.formInputRadius || '8px';
    const inputBgColor = style.formInputBgColor || '#ffffff';
    const inputTextColor = style.formInputTextColor || '#1e293b';
    const inputSize = style.formInputSize || '14px';
    const inputStyle = `width:100%; padding:12px 16px; border-radius:${inputRadius}; border:${inputBorderWidth}px solid ${inputBorderColor}; background:${inputBgColor}; color:${inputTextColor}; outline:none; font-size:${inputSize}; box-sizing:border-box; font-family:inherit;`;

    const labelColor = style.formLabelColor || '#334155';
    const labelFont = style.formLabelFont && style.formLabelFont !== 'inherit' ? `'${style.formLabelFont}', sans-serif` : 'inherit';
    const labelWeight = style.formLabelWeight || '600';
    const labelSize = style.formLabelSize || '14px';

    const fieldsGap = style.formFieldsGap ? (parseInt(style.formFieldsGap) || 24) : 24;

    const placeholderColor = style.formPlaceholderColor;
    const placeholderFont = style.formPlaceholderFont && style.formPlaceholderFont !== 'inherit' ? `'${style.formPlaceholderFont}', sans-serif` : null;
    const placeholderWeight = style.formPlaceholderWeight;
    const hasPlaceholderStyle = !!(placeholderColor || placeholderFont || placeholderWeight);

    const buttonBgColor = style.formButtonBgColor || '#7c3aed';
    const buttonHoverBgColor = style.formButtonHoverBgColor || buttonBgColor;
    const buttonTextColor = style.formButtonTextColor || '#ffffff';
    const buttonRadius = style.formButtonRadius || '8px';
    const buttonFont = style.formButtonFont && style.formButtonFont !== 'inherit' ? `'${style.formButtonFont}', sans-serif` : 'inherit';
    const buttonWeight = style.formButtonWeight || '700';
    const buttonSize = style.formButtonSize || '15px';

    const consentTextColor = style.formConsentTextColor || '#64748b';
    const consentSize = style.formConsentSize || '12px';
    const consentWeight = style.formConsentWeight || '400';
    const consentLinkColor = style.formConsentLinkColor || '#9333ea';

    const renderOptions = (field) => (field.options || []).map(opt => `<option value="${escAttr(opt.value)}">${escAttr(opt.label)}</option>`).join('');

    const renderChoiceGroup = (field, inputType) => (field.options || []).map((opt) => `
        <label style="display:flex; align-items:center; gap:10px; padding:10px 12px; border:1px solid #e2e8f0; border-radius:8px; cursor:pointer; margin-bottom:8px;">
            <input type="${inputType}" name="field-${field.id}" value="${escAttr(opt.value)}" ${inputType === 'radio' && field.required ? 'required' : ''} style="width:18px; height:18px; flex-shrink:0;" />
            <span>${escAttr(opt.label)}</span>
        </label>
    `).join('');

    const renderField = (field) => {
        let inputHtml = '';
        switch (field.type) {
            case 'textarea':
                inputHtml = `<textarea id="field-${field.id}" name="field-${field.id}" placeholder="${escAttr(field.placeholder)}" ${field.required ? 'required' : ''} style="${inputStyle} min-height:120px; resize:vertical;"></textarea>`;
                break;
            case 'select':
                inputHtml = `<select id="field-${field.id}" name="field-${field.id}" ${field.required ? 'required' : ''} style="${inputStyle}"><option value="">${escAttr(field.placeholder) || 'Selecione...'}</option>${renderOptions(field)}</select>`;
                break;
            case 'radio':
                inputHtml = `<div>${renderChoiceGroup(field, 'radio')}</div>`;
                break;
            case 'checkbox':
                inputHtml = `<div>${renderChoiceGroup(field, 'checkbox')}</div>`;
                break;
            case 'file':
            case 'attachment':
                inputHtml = '<p style="color:#ef4444;">Anexos não são suportados.</p>';
                break;
            case 'phone':
                inputHtml = `<input type="tel" id="field-${field.id}" name="field-${field.id}" placeholder="${escAttr(field.placeholder)}" ${field.required ? 'required' : ''} maxlength="15" oninput="window.__cfPhoneMask && window.__cfPhoneMask(this)" style="${inputStyle}" />`;
                break;
            default: {
                const inputType = ['text', 'email', 'number', 'date'].includes(field.type) ? field.type : 'text';
                inputHtml = `<input type="${inputType}" id="field-${field.id}" name="field-${field.id}" placeholder="${escAttr(field.placeholder)}" ${field.required ? 'required' : ''} style="${inputStyle}" />`;
            }
        }

        return `
            <div>
                <label for="field-${field.id}" style="display:block; font-size:${labelSize}; font-weight:${labelWeight}; color:${labelColor}; font-family:${labelFont}; margin-bottom:8px;">${escAttr(field.label)}${field.required ? ' <span style="color:#ef4444;">*</span>' : ''}</label>
                ${inputHtml}
                <p data-cf-error="${field.id}" style="display:none; font-size:12px; color:#ef4444; margin-top:4px;"></p>
            </div>
        `;
    };

    const fieldsHtml = schema.map(renderField).join('');

    return `
        <form id="cf-form-${sectionUid}" data-form-id="${escAttr(form.id)}" style="width:100%; display:flex; flex-direction:column; gap:${fieldsGap}px;">
            ${fieldsHtml}
            <input name="company_website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px" />
            <button type="submit" class="cf-submit-${sectionUid}" style="width:100%; padding:14px; background:${buttonBgColor}; color:${buttonTextColor}; font-weight:${buttonWeight}; font-family:${buttonFont}; border:none; border-radius:${buttonRadius}; cursor:pointer; font-size:${buttonSize}; transition: background-color 0.2s;">${escAttr(settings.submitText) || 'Enviar'}</button>
            <div>
                <label style="display:flex; align-items:flex-start; gap:8px; font-size:${consentSize}; font-weight:${consentWeight}; line-height:1.5; color:${consentTextColor}; cursor:pointer;">
                    <input type="checkbox" id="cf-consent-${sectionUid}" style="margin-top:2px; width:16px; height:16px; flex-shrink:0;" />
                    <span>Li e aceito as <button type="button" data-cf-legal="privacy" style="background:none; border:none; padding:0; font:inherit; color:${consentLinkColor}; text-decoration:underline; cursor:pointer;">Políticas de Privacidade</button> e os <button type="button" data-cf-legal="terms" style="background:none; border:none; padding:0; font:inherit; color:${consentLinkColor}; text-decoration:underline; cursor:pointer;">Termos de Uso</button></span>
                </label>
                <p data-cf-consent-error style="display:none; font-size:12px; color:#ef4444; margin:4px 0 0 24px;">Você precisa aceitar os termos para continuar.</p>
            </div>
            <p data-cf-submit-error style="display:none; color:#ef4444; font-size:13px; text-align:center;"></p>
        </form>
        <style>
            .cf-submit-${sectionUid}:hover { background-color: ${buttonHoverBgColor} !important; }
            ${hasPlaceholderStyle ? `
            #cf-form-${sectionUid} input::placeholder, #cf-form-${sectionUid} textarea::placeholder {
                color: ${placeholderColor || '#94a3b8'};
                ${placeholderFont ? `font-family: ${placeholderFont};` : ''}
                ${placeholderWeight ? `font-weight: ${placeholderWeight};` : ''}
            }` : ''}
        </style>
        <div id="cf-success-${sectionUid}" style="display:none; text-align:center; padding:48px 12px;">
            <div style="width:56px; height:56px; border-radius:50%; background:#dcfce7; color:#16a34a; display:flex; align-items:center; justify-content:center; margin:0 auto 16px; font-size:28px;">&#10003;</div>
            <h3 style="font-size:20px; font-weight:700; color:#1e293b; margin:0 0 8px;">Obrigado!</h3>
            <p style="color:#64748b; margin:0;">${escAttr(settings.successMessage) || 'Sua resposta foi enviada com sucesso.'}</p>
        </div>
        <script>
        (function(){
            window.__cfPhoneMask = window.__cfPhoneMask || function(el){
                var v = el.value.replace(/\\D/g, '');
                v = v.replace(/^(\\d{2})(\\d)/, '($1) $2');
                v = v.replace(/(\\d)(\\d{4})$/, '$1-$2');
                el.value = v;
            };
            var form = document.getElementById('cf-form-${sectionUid}');
            if (!form) return;
            var successBox = document.getElementById('cf-success-${sectionUid}');
            var submitErrorEl = form.querySelector('[data-cf-submit-error]');
            var schema = ${JSON.stringify(schema.map(f => ({ id: f.id, type: f.type, required: !!f.required })))};
            var formSettings = ${JSON.stringify({ redirectUrl: settings.redirectUrl || '' })};
            var submitFormUrl = ${JSON.stringify(context.submitFormUrl || '')};
            var formId = ${JSON.stringify(form.id)};

            // Abre o popup global de Documentos Legais (window.blxOpenLegal, definido em
            // src/utils/htmlGenerator.js) — mesmo popup usado em qualquer outro elemento
            // configurado com a opção "Documentos Legais" no seletor de link.
            var legalOpenBtns = form.querySelectorAll('[data-cf-legal]');
            Array.prototype.forEach.call(legalOpenBtns, function(btn){
                btn.addEventListener('click', function(){
                    if (window.blxOpenLegal) window.blxOpenLegal(btn.getAttribute('data-cf-legal'));
                });
            });

            var consentCheckbox = document.getElementById('cf-consent-${sectionUid}');
            var consentErrorEl = form.querySelector('[data-cf-consent-error]');
            if (consentCheckbox) {
                consentCheckbox.addEventListener('change', function(){
                    if (consentCheckbox.checked && consentErrorEl) consentErrorEl.style.display = 'none';
                });
            }

            form.addEventListener('submit', async function(e){
                e.preventDefault();
                Array.prototype.forEach.call(form.querySelectorAll('[data-cf-error]'), function(el){ el.style.display = 'none'; el.textContent = ''; });
                if (submitErrorEl) submitErrorEl.style.display = 'none';
                if (consentErrorEl) consentErrorEl.style.display = 'none';

                var answers = {};
                var hasError = false;

                for (var i = 0; i < schema.length; i++) {
                    var f = schema[i];
                    var errorEl = form.querySelector('[data-cf-error="' + f.id + '"]');
                    var val = null;

                    if (f.type === 'checkbox') {
                        var checked = form.querySelectorAll('input[name="field-' + f.id + '"]:checked');
                        val = Array.prototype.map.call(checked, function(c){ return c.value; });
                        if (f.required && val.length === 0) {
                            if (errorEl) { errorEl.textContent = 'Este campo é obrigatório'; errorEl.style.display = 'block'; }
                            hasError = true;
                        }
                    } else if (f.type === 'radio') {
                        var checkedRadio = form.querySelector('input[name="field-' + f.id + '"]:checked');
                        val = checkedRadio ? checkedRadio.value : '';
                    } else {
                        var input = form.querySelector('#field-' + f.id);
                        val = input ? input.value : '';
                        if (f.required && !val) {
                            if (errorEl) { errorEl.textContent = 'Este campo é obrigatório'; errorEl.style.display = 'block'; }
                            hasError = true;
                        } else if (val && f.type === 'email' && !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(val)) {
                            if (errorEl) { errorEl.textContent = 'Email inválido'; errorEl.style.display = 'block'; }
                            hasError = true;
                        } else if (val && f.type === 'phone' && val.length < 14) {
                            if (errorEl) { errorEl.textContent = 'Telefone inválido'; errorEl.style.display = 'block'; }
                            hasError = true;
                        }
                    }

                    answers[f.id] = val;
                }

                if (consentCheckbox && !consentCheckbox.checked) {
                    if (consentErrorEl) consentErrorEl.style.display = 'block';
                    hasError = true;
                }

                if (hasError) return;

                var submitBtn = form.querySelector('button[type="submit"]');
                if (submitBtn) submitBtn.disabled = true;

                try {
                    var resp = await fetch(submitFormUrl, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({ formId: formId, values: answers, honeypot: form.elements.company_website.value })
                    });

                    if (!resp.ok) throw new Error('submit failed');

                    if (formSettings.redirectUrl) {
                        window.location.href = formSettings.redirectUrl;
                    } else {
                        form.style.display = 'none';
                        if (successBox) successBox.style.display = 'block';
                    }
                } catch (err) {
                    if (submitErrorEl) { submitErrorEl.textContent = 'Erro ao enviar formulário. Tente novamente.'; submitErrorEl.style.display = 'block'; }
                    if (submitBtn) submitBtn.disabled = false;
                }
            });
        })();
        </script>
    `;
};



export const renderComponentHtml = (section, context = {}) => {
    if (!section || !section.type) return '';
    const { type, data = {}, style = {}, id } = section;
    const videoSource = type === 'video' ? parseVideoSource(data.videoUrl, { projectId: context.projectId }) : null;
    if (type === 'video' && !videoSource) return '';

    const isFullWidthNeeded = ['top_bar', 'navbar', 'header_group', 'footer_group', 'custom_footer'].includes(type);
    // Scroll-reveal goes on the inner content wrapper, never on the section's own
    // tag — that tag carries the background, and animating it would leave a blank
    // gap where the section's background should already be painted on load.
    const animateAttr = isFullWidthNeeded ? '' : ' data-animate';

    const getFontFamily = (font) => {
        if (!font || font === 'inherit') return 'inherit';
        let fontName = font;
        if (font === 'Primary') fontName = context.primaryFont || 'Roboto';
        if (font === 'Secondary') fontName = context.secondaryFont || 'Roboto';
        return `'${fontName}', sans-serif`;
    };

    const getFontWeight = (weight, defaultWeight = 'inherit') => {
        if (!weight || weight === 'inherit') return defaultWeight;
        return weight;
    };

    const toKebabCase = (str) => {
        if (!str) return '';
        let result = str.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
        result = result.replace(/-icon$/, '').replace(/^lucide-/, '');
        return result;
    };

    const normalizeImageUrl = (url) => {
        if (!url) return url;
        if (url.startsWith('data:') || url.startsWith('blob:')) return url;
        if (url.startsWith('http') && !url.includes('localhost') && !url.includes('127.0.0.1')) return url;
        
        const apiUrl = context.baseUrl || context.apiUrl || '';
        
        if (url.includes('localhost') || url.includes('127.0.0.1')) {
            try {
                const urlObj = new URL(url);
                const path = urlObj.pathname;
                const baseUrl = apiUrl.endsWith('/') ? apiUrl.slice(0, -1) : apiUrl;
                const cleanPath = path.startsWith('/') ? path : `/${path}`;
                return `${baseUrl}${cleanPath}${urlObj.search}`;
            } catch (e) {
                const baseUrl = apiUrl.endsWith('/') ? apiUrl.slice(0, -1) : apiUrl;
                return url.replace(/https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/, baseUrl);
            }
        }
        if (url.startsWith('/uploads')) {
            const baseUrl = apiUrl.endsWith('/') ? apiUrl.slice(0, -1) : apiUrl;
            return `${baseUrl}${url}`;
        }
        if (!url.startsWith('http') && !url.startsWith('/') && (url.includes('/') || url.includes('.'))) {
            const baseUrl = apiUrl.endsWith('/') ? apiUrl.slice(0, -1) : apiUrl;
            return `${baseUrl}/uploads/${url}`;
        }
        return url;
    };

    const visibilityClass = [
        data.hideSection ? 'hide-section' : '',
        style.hideOnMobile ? 'hide-on-mobile' : '',
        style.hideOnDesktop ? 'hide-on-desktop' : ''
    ].filter(Boolean).join(' ');

    const generateMobileCss = () => {
        if (!style.mobile) return '';
        
        const cleanAnchorId = (style.anchor || id || '').replace('#', '');
        const sectionProps = [];
        const btn1Props = [];
        const btn2Props = [];

        const mapProp = (key) => {
            const kebab = toKebabCase(key);
            const lowerKey = key.toLowerCase();
            
            // Corner Radii special mappings
            if (lowerKey.includes('roundedtopleft')) return 'border-top-left-radius';
            if (lowerKey.includes('roundedtopright')) return 'border-top-right-radius';
            if (lowerKey.includes('roundedbottomright')) return 'border-bottom-right-radius';
            if (lowerKey.includes('roundedbottomleft')) return 'border-bottom-left-radius';

            // Font & size mappings
            if (lowerKey.endsWith('size') || lowerKey === 'fontsize') return 'font-size';
            if (lowerKey.endsWith('font') || lowerKey.endsWith('family') || lowerKey.includes('fontfamily')) return 'font-family';
            if (lowerKey.includes('lineheight')) return 'line-height';
            if (lowerKey.includes('letterspacing')) return 'letter-spacing';

            // Border mappings
            if (lowerKey.includes('borderwidth')) return 'border-width';
            if (lowerKey.includes('bordercolor')) return 'border-color';
            if (lowerKey.includes('borderradius')) return 'border-radius';
            
            if (lowerKey.includes('align')) return 'text-align';
            if (lowerKey.includes('weight')) return 'font-weight';

            // Opacity mapping (Must check before bg/color)
            if (lowerKey.includes('opacity')) return 'opacity';

            // Specific button background/color mappings
            if (key === 'ctaBg' || key === 'cta2Bg' || lowerKey.includes('background') || lowerKey.includes('bg')) return 'background-color';
            if (key === 'ctaTextColor' || key === 'cta2TextColor' || lowerKey.includes('color')) return 'color';
            if (kebab.includes('radius') || kebab.includes('rounded')) return 'border-radius';
            // Padding/margin passthrough
            if (lowerKey.startsWith('padding') || lowerKey.startsWith('margin')) return kebab;
            return kebab;
        };

        Object.entries(style.mobile || {}).forEach(([key, value]) => {
            if (value === undefined || value === null || value === '') return;
            if (style.backgroundType === 'video' && ['backgroundType', 'backgroundVideoUrl', 'backgroundVideoAutoplay', 'backgroundImage'].includes(key)) return;
            const cssProp = mapProp(key);
            // "Primary"/"Secondary" são tokens que representam as fontes de marca do
            // projeto — precisam virar o nome real da fonte aqui, senão o navegador
            // recebe um font-family inválido e ignora silenciosamente.
            const rawValue = (cssProp === 'font-family')
                ? resolveFontTokens(`font-family: ${value};`, context.primaryFont, context.secondaryFont).replace(/^font-family:\s*/, '').replace(/;$/, '')
                : value;
            const cssValue = `${rawValue}${typeof value === 'number' && !['weight', 'opacity'].some(k => cssProp.includes(k)) ? 'px' : ''}`;

            const lowerKey = key.toLowerCase();

            // Skip keys that are handled by specialized responsive logic (colors/opacity/borders for specific components)
            // This prevents solid colors from overriding RGBA backgrounds calculate in specialized renderers
            const isMiniTitle = lowerKey.includes('minititle') || lowerKey.includes('mini');
            const isCta = lowerKey.includes('cta') || lowerKey.includes('btn');
            const isSpecializedKey = (isMiniTitle || isCta) && (lowerKey.includes('bg') || lowerKey.includes('color') || lowerKey.includes('opacity') || lowerKey.includes('border') || lowerKey.includes('radius') || lowerKey.includes('rounded'));

            if (isSpecializedKey) return;

            // Mini Título/Título/Descrição NUNCA são configurados pra mobile através de
            // style.mobile.* (essa convenção aninhada, "padrão" pro resto do app) — o
            // painel de propriedades sempre grava esses 3 elementos numa chave achatada
            // na raiz (mobTitleColor, mobTitleAlign, etc, ver elKeyFor em
            // SectionBuilder.jsx), e cada renderizador lê exatamente essas chaves
            // achatadas (ver mtStyle/mtMobStyle acima, titleAlign/mobTitleAlign nas
            // seções, etc). Se um valor ainda existir aninhado aqui — sobra de uma
            // convenção antiga, de antes dessa chave achatada existir — ele nunca mais é
            // visível nem editável pelo painel atual, mas continuava sendo lido aqui e
            // "vazando" como !important só no mobile, brigando com o valor correto
            // (ex: cor/fonte/alinhamento do título voltavam pra um valor antigo e errado
            // só na versão mobile do site publicado, mesmo com o editor mostrando certo).
            const isLegacyTextKey = (lowerKey.includes('title') && !lowerKey.includes('mini') && !lowerKey.includes('subtitle'))
                || lowerKey.includes('subtitle') || lowerKey.includes('description') || lowerKey.includes('body')
                || isMiniTitle;
            if (isLegacyTextKey) return;

            // Hamburger/mobile-menu-open fields (hamburgerBgColor, hamburgerColor,
            // hamburgerRadius, mobileMenuBg, etc.) are read directly off the button/dropdown
            // by the navbar branch above (with its own style.mobile.* fallback). If a leftover
            // value still sits here (from before these fields became device-global), the generic
            // mapper below would otherwise misread e.g. "hamburgerBgColor" as a generic
            // "background-color" for the WHOLE section (matches on "bg"/"color"/"radius"),
            // painting the entire nav with the button's color — skip them here entirely.
            if (lowerKey.startsWith('hamburger') || lowerKey.startsWith('mobilemenu')) return;

            if (lowerKey.includes('cta2')) {
                btn2Props.push(`${cssProp}: ${cssValue} !important;`);
            } else if (lowerKey.includes('cta') || lowerKey.includes('btn')) {
                btn1Props.push(`${cssProp}: ${cssValue} !important;`);
            } else {
                sectionProps.push(`${cssProp}: ${cssValue} !important;`);
            }
        });

        const cssContent = [];
        if (sectionProps.length > 0) cssContent.push(`[id="${cleanAnchorId}"] { ${sectionProps.join(' ')} }`);
        if (btn1Props.length > 0) {
            cssContent.push(`.btn-cta-${id}, [id="${cleanAnchorId}"] [data-type="button"], [id="${cleanAnchorId}"] .btn-cta-${id} { ${btn1Props.join(' ')} }`);
        }
        if (btn2Props.length > 0) {
            cssContent.push(`.btn-cta2-${id}, [id="${cleanAnchorId}"] [data-type="button2"], [id="${cleanAnchorId}"] .btn-cta2-${id} { ${btn2Props.join(' ')} }`);
        }

        if (cssContent.length === 0) return '';
        return `
            @media (max-width: 768px) {
                ${cssContent.join('\n                ')}
            }
        `;
    };

    const getDataType = (key) => {
        if (key.includes('MiniTitle')) return 'mini-title';
        if (key.includes('Title')) return 'title';
        if (key.includes('Description') || key.includes('Subtitle')) return 'description';
        if (key.includes('Cta2')) return 'button2';
        if (key.includes('Cta') || key.includes('btn')) return 'button';
        if (key.includes('Image')) return 'image';
        return null;
    };

    let desktopHideCss = '';
    let mobileHideCss = '';
    let generalHideCss = '';
    
    Object.keys(style).forEach(key => {
        if (key.startsWith('hideOnDesktop') && style[key] === true && key !== 'hideOnDesktop') {
            const dt = getDataType(key);
            if (dt) desktopHideCss += `[id="${style.anchor || id}"] [data-type="${dt}"] { display: none !important; }\n            `;
        }
        if (key.startsWith('hideOnMobile') && style[key] === true && key !== 'hideOnMobile') {
            const dt = getDataType(key);
            if (dt) mobileHideCss += `[id="${style.anchor || id}"] [data-type="${dt}"] { display: none !important; }\n            `;
        }
    });

    Object.keys(data).forEach(key => {
        if (key.startsWith('hide') && data[key] === true && key !== 'hideSection') {
            const dt = getDataType(key);
            if (dt) generalHideCss += `[id="${style.anchor || id}"] [data-type="${dt}"] { display: none !important; }\n            `;
        }
    });

    const responsiveStyleTag = `
        <style>
            ${generateMobileCss()}
            ${generalHideCss}
            [id="${style.anchor || id}"].hide-section { display: none !important; }
            @media (max-width: 768px) {
                [id="${style.anchor || id}"].hide-on-mobile { display: none !important; }
                ${mobileHideCss}
            }
            @media (min-width: 769px) {
                [id="${style.anchor || id}"].hide-on-desktop { display: none !important; }
                ${desktopHideCss}
            }
        </style>
    `;

    const hexToRgba = (hex, opacity) => {
        if (!hex) return 'transparent';
        if (typeof hex !== 'string') return hex;
        if (hex.startsWith('rgba')) return hex;
        if (hex.startsWith('var(')) return hex; // CSS Variables
        if (!hex.startsWith('#')) return hex; // Color names like 'red', 'blue'

        let r = 0, g = 0, b = 0;
        if (hex.length === 4) {
            r = parseInt(hex[1] + hex[1], 16);
            g = parseInt(hex[2] + hex[2], 16);
            b = parseInt(hex[3] + hex[3], 16);
        } else if (hex.length === 7) {
            r = parseInt(hex.slice(1, 3), 16);
            g = parseInt(hex.slice(3, 5), 16);
            b = parseInt(hex.slice(5, 7), 16);
        } else {
            return hex;
        }
        return `rgba(${r}, ${g}, ${b}, ${opacity ?? 1})`;
    };

    const getCardBackground = (st, opacity) => {
        if (st?.cardBgType === 'gradient' && st?.cardGradientColors?.length >= 2) {
            const [c1, c2] = st.cardGradientColors;
            const direction = st.cardGradientDirection || '135deg';
            return `linear-gradient(${direction}, ${hexToRgba(c1, opacity)}, ${hexToRgba(c2, opacity)})`;
        }
        return hexToRgba(st?.cardBg || '#ffffff', opacity);
    };

    const getBgStyle = (st) => {
        if (!st) return '';
        if (st.backgroundType === 'gradient' && st.gradientColors?.length >= 2) {
            const colors = st.gradientColors.filter(Boolean);
            const direction = st.gradientDirection || '135deg';
            const base = `background: linear-gradient(${direction}, ${colors.join(', ')});`;
            if (st.animateGradient === true) {
                return `${base} background-size: 400% 400%; animation: gradientAnimation 15s ease infinite;`;
            }
            return base;
        }
        if ((st.backgroundType === 'image' || st.backgroundType === 'video') && st.backgroundImage) {
            return `background-image: url('${normalizeImageUrl(st.backgroundImage)}'); background-size: cover; background-position: center; background-attachment: ${st.backgroundAttachment || 'scroll'};`;
        }
        return `background-color: ${st.backgroundColor || '#ffffff'};`;
    };

    const getSpacing = (st) => {
        if (!st) return '';
        const defaultPadH = isFullWidthNeeded ? '20px' : '48px';
        const defaultPadV = isFullWidthNeeded ? (type === 'navbar' ? '16px' : '8px') : '80px';
        const pt = st.paddingTop || defaultPadV;
        const pr = st.paddingRight || defaultPadH;
        const pb = st.paddingBottom || defaultPadV;
        const pl = st.paddingLeft || defaultPadH;
        return `margin-top: ${st.marginTop || '0px'}; margin-right: ${st.marginRight || '0px'}; margin-bottom: ${st.marginBottom || '0px'}; margin-left: ${st.marginLeft || '0px'}; padding-top: ${pt}; padding-right: ${pr}; padding-bottom: ${pb}; padding-left: ${pl};`;
    };

    const getBorderStyle = (st) => {
        if (!st) return '';
        const bw = parseInt(st.borderWidth) || 0;
        const radius = st.borderRadius !== undefined ? (parseInt(st.borderRadius) || 0) : 0;
        const borderLine = bw > 0 ? `${bw}px ${st.borderStyle || 'solid'} ${st.borderColor || '#e2e8f0'}` : 'none';
        const activeSides = st.borderSides ? st.borderSides.split(',').filter(Boolean) : ['top', 'right', 'bottom', 'left'];
        const sideDecl = ['top', 'right', 'bottom', 'left']
            .map((side) => `border-${side}: ${activeSides.includes(side) ? borderLine : 'none'};`)
            .join(' ');
        return `${sideDecl} border-radius: ${radius}px; box-sizing: border-box;`;
    };

    const bgStyle = getBgStyle(style) + getBorderStyle(style);
    const spacing = getSpacing(style);

    // Resolve Max Width: prioritize custom style, then layout 'full', then default 1140px
    const containerMaxWidth = (style.layout === 'full') ? '100%' : (style.maxWidth || 1200) + 'px';
    const contentMaxWidth = (style.layout === 'full') ? '100%' : (style.maxWidth || 1200) + 'px';
    const textColor = style.textColor || (type === 'header' ? '#ffffff' : '#1e293b');
    
    // Common Mini Title Logic (Responsive)
    const sectionUid = (id || 'sec').replace(/[^a-zA-Z0-9_-]/g, '_');
    
    // Desktop Style
    const mtBg = style.miniTitleBg;
    const mtRadius = `border-top-left-radius: ${style.miniTitleRoundedTopLeft || (mtBg ? '6px' : '0')}; border-top-right-radius: ${style.miniTitleRoundedTopRight || (mtBg ? '6px' : '0')}; border-bottom-right-radius: ${style.miniTitleRoundedBottomRight || (mtBg ? '6px' : '0')}; border-bottom-left-radius: ${style.miniTitleRoundedBottomLeft || (mtBg ? '6px' : '0')};`;
    const mtStyle = `font-size: ${style.miniTitleSize || '13px'}; font-weight: ${getFontWeight(style.miniTitleWeight, '600')}; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 12px; display: inline-block; font-family: ${getFontFamily(style.miniTitleFont)}; color: ${style.miniTitleColor || textColor}; background-color: ${mtBg ? hexToRgba(mtBg, style.miniTitleBgOpacity ?? 1) : 'transparent'}; padding: ${mtBg ? '6px 16px' : '0'}; ${mtRadius} border: ${(style.showMiniTitleBorder !== false && style.miniTitleBorderColor) ? (parseInt(style.miniTitleBorderWidth) || 1) + 'px solid ' + style.miniTitleBorderColor : 'none'};;`;

    // Mobile Style (with fallbacks)
    const mobMTBg = style.mobMiniTitleBg || style.miniTitleBg;
    const mobMTOpacity = style.mobMiniTitleBgOpacity !== undefined ? style.mobMiniTitleBgOpacity : (style.miniTitleBgOpacity !== undefined ? style.miniTitleBgOpacity : 1);
    const mobMTRadius = `border-top-left-radius: ${style.mobMiniTitleRTL || style.miniTitleRoundedTopLeft || (mobMTBg ? '6px' : '0')}; border-top-right-radius: ${style.mobMiniTitleRTR || style.miniTitleRoundedTopRight || (mobMTBg ? '6px' : '0')}; border-bottom-right-radius: ${style.mobMiniTitleRBR || style.miniTitleRoundedBottomRight || (mobMTBg ? '6px' : '0')}; border-bottom-left-radius: ${style.mobMiniTitleRBL || style.miniTitleRoundedBottomLeft || (mobMTBg ? '6px' : '0')};`;
    const mtMobStyle = `font-size: ${style.mobMiniTitleSize || style.miniTitleSize || '13px'}; font-weight: ${getFontWeight(style.mobMiniTitleWeight || style.miniTitleWeight, '600')}; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 12px; display: inline-block; font-family: ${getFontFamily(style.mobMiniTitleFont || style.miniTitleFont)}; color: ${style.mobMiniTitleColor || style.miniTitleColor || textColor}; background-color: ${mobMTBg ? hexToRgba(mobMTBg, mobMTOpacity) : 'transparent'}; padding: ${mobMTBg ? '6px 16px' : '0'}; ${mobMTRadius} border: ${((style.mobShowMiniTitleBorder !== false && style.showMiniTitleBorder !== false) && (style.mobMiniTitleBorderColor || style.miniTitleBorderColor)) ? (parseInt(style.mobMiniTitleBorderWidth || style.miniTitleBorderWidth) || 1) + 'px solid ' + (style.mobMiniTitleBorderColor || style.miniTitleBorderColor) : 'none'};;`;

    const hasMobMTStyles = !!(style.mobMiniTitleBg || style.mobMiniTitleColor || style.mobMiniTitleSize || style.mobMiniTitleBgOpacity !== undefined || style.mobMiniTitleAlign);
    
    const mtDualViewCss = hasMobMTStyles ? `
        <style>
            @media (max-width: 768px)  { .mt-dt-${sectionUid} { display: none !important; } }
            @media (min-width: 769px)  { .mt-mb-${sectionUid} { display: none !important; } }
        </style>` : '';
        
    const mtAlign = style.miniTitleAlign || 'center';
    const mobMtAlign = style.mobMiniTitleAlign || mtAlign;

    const miniTitleHtml = data.miniTitle ? (
        hasMobMTStyles ? `
            ${mtDualViewCss}
            <div class="mt-dt-${sectionUid}" style="text-align: ${mtAlign}; width: 100%;"><span data-type="mini-title" style="${mtStyle.replace(/;;$/, ';')}">${String(data.miniTitle).replace(/\n/g, '<br/>')}</span></div>
            <div class="mt-mb-${sectionUid}" style="text-align: ${mobMtAlign}; width: 100%;"><span data-type="mini-title" style="${mtMobStyle.replace(/;;$/, ';')}">${String(data.miniTitle).replace(/\n/g, '<br/>')}</span></div>
        ` : `<div style="text-align: ${mtAlign}; width: 100%;"><span data-type="mini-title" style="${mtStyle.replace(/;;$/, ';')}">${String(data.miniTitle).replace(/\n/g, '<br/>')}</span></div>`
    ) : '';
    
    const overlayHtml = ((style.backgroundType === 'image' || style.backgroundType === 'video') && style.overlayOpacity > 0)
        ? `<div style="position: absolute; inset: 0; background-color: ${style.overlayColor || '#000000'}; opacity: ${style.overlayOpacity}; pointer-events: none; z-index: 1;"></div>`
        : '';

    let innerHtml = '';

    if (type === 'video') {
        const autoplay = data.autoplay === true;
        const loop = data.loop === true;
        const controls = data.controls !== false;
        const sourceUrl = videoSource.type === 'file'
            ? normalizeImageUrl(videoSource.url)
            : getVideoEmbedUrl(videoSource, { autoplay, loop, muted: data.muted === true, origin: context.origin });
        const originUrl = videoSource.type === 'file' ? sourceUrl : videoSource.url;
        const errorHtml = `<p data-blx-video-error hidden style="margin:12px 0 0; text-align:center; color:#b91c1c;"><span>Não foi possível reproduzir o vídeo. </span><a href="${escVideoAttr(originUrl)}" target="_blank" rel="noopener noreferrer">Abrir vídeo na origem</a></p>`;
        if (videoSource.type === 'file') {
            innerHtml = `<div data-type="video" data-blx-video="file" data-autoplay="${autoplay ? '1' : '0'}" data-muted="${data.muted ? '1' : '0'}" style="width:100%;"><video src="${escVideoAttr(sourceUrl)}" ${controls ? 'controls' : ''} ${autoplay ? 'autoplay muted' : data.muted ? 'muted' : ''} ${loop ? 'loop' : ''} playsinline style="display:block; width:100%; height:auto; border-radius:${parseInt(style.videoRadius ?? style.borderRadius) || 0}px;"></video>${controls ? '' : `<button type="button" class="blx-video-toggle" data-blx-video-toggle aria-label="${autoplay ? 'Pausar' : 'Reproduzir'} vídeo">${autoplay ? 'Pausar' : 'Reproduzir'}</button>`}${errorHtml}</div>`;
        } else {
            innerHtml = `<div data-type="video" data-blx-video="${videoSource.type}" data-autoplay="${autoplay ? '1' : '0'}" data-muted="${data.muted ? '1' : '0'}" style="width:100%;"><div style="position:relative; width:100%; aspect-ratio:16/9;"><iframe src="${escVideoAttr(sourceUrl)}" title="Vídeo" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen style="position:absolute; inset:0; width:100%; height:100%; border:0;"></iframe></div>${errorHtml}</div>`;
        }
    }
    else if (type === 'header_group' || type === 'footer_group') {
        const templateId = data.templateId;
        const allTemplates = context.templates || [];
        const template = allTemplates.find(t => String(t.id) === String(templateId));

        if (!template) {
            return `<!-- Template ${templateId} not found -->`;
        }
        const templatePath = context.templatePath || [];
        if (templatePath.includes(String(template.id))) throw new Error('Circular template reference');

        let templateContent = template.content;
        if (typeof templateContent === 'string') {
            try {
                templateContent = JSON.parse(templateContent || '[]');
            } catch (e) {
                templateContent = [];
            }
        }

        const sections = Array.isArray(templateContent) ? templateContent : (templateContent?.sections || []);
        return sections.map(s => renderComponentHtml(s, { ...context, templatePath: [...templatePath, String(template.id)] })).join('');
    }

    if (type === 'top_bar') {
        const items = data.items || [];
        const itemsAlign = style.itemsAlign || 'center';
        const itemsGap = style.itemsGap != null ? `${style.itemsGap}px` : '20px';

        innerHtml = `
            <div style="display: flex; justify-content: ${itemsAlign}; align-items: center; column-gap: ${itemsGap}; max-width: ${contentMaxWidth}; margin: 0 auto; font-family: ${getFontFamily(style.fontFamily)}; font-size: ${style.fontSize || '13px'};">
                ${items.map(item => {
                    const iconColor = item.iconColor || textColor;
                    const iconSize = item.iconSize != null ? item.iconSize : (style.iconSize != null ? style.iconSize : 14);
                    const itemTextColor = item.textColor || textColor;
                    const itemFontSize = item.fontSize || style.fontSize || '13px';
                    const itemFontWeight = item.fontWeight || 'normal';
                    const itemFontFamily = item.fontFamily ? getFontFamily(item.fontFamily) : getFontFamily(style.fontFamily);
                    return `
                    <div style="display: inline-flex; align-items: center; gap: 6px; color: ${itemTextColor}; font-size: ${itemFontSize}; font-weight: ${itemFontWeight}; font-family: ${itemFontFamily}; text-decoration: none;">
                        <i data-lucide="${toKebabCase(item.icon || 'Star')}" style="width: ${iconSize}px; height: ${iconSize}px; color: ${iconColor}; stroke: ${iconColor}; display: inline-block; vertical-align: middle; fill: none; flex-shrink: 0;"></i>
                        <span>${item.text || ''}</span>
                    </div>
                `;}).join('')}
            </div>
        `;
    }
    else if (type === 'navbar') {
        // Support both data formats: SectionBuilder (navBtn1Text) and legacy (buttons array)
        // Global hide (data.hideNavBtn1Text) removes the button from the HTML entirely.
        // Desktop/mobile-only hide (style.hideOn{Desktop,Mobile}NavBtn1Text) can't be decided
        // here — a static export has exactly one HTML for every device — so those are kept
        // in the markup and hidden responsively via CSS classes instead (see btnVisibilityCss
        // below), the same way section-level hideOnMobile/hideOnDesktop already works.
        const buildNavBtn = (n, defaultVariant) => {
            const textKey = `navBtn${n}Text`;
            // hide flags are stored capitalized ("hideNavBtn1Text", not "hidenavBtn1Text") —
            // matches the convention used everywhere else these flags are set (SectionBuilder.jsx).
            const capKey = textKey.charAt(0).toUpperCase() + textKey.slice(1);
            if (!data[textKey] || data[`hide${capKey}`]) return null;
            return {
                text: data[textKey],
                link: data[`navBtn${n}Link`] || '#',
                variant: data[`navBtn${n}Variant`] || defaultVariant,
                idx: n,
                hideOnDesktop: !!style[`hideOnDesktop${capKey}`],
                hideOnMobile: !!style[`hideOnMobile${capKey}`],
            };
        };
        const buttons = data.navBtn1Text !== undefined
            ? [buildNavBtn(1, 'solid'), buildNavBtn(2, 'outline')].filter(Boolean)
            : (data.buttons || []).map((b, i) => ({ ...b, idx: i + 1 }));
        const menuId = data.menuId;
        const rawMenus = context.menus || [];
        // Robust lookup for both Array (Editor) and Map (Publisher)
        const menu = Array.isArray(rawMenus)
            ? rawMenus.find(m => String(m.id) === String(menuId))
            : rawMenus[menuId];

        const finalMenu = menu || { structure: [] };
        // "Ocultar no Geral" para o elemento Menu Principal esvazia os itens por completo
        // (afeta tanto o menu desktop quanto o dropdown mobile); Desktop/Mobile são
        // decididos via CSS abaixo, já que o export estático tem um único HTML por device.
        const hideMenuAll = !!data.hideMenuId;
        const hideMenuDesktop = !!style.hideOnDesktopMenuId;
        const hideMenuMobile = !!style.hideOnMobileMenuId;
        const menuItems = hideMenuAll ? [] : (finalMenu.structure || []);

        // Menu mobile (hamburguer) — o HTML publicado não tem detecção de dispositivo, então
        // isso fica sempre no DOM e só aparece em telas pequenas via CSS (@media abaixo);
        // o dropdown é revelado por um pequeno script inline, igual ao preview do editor.
        const hamburgerId = `hamburger-${id}`;
        const mobileMenuId = `mobmenu-${id}`;
        // Fallback to style.mobile.* for projects where these were saved while the
        // editor's Mobile preview was active, before the hamburger fields were made
        // device-global (they only ever apply on mobile, so a nested .mobile override
        // is equivalent to the root value and should still be honored).
        const hbMobile = style.mobile || {};
        const hbIcon = style.hamburgerIcon || hbMobile.hamburgerIcon;
        const hbColor = style.hamburgerColor || hbMobile.hamburgerColor;
        const hbSize = style.hamburgerSize || hbMobile.hamburgerSize;
        const hbBgColor = style.hamburgerBgColor || hbMobile.hamburgerBgColor;
        const hbBorderWidth = style.hamburgerBorderWidth || hbMobile.hamburgerBorderWidth;
        const hbBorderColor = style.hamburgerBorderColor || hbMobile.hamburgerBorderColor;
        const hbRadius = style.hamburgerRadius || hbMobile.hamburgerRadius;
        const hamburgerColorVal = hbColor || style.menuTextColor || textColor;
        const hamburgerSizeVal = parseInt(hbSize) || 24;
        const hamburgerIconHtml = hbIcon
            ? `<i data-lucide="${toKebabCase(hbIcon)}" style="width: ${hamburgerSizeVal}px; height: ${hamburgerSizeVal}px; color: ${hamburgerColorVal}; stroke: ${hamburgerColorVal}; fill: none; display: block;"></i>`
            : `<span style="display: flex; flex-direction: column; gap: 5px;">
                <span style="display: block; width: ${hamburgerSizeVal}px; height: 2px; background: ${hamburgerColorVal}; border-radius: 2px;"></span>
                <span style="display: block; width: ${hamburgerSizeVal}px; height: 2px; background: ${hamburgerColorVal}; border-radius: 2px;"></span>
                <span style="display: block; width: ${hamburgerSizeVal * 0.6}px; height: 2px; background: ${hamburgerColorVal}; border-radius: 2px;"></span>
            </span>`;
        const hamburgerHtml = `
            <button type="button" id="${hamburgerId}" aria-label="Abrir menu" aria-expanded="false" style="display: none; -webkit-appearance: none; appearance: none; -webkit-tap-highlight-color: transparent; outline: none; background: ${hbBgColor || 'none'}; border: ${parseInt(hbBorderWidth) || 0}px solid ${hbBorderColor || 'transparent'}; border-radius: ${hbRadius || '0px'}; cursor: pointer; padding: 8px; align-items: center; justify-content: center;">
                ${hamburgerIconHtml}
            </button>
        `;
        const mobileMenuBgVal = style.mobileMenuBg || hbMobile.mobileMenuBg || '#ffffff';
        const mobileMenuTextColorVal = style.mobileMenuTextColor || hbMobile.mobileMenuTextColor || style.menuTextColor || textColor;
        const mobileMenuItemsHtml = (hideMenuMobile ? [] : menuItems).map(item => {
            const childrenHtml = (item.children && item.children.length > 0)
                ? item.children.map(child => `<a href="${child.url || '#'}" target="${child.target || '_self'}" style="display: block; padding: 10px 24px 10px 40px; color: ${mobileMenuTextColorVal}; font-size: 13px; text-decoration: none; background: rgba(0,0,0,0.03); border-bottom: 1px solid rgba(0,0,0,0.04);">${child.label}</a>`).join('')
                : '';
            return `<a href="${item.url || '#'}" style="display: block; padding: 14px 24px; color: ${mobileMenuTextColorVal}; font-size: 15px; font-weight: 500; text-decoration: none; border-bottom: 1px solid rgba(0,0,0,0.06); font-family: ${getFontFamily(style.menuFontFamily)};">${item.label}</a>${childrenHtml}`;
        }).join('');
        const mobileMenuHtml = `
            <div id="${mobileMenuId}" style="display: none; position: absolute; top: 100%; left: 0; right: 0; background: ${mobileMenuBgVal}; z-index: 200; border-top: 1px solid rgba(0,0,0,0.08); box-shadow: 0 8px 20px rgba(0,0,0,0.1);">
                ${mobileMenuItemsHtml}
            </div>
        `;
        const mobileMenuScript = `
            <script>
                (function(){
                    var btn = document.getElementById('${hamburgerId}');
                    var menu = document.getElementById('${mobileMenuId}');
                    if (!btn || !menu) return;
                    btn.addEventListener('click', function(){
                        var isOpen = menu.style.display === 'block';
                        menu.style.display = isOpen ? 'none' : 'block';
                        btn.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
                    });
                })();
            </script>
        `;

        const menuTextColor = style.menuTextColor || textColor;
        const menuHoverColor = style.menuHoverColor || '#385090';
        const menuSelectedColor = style.menuSelectedColor || menuHoverColor;
        const menuGap = style.menuGap || '24px';
        const menuHoverEffect = style.menuHoverEffect || 'none';

        // Mesmas chaves de estilo (com os mesmos fallbacks) do dropdown desktop do preview
        // do editor (SectionRenderer.jsx), pra o submenu publicado sair idêntico ao que
        // o admin já viu lá.
        const subMenuBg = style.subMenuBg || '#ffffff';
        const subMenuTextColor = style.subMenuTextColor || '#1e293b';
        const subMenuHoverBg = style.subMenuHoverBg || '#f1f5f9';
        const subMenuHoverText = style.subMenuHoverTextColor || menuHoverColor;
        const subMenuRadius = style.subMenuBorderRadius || '8px';
        const subMenuBorderColor = style.subMenuBorderColor || '#e2e8f0';
        const subMenuBorderWidth = style.subMenuBorderWidth || '1px';

        const hideLogo = !!data.hideLogoUrl;
        const logoHideOnDesktop = !!style.hideOnDesktopLogoUrl;
        const logoHideOnMobile = !!style.hideOnMobileLogoUrl;
        const logoVisClass = [logoHideOnDesktop ? 'hide-on-desktop' : '', logoHideOnMobile ? 'hide-on-mobile' : ''].filter(Boolean).join(' ');
        const logoHtml = hideLogo ? '' : (data.logoType === 'text'
            ? `<span style="font-size: ${style.logoTextSize || '24px'}; font-weight: ${style.logoTextWeight || '700'}; font-family: ${getFontFamily(style.logoTextFont)}; color: ${style.logoTextColor || textColor};">${String(data.logoText || 'LOGO').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</span>`
            : data.logoUrl
            ? `<img src="${normalizeImageUrl(data.logoUrl)}" ${getImageSeoAttributes(data.logoUrl, context.mediaMetadata, 'Logo')} style="height: ${style.logoMaxHeight || (40 * (style.logoScale || 1))}px; object-fit: contain; transition: height 0.2s ease;" />`
            : `<div style="font-size: 20px; font-weight: 800; color: ${textColor};">LOGO</div>`);

        const navItemsHtml = menuItems.map((item, idx) => {
            const isSelected = context.page && (item.url === context.page.slug || item.url === `/${context.page.slug}` || (context.page.slug === 'home' && (item.url === '/' || item.url === 'index.html')));

            let itemExtraStyle = 'padding: 6px 12px;';
            itemExtraStyle += ` border-radius: ${style.menuItemRadius || '6px'};`;
            itemExtraStyle += ` border: ${parseInt(style.menuItemBorderWidth) || 0}px solid ${style.menuItemBorderColor || 'transparent'};`;

            const itemColor = isSelected ? menuSelectedColor : menuTextColor;
            let itemBg = style.menuBgColor || 'transparent';
            if (isSelected) {
                if (style.menuSelectedBgColor && style.menuSelectedBgColor !== 'transparent') {
                    itemBg = style.menuSelectedBgColor;
                } else if (menuHoverEffect === 'background') {
                    itemBg = `${menuSelectedColor}10`;
                }
            }
            itemExtraStyle += ` background: ${itemBg};`;

            if (isSelected && menuHoverEffect === 'underline') {
                itemExtraStyle += ' text-decoration: underline !important;';
            }
            
            const fontWeight = getFontWeight(style.menuFontWeight, isSelected ? '600' : '500');

            const children = item.children || [];
            const hasChildren = children.length > 0;
            // Um nível só de submenu (Produtos > Banana) — mesma limitação do preview do
            // editor e do menu mobile, então nunca chega item com netos aqui.
            const submenuHtml = hasChildren ? `
                <div class="nav-submenu-${id}-${idx}" data-submenu-panel style="display: none; position: absolute; top: 100%; left: 0; min-width: 180px; background: ${subMenuBg}; border: ${subMenuBorderWidth} solid ${subMenuBorderColor}; border-radius: ${subMenuRadius}; box-shadow: 0 4px 20px rgba(0,0,0,0.1); z-index: 200; padding: 6px 0; margin-top: 4px;">
                    ${children.map(child => `
                        <a href="${child.url || '#'}" target="${child.target || '_self'}" class="nav-subitem-${id}-${idx}" style="display: block; padding: 8px 16px; font-size: ${style.menuFontSize || '14px'}; font-family: ${getFontFamily(style.menuFontFamily)}; color: ${subMenuTextColor}; text-decoration: none; white-space: nowrap; transition: all 0.15s ease;">
                            ${child.label}
                        </a>
                    `).join('')}
                </div>
            ` : '';

            return `
                <span class="nav-item-${id}-${idx}" style="position: relative; display: inline-block;">
                    <a href="${item.url || '#'}" class="nav-link-${id}-${idx} ${isSelected ? 'active' : ''}" ${hasChildren ? 'data-submenu-trigger' : ''} style="font-size: ${style.menuFontSize || '14px'}; font-family: ${getFontFamily(style.menuFontFamily)}; color: ${itemColor}; font-weight: ${fontWeight}; text-decoration: none; transition: all 0.2s ease; display: inline-block; ${itemExtraStyle}">
                        ${item.label}
                    </a>
                    ${submenuHtml}
                </span>
            `;
        }).join('');

        // Cor de hover dos links do submenu — abrir/fechar em si é tratado no JS
        // (submenuScript) por clique, não por :hover, ver comentário lá embaixo.
        const submenuCss = menuItems.map((item, idx) => (item.children && item.children.length > 0) ? `
            .nav-subitem-${id}-${idx}:hover { background: ${subMenuHoverBg} !important; color: ${subMenuHoverText} !important; }
        ` : '').join('\n');

        // Dropdown desktop por clique: abre ao clicar no título do item, fecha ao clicar
        // fora (do item aberto) ou ao abrir outro — sem isso, um :hover puro abria o menu
        // sem querer ao só passar o mouse por cima, e não dava pra fechar clicando fora.
        const hasAnySubmenu = menuItems.some(item => item.children && item.children.length > 0);
        const submenuScript = hasAnySubmenu ? `
            <script>
                (function(){
                    var nav = document.querySelector('[data-blx-nav="${id}"]');
                    if (!nav) return;
                    function closeAll(except) {
                        nav.querySelectorAll('[data-submenu-panel]').forEach(function(panel){
                            if (panel !== except) panel.style.display = 'none';
                        });
                    }
                    nav.addEventListener('click', function(e){
                        var trigger = e.target.closest('[data-submenu-trigger]');
                        if (trigger) {
                            e.preventDefault();
                            var panel = trigger.parentElement.querySelector('[data-submenu-panel]');
                            if (!panel) return;
                            var willOpen = panel.style.display !== 'block';
                            closeAll(null);
                            panel.style.display = willOpen ? 'block' : 'none';
                            return;
                        }
                        if (!e.target.closest('[data-submenu-panel]')) closeAll(null);
                    });
                    document.addEventListener('click', function(e){
                        if (!nav.contains(e.target)) closeAll(null);
                    });
                })();
            </script>
        ` : '';

        const buttonsHtml = buttons.map(btn => {
            const n = btn.idx || 1;
            const isOutline = btn.variant === 'outline';
            const bg = isOutline
                ? (style[`navBtn${n}BgColor`] || 'transparent')
                : (style[`navBtn${n}BgColor`] || style.navbarBtnBgColor || '#385090');
            const color = isOutline
                ? (style[`navBtn${n}TextColor`] || style[`navBtn${n}BgColor`] || style.navbarBtnBgColor || '#385090')
                : (style[`navBtn${n}TextColor`] || style.navbarBtnTextColor || '#ffffff');
            const borderColor = style[`navBtn${n}BorderColor`] || (isOutline ? (bg !== 'transparent' ? bg : '#385090') : 'transparent');
            const borderWidth = style[`navBtn${n}BorderWidth`] || (isOutline ? '2px' : '0px');
            const radius = style[`navBtn${n}Radius`] || '8px';
            const padT = style[`navBtn${n}PaddingTop`] || '8px';
            const padR = style[`navBtn${n}PaddingRight`] || '20px';
            const padB = style[`navBtn${n}PaddingBottom`] || '8px';
            const padL = style[`navBtn${n}PaddingLeft`] || '20px';
            const fontSize = style[`navBtn${n}Size`] || '14px';
            const fontWeight = style[`navBtn${n}Weight`] || '600';
            const shadow = isOutline ? '' : 'box-shadow: 0 4px 10px rgba(0,0,0,0.1);';
            const btnVisClass = [btn.hideOnDesktop ? 'hide-on-desktop' : '', btn.hideOnMobile ? 'hide-on-mobile' : ''].filter(Boolean).join(' ');

            return `<a href="${btn.link || '#'}" class="navbtn${n}-${id} ${btnVisClass}" style="display: inline-block; padding: ${padT} ${padR} ${padB} ${padL}; border-radius: ${radius}; font-size: ${fontSize}; font-weight: ${fontWeight}; text-decoration: none; background: ${bg}; color: ${color}; border: ${borderWidth} solid ${borderColor}; transition: all 0.2s ease; ${shadow}">${btn.text}</a>`;
        }).join('');

        // Responsive visibility CSS for the logo + nav buttons (mirrors the section-level
        // hide-on-mobile/hide-on-desktop convention, since a static export has one HTML
        // shared by every device — the decision has to happen in CSS, not at generation time).
        const navVisibilityCss = [
            logoHideOnDesktop ? `@media (min-width: 769px) { .nav-logo-${id}.hide-on-desktop { display: none !important; } }` : '',
            logoHideOnMobile ? `@media (max-width: 768px) { .nav-logo-${id}.hide-on-mobile { display: none !important; } }` : '',
            hideMenuDesktop ? `@media (min-width: 769px) { .nav-links-${id}.hide-on-desktop { display: none !important; } }` : '',
            ...buttons.map(btn => [
                btn.hideOnDesktop ? `@media (min-width: 769px) { .navbtn${btn.idx}-${id}.hide-on-desktop { display: none !important; } }` : '',
                btn.hideOnMobile ? `@media (max-width: 768px) { .navbtn${btn.idx}-${id}.hide-on-mobile { display: none !important; } }` : '',
            ].filter(Boolean).join('\n')),
        ].filter(Boolean).join('\n');

        // Generate dynamic CSS for hover effects
        const hoverCss = menuItems.map((_, idx) => {
            let hoverStyle = `color: ${menuHoverColor} !important;`;
            if (style.menuHoverBgColor && style.menuHoverBgColor !== 'transparent') {
                hoverStyle += `background: ${style.menuHoverBgColor} !important;`;
            } else if (menuHoverEffect === 'background') {
                hoverStyle += `background: ${menuHoverColor}15 !important;`;
            }
            if (menuHoverEffect === 'underline') hoverStyle += 'text-decoration: underline !important;';
            if (menuHoverEffect === 'scale') hoverStyle += 'transform: scale(1.05) !important;';

            return `.nav-link-${id}-${idx}:hover { ${hoverStyle} }`;
        }).join('\n');

        const navBtnHoverCss = buttons.map(btn => {
            const n = btn.idx || 1;
            const hoverBg = style[`navBtn${n}HoverBgColor`];
            const hoverColor = style[`navBtn${n}HoverTextColor`];
            const hoverBorderColor = style[`navBtn${n}HoverBorderColor`];
            if (!hoverBg && !hoverColor && !hoverBorderColor) return '';
            let hoverStyle = '';
            if (hoverBg) hoverStyle += `background: ${hoverBg} !important;`;
            if (hoverColor) hoverStyle += `color: ${hoverColor} !important;`;
            if (hoverBorderColor) hoverStyle += `border-color: ${hoverBorderColor} !important;`;
            return `.navbtn${n}-${id}:hover { ${hoverStyle} }`;
        }).join('\n');

        innerHtml = `
            <div style="display: flex; justify-content: space-between; align-items: center; max-width: ${contentMaxWidth}; margin: 0 auto; gap: 20px;">
                <a href="/" class="nav-logo-${id} ${logoVisClass}" style="text-decoration: none;">${logoHtml}</a>
                <div style="display: flex; align-items: center; gap: ${menuGap};">
                    <div style="display: flex; gap: ${menuGap}; align-items: center;" class="nav-links nav-links-${id}${hideMenuDesktop ? ' hide-on-desktop' : ''}">
                        ${navItemsHtml}
                    </div>
                    <div style="display: flex; gap: 10px; margin-left: 10px;">
                        ${buttonsHtml}
                    </div>
                </div>
                ${hamburgerHtml}
            </div>
            ${mobileMenuHtml}
            <style>
                ${hoverCss}
                ${navBtnHoverCss}
                ${navVisibilityCss}
                ${submenuCss}
                @media (max-width: 768px) {
                    .nav-links { display: none !important; }
                    [id="${hamburgerId}"] { display: flex !important; }
                }
            </style>
            ${mobileMenuScript}
            ${submenuScript}
        `;
        const navStickyEnabled = style.sticky !== false;
        const navScrollBlurPx = parseInt(style.scrollBlur) || 0;
        const navHasScrollBg = navStickyEnabled && !!style.scrollBgColor;
        const navHasScrollBlur = navStickyEnabled && navScrollBlurPx > 0;
        const navHasScrollEffect = navHasScrollBg || navHasScrollBlur;
        const navId = style.anchor || id;
        const navScrollClass = `navbar-scrolled-${id}`;
        // z-index sempre presente (não só quando sticky) — sem ele, uma seção logo abaixo
        // com margem negativa (efeito comum pra deixar o fundo do Hero visível atrás do
        // cabeçalho) acaba pintando por cima do cabeçalho, já que os dois são elementos
        // posicionados sem z-index explícito e o Hero vem depois no DOM.
        const navPositionStyle = navStickyEnabled
            ? `position: sticky; top: 0; z-index: 100;`
            : `position: relative; z-index: 100;`;
        const navScrollRuleDecls = [
            navHasScrollBg ? `background-color: ${style.scrollBgColor} !important;` : '',
            navHasScrollBlur ? `backdrop-filter: blur(${navScrollBlurPx}px) !important; -webkit-backdrop-filter: blur(${navScrollBlurPx}px) !important;` : '',
        ].filter(Boolean).join(' ');
        const navScrollAssets = navHasScrollEffect ? `
            <style>
                [id="${navId}"].${navScrollClass} { ${navScrollRuleDecls} }
                [id="${navId}"] { transition: background-color 0.2s ease, backdrop-filter 0.2s ease; }
            </style>
            <script>
                (function(){
                    var nav = document.getElementById('${navId}');
                    if (!nav) return;
                    var toggle = function(){
                        if (window.scrollY > 10) nav.classList.add('${navScrollClass}');
                        else nav.classList.remove('${navScrollClass}');
                    };
                    toggle();
                    window.addEventListener('scroll', toggle, { passive: true });
                })();
            </script>
        ` : '';
        // overflow: visible (diferente das outras seções) — o dropdown mobile e o submenu de
        // desktop são posicionados como absolute e precisam escapar da caixa do nav; com
        // "hidden" eles ficavam cortados/invisíveis assim que abertos.
        return `${responsiveStyleTag}<nav id="${navId}" data-blx-nav="${id}" class="${visibilityClass}" style="${bgStyle} overflow: visible; color: ${textColor}; ${navPositionStyle} width: 100%; ${spacing}">${innerHtml}</nav>${navScrollAssets}`;
    }
    else if (type === 'header' || type === 'contact_form') {
        const isContactForm = type === 'contact_form';
        const reversed = data.layoutDirection === 'imageRight';
        const formSectionUid = id.replace(/[^a-zA-Z0-9_-]/g, '_');
        const selectedForm = isContactForm ? (context.forms || []).find(f => String(f.id) === String(data.formId)) : null;
        const formCardBorderWidth = style.formCardBorderWidth ? (parseInt(style.formCardBorderWidth) || 0) : 0;
        const formCardHtml = `
            <div data-type="form-select" style="flex: 1 1 400px; min-width: 300px; display: flex; justify-content: center; align-items: center; overflow: visible;">
                <div style="width: 100%; background: ${style.formCardBgColor || '#ffffff'}; border-radius: ${style.formCardRadius || '12px'}; padding: ${style.formCardPadding || '32px'}; box-shadow: ${style.formCardShadow !== false ? '0 20px 50px rgba(0,0,0,0.12)' : 'none'}; border: ${formCardBorderWidth}px solid ${style.formCardBorderColor || 'transparent'}; box-sizing: border-box;">
                    ${renderContactFormFields(selectedForm, context, formSectionUid, style)}
                </div>
            </div>
        `;
        // "Cola" a imagem na borda de topo/base da seção, cancelando (via margem
        // negativa) só o espaçamento interno daquele lado — o resto do conteúdo
        // mantém o padding normal. Mesma lógica do preview em SectionRenderer.jsx.
        const imageVAlign = style.imageVerticalAlign;
        const imageVAlignStyle = imageVAlign === 'top'
            ? `align-self: flex-start; margin-top: calc(-1 * ${style.paddingTop || '0px'});`
            : imageVAlign === 'bottom'
                ? `align-self: flex-end; margin-bottom: calc(-1 * ${style.paddingBottom || '0px'});`
                : '';
        // Reused for the plain "header" section's optional image AND for the contact
        // form's "Formulário + Imagem" view mode (in place of the title/text block).
        const imageSlotHtml = data.imageUrl ? `
            <div data-type="image" style="flex: 1 1 400px; min-width: 300px; display: flex; justify-content: center; align-items: center; overflow: visible; line-height: 0; ${imageVAlignStyle}">
                <img src="${normalizeImageUrl(data.imageUrl)}" ${getImageSeoAttributes(data.imageUrl, context.mediaMetadata, data.title || '')} style="display: block; width: 100%; transform: scale(${style.headerImageScale || 1}) rotate(${style.headerImageRotate || 0}deg); border-radius: ${style.headerImageRadius ? (typeof style.headerImageRadius === 'number' ? style.headerImageRadius + 'px' : style.headerImageRadius) : '0px'}; border: ${style.headerImageBorderWidth || 0}px solid ${style.headerImageBorderColor || 'transparent'}; box-shadow: ${style.showHeaderImageShadow ? (style.headerImageShadow || '0 20px 50px rgba(0,0,0,0.15)') : 'none'}; object-fit: contain; max-height: 600px; transition: transform 0.3s ease-out;" />
            </div>
        ` : '';
        const isContactImageMode = isContactForm && data.contactViewMode === 'image';
        const imgHtml = isContactForm ? formCardHtml : imageSlotHtml;
        const hTag = context?.h1Used ? 'h2' : 'h1';

        // ── Helper to build a CSS border string from flat style keys ──
        const buildBorder = (showKey, widthKey, colorKey, fallbackColor = 'rgba(255,255,255,0.4)') => {
            if (style[showKey] === false) return 'none';
            const w = style[widthKey];
            const c = style[colorKey];
            if (!w && !c) return 'none';
            return `${parseInt(w) || 0}px solid ${c || fallbackColor}`;
        };

        const buildRadius = (tlKey, trKey, brKey, blKey, def = '8px') => {
            const getR = (k) => {
                const val = style[k];
                if (!val) return def;
                return typeof val === 'number' ? `${val}px` : (val.includes('px') ? val : `${val}px`);
            };
            return `border-top-left-radius: ${getR(tlKey)}; border-top-right-radius: ${getR(trKey)}; border-bottom-right-radius: ${getR(brKey)}; border-bottom-left-radius: ${getR(blKey)};`;
        };

        // ── Desktop Button Styles ──
        const btn1DeskStyle = [
            `display: inline-block; padding: ${style.ctaTextPaddingTop || '14px'} ${style.ctaTextPaddingRight || '32px'} ${style.ctaTextPaddingBottom || '14px'} ${style.ctaTextPaddingLeft || '32px'}; text-decoration: none; font-weight: ${getFontWeight(style.ctaTextWeight || style.ctaWeight, '600')}; font-size: ${style.ctaTextSize || style.ctaSize || '15px'}; font-family: ${getFontFamily(style.ctaTextFont || style.ctaFont)}; transition: all 0.2s ease-in-out; cursor: pointer;`,
            `background-color: ${hexToRgba(style.ctaTextBgColor || style.ctaBg || '#000000', style.ctaTextBgOpacity ?? style.ctaBgOpacity ?? 1)};`,
            `color: ${style.ctaTextTextColor || style.ctaTextColor || '#ffffff'};`,
            `border: ${buildBorder('showCtaBorder', 'ctaTextBorderWidth', 'ctaTextBorderColor', 'rgba(255,255,255,0.4)')};`,
            // O painel só tem UM slider de raio ("Raio da Borda", grava em ctaTextRadius) —
            // não 4 cantos separados. Os quatro "ctaRadiusTL/TR/BR/BL" abaixo nunca são
            // escritos por ninguém; usar a mesma chave nos 4 cantos é o que de fato reflete
            // o valor configurado (antes, "Raio da Borda" era sempre ignorado ao publicar).
            buildRadius('ctaTextRadius', 'ctaTextRadius', 'ctaTextRadius', 'ctaTextRadius'),
        ].join(' ');

        const btn2DeskStyle = [
            `display: inline-block; padding: ${style.cta2TextPaddingTop || '14px'} ${style.cta2TextPaddingRight || '32px'} ${style.cta2TextPaddingBottom || '14px'} ${style.cta2TextPaddingLeft || '32px'}; text-decoration: none; font-weight: ${getFontWeight(style.cta2TextWeight || style.cta2Weight, '600')}; font-size: ${style.cta2TextSize || style.cta2Size || '15px'}; font-family: ${getFontFamily(style.cta2TextFont || style.cta2Font)}; transition: all 0.2s ease-in-out; cursor: pointer;`,
            `background-color: ${hexToRgba(style.cta2TextBgColor || style.cta2Bg || '#000000', style.cta2TextBgOpacity ?? style.cta2BgOpacity ?? 1)};`,
            `color: ${style.cta2TextTextColor || style.cta2TextColor || '#ffffff'};`,
            `border: ${buildBorder('showCta2Border', 'cta2TextBorderWidth', 'cta2TextBorderColor', 'rgba(255,255,255,0.4)')};`,
            buildRadius('cta2TextRadius', 'cta2TextRadius', 'cta2TextRadius', 'cta2TextRadius'),
        ].join(' ');

        // ── Mobile Button Styles ──
        // O editor grava overrides mobile em style.mobile.<mesmaChave> (convenção padrão
        // usada por updateSectionStyle/getResponsiveValue em todo o app) — não em chaves
        // "achatadas" tipo mobCtaBg. As chaves achatadas que existiam aqui antes nunca
        // eram escritas pelo painel, então Borda/Raio/Cor/Fundo mobile do botão nunca
        // chegavam a valer no site publicado; só Tamanho tinha alguma chance de funcionar
        // (e só parcialmente). Ver mesmo ajuste em SectionRenderer.jsx (preview do editor).
        const mob = style.mobile || {};
        const mob2 = style.mobile || {};

        const mobShowCtaBorder = mob.showCtaBorder !== undefined ? mob.showCtaBorder : style.showCtaBorder;
        const mobBorder1 = mobShowCtaBorder === false ? 'none' : (() => {
            const w = mob.ctaTextBorderWidth ?? style.ctaTextBorderWidth;
            const c = mob.ctaTextBorderColor ?? style.ctaTextBorderColor;
            if (!w && !c) return 'none';
            return `${parseInt(w) || 0}px solid ${c || 'rgba(255,255,255,0.4)'}`;
        })();

        const mobShowCta2Border = mob2.showCta2Border !== undefined ? mob2.showCta2Border : style.showCta2Border;
        const mobBorder2 = mobShowCta2Border === false ? 'none' : (() => {
            const w = mob2.cta2TextBorderWidth ?? style.cta2TextBorderWidth;
            const c = mob2.cta2TextBorderColor ?? style.cta2TextBorderColor;
            if (!w && !c) return 'none';
            return `${parseInt(w) || 0}px solid ${c || 'rgba(255,255,255,0.4)'}`;
        })();

        const mobRadius1 = mob.ctaTextRadius ?? style.ctaTextRadius ?? '8px';
        const mobRadius2 = mob2.cta2TextRadius ?? style.cta2TextRadius ?? '8px';

        const btn1MobStyle = [
            `display: inline-block; padding: ${mob.ctaTextPaddingTop || style.ctaTextPaddingTop || '14px'} ${mob.ctaTextPaddingRight || style.ctaTextPaddingRight || '32px'} ${mob.ctaTextPaddingBottom || style.ctaTextPaddingBottom || '14px'} ${mob.ctaTextPaddingLeft || style.ctaTextPaddingLeft || '32px'}; text-decoration: none; font-weight: ${getFontWeight(mob.ctaTextWeight || style.ctaTextWeight || style.ctaWeight, '600')}; font-size: ${mob.ctaTextSize || style.ctaTextSize || style.ctaSize || '15px'}; font-family: ${getFontFamily(mob.ctaTextFont || style.ctaTextFont || style.ctaFont)}; transition: all 0.2s ease-in-out; cursor: pointer;`,
            `background-color: ${hexToRgba(mob.ctaTextBgColor || style.ctaTextBgColor || style.ctaBg || '#000000', mob.ctaTextBgOpacity !== undefined ? mob.ctaTextBgOpacity : (style.ctaTextBgOpacity ?? style.ctaBgOpacity ?? 1))};`,
            `color: ${mob.ctaTextTextColor || style.ctaTextTextColor || style.ctaTextColor || '#ffffff'};`,
            `border: ${mobBorder1};`,
            `border-top-left-radius: ${mobRadius1}; border-top-right-radius: ${mobRadius1}; border-bottom-right-radius: ${mobRadius1}; border-bottom-left-radius: ${mobRadius1};`,
        ].join(' ');

        const btn2MobStyle = [
            `display: inline-block; padding: ${mob2.cta2TextPaddingTop || style.cta2TextPaddingTop || '14px'} ${mob2.cta2TextPaddingRight || style.cta2TextPaddingRight || '32px'} ${mob2.cta2TextPaddingBottom || style.cta2TextPaddingBottom || '14px'} ${mob2.cta2TextPaddingLeft || style.cta2TextPaddingLeft || '32px'}; text-decoration: none; font-weight: ${getFontWeight(mob2.cta2TextWeight || style.cta2TextWeight || style.cta2Weight, '600')}; font-size: ${mob2.cta2TextSize || style.cta2TextSize || style.cta2Size || '15px'}; font-family: ${getFontFamily(mob2.cta2TextFont || style.cta2TextFont || style.cta2Font)}; transition: all 0.2s ease-in-out; cursor: pointer;`,
            `background-color: ${hexToRgba(mob2.cta2TextBgColor || style.cta2TextBgColor || style.cta2Bg || '#000000', mob2.cta2TextBgOpacity !== undefined ? mob2.cta2TextBgOpacity : (style.cta2TextBgOpacity ?? style.cta2BgOpacity ?? 1))};`,
            `color: ${mob2.cta2TextTextColor || style.cta2TextTextColor || style.cta2TextColor || '#ffffff'};`,
            `border: ${mobBorder2};`,
            `border-top-left-radius: ${mobRadius2}; border-top-right-radius: ${mobRadius2}; border-bottom-right-radius: ${mobRadius2}; border-bottom-left-radius: ${mobRadius2};`,
        ].join(' ');

        // ── Mobile-Specific Flag ── (decide se vale a pena gerar as duas views dt/mb)
        const hasMobBtnStyles = !!(mob.ctaTextBgColor || mob.ctaTextTextColor || mob2.cta2TextBgColor || mob2.cta2TextTextColor
            || mob.ctaTextBorderColor || mob2.cta2TextBorderColor || mob.ctaTextBorderWidth || mob2.cta2TextBorderWidth
            || mob.ctaTextRadius || mob2.cta2TextRadius || mob.showCtaBorder !== undefined || mob2.showCta2Border !== undefined
            || mob.ctaTextSize || mob2.cta2TextSize);

        const mtBg = style.miniTitleBg;
        const mtPad = style.miniTitlePadding || (mtBg ? '6px 16px' : '0');
        const mtStyle = `font-size: ${style.miniTitleSize || '13px'}; font-weight: ${getFontWeight(style.miniTitleWeight, '600')}; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 12px; display: inline-block; font-family: ${getFontFamily(style.miniTitleFont)}; color: ${style.miniTitleColor || textColor}; background-color: ${mtBg ? hexToRgba(mtBg, style.miniTitleBgOpacity ?? 1) : 'transparent'}; padding: ${mtPad}; border-top-left-radius: ${style.miniTitleRoundedTopLeft || (mtBg ? '6px' : '0')}; border-top-right-radius: ${style.miniTitleRoundedTopRight || (mtBg ? '6px' : '0')}; border-bottom-right-radius: ${style.miniTitleRoundedBottomRight || (mtBg ? '6px' : '0')}; border-bottom-left-radius: ${style.miniTitleRoundedBottomLeft || (mtBg ? '6px' : '0')}; border: ${(style.showMiniTitleBorder !== false && style.miniTitleBorderColor) ? (parseInt(style.miniTitleBorderWidth) || 1) + 'px solid ' + style.miniTitleBorderColor : 'none'};`;

        // ── Mobile Mini-Title Style (mob* keys, fallback to desktop) ──
        const mobMTBg   = style.mobMiniTitleBg || style.miniTitleBg;
        const mobMTOpacity = style.mobMiniTitleBgOpacity !== undefined ? style.mobMiniTitleBgOpacity : (style.miniTitleBgOpacity !== undefined ? style.miniTitleBgOpacity : 1);
        const mobPad = style.mobMiniTitlePadding || style.miniTitlePadding || (mobMTBg ? '6px 16px' : '0');
        const mtMobStyle = `font-size: ${style.mobMiniTitleSize || style.miniTitleSize || '13px'}; font-weight: ${getFontWeight(style.mobMiniTitleWeight || style.miniTitleWeight, '600')}; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 12px; display: inline-block; font-family: ${getFontFamily(style.mobMiniTitleFont || style.miniTitleFont)}; color: ${style.mobMiniTitleColor || style.miniTitleColor || textColor}; background-color: ${mobMTBg ? hexToRgba(mobMTBg, mobMTOpacity) : 'transparent'}; padding: ${mobPad}; border-top-left-radius: ${style.mobMiniTitleRTL || style.miniTitleRoundedTopLeft || (mobMTBg ? '6px' : '0')}; border-top-right-radius: ${style.mobMiniTitleRTR || style.miniTitleRoundedTopRight || (mobMTBg ? '6px' : '0')}; border-bottom-right-radius: ${style.mobMiniTitleRBR || style.miniTitleRoundedBottomRight || (mobMTBg ? '6px' : '0')}; border-bottom-left-radius: ${style.mobMiniTitleRBL || style.miniTitleRoundedBottomLeft || (mobMTBg ? '6px' : '0')}; border: ${((style.mobShowMiniTitleBorder !== false && style.showMiniTitleBorder !== false) && (style.mobMiniTitleBorderColor || style.miniTitleBorderColor)) ? (parseInt(style.mobMiniTitleBorderWidth || style.miniTitleBorderWidth) || 1) + 'px solid ' + (style.mobMiniTitleBorderColor || style.miniTitleBorderColor) : 'none'};;`;

        const hasMobMTStyles = !!(style.mobMiniTitleBg || style.mobMiniTitleColor || style.mobMiniTitleSize || style.mobMiniTitleBgOpacity !== undefined || style.mobMiniTitleAlign);

        const sectionUid = id.replace(/[^a-zA-Z0-9_-]/g, '_');

        const hoverCss = `
            .hcta1-${sectionUid}:hover {
                background-color: ${hexToRgba(style.ctaTextHoverBgColor || style.ctaHoverBg || '#333333', style.ctaTextHoverBgOpacity ?? 1)} !important;
                color: ${style.ctaTextHoverColor || style.ctaHoverColor || '#ffffff'} !important;
                border-color: ${style.ctaTextHoverBorderColor || style.ctaBorderHover || 'transparent'} !important;
            }
            .hcta2-${sectionUid}:hover {
                background-color: ${hexToRgba(style.cta2TextHoverBgColor || style.cta2HoverBg || '#333333', style.cta2TextHoverBgOpacity ?? 1)} !important;
                color: ${style.cta2TextHoverColor || style.cta2HoverColor || '#ffffff'} !important;
                border-color: ${style.cta2TextHoverBorderColor || style.cta2BorderHover || 'transparent'} !important;
            }
        `;

        const alignment = style.textAlignment || 'left';
        const mobAlignment = style.mobTextAlignment || alignment;
        const isCentered = alignment === 'center';
        const isMobCentered = mobAlignment === 'center';

        // Alinhamento do Título/Descrição tem seu próprio controle por elemento (painel
        // "Propriedades - Título/Descrição"), que deve vencer o "Alinhamento do Conteúdo"
        // geral da seção quando definido — exatamente a mesma prioridade que o preview do
        // editor já usa (ver titleAlign/descAlign em SectionRenderer.jsx). Sem isso, o
        // texto sempre publicava com o alinhamento geral, ignorando esse controle por
        // elemento por completo — inclusive em mobile, onde só dava pra perceber porque o
        // alinhamento geral raramente é "center" ali.
        const titleAlign = style.titleAlign || alignment;
        const titleMobAlign = style.mobTitleAlign || style.titleAlign || mobAlignment;
        const descAlign = style.descriptionAlign || alignment;
        const descMobAlign = style.mobDescriptionAlign || style.descriptionAlign || mobAlignment;

        const titleStyle = `font-size: ${style.titleSize || '42px'}; font-weight: ${getFontWeight(style.titleWeight, '800')}; line-height: 1.15; margin-top: 0; margin-bottom: 0; font-family: ${getFontFamily(style.titleFont)}; color: ${style.titleColor || textColor}; text-align: ${titleAlign}; width: 100%;`;
        const titleMobStyle = `font-size: ${style.mobTitleSize || style.titleSize || '32px'}; font-weight: ${getFontWeight(style.mobTitleWeight || style.titleWeight, '800')}; line-height: 1.15; margin-top: 0; margin-bottom: 0; font-family: ${getFontFamily(style.mobTitleFont || style.titleFont)}; color: ${style.mobTitleColor || style.titleColor || textColor}; text-align: ${titleMobAlign}; width: 100%;`;

        const descStyle = `font-size: ${style.descriptionSize || '18px'}; font-weight: ${getFontWeight(style.descriptionWeight, '400')}; ${style.descriptionColor ? '' : 'opacity: 0.85;'} margin-top: 0; margin-bottom: 0; line-height: 1.7; font-family: ${getFontFamily(style.descriptionFont)}; color: ${style.descriptionColor || textColor}; text-align: ${descAlign}; width: 100%;`;
        const descMobStyle = `font-size: ${style.mobDescriptionSize || style.descriptionSize || '16px'}; font-weight: ${getFontWeight(style.mobDescriptionWeight || style.descriptionWeight, '400')}; ${style.mobDescriptionColor || style.descriptionColor ? '' : 'opacity: 0.85;'} margin-top: 0; margin-bottom: 0; line-height: 1.7; font-family: ${getFontFamily(style.mobDescriptionFont || style.descriptionFont)}; color: ${style.mobDescriptionColor || style.descriptionColor || textColor}; text-align: ${descMobAlign}; width: 100%;`;

        const hasMobTxtStyles = !!(style.mobTitleSize || style.mobDescriptionSize || style.mobTextAlignment || style.mobTitleAlign || style.mobDescriptionAlign);

        const renderMiniTitle = () => {
            if (!data.miniTitle) return '';
            const txt = String(data.miniTitle).replace(/\n/g, '<br/>');
            // Mesma prioridade do editor: alinhamento próprio do Mini Título > alinhamento
            // do Título > alinhamento geral da seção (ver defaultAlign={titleAlign} em
            // SectionRenderer.jsx) — e o fallback mobile precisa cair no valor já
            // resolvido pra mobile (titleMobAlign), não no desktop (align).
            const align = style.miniTitleAlign || titleAlign;
            const mobAlign = style.mobMiniTitleAlign || style.miniTitleAlign || titleMobAlign;

            if (!hasMobMTStyles) return `<div style="text-align: ${align}; width: 100%;"><span data-type="mini-title" style="${mtStyle}">${txt}</span></div>`;
            return `
                <div class="hdr-dt-${sectionUid}" style="text-align: ${align}; width: 100%;"><span data-type="mini-title" style="${mtStyle}">${txt}</span></div>
                <div class="hdr-mb-${sectionUid}" style="text-align: ${mobAlign}; width: 100%;"><span data-type="mini-title" style="${mtMobStyle}">${txt}</span></div>`;
        };

        // Helper to generate CTA button attributes dynamically
        const getButtonAttrs = (linkKey) => {
            const linkType = data[linkKey + 'Type'] || (data[linkKey]?.startsWith('#') ? 'anchor' : 'url');
            let href = data[linkKey] || '#';
            let targetAttr = '';
            let relAttr = '';
            let onclickAttr = '';

            if (linkType === 'popup') {
                href = 'javascript:void(0)';
                const popupId = data[linkKey + 'PopupId'] || '';
                if (popupId) {
                    onclickAttr = ` onclick="openPopup('${popupId}')"`;
                }
            } else if (linkType === 'legal') {
                href = 'javascript:void(0)';
                const doc = data[linkKey + 'LegalDoc'] || 'privacy';
                onclickAttr = ` onclick="if(window.blxOpenLegal) blxOpenLegal('${doc}');"`;
            } else if (linkType === 'url') {
                const target = data[linkKey + 'Target'] || '_self';
                if (target === '_blank') {
                    targetAttr = ' target="_blank"';
                }
                const follow = data[linkKey + 'Follow'] !== false;
                if (!follow) {
                    relAttr = ' rel="nofollow"';
                }
            }

            return `href="${href}"${targetAttr}${relAttr}${onclickAttr}`;
        };

        // ── Render Buttons ──
        const renderButtons = () => {
            const b1d = data.ctaText  ? `<a ${getButtonAttrs('ctaLink')} data-type="button" class="hcta1-${sectionUid}${hasMobBtnStyles ? ` hdr-dt-${sectionUid}` : ''}" style="${btn1DeskStyle}">${data.ctaText}</a>`  : '';
            const b2d = data.cta2Text ? `<a ${getButtonAttrs('cta2Link')} data-type="button2" class="hcta2-${sectionUid}${hasMobBtnStyles ? ` hdr-dt-${sectionUid}` : ''}" style="${btn2DeskStyle}">${data.cta2Text}</a>` : '';
            if (!hasMobBtnStyles) return b1d + b2d;
            const b1m = data.ctaText  ? `<a ${getButtonAttrs('ctaLink')} data-type="button" class="hcta1-${sectionUid} hdr-mb-${sectionUid}" style="${btn1MobStyle}">${data.ctaText}</a>`  : '';
            const b2m = data.cta2Text ? `<a ${getButtonAttrs('cta2Link')} data-type="button2" class="hcta2-${sectionUid} hdr-mb-${sectionUid}" style="${btn2MobStyle}">${data.cta2Text}</a>` : '';
            return b1d + b2d + b1m + b2m;
        };

        const needsDualView = hasMobBtnStyles || hasMobMTStyles || hasMobTxtStyles;
        const dualViewCss = needsDualView ? `
            <style>
                @media (max-width: 768px)  { .hdr-dt-${sectionUid} { display: none !important; } }
                @media (min-width: 769px)  { .hdr-mb-${sectionUid} { display: none !important; } }
            </style>` : '';

        const alignItems = isCentered ? 'center' : (alignment === 'right' ? 'flex-end' : 'flex-start');

        const renderHeroItems = (justify) => {
            const items = data.heroItems || [];
            if (!items.length) return '';
            const gap = style.heroItemsGap != null ? `${style.heroItemsGap}px` : '14px';
            return `
                <div data-type="hero-items" style="display: flex; flex-direction: column; gap: ${gap}; margin-bottom: 0; width: 100%;">
                    ${items.map(item => {
                        const iconSize = item.iconSize || style.heroItemsIconSize || 22;
                        const iconColor = item.iconColor || 'var(--primary-color)';
                        // Mesma convenção de "Ação ao clicar" do botão dos cards de Serviços/CTA
                        // (linkType url/page/anchor/popup/legal/none) — ver getButtonAttrs acima.
                        const linkType = item.linkType || (item.link?.startsWith('#') ? 'anchor' : 'url');
                        const hasLink = linkType !== 'none' && !!item.link;
                        let href = item.link || '#';
                        let onclickAttr = '';
                        if (linkType === 'popup') {
                            href = 'javascript:void(0)';
                            if (item.linkPopupId) onclickAttr = ` onclick="openPopup('${item.linkPopupId}')"`;
                        } else if (linkType === 'legal') {
                            href = 'javascript:void(0)';
                            onclickAttr = ` onclick="if(window.blxOpenLegal) blxOpenLegal('${item.linkLegalDoc || 'privacy'}');"`;
                        }
                        const tag = hasLink ? 'a' : 'div';
                        const linkAttrs = hasLink ? ` href="${href}"${onclickAttr}` : '';
                        return `
                        <${tag} data-type="hero-item"${linkAttrs} style="display: flex; align-items: center; gap: 12px; justify-content: ${justify}; text-decoration: none; color: inherit; cursor: ${hasLink ? 'pointer' : 'default'};">
                            <i data-lucide="${toKebabCase(item.icon || 'Star')}" style="width: ${iconSize}px; height: ${iconSize}px; color: ${iconColor}; stroke: ${iconColor}; display: inline-block; vertical-align: middle; fill: none; flex-shrink: 0;"></i>
                            <span style="font-size: ${item.titleSize || '16px'}; font-weight: ${getFontWeight(item.titleWeight, '500')}; font-family: ${getFontFamily(item.titleFont)}; color: ${item.titleColor || textColor}; line-height: 1.4;">${String(item.title || '').replace(/\n/g, '<br/>')}</span>
                        </${tag}>
                    `;}).join('')}
                </div>
            `;
        };

        const contentGap = style.contentGap != null ? `${parseInt(style.contentGap)}px` : '24px';

        // No modelo "Formulário + Imagem" o texto sobe pra cima da linha (largura cheia),
        // em vez de disputar espaço lado a lado com o formulário — mesma lógica do preview.
        const txtBlockWidthStyle = isContactImageMode
            ? `width: 100%; max-width: ${isCentered ? '800px' : 'none'}; margin: ${isCentered ? '0 auto' : '0'};`
            : `flex: ${isCentered ? '0 1 auto' : '1 1 400px'}; min-width: ${isCentered ? 'auto' : '300px'}; max-width: ${isCentered ? '800px' : 'none'};`;
        const txtBlockMobWidthStyle = isContactImageMode
            ? `width: 100%; max-width: ${isMobCentered ? '800px' : 'none'}; margin: ${isMobCentered ? '0 auto' : '0'};`
            : `flex: ${isMobCentered ? '0 1 auto' : '1 1 400px'}; min-width: ${isMobCentered ? 'auto' : '300px'}; max-width: ${isMobCentered ? '800px' : 'none'};`;
        const txtHtml = `
            <div style="${txtBlockWidthStyle} display: flex; flex-direction: column; align-items: ${alignItems}; text-align: ${alignment}; gap: ${contentGap};" class="${hasMobTxtStyles ? `hdr-dt-${sectionUid}` : ''}">
                ${dualViewCss}
                ${renderMiniTitle()}
                <${hTag} data-type="title" style="${titleStyle}">${String(data.title || '').replace(/\n/g, '<br/>')}</${hTag}>
                <div data-type="description" style="${descStyle}">${String(data.description || '').replace(/\n/g, '<br/>')}</div>
                ${renderHeroItems(isCentered ? 'center' : (alignment === 'right' ? 'flex-end' : 'flex-start'))}
                <div style="display: flex; gap: 16px; align-items: center; flex-wrap: wrap; justify-content: ${isCentered ? 'center' : (alignment === 'right' ? 'flex-end' : 'flex-start')}; width: 100%;">
                    ${renderButtons()}
                </div>
                <style>${hoverCss}</style>
            </div>
            ${hasMobTxtStyles ? `
            <div style="${txtBlockMobWidthStyle} display: flex; flex-direction: column; align-items: ${isMobCentered ? 'center' : (mobAlignment === 'right' ? 'flex-end' : 'flex-start')}; text-align: ${mobAlignment}; gap: ${contentGap};" class="hdr-mb-${sectionUid}">
                ${renderMiniTitle()}
                <${hTag} data-type="title" style="${titleMobStyle}">${String(data.title || '').replace(/\n/g, '<br/>')}</${hTag}>
                <div data-type="description" style="${descMobStyle}">${String(data.description || '').replace(/\n/g, '<br/>')}</div>
                ${renderHeroItems(isMobCentered ? 'center' : (mobAlignment === 'right' ? 'flex-end' : 'flex-start'))}
                <div style="display: flex; gap: 16px; align-items: center; flex-wrap: wrap; justify-content: ${isMobCentered ? 'center' : (mobAlignment === 'right' ? 'flex-end' : 'flex-start')}; width: 100%;">
                    ${renderButtons()}
                </div>
            </div>` : ''}
        `;

        if (isContactImageMode) {
            const hasTextContent = !!(
                (data.miniTitle && !data.hideMiniTitle) ||
                (data.title && !data.hideTitle) ||
                (data.description && !data.hideDescription) ||
                (data.heroItems && data.heroItems.length > 0) ||
                (data.ctaText && !data.hideCtaText)
            );
            const formRowHtml = `<div style="display: flex; flex-direction: row; align-items: center; justify-content: flex-start; gap: 48px; flex-wrap: wrap; width: 100%;">${reversed ? imageSlotHtml + imgHtml : imgHtml + imageSlotHtml}</div>`;
            innerHtml = `<div style="display: flex; flex-direction: column; gap: 32px; width: 100%;">${hasTextContent ? txtHtml : ''}${formRowHtml}</div>`;
        } else {
            innerHtml = `<div style="display: flex; flex-direction: ${isCentered ? 'column' : 'row'}; align-items: center; justify-content: ${isCentered ? 'center' : (alignment === 'right' ? 'flex-end' : 'flex-start')}; gap: 48px; flex-wrap: wrap;">${reversed ? txtHtml + imgHtml : imgHtml + txtHtml}</div>`;
        }
        const wrapperTag = isContactForm ? 'section' : 'header';
        const heroSource = !isContactForm && style.backgroundType === 'video' && style.backgroundImage
            ? parseVideoSource(style.backgroundVideoUrl, { projectId: context.projectId, fileOnly: true })
            : null;
        const heroSourceUrl = heroSource ? normalizeImageUrl(heroSource.url) : '';
        const mobileStyle = style.mobile || {};
        const mobileBackgroundType = mobileStyle.backgroundType || style.backgroundType;
        const mobileFallback = mobileStyle.backgroundImage || style.backgroundImage;
        const mobileHeroSource = mobileBackgroundType === 'video' && mobileFallback
            ? parseVideoSource(mobileStyle.backgroundVideoUrl || style.backgroundVideoUrl, { projectId: context.projectId, fileOnly: true })
            : null;
        const mobileHeroSourceUrl = mobileHeroSource ? normalizeImageUrl(mobileHeroSource.url) : '';
        const mobileAutoplay = mobileStyle.backgroundVideoAutoplay ?? style.backgroundVideoAutoplay;
        const hasHeroVideo = heroSource || mobileHeroSource;
        const heroSources = heroSource && mobileHeroSource
            ? (mobileHeroSourceUrl === heroSourceUrl
                ? `<source src="${escVideoAttr(heroSourceUrl)}">`
                : `<source media="(max-width: 768px)" src="${escVideoAttr(mobileHeroSourceUrl)}"><source media="(min-width: 769px)" src="${escVideoAttr(heroSourceUrl)}">`)
            : heroSource
                ? `<source media="(min-width: 769px)" src="${escVideoAttr(heroSourceUrl)}">`
                : `<source media="(max-width: 768px)" src="${escVideoAttr(mobileHeroSourceUrl)}">`;
        const heroVisibilityRules = `${heroSource ? '' : `@media (min-width: 769px) { [data-blx-hero-video="${sectionUid}"], [data-blx-hero-fallback="${sectionUid}"] { display:none !important; } }`}${mobileHeroSource ? '' : `@media (max-width: 768px) { [data-blx-hero-video="${sectionUid}"], [data-blx-hero-fallback="${sectionUid}"] { display:none !important; } }`}`;
        const heroVisibilityCss = heroVisibilityRules ? `<style>${heroVisibilityRules}</style>` : '';
        const heroMobileCss = hasHeroVideo && mobileStyle.backgroundImage ? `<style>@media (max-width: 768px) { [data-blx-hero-fallback="${sectionUid}"] { background-image: url('${escVideoAttr(normalizeImageUrl(mobileFallback))}') !important; } }</style>` : '';
        const desktopFallback = style.backgroundImage || mobileFallback;
        const heroFallback = hasHeroVideo ? `<div data-blx-hero-fallback="${sectionUid}" style="position:absolute; inset:0; background-image:url('${escVideoAttr(normalizeImageUrl(desktopFallback))}'); background-size:cover; background-position:center;"></div>` : '';
        const originUrl = heroSourceUrl || mobileHeroSourceUrl;
        const heroVideo = hasHeroVideo ? `<div data-blx-video="file" data-blx-hero-video="${sectionUid}" data-autoplay="${style.backgroundVideoAutoplay !== false ? '1' : '0'}" data-mobile-autoplay="${mobileAutoplay !== false ? '1' : '0'}" data-mobile-video="${mobileHeroSource ? '1' : '0'}" data-mobile-poster="${escVideoAttr(normalizeImageUrl(mobileFallback))}" style="position:absolute; inset:0; pointer-events:none;"><video muted loop playsinline poster="${escVideoAttr(normalizeImageUrl(desktopFallback))}" style="width:100%; height:100%; object-fit:cover;">${heroSources}</video><button type="button" class="blx-video-toggle" data-blx-video-toggle aria-label="${style.backgroundVideoAutoplay !== false ? 'Pausar' : 'Reproduzir'} vídeo" style="position:absolute; right:16px; bottom:16px; z-index:11; pointer-events:auto;">${style.backgroundVideoAutoplay !== false ? 'Pausar' : 'Reproduzir'}</button><p data-blx-video-error hidden style="position:absolute; left:16px; bottom:16px; z-index:11; pointer-events:auto;"><span>Não foi possível reproduzir o vídeo. </span><a href="${escVideoAttr(originUrl)}" target="_blank" rel="noopener noreferrer">Abrir vídeo na origem</a></p></div>` : '';
        return `${responsiveStyleTag}${heroMobileCss}${heroVisibilityCss}<${wrapperTag} id="${style.anchor || id}" class="${visibilityClass}" style="${bgStyle} overflow: hidden; color: ${textColor}; position: relative; width: 100%; ${spacing}">${heroFallback}${heroVideo}${overlayHtml}<div${animateAttr} style="max-width: ${containerMaxWidth}; margin: 0 auto; width: 100%; position: relative; z-index: 10;">${innerHtml}</div></${wrapperTag}>`;
    }
    else if (type === 'services') {
        const cards = data.cards || [];
        const mediaType = data.mediaType || 'icon';
        const titleAlign = style.titleAlign || 'center';
        // Serviços não tem campo "description" — o texto de apoio é data.subtitle, então
        // o painel de propriedades grava o alinhamento em subtitleAlign (chave baseada no
        // nome do campo). Sem esse fallback o controle "Alinhamento" da Descrição no
        // painel nunca tinha efeito no site publicado (nem no desktop, nem no mobile).
        const descAlign = style.descriptionAlign || style.subtitleAlign || 'center';

        const getDescMargin = (align) => {
            if (align === 'left') return '0 0 48px 0';
            if (align === 'right') return '0 0 48px auto';
            return '0 auto 48px';
        };

        const titleStyle = `font-size: ${style.titleSize || '36px'}; font-weight: ${getFontWeight(style.titleWeight, '700')}; margin: 0 auto 12px; font-family: ${getFontFamily(style.titleFont)}; color: ${style.titleColor || textColor}; text-align: ${titleAlign};`;
        const subtitleStyle = `font-size: ${style.descriptionSize || style.subtitleSize || style.bodySize || '16px'}; font-weight: ${getFontWeight(style.descriptionWeight || style.subtitleWeight || style.bodyWeight, '400')}; opacity: ${(style.descriptionColor || style.subtitleColor) ? 1 : 0.7}; margin: ${getDescMargin(descAlign)}; max-width: 800px; font-family: ${getFontFamily(style.descriptionFont || style.subtitleFont || style.bodyFont)}; color: ${style.descriptionColor || style.subtitleColor || textColor}; text-align: ${descAlign};`;

        innerHtml = `
            <div style="width: 100%;">
                <div style="margin-top: 0; margin-bottom: 8px;">${miniTitleHtml}</div>
                ${(data.title && !data.hideTitle) ? `<h2 data-type="title" style="${titleStyle} margin-top: 0;">${String(data.title).replace(/\n/g, '<br/>')}</h2>` : ''}
                ${((data.description || data.subtitle) && !data.hideSubtitle && !data.hideDescription) ? `<p data-type="description" style="${subtitleStyle} margin-top: 0;">${String(data.description || data.subtitle).replace(/\n/g, '<br/>')}</p>` : ''}
                <style>
                    @media (max-width: 768px) {
                        .mobile-stack-${id} { grid-template-columns: 1fr !important; }
                    }
                </style>
                <div class="mobile-stack-${id}" style="display: grid; grid-template-columns: ${data.columns && data.columns !== 'auto' ? `repeat(${data.columns}, minmax(0, 1fr))` : 'repeat(auto-fit, minmax(280px, 1fr))'}; gap: 24px;">
                    ${cards.map((c, i) => {
                        const imgAlign = c.imageAlign || 'center';
                        const cardTxtAlign = c.textAlign || 'center';
                        
                        const iconHtml = mediaType === 'icon' && c.icon ? `
                            <div style="text-align: ${imgAlign}; margin-bottom: 16px; min-height: ${style.cardIconSize || 40}px;">
                                <i data-lucide="${toKebabCase(c.icon)}" style="width: ${style.cardIconSize || 40}px; height: ${style.cardIconSize || 40}px; display: inline-block; vertical-align: middle; color: ${c.iconColor || '#385090'}; stroke: ${c.iconColor || '#385090'}; fill: none;"></i>
                            </div>
                        ` : (mediaType === 'icon' ? `<div style="margin-bottom: 16px; min-height: ${style.cardIconSize || 40}px;"></div>` : '');
                        
                        const imgH = c.imageHeight || '200px';
                        const imgFit = c.imageObjectFit || 'cover';
                        const imgPad = c.imagePadding || '0px';
                        const imageHtml = mediaType === 'image' && c.imageUrl ? `
                            <div style="width: 100%; padding: ${imgPad}; box-sizing: border-box;">
                                <div style="width: 100%; height: ${imgH}; overflow: hidden;">
                                    <img src="${normalizeImageUrl(c.imageUrl)}" ${getImageSeoAttributes(c.imageUrl, context.mediaMetadata, c.title)} style="width: 100%; height: 100%; object-fit: ${imgFit}; display: block;" />
                                </div>
                            </div>
                        ` : '';

                        const btnId = 'btn-' + sectionUid + '-' + i;
                        const cardBtnBaseBg = c.btnBgColor || hexToRgba(style?.cardBtnBgColor || style?.cardBtnBg || '#385090', style?.cardBtnBgOpacity ?? 1);
                        const cardBtnBaseColor = c.btnTextColor || style?.cardBtnTextColor || style?.cardBtnColor || '#ffffff';
                        const cardBtnRadius = style?.cardBtnRadius || (style?.cardBtnRounded ?? 8) + 'px';
                        
                        const cardBtnIsLegal = c.buttonLinkType === 'legal';
                        const cardBtnHref = cardBtnIsLegal ? 'javascript:void(0)' : (c.buttonLink || '#');
                        const cardBtnOnclick = cardBtnIsLegal ? ` onclick="if(window.blxOpenLegal) blxOpenLegal('${c.buttonLegalDoc || 'privacy'}');"` : '';
                        const buttonHtml = (c.buttonText && c.buttonText.trim()) ? `
                                <div style="margin-top: auto; text-align: ${c.btnAlign || cardTxtAlign};">
                                    <a href="${cardBtnHref}"${cardBtnOnclick} class="${btnId}" style="display: inline-block; padding: ${style?.cardBtnPaddingTop ? `${style.cardBtnPaddingTop} ${style.cardBtnPaddingRight} ${style.cardBtnPaddingBottom} ${style.cardBtnPaddingLeft}` : (style?.cardBtnPadding || '10px 24px')}; background-color: ${cardBtnBaseBg}; color: ${cardBtnBaseColor}; border-radius: ${cardBtnRadius}; text-decoration: none; font-weight: ${getFontWeight(style?.cardBtnWeight || c.btnWeight, '600')}; font-size: ${style?.cardBtnSize || c.btnSize || '14px'}; font-family: ${getFontFamily(style?.cardBtnFont || c.btnFont || 'system-ui')}; border: ${(style?.showCardBtnBorder !== false) ? (parseInt(style?.cardBtnBorderWidth) || 0) + 'px solid ' + (style?.cardBtnBorderColor || 'transparent') : 'none'}; transition: all 0.2s;">
                                        ${c.buttonText}
                                    </a>
                                    <style>
                                        .${btnId}:hover {
                                            ${c.btnHoverBgColor ? `background-color: ${c.btnHoverBgColor} !important;` : (style?.cardBtnHoverBgColor || style?.cardBtnHoverBg ? `background-color: ${hexToRgba(style?.cardBtnHoverBgColor || style?.cardBtnHoverBg, style?.cardBtnHoverBgOpacity ?? 1)} !important;` : 'filter: brightness(0.9);')}
                                            ${(c.btnHoverTextColor || style?.cardBtnHoverColor || style?.cardBtnHoverTextColor) ? `color: ${c.btnHoverTextColor || style?.cardBtnHoverColor || style?.cardBtnHoverTextColor} !important;` : ''}
                                            ${style?.cardBtnHoverBorderColor ? `border-color: ${style.cardBtnHoverBorderColor} !important;` : ''}
                                            transform: scale(1.02);
                                        }
                                    </style>
                                </div>
                            ` : '';

                        const getShadow = (sh) => {
                            if (!sh || sh === 'none') return 'none';
                            if (sh === 'md') return '0 4px 20px rgba(0,0,0,0.1)';
                            if (sh === 'lg') return '0 10px 30px rgba(0,0,0,0.15)';
                            return '0 2px 12px rgba(0,0,0,0.06)';
                        };

                        const cardTitleStyleResolved = `font-size: ${c.titleSize || style.cardTitleSize || '20px'}; font-weight: ${getFontWeight(c.titleWeight || style.cardTitleWeight, '600')}; color: ${c.titleColor || style.cardTitleColor || '#1e293b'}; margin-bottom: 8px; font-family: ${getFontFamily(c.titleFont || style.cardTitleFont)};`;
                        const cardDescStyleResolved = `font-size: ${c.descSize || style.cardBodySize || '14px'}; font-weight: ${getFontWeight(c.descWeight || style.cardBodyWeight, '400')}; color: ${c.descColor || style.cardDescColor || '#64748b'}; line-height: 1.6; font-family: ${getFontFamily(c.descFont || style.cardBodyFont)}; margin: 0 0 20px 0;`;

                        const cardRadius = `border-top-left-radius: ${c.cardRadiusTopLeft || style.cardRadiusTopLeft || (style.cardRadius !== undefined ? style.cardRadius : (style.cardRounded ?? 8)) + 'px'}; border-top-right-radius: ${c.cardRadiusTopRight || style.cardRadiusTopRight || (style.cardRadius !== undefined ? style.cardRadius : (style.cardRounded ?? 8)) + 'px'}; border-bottom-right-radius: ${c.cardRadiusBottomRight || style.cardRadiusBottomRight || (style.cardRadius !== undefined ? style.cardRadius : (style.cardRounded ?? 8)) + 'px'}; border-bottom-left-radius: ${c.cardRadiusBottomLeft || style.cardRadiusBottomLeft || (style.cardRadius !== undefined ? style.cardRadius : (style.cardRounded ?? 8)) + 'px'};`;
                        const cardBorder = c.borderColor || c.borderWidth ? `border: ${parseInt(c.borderWidth) || 0}px solid ${c.borderColor || 'transparent'};` : ((style.showCardBorder !== false) ? `border: ${parseInt(style.cardBorderWidth) || 0}px solid ${style.cardBorderColor || 'rgba(0,0,0,0.05)'};` : 'border: none;');
                        const cardBg = c.bgColor || getCardBackground(style, style.cardOpacity !== undefined ? style.cardOpacity : 0.9);

                        return `
                            <div style="background: ${cardBg}; ${cardRadius} overflow: hidden; display: flex; flex-direction: column; box-shadow: ${getShadow(c.cardShadow || style.cardShadow)}; ${cardBorder} padding: 0;">
                                ${imageHtml}
                                <div style="padding: ${style.cardPadding || '24px'}; flex: 1; display: flex; flex-direction: column; text-align: ${cardTxtAlign};">
                                    ${iconHtml}
                                    <h3 style="${cardTitleStyleResolved}">${String(c.title || '').replace(/\n/g, '<br/>')}</h3>
                                    <p style="${cardDescStyleResolved}">${String(c.description || '').replace(/\n/g, '<br/>')}</p>
                                    ${buttonHtml}
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
    }
    else if (type === 'faq') {
        const items = data.items || [];
        const cols = parseInt(data.columns || '1', 10);
        
        const cardBg = style.cardBg || '#ffffff';
        const cardOpacity = style.cardOpacity !== undefined ? style.cardOpacity : 1;
        const cardBorderColor = style.cardBorderColor || '#e2e8f0';
        const cardBorderWidth = style.cardBorderWidth !== undefined ? style.cardBorderWidth : 1;
        const cardRadius = style.cardRadius !== undefined ? style.cardRadius : 8;
        const cardTitleColor = style.cardTitleColor || style.titleColor || textColor;
        const cardBodyColor = style.cardBodyColor || style.cardDescColor || style.descriptionColor || '#64748b';
        const cardIconColor = style.cardIconColor || '#94a3b8';
        const cardPadding = style.cardPadding || '16px 20px';
        const globalIcon = style.cardIcon || 'ChevronDown';
        const itemsGap = style.itemsGap ?? 16;

        const accHtml = `
            <div style="width: 100%; margin: 0 auto;">
                <div style="display: grid; grid-template-columns: ${cols > 1 ? `repeat(${cols}, 1fr)` : '1fr'}; gap: ${itemsGap}px;">
                    ${items.map((item, i) => {
                        const isOpen = i === 0; // Primeira aberta por padrão
                        return `
                        <div class="faq-item" style="border: ${cardBorderWidth}px solid ${cardBorderColor}; border-radius: ${cardRadius}px; background-color: ${cardBg}; opacity: ${cardOpacity}; overflow: hidden; transition: all 0.2s; align-self: start;">
                            <button
                                onclick="const body = this.nextElementSibling; const icon = this.querySelector('.faq-icon'); if(body.style.display === 'none') { body.style.display = 'block'; icon.style.transform = 'rotate(180deg)'; } else { body.style.display = 'none'; icon.style.transform = 'rotate(0deg)'; }"
                                style="width: 100%; display: flex; justify-content: space-between; align-items: center; padding: ${cardPadding}; background: transparent; border: none; cursor: pointer; text-align: left;"
                            >
                                <span style="font-size: ${style.cardTitleSize || '15px'}; font-weight: ${getFontWeight(style.cardTitleWeight, '600')}; color: ${cardTitleColor}; font-family: ${getFontFamily(style.cardTitleFont)};">
                                    ${item.title || item.question}
                                </span>
                                <span class="faq-icon" style="transition: transform 0.2s; transform: ${isOpen ? 'rotate(180deg)' : 'rotate(0deg)'}; flex-shrink: 0; margin-left: 12px; display: flex; align-items: center;">
                                    <i data-lucide="${toKebabCase(globalIcon)}" style="width: 20px; height: 20px; color: ${cardIconColor}; stroke: ${cardIconColor};"></i>
                                </span>
                            </button>
                            <div class="faq-answer" style="padding: ${cardPadding}; padding-top: 0; display: ${isOpen ? 'block' : 'none'}; font-size: ${style.cardBodySize || '14px'}; font-weight: ${getFontWeight(style.cardBodyWeight, '400')}; line-height: 1.7; color: ${cardBodyColor}; font-family: ${getFontFamily(style.cardBodyFont)};">
                                ${item.description || item.answer}
                            </div>
                        </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;

        const titleAlign = style.titleAlign || 'center';
        // FAQ não tem campo "description" — o texto de apoio é data.subtitle, então o
        // painel grava o alinhamento em subtitleAlign (ver mesma nota em 'services').
        const descAlign = style.descriptionAlign || style.subtitleAlign || 'center';

        const getDescMargin = (align) => {
            if (align === 'left') return '0 0 40px 0';
            if (align === 'right') return '0 0 40px auto';
            return '0 auto 40px';
        };

        innerHtml = `
            <div style="width: 100%;">
                <div style="margin-top: 0; margin-bottom: 8px;">${miniTitleHtml}</div>
                <h2 style="font-size: ${style.titleSize || '36px'}; font-weight: 700; text-align: ${titleAlign}; margin: 0 auto 12px; font-family: ${getFontFamily(style.titleFont)}; color: ${style.titleColor || textColor}; line-height: 1.2;">${data.title || 'Perguntas Frequentes'}</h2>
                <p style="font-size: ${style.bodySize || '16px'}; opacity: ${(style.descriptionColor || style.subtitleColor) ? 1 : 0.7}; text-align: ${descAlign}; margin: 0 auto 32px; max-width: 800px; font-family: ${getFontFamily(style.bodyFont)}; color: ${style.descriptionColor || style.subtitleColor || textColor}; line-height: 1.6;">${data.subtitle || data.description || ''}</p>
                ${accHtml}
            </div>
        `;
    }
    else if (type === 'gallery') {
        const images = data.images || [];
        const cols = data.columns || 3;
        const titleAlign = style.titleAlign || 'center';
        const descAlign = style.descriptionAlign || 'center';
        const galleryRadius = style.galleryRadius ?? 8;
        const galleryBorderWidth = style.galleryBorderWidth ?? 0;
        const galleryBorderColor = style.galleryBorderColor || 'transparent';

        const getDescMargin = (align) => {
            if (align === 'left') return '0 0 40px 0';
            if (align === 'right') return '0 0 40px auto';
            return '0 auto 40px';
        };

        const gridId = `gal-${id || Math.random().toString(36).substr(2, 9)}`;

        innerHtml = `
            <div style="width: 100%;">
                <div style="margin-top: 0; margin-bottom: 8px;">${miniTitleHtml}</div>
                <h2 style="font-size: ${style.titleSize || '36px'}; font-weight: 700; text-align: ${titleAlign}; margin: 0 auto 12px; font-family: ${getFontFamily(style.titleFont)}; color: ${style.titleColor || textColor}; line-height: 1.2;">${data.title || ''}</h2>
                ${((data.description || data.subtitle) && !data.hideSubtitle && !data.hideDescription) ? `
                    <p style="font-size: ${style.descriptionSize || style.subtitleSize || style.bodySize || '16px'}; opacity: ${style.descriptionColor ? 1 : 0.7}; text-align: ${descAlign}; margin: 0 auto 32px; max-width: 800px; font-family: ${getFontFamily(style.descriptionFont || style.subtitleFont || style.bodyFont)}; color: ${style.descriptionColor || textColor}; line-height: 1.6;">
                        ${data.description || data.subtitle || ''}
                    </p>
                ` : ''}
                <div id="${gridId}" class="gallery-grid" style="display: grid; grid-template-columns: repeat(${cols}, 1fr); gap: 16px;">
                    ${images.length > 0 ? images.map(img => `
                        <div 
                            onclick="openGalleryLightbox(this.querySelector('img').src)"
                            onmouseover="this.style.transform='scale(1.03)';"
                            onmouseout="this.style.transform='scale(1)';"
                            style="border-radius: ${galleryRadius}px; overflow: hidden; aspect-ratio: 4/3; border: ${galleryBorderWidth > 0 ? `${galleryBorderWidth}px solid ${galleryBorderColor}` : 'none'}; cursor: pointer; transition: transform 0.4s cubic-bezier(0.165, 0.84, 0.44, 1); background: #f8fafc; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1);">
                            <img src="${normalizeImageUrl(img.url)}" ${getImageSeoAttributes(img.url, context.mediaMetadata, img.alt)} style="width: 100%; height: 100%; object-fit: cover; display: block;" />
                        </div>`).join('') : `
                        <div style="grid-column: 1/-1; padding: 40px; text-align: center; color: #94a3b8; border: 2px dashed #e2e8f0; border-radius: 8px;">
                            Nenhuma imagem adicionada à galeria.
                        </div>
                    `}
                </div>
                <script>
                    if (typeof openGalleryLightbox !== 'function') {
                        window.openGalleryLightbox = function(src) {
                            const overlay = document.createElement('div');
                            overlay.style.cssText = 'position:fixed; inset:0; background:rgba(0,0,0,0.92); z-index:999999; display:flex; align-items:center; justify-content:center; cursor:pointer; backdrop-filter:blur(8px); opacity:0; transition:opacity 0.3s ease;';
                            overlay.onclick = () => { 
                                overlay.style.opacity = '0'; 
                                img.style.transform = 'scale(0.9)';
                                setTimeout(() => overlay.remove(), 300); 
                            };
                            
                            const img = document.createElement('img');
                            img.src = src;
                            img.style.cssText = 'max-width:92%; max-height:92%; border-radius:12px; box-shadow:0 30px 60px rgba(0,0,0,0.5); transform:scale(0.8); transition:transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275); object-fit: contain;';
                            
                            overlay.appendChild(img);
                            document.body.appendChild(overlay);
                            
                            // Force reflow
                            overlay.offsetHeight;
                            overlay.style.opacity = '1';
                            img.style.transform = 'scale(1)';
                        }
                    }
                </script>
                <style>
                    @media (max-width: 768px) {
                        #${gridId} {
                            grid-template-columns: 1fr !important;
                        }
                    }
                </style>
            </div>
        `;
    }
    else if (type === 'testimonials') {
        const testimonials = data.testimonials || [];
        const accent = style.accentColor || '#0d9488';
        const sliderId = `ts-${id || Math.random().toString(36).substr(2, 9)}`;

        const titleAlign = style.titleAlign || 'center';
        const descriptionAlign = style.descriptionAlign || 'center';
        // Segundos entre cada troca automática de página (só entra em ação quando
        // há mais depoimentos do que cabem numa página, ver itemsPerPage no script abaixo).
        const autoplayMs = Math.max(2, Number(style.testiAutoplayInterval) || 5) * 1000;

        innerHtml = `
            <style>
                /* Abaixo de 768px o cabeçalho vira coluna: o bloco de texto (flex:1)
                   passa a ocupar 100% da largura em vez de dividir a linha com as
                   bolinhas de paginação via justify-content:space-between — do
                   contrário o texto centralizado fica centralizado só no espaço que
                   sobra ao lado das bolinhas, deixando uma margem a mais de um lado. */
                @media (max-width: 768px) {
                    #${sliderId} .ts-header { flex-direction: column; align-items: stretch; }
                    #${sliderId} .ts-header-text { width: 100%; }
                    #${sliderId} .ts-pagination { justify-content: center; }
                }
            </style>
            <div style="width: 100%;" id="${sliderId}">
                <div class="ts-header" style="display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 40px; flex-wrap: wrap; gap: 16px;">
                    <div class="ts-header-text" style="flex: 1; min-width: 0; box-sizing: border-box;">
                        ${miniTitleHtml}
                        <h2 style="font-size: ${style.titleSize || '36px'}; font-weight: 700; color: ${style.titleColor || textColor}; margin: 0 0 12px 0; font-family: ${getFontFamily(style.titleFont)}; text-align: ${titleAlign}; word-break: break-word; overflow-wrap: break-word;">${data.title || ''}</h2>
                        ${((data.description || data.subtitle) && !data.hideSubtitle && !data.hideDescription) ? `
                            <p style="font-size: ${style.descriptionSize || style.subtitleSize || style.bodySize || '16px'}; font-weight: 400; opacity: ${style.descriptionColor ? 1 : 0.7}; text-align: ${descriptionAlign}; margin: ${descriptionAlign === 'center' ? '0 auto 40px' : (descriptionAlign === 'right' ? '0 0 40px auto' : '0 0 40px 0')}; max-width: 800px; word-break: break-word; overflow-wrap: break-word; font-family: ${getFontFamily(style.descriptionFont || style.subtitleFont || style.bodyFont)}; color: ${style.descriptionColor || textColor};">
                                ${data.description || data.subtitle}
                            </p>
                        ` : ''}
                    </div>
                    <div class="ts-pagination" style="display: flex; gap: 8px; align-items: center;"></div>
                </div>
                <div class="ts-viewport" style="width: 100%; overflow: hidden;">
                <div class="ts-grid" style="display: flex; transition: transform 0.4s cubic-bezier(0.22, 1, 0.36, 1); touch-action: pan-y;">
                    ${testimonials.map((t, idx) => `
                        <div class="ts-card" data-index="${idx}" style="display: flex; flex-direction: column;">
                            <div style="position: relative; background: ${hexToRgba(style.testiBubbleBg || '#ffffff', style.testiBubbleOpacity ?? 1)}; border-radius: 12px; padding: 28px 24px; border-left: 4px solid ${style.testiBubbleLineColor || accent}; box-shadow: 0 2px 12px rgba(0,0,0,0.04); margin-bottom: 20px; flex: 1;">
                                <p style="font-size: ${style.testiQuoteSize || '14px'}; font-weight: ${getFontWeight(style.testiQuoteWeight, '400')}; line-height: 1.75; color: ${style.testiQuoteColor || style.descriptionColor || '#475569'}; font-family: ${getFontFamily(style.testiQuoteFont || style.bodyFont)}; margin: 0; font-style: italic;">${t.quote}</p>
                                <div style="position: absolute; bottom: -10px; left: 28px; width: 0; height: 0; border-left: 10px solid transparent; border-right: 10px solid transparent; border-top: 10px solid ${hexToRgba(style.testiBubbleBg || '#ffffff', style.testiBubbleOpacity ?? 1)};"></div>
                            </div>
                            <div style="display: flex; align-items: center; gap: 12px; padding-left: 8px;">
                                ${t.imageUrl ? `<img src="${t.imageUrl}" ${getImageSeoAttributes(t.imageUrl, context.mediaMetadata, t.name)} style="width: 48px; height: 48px; border-radius: 50%; object-fit: cover; border: 2px solid ${style.testiImgBorderColor || accent};" />` : `<div style="width: 48px; height: 48px; border-radius: 50%; background: #e2e8f0; display: flex; align-items: center; justify-content: center; font-size: 18px; color: #94a3b8; border: 2px solid ${style.testiImgBorderColor || accent}; font-family: ${getFontFamily(style.bodyFont)}; font-weight: 600; text-align: center; line-height: 48px;">${(t.name || 'C').charAt(0).toUpperCase()}</div>`}
                                <div>
                                    <div style="font-size: ${style.testiNameSize || '15px'}; font-weight: ${getFontWeight(style.testiNameWeight, '600')}; color: ${style.testiNameColor || style.titleColor || textColor}; font-family: ${getFontFamily(style.testiNameFont || style.titleFont)};">${t.name}</div>
                                    <div style="font-size: ${style.testiRoleSize || '13px'}; color: ${style.testiRoleColor || accent}; font-weight: ${getFontWeight(style.testiRoleWeight, '500')}; font-family: ${getFontFamily(style.testiRoleFont || style.bodyFont)};">${t.role || t.company}</div>
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
                </div>
            </div>
            <script>
                (function() {
                    var container = document.getElementById('${sliderId}');
                    if (!container) return;
                    
                    var cards = Array.from(container.querySelectorAll('.ts-card'));
                    var paginationContainer = container.querySelector('.ts-pagination');
                    var viewport = container.querySelector('.ts-viewport');
                    var gridContainer = container.querySelector('.ts-grid');
                    var currentPage = 0;
                    var itemsPerPage = 3;
                    var totalPages = 1;
                    var autoplayMs = ${autoplayMs};
                    var autoplayTimer = null;
                    var accentColor = '${style.testiDotColor || accent}';
                    var dotInactiveColor = '${hexToRgba(style.testiDotColor || accent, 0.3)}';

                    if (cards.length === 0) return;

                    function restartAutoplay() {
                        if (autoplayTimer) clearInterval(autoplayTimer);
                        if (totalPages <= 1) return;
                        autoplayTimer = setInterval(function() {
                            goToPage((currentPage + 1) % totalPages);
                        }, autoplayMs);
                    }

                    // Cada "página" vira um <div class="ts-page"> com largura de 100% da
                    // viewport, contendo um grid interno com os cards daquela página — a
                    // faixa (.ts-grid) desliza pelas páginas com translateX, em vez do fade
                    // antigo (opacity). Reagrupar os cards existentes (appendChild só os
                    // move de lugar, não recria HTML) sempre que o número de colunas muda
                    // (ex: ao redimensionar a janela).
                    function buildPages() {
                        gridContainer.innerHTML = '';
                        totalPages = Math.max(1, Math.ceil(cards.length / itemsPerPage));
                        for (var p = 0; p < totalPages; p++) {
                            var pageDiv = document.createElement('div');
                            pageDiv.className = 'ts-page';
                            pageDiv.style.cssText = 'flex: 0 0 100%; max-width: 100%; box-sizing: border-box; display: grid; grid-template-columns: repeat(' + Math.min(itemsPerPage, cards.length) + ', 1fr); gap: 24px;';
                            var start = p * itemsPerPage;
                            var end = start + itemsPerPage;
                            for (var i = start; i < end && i < cards.length; i++) {
                                cards[i].style.display = 'flex';
                                pageDiv.appendChild(cards[i]);
                            }
                            gridContainer.appendChild(pageDiv);
                        }
                    }

                    function updateLayout() {
                        var width = window.innerWidth;
                        if (width < 768) {
                            itemsPerPage = 1;
                        } else if (width < 1024) {
                            itemsPerPage = 2;
                        } else {
                            itemsPerPage = 3;
                        }

                        buildPages();
                        if (currentPage >= totalPages) currentPage = Math.max(0, totalPages - 1);

                        renderDots(totalPages);
                        showPage(currentPage);
                        restartAutoplay();
                    }

                    // Usada por clique nas bolinhas, autoplay e swipe — sempre reinicia o
                    // temporizador do autoplay pra não "pular" logo depois de uma troca manual.
                    function goToPage(page) {
                        currentPage = page;
                        showPage(currentPage);
                        renderDots(totalPages);
                        restartAutoplay();
                    }

                    function renderDots(totalPages) {
                        paginationContainer.innerHTML = '';
                        if (totalPages <= 1) return;
                        
                        for (var i = 0; i < totalPages; i++) {
                            var dot = document.createElement('button');
                            dot.style.height = '10px';
                            dot.style.borderRadius = '5px';
                            dot.style.border = 'none';
                            dot.style.cursor = 'pointer';
                            dot.style.padding = '0';
                            dot.style.transition = 'all 0.3s';
                            
                            if (i === currentPage) {
                                dot.style.width = '28px';
                                dot.style.background = accentColor;
                            } else {
                                dot.style.width = '10px';
                                dot.style.background = dotInactiveColor;
                            }
                            
                            dot.setAttribute('data-page', i);
                            dot.onclick = function() {
                                goToPage(parseInt(this.getAttribute('data-page')));
                            };

                            paginationContainer.appendChild(dot);
                        }
                    }

                    // Desliza a faixa até a página pedida (translateX) em vez do fade
                    // antigo — cada .ts-page ocupa exatamente 100% da viewport (ver
                    // buildPages), então mover N páginas = translateX(-N*100%).
                    function showPage(page) {
                        gridContainer.style.transform = 'translateX(-' + (page * 100) + '%)';
                    }

                    window.addEventListener('resize', function() {
                        clearTimeout(window.tsResizeTimer_${sliderId.replace(/[^a-zA-Z0-9]/g, '')});
                        window.tsResizeTimer_${sliderId.replace(/[^a-zA-Z0-9]/g, '')} = setTimeout(updateLayout, 100);
                    });

                    // Swipe no touch — arrastar o dedo da direita pra esquerda avança pro
                    // próximo depoimento, e o sentido contrário volta. Só olha o eixo
                    // horizontal (touch-action: pan-y no CSS já deixa o scroll vertical da
                    // página normal, sem o swipe atrapalhar).
                    var touchStartX = null;
                    var touchStartY = null;
                    var SWIPE_THRESHOLD = 40;
                    viewport.addEventListener('touchstart', function(e) {
                        if (totalPages <= 1 || !e.touches[0]) return;
                        touchStartX = e.touches[0].clientX;
                        touchStartY = e.touches[0].clientY;
                    }, { passive: true });
                    viewport.addEventListener('touchend', function(e) {
                        if (touchStartX === null || !e.changedTouches[0]) return;
                        var dx = e.changedTouches[0].clientX - touchStartX;
                        var dy = e.changedTouches[0].clientY - touchStartY;
                        touchStartX = null;
                        // Ignora se o gesto foi mais vertical que horizontal (usuário só
                        // rolando a página, não trocando de depoimento).
                        if (Math.abs(dx) < SWIPE_THRESHOLD || Math.abs(dx) < Math.abs(dy)) return;
                        if (dx < 0) {
                            goToPage((currentPage + 1) % totalPages);
                        } else {
                            goToPage((currentPage - 1 + totalPages) % totalPages);
                        }
                    }, { passive: true });

                    // Initial render
                    updateLayout();
                })();
            </script>
        `;
    }
    else if (type === 'blog') {
        let posts = Array.isArray(context?.posts) ? context.posts : data.posts || [];
        const count = data.count || 3;
        const categoryId = data.categoryId;

        if (categoryId && typeof categoryId === 'string' && categoryId.length > 0) {
            posts = posts.filter(p => String(p.category_id) === categoryId || (p.categories && String(p.categories.id) === categoryId));
        }

        posts = posts.slice(0, count);

        const readMoreText = data.readMoreText || 'Leia Mais';
        const postUrl = (slug) => slug ? `/${slug}.html` : '#';

        const renderedPosts = posts.length > 0 ? posts.map(post => {
            const dateStr = post.updated_at ? new Date(post.updated_at).toLocaleDateString() : (post.date || '');
            const catHtml = post.categories?.name ? `<span style="color: ${post.categories.color || '#385090'}; font-weight: 600;">${post.categories.name}</span>` : '';
            const btnBg = style.readMoreBtnBgColor || '#3b82f6';
            const btnColor = style.readMoreBtnTextColor || '#ffffff';
            const btnRadius = style.readMoreBtnRadius || '8px';
            const btnSize = style.readMoreBtnSize || '14px';
            return `
                <div style="background: rgba(255,255,255,0.95); border-radius: 12px; overflow: hidden; box-shadow: 0 2px 12px rgba(0,0,0,0.06); border: 1px solid rgba(0,0,0,0.05); text-align: left; display: flex; flex-direction: column;">
                    <a href="${postUrl(post.slug)}" style="display: block; text-decoration: none;">
                        <div style="height: 180px; background: ${post.thumbnail_url ? `url(${post.thumbnail_url}) center/cover` : 'linear-gradient(135deg, #667eea, #764ba2)'};"></div>
                    </a>
                    <div style="padding: 20px; flex: 1; display: flex; flex-direction: column; gap: 8px;">
                        <span style="font-size: 12px; color: #94a3b8; font-family: ${getFontFamily(style.bodyFont)}; display: flex; justify-content: space-between;">
                            <span>${dateStr}</span>
                            ${catHtml}
                        </span>
                        <a href="${postUrl(post.slug)}" style="text-decoration: none; color: inherit;">
                            <h3 style="font-size: ${style.cardTitleSize || '18px'}; font-weight: 600; margin: 0; color: ${style.cardTitleColor || style.titleColor || '#1e293b'}; font-family: ${getFontFamily(style.cardTitleFont || style.titleFont)}; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">
                                ${post.title}
                            </h3>
                        </a>
                        <p style="font-size: ${style.cardBodySize || '14px'}; color: ${style.cardDescColor || style.descriptionColor || '#64748b'}; font-family: ${getFontFamily(style.cardBodyFont || style.bodyFont)}; line-height: 1.5; flex: 1; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; margin: 0;">
                            ${post.excerpt || ''}
                        </p>
                        <a href="${postUrl(post.slug)}" style="display: inline-block; margin-top: 8px; padding: 10px 20px; background: ${btnBg}; color: ${btnColor}; border-radius: ${btnRadius}; font-size: ${btnSize}; font-weight: 600; text-decoration: none; text-align: center; font-family: ${getFontFamily(style.cardBtnFont || style.bodyFont)};">
                            ${readMoreText}
                        </a>
                    </div>
                </div>
            `;
        }).join('') : `
            <div style="text-align: center; grid-column: 1 / -1; padding: 40px; color: #94a3b8; font-family: system-ui, sans-serif;">
                Nenhum artigo encontrado.
            </div>
        `;

        const titleAlign = style.titleAlign || 'center';
        // Blog não tem campo "description" — o texto de apoio é data.subtitle, então o
        // painel grava o alinhamento em subtitleAlign (ver mesma nota em 'services').
        const descAlign = style.descriptionAlign || style.subtitleAlign || 'center';

        const getDescMargin = (align) => {
            if (align === 'left') return '0 0 48px 0';
            if (align === 'right') return '0 0 48px auto';
            return '0 auto 48px';
        };

        innerHtml = `
            <div style="width: 100%;">
                ${miniTitleHtml}
                <h2 style="font-size: ${style.titleSize || '36px'}; font-weight: 700; text-align: ${titleAlign}; margin-bottom: 12px; font-family: ${getFontFamily(style.titleFont)}; color: ${style.titleColor || textColor};">${data.title || 'Blog'}</h2>
                <p style="font-size: ${style.bodySize || '16px'}; opacity: ${(style.descriptionColor || style.subtitleColor) ? 1 : 0.7}; text-align: ${descAlign}; margin: ${getDescMargin(descAlign)}; max-width: 800px; font-family: ${getFontFamily(style.bodyFont)}; color: ${style.descriptionColor || style.subtitleColor || textColor};">${data.subtitle || ''}</p>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 24px;">
                    ${renderedPosts}
                </div>
            </div>
        `;
    }
    else if (type === 'divided_services') {
        const cards = data.cards || [];
        const dividerColor = style.dividerColor || 'rgba(255,255,255,0.2)';
        const dividerWidth = style.dividerWidth || '1px';
        const showNumbers = style.showNumbers !== false;
        
        const cardBg = style.cardBg || style.backgroundColor || '#4c1d95';
        const cardOpacity = style.cardOpacity ?? 1;
        const cardRadius = style.cardRadius ?? 8;
        const cardPadding = style.cardPadding || '40px';
        const cardInternalSpacing = style.cardInternalSpacing || '24px';
        const cardBorderWidth = style.cardBorderWidth ?? 0;
        const cardBorderColor = style.cardBorderColor || 'transparent';

        const titleAlign = style.titleAlign || 'center';
        const descAlign = style.descriptionAlign || 'center';

        const getDescMargin = (align) => {
            if (align === 'left') return '0 0 48px 0';
            if (align === 'right') return '0 0 48px auto';
            return '0 auto 48px';
        };

        const titleStyle = `font-size: ${style.titleSize || '36px'}; font-weight: ${getFontWeight(style.titleWeight, '700')}; margin: 0 auto 12px; font-family: ${getFontFamily(style.titleFont)}; color: ${style.titleColor || style.textColor || '#1e293b'}; text-align: ${titleAlign};`;
        const subtitleStyle = `font-size: ${style.descriptionSize || style.subtitleSize || style.bodySize || '16px'}; font-weight: ${getFontWeight(style.descriptionWeight || style.subtitleWeight || style.bodyWeight, '400')}; opacity: ${(style.descriptionColor || style.subtitleColor) ? 1 : 0.7}; margin: ${getDescMargin(descAlign)}; max-width: 800px; font-family: ${getFontFamily(style.descriptionFont || style.subtitleFont || style.bodyFont)}; color: ${style.descriptionColor || style.subtitleColor || style.textColor || '#1e293b'}; text-align: ${descAlign};`;

        // Reserve room for 2 lines of title regardless of how many the text actually
        // needs, so cards with a short one-line title and cards with a long,
        // wrapping title still start their description at the same height.
        const cardTitleFontSizeNum = parseInt(style.cardTitleSize) || 24;
        const cardTitleLineHeight = 1.3;
        const cardTitleStyleResolved = `font-size: ${style.cardTitleSize || '24px'}; font-weight: ${getFontWeight(style.cardTitleWeight, '700')}; color: ${style.cardTitleColor || '#ffffff'}; margin: 0 0 ${cardInternalSpacing} 0; line-height: ${cardTitleLineHeight}; min-height: ${cardTitleFontSizeNum * cardTitleLineHeight * 2}px; font-family: ${getFontFamily(style.cardTitleFont || style.titleFont)};`;
        const cardDescStyleResolved = `font-size: ${style.cardDescSize || '16px'}; font-weight: ${getFontWeight(style.cardDescWeight, '400')}; color: ${style.cardDescColor || 'rgba(255,255,255,0.8)'}; line-height: 1.7; font-family: ${getFontFamily(style.cardDescFont || style.bodyFont)}; margin: 0;`;

        const cardsHtml = cards.map((c, i) => {
            const numberHtml = showNumbers ? `
                <div style="position: absolute; right: 15px; bottom: -20px; font-size: 150px; font-weight: 900; color: ${style.numberColor || 'rgba(255,255,255,0.05)'}; opacity: ${style.numberOpacity ?? 0.05}; pointer-events: none; line-height: 1; z-index: 0; font-family: 'Arial Black', sans-serif;">
                    ${(i + 1).toString().padStart(2, '0')}
                </div>
            ` : '';
            
            const mediaType = data.mediaType || 'icon';
            const iconHtml = (mediaType === 'icon' && c.icon) ? `
                <div style="margin-bottom: ${cardInternalSpacing}; min-height: 40px;">
                    <i data-lucide="${toKebabCase(c.icon)}" style="width: 40px; height: 40px; display: inline-block; vertical-align: middle; color: ${c.iconColor || style.cardIconColor || '#ffffff'}; stroke: ${c.iconColor || style.cardIconColor || '#ffffff'}; fill: none;"></i>
                </div>
            ` : (mediaType === 'icon' ? `<div style="margin-bottom: ${cardInternalSpacing}; min-height: 40px;"></div>` : '');

            const imageHtml = mediaType === 'image' && c.imageUrl ? `
                <div style="width: 60px; height: 60px; border-radius: 8px; overflow: hidden; margin-bottom: ${cardInternalSpacing};">
                    <img src="${c.imageUrl}" ${getImageSeoAttributes(c.imageUrl, context.mediaMetadata, c.title || '')} style="width: 100%; height: 100%; object-fit: cover;" />
                </div>
            ` : '';

            const borderStyle = (i < cards.length - 1) ? `border-right: ${dividerWidth} solid ${dividerColor};` : '';

            return `
                <div class="divided-card-${id}" style="flex: 1 1 300px; padding: ${cardPadding}; position: relative; text-align: left; ${borderStyle} min-height: 220px; display: flex; flex-direction: column; justify-content: center; overflow: hidden;">
                    ${numberHtml}
                    <div style="position: relative; z-index: 1;">
                        ${iconHtml}
                        ${imageHtml}
                        <h3 data-type="title" style="${cardTitleStyleResolved}">${String(c.title || '').replace(/\n/g, '<br/>')}</h3>
                        <p data-type="description" style="${cardDescStyleResolved}">${String(c.description || '').replace(/\n/g, '<br/>')}</p>
                    </div>
                </div>
            `;
        }).join('');

        innerHtml = `
                <div style="width: 100%;">
                    ${miniTitleHtml}
                    ${(data.title && !data.hideTitle) ? `<h2 data-type="title" style="${titleStyle}">${String(data.title).replace(/\n/g, '<br/>')}</h2>` : ''}
                    ${((data.description || data.subtitle) && !data.hideSubtitle && !data.hideDescription) ? `<p data-type="description" style="${subtitleStyle}">${String(data.description || data.subtitle).replace(/\n/g, '<br/>')}</p>` : ''}
                    <div style="display: flex; flex-wrap: wrap; background: ${cardBg}; opacity: ${cardOpacity}; border-radius: ${cardRadius}px; border: ${cardBorderWidth}px solid ${cardBorderColor}; overflow: hidden; width: 100%; box-shadow: 0 20px 50px rgba(0,0,0,0.1);">
                        ${cardsHtml}
                    </div>
                </div>
                <style>
                    @media (max-width: 768px) {
                        .divided-card-${id} {
                            border-right: none !important;
                            border-bottom: ${dividerWidth} solid ${dividerColor} !important;
                        }
                        .divided-card-${id}:last-child {
                            border-bottom: none !important;
                        }
                    }
                </style>
        `;
    }
    else if (type === 'custom_footer') {
        const columns = data.columns || [];
        const colGap = data.columnGap || '40px';
        const rowGap = data.rowGap || '20px';

        const titleColor = style.footerTitleColor || textColor;
        const bodyColor = style.footerDescColor || textColor;
        const linkColor = style.footerLinkColor || textColor;
        const logoHeight = style.footerLogoHeight || '40px';

        // Alinha logotipo, textos, links e ícones de todas as colunas — mesma
        // convenção "achatada" (mobFooterContentAlign na raiz) usada pelo Alinhamento
        // do Conteúdo de Hero/Formulário. O valor mobile só entra via media query
        // (site publicado é um único HTML pra qualquer largura de tela).
        const contentAlign = style.footerContentAlign || 'left';
        const mobContentAlign = style.mobFooterContentAlign || contentAlign;
        const flexAlignOf = (a) => a === 'center' ? 'center' : a === 'right' ? 'flex-end' : 'flex-start';
        const footerAlignCss = mobContentAlign !== contentAlign ? `
            <style>
                @media (max-width: 768px) {
                    [id="${style.anchor || id}"] .footer-col-inner { text-align: ${mobContentAlign} !important; align-items: ${flexAlignOf(mobContentAlign)} !important; }
                    [id="${style.anchor || id}"] .footer-col-row { justify-content: ${flexAlignOf(mobContentAlign)} !important; }
                }
            </style>` : '';

        const columnsHtml = columns.map(col => {
            if (col.type === 'info') {
                const logoHtml = (col.logoUrl && !col.hideLogoUrl) ? `<img src="${col.logoUrl}" ${getImageSeoAttributes(col.logoUrl, context.mediaMetadata, 'Logo')} style="height: ${logoHeight}; width: auto; margin-bottom: 16px; object-fit: contain;" />` : '';
                const descFontSize = col.descSize || style.footerDescSize || '14px';
                const descColor = col.descColor || bodyColor;
                const descFontFamily = col.descFont ? `font-family: ${getFontFamily(col.descFont)};` : '';
                const descFontWeight = col.descWeight ? `font-weight: ${col.descWeight};` : '';
                const descHtml = (col.description && !col.hideDescription) ? `<p style="font-size: ${descFontSize}; ${descFontFamily} ${descFontWeight} color: ${descColor}; line-height: 1.6; margin: 0 0 16px 0;">${String(col.description).replace(/\n/g, '<br/>')}</p>` : '';
                const getSocialIconSvg = (iconName, size) => {
                    const w = size || 18;
                    const t = (iconName || '').toLowerCase();
                    const base = `xmlns="http://www.w3.org/2000/svg" width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`;
                    if (t === 'facebook') return `<svg ${base}><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path></svg>`;
                    if (t === 'instagram') return `<svg ${base}><rect width="20" height="20" x="2" y="2" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"></line></svg>`;
                    if (t === 'twitter' || t === 'x') return `<svg ${base}><path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z"></path></svg>`;
                    if (t === 'linkedin') return `<svg ${base}><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path><rect width="4" height="12" x="2" y="9"></rect><circle cx="4" cy="4" r="2"></circle></svg>`;
                    if (t === 'youtube') return `<svg ${base}><path d="M22.54 6.42a2.78 2.78 0 0 0-1.95-1.96C18.88 4 12 4 12 4s-6.88 0-8.59.46a2.78 2.78 0 0 0-1.95 1.96A29 29 0 0 0 1 12a29 29 0 0 0 .46 5.58A2.78 2.78 0 0 0 3.41 19.6C5.12 20 12 20 12 20s6.88 0 8.59-.46a2.78 2.78 0 0 0 1.95-1.95A29 29 0 0 0 23 12a29 29 0 0 0-.46-5.58z"></path><polygon points="9.75 15.02 15.5 12 9.75 8.98 9.75 15.02"></polygon></svg>`;
                    if (t === 'whatsapp') return `<svg ${base}><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>`;
                    if (t === 'tiktok') return `<svg ${base}><path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5"></path></svg>`;
                    if (t === 'pinterest') return `<svg ${base}><path d="M12 2a10 10 0 0 0-3.6 19.3c0-.8.1-2 .3-2.9l1.7-7.2s-.4-.9-.4-2.2c0-2 1.2-3.5 2.7-3.5 1.2 0 1.8.9 1.8 2 0 1.2-.8 3.1-1.2 4.8-.3 1.4.7 2.6 2.1 2.6 2.5 0 4.2-3.2 4.2-7 0-2.9-1.9-5-5.3-5a5.9 5.9 0 0 0-6.1 5.9c0 1.1.3 1.8.8 2.4.2.3.3.3.2.6l-.3 1.2c-.1.4-.3.5-.7.3-1.8-.7-2.6-2.7-2.6-4.9 0-3.7 3.1-8.3 9.3-8.3 4.9 0 8.2 3.6 8.2 7.4 0 5.1-2.8 8.9-6.9 8.9-1.4 0-2.7-.7-3.1-1.6l-.9 3.3c-.3 1.1-1 2.4-1.5 3.2.9.3 1.9.4 2.9.4a10 10 0 0 0 0-20z"></path></svg>`;
                    if (t === 'mail') return `<svg ${base}><rect width="20" height="16" x="2" y="4" rx="2"></rect><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path></svg>`;
                    if (t === 'phone') return `<svg ${base}><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 1.24h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.82a16 16 0 0 0 6.13 6.13l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>`;
                    // default globe
                    return `<svg ${base}><circle cx="12" cy="12" r="10"></circle><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"></path><path d="M2 12h20"></path></svg>`;
                };
                const socialsHtml = (col.socials?.length > 0 && !col.hideSocials) ? `
                    <div class="footer-col-row" style="display: flex; gap: 12px; flex-wrap: wrap; justify-content: ${flexAlignOf(contentAlign)}; width: 100%;">
                        ${col.socials.map(s => {
                        const iconColor = s.color || linkColor;
                        const iconSize = s.size || 18;
                        const target = s.targetBlank !== false ? ' target="_blank" rel="noopener noreferrer"' : '';
                        return `<a href="${s.url || '#'}"${target} style="color: ${iconColor}; opacity: 0.8; text-decoration: none; display: flex;">${getSocialIconSvg(s.icon, iconSize)}</a>`;
                        }).join('')}
                    </div>
                ` : '';
                return `<div class="footer-col-inner" style="display: flex; flex-direction: column; align-items: ${flexAlignOf(contentAlign)}; text-align: ${contentAlign};">${logoHtml}${descHtml}${socialsHtml}</div>`;
            } else if (col.hideItems) {
                return '';
            } else {
                const titleHtml = col.title ? `<h4 style="font-size: ${style.footerTitleSize || '16px'}; font-weight: 700; color: ${titleColor}; margin: 0 0 16px 0; text-transform: uppercase; letter-spacing: 0.5px;">${col.title}</h4>` : '';

                let linksHtml = '';
                if (col.items?.length > 0) {
                    // Manual items (links type)
                    linksHtml = col.items.map(item => {
                        const target = item.targetBlank ? ' target="_blank" rel="noopener noreferrer"' : '';
                        const itemColor = item.color || linkColor;
                        const itemSize = item.fontSize || style.footerLinkSize || '14px';
                        const itemWeight = item.fontWeight || 'normal';
                        const iconSize = item.iconSize || 14;
                        const iconColor = item.iconColor || itemColor;
                        const iconHtml = item.icon ? `<i data-lucide="${toKebabCase(item.icon)}" style="width: ${iconSize}px; height: ${iconSize}px; color: ${iconColor}; stroke: ${iconColor}; display: inline-block; vertical-align: middle; fill: none; flex-shrink: 0;"></i>` : '';
                        const itemIsLegal = item.linkType === 'legal';
                        const itemHref = (item.linkType === 'none' || itemIsLegal) ? 'javascript:void(0)' : (item.url || '#');
                        const itemOnclick = itemIsLegal ? ` onclick="if(window.blxOpenLegal) blxOpenLegal('${item.legalDoc || 'privacy'}');"` : '';
                        return `<a href="${itemHref}"${target}${itemOnclick} style="font-size: ${itemSize}; font-weight: ${itemWeight}; color: ${itemColor}; text-decoration: none; display: flex; align-items: center; gap: 8px; margin-bottom: 8px; transition: opacity 0.2s;">${iconHtml}${item.label || ''}</a>`;
                    }).join('');
                } else if (col.menuId) {
                    // Menu-based links
                    const rawMenus = context.menus || [];
                    const menu = Array.isArray(rawMenus) ? rawMenus.find(m => String(m.id) === String(col.menuId)) : rawMenus[col.menuId];
                    const menuItems = menu?.structure || [];
                    linksHtml = menuItems.map(item => `
                        <a href="${item.url || '#'}" style="font-size: ${style.footerLinkSize || '14px'}; color: ${linkColor}; text-decoration: none; display: block; margin-bottom: 8px; transition: opacity 0.2s;">${item.label}</a>
                    `).join('');
                }

                if (!linksHtml && !titleHtml) return '';
                return `<div class="footer-col-inner" style="display: flex; flex-direction: column; align-items: ${flexAlignOf(contentAlign)}; text-align: ${contentAlign};">${titleHtml}<div class="footer-col-row" style="display: flex; flex-direction: column; align-items: ${flexAlignOf(contentAlign)}; width: 100%;">${linksHtml}</div></div>`;
            }
        }).join('');

        innerHtml = `
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: ${colGap}; row-gap: ${rowGap}; width: 100%; font-family: ${getFontFamily(style.fontFamily)};">
                ${columnsHtml}
            </div>
        `;
        return `${responsiveStyleTag}${footerAlignCss}<footer id="${style.anchor || id}" class="${visibilityClass}" style="${bgStyle} overflow: hidden; color: ${textColor}; position: relative; width: 100%; ${spacing}">${overlayHtml}<div style="max-width: ${containerMaxWidth}; margin: 0 auto; width: 100%; position: relative; z-index: 10;">${innerHtml}</div></footer>`;
    }
    else if (type === 'rich_text') {
        const fontSize = style.fontSize || '16px';
        const maxW = style.contentMaxWidth ? `${style.contentMaxWidth}px` : '100%';
        const linkColor = style.contentLinkColor || 'inherit';
        const opacity = style.contentOpacity !== undefined ? style.contentOpacity / 100 : 1;
        const resolvedContent = resolveFontTokens(data.content, context.primaryFont, context.secondaryFont);
        innerHtml = `
            <style>
                #${id} .ql-editor-output p { margin: 0 0 1em 0; line-height: 1.7; }
                #${id} .ql-editor-output ul, #${id} .ql-editor-output ol { padding-left: 1.5em; margin: 0 0 1em 0; }
                #${id} .ql-editor-output li { line-height: 1.7; margin-bottom: 0.25em; }
                #${id} .ql-editor-output a { color: ${linkColor}; text-decoration: underline; }
                #${id} .ql-editor-output .ql-align-center { text-align: center; }
                #${id} .ql-editor-output .ql-align-right { text-align: right; }
                #${id} .ql-editor-output .ql-align-justify { text-align: justify; }
            </style>
            <div class="ql-editor-output" style="opacity: ${opacity}; font-size: ${fontSize}; line-height: 1.7; max-width: ${maxW}; margin: 0 auto; color: ${textColor}; font-family: ${getFontFamily(style.fontFamily)}; word-break: break-word; overflow-wrap: break-word; box-sizing: border-box;">
                ${resolvedContent || ''}
            </div>
        `;
    }
    else if (type === 'article') {
        const post = context.currentPost || {};
        const title = post.title || data.title || 'Título do Artigo';
        const content = post.content || data.content || '';
        const imageUrl = post.featured_image_url || post.thumbnail_url || data.imageUrl || '';
        const showDate = data.showDate !== false;
        const showCategory = data.showCategory !== false;
        const maxW = style.maxWidth ? `${style.maxWidth}px` : '860px';
        const fontSize = style.fontSize || '17px';
        const imageRadius = style.imageRadius || '12px';
        const accentColor = context.primaryColor || '#3b82f6';

        const formatDate = (d) => {
            if (!d) return '';
            try { return new Date(d).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }); } catch(e) { return d; }
        };

        const postDate = post.published_at ? formatDate(post.published_at) : '';
        const categoryName = post.categories?.name || '';
        const categoryColor = post.categories?.color || accentColor;

        const imageHtml = imageUrl ? `
            <div style="margin-bottom: 36px; border-radius: ${imageRadius}; overflow: hidden; line-height: 0;">
                <img src="${imageUrl}" ${getImageSeoAttributes(imageUrl, context.mediaMetadata, title)} style="width: 100%; max-height: 480px; object-fit: cover; display: block;" />
            </div>` : '';

        const metaHtml = (showCategory || showDate) ? `
            <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 16px;">
                ${showCategory && categoryName ? `<span style="display: inline-block; padding: 4px 12px; background: ${categoryColor}; color: #fff; border-radius: 20px; font-size: 12px; font-weight: 700; letter-spacing: 0.4px; text-transform: uppercase;">${categoryName}</span>` : ''}
                ${showDate && postDate ? `<span style="font-size: 13px; color: #94a3b8;">${postDate}</span>` : ''}
            </div>` : '';

        innerHtml = `
            <article style="max-width: ${maxW}; margin: 0 auto; width: 100%;">
                ${imageHtml}
                ${metaHtml}
                <h1 style="font-size: clamp(26px, 5vw, 38px); font-weight: 800; line-height: 1.2; color: ${textColor}; margin: 0 0 32px 0; letter-spacing: -0.5px; font-family: ${getFontFamily(style.fontFamily)};">
                    ${title}
                </h1>
                <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 0 0 36px 0;" />
                <div style="font-size: ${fontSize}; line-height: 1.8; color: ${textColor}; font-family: ${getFontFamily(style.fontFamily)};">
                    ${content}
                </div>
            </article>
        `;
    }
    else if (type === 'bancos') {
        const selectedBancos = (context.selectedBancos || []).map(normalizeBankName);
        const visibleImages = selectedBancos.length > 0
            ? selectedBancos.map(bankName => ({
                url: `/bancos/${encodeURIComponent(bankName)}.png`,
                alt: bankName
              }))
            : ((data.images && data.images.length > 0) ? data.images.map(img => {
                const normalized = normalizeBankName(img.alt);
                return {
                    ...img,
                    alt: normalized || img.alt,
                    url: normalized ? `/bancos/${encodeURIComponent(normalized)}.png` : img.url
                };
              }) : [
                { url: 'https://placehold.co/180x80/e2e8f0/94a3b8?text=Santander', alt: 'Banco Santander Totta, S.A.' },
                { url: 'https://placehold.co/180x80/e2e8f0/94a3b8?text=Novo+Banco', alt: 'Novo Banco, S.A.' },
                { url: 'https://placehold.co/180x80/e2e8f0/94a3b8?text=Caixa+Geral', alt: 'Caixa Geral de Depósitos, S.A.' },
              ]);

        const titleAlign = style.titleAlign || 'center';
        const descAlign = style.descriptionAlign || 'center';
        const galleryRadius = style.galleryRadius ?? 8;
        const imageHeight = style.imageHeight ?? 60;
        const imageWidth = style.imageWidth ?? 140;
        const carouselSpeed = style.carouselSpeed ?? 20;
        const logoBg = style.logoBg || '#f8fafc';
        const logoBorderWidth = style.logoBorderWidth ?? 1;
        const logoBorderColor = style.logoBorderColor || '#e2e8f0';

        const marqueeItems = [...visibleImages, ...visibleImages];
        const marqueeKeyframeName = `marquee-anim-${carouselSpeed}`;

        innerHtml = `
            <div style="width: 100%; overflow: hidden; position: relative;">
                <div style="margin-top: 0; margin-bottom: 8px;">${miniTitleHtml}</div>
                <h2 style="font-size: ${style.titleSize || '32px'}; font-weight: 700; text-align: ${titleAlign}; margin: 0 auto 12px; font-family: ${getFontFamily(style.titleFont)}; color: ${style.titleColor || textColor}; line-height: 1.2;">${data.title || 'Bancos Parceiros'}</h2>
                ${((data.description || data.subtitle) && !data.hideSubtitle && !data.hideDescription) ? `
                    <p style="font-size: ${style.descriptionSize || style.subtitleSize || style.bodySize || '16px'}; opacity: ${style.descriptionColor ? 1 : 0.7}; text-align: ${descAlign}; margin: 0 auto 32px; max-width: 800px; font-family: ${getFontFamily(style.descriptionFont || style.subtitleFont || style.bodyFont)}; color: ${style.descriptionColor || textColor}; line-height: 1.6;">
                        ${data.description || data.subtitle || ''}
                    </p>
                ` : ''}

                <style>
                    @keyframes ${marqueeKeyframeName} {
                        0% { transform: translateX(0); }
                        100% { transform: translateX(-50%); }
                    }
                    .bancos-marquee-track {
                        display: flex;
                        width: max-content;
                        gap: 32px;
                        padding: 10px 0;
                        animation: ${marqueeKeyframeName} ${carouselSpeed}s linear infinite;
                    }
                    .bancos-marquee-track:hover {
                        animation-play-state: paused;
                    }
                    .bancos-marquee-container {
                        width: 100%;
                        overflow: hidden;
                        position: relative;
                    }
                    .bancos-marquee-container::before,
                    .bancos-marquee-container::after {
                        content: "";
                        position: absolute;
                        top: 0;
                        bottom: 0;
                        width: 80px;
                        z-index: 2;
                        pointer-events: none;
                    }
                    .bancos-marquee-container::before {
                        left: 0;
                        background: linear-gradient(to right, ${style.backgroundColor || '#ffffff'} 0%, transparent 100%);
                    }
                    .bancos-marquee-container::after {
                        right: 0;
                        background: linear-gradient(to left, ${style.backgroundColor || '#ffffff'} 0%, transparent 100%);
                    }
                </style>

                <div class="bancos-marquee-container">
                    <div class="bancos-marquee-track">
                        ${marqueeItems.map((img, i) => `
                            <div 
                                style="width: ${imageWidth}px; height: ${imageHeight}px; border-radius: ${galleryRadius}px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; background: ${logoBg}; border: ${logoBorderWidth > 0 ? `${logoBorderWidth}px solid ${logoBorderColor}` : 'none'}; padding: 8px; box-sizing: border-box; transition: transform 0.2s ease;"
                                onmouseover="this.style.transform='scale(1.05)'; this.style.boxShadow='0 4px 12px rgba(0,0,0,0.08)';"
                                onmouseout="this.style.transform='scale(1)'; this.style.boxShadow='none';"
                            >
                                ${(img.url || img.imageUrl) ? `
                                    <img src="${normalizeImageUrl(img.url || img.imageUrl)}" ${getImageSeoAttributes(img.url || img.imageUrl, context.mediaMetadata, img.alt || `Banco ${i + 1}`)} onerror="if(!this.dataset.triedFallback){this.dataset.triedFallback='true';if(this.src.includes('..png')){this.src=this.src.replace('..png','.png');}else if(this.src.includes('S.A.png')){this.src=this.src.replace('S.A.png','S.A..png');}}" style="max-width: 100%; max-height: 100%; object-fit: contain; display: block;" />
                                ` : `
                                    <span style="font-size: 12px; color: #94a3b8; font-weight: bold;">${img.alt || `Banco ${i + 1}`}</span>
                                `}
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;
    }
    else if (type === 'carrocel_imagens') {
        const visibleImages = (data.images && data.images.length > 0) ? data.images : [
            { url: 'https://placehold.co/180x80/e2e8f0/94a3b8?text=Imagem+1', alt: 'Imagem 1' },
            { url: 'https://placehold.co/180x80/e2e8f0/94a3b8?text=Imagem+2', alt: 'Imagem 2' },
            { url: 'https://placehold.co/180x80/e2e8f0/94a3b8?text=Imagem+3', alt: 'Imagem 3' },
            { url: 'https://placehold.co/180x80/e2e8f0/94a3b8?text=Imagem+4', alt: 'Imagem 4' },
            { url: 'https://placehold.co/180x80/e2e8f0/94a3b8?text=Imagem+5', alt: 'Imagem 5' },
            { url: 'https://placehold.co/180x80/e2e8f0/94a3b8?text=Imagem+6', alt: 'Imagem 6' },
        ];

        const titleAlign = style.titleAlign || 'center';
        const descAlign = style.descriptionAlign || 'center';
        const galleryRadius = style.galleryRadius ?? 8;
        const imageHeight = style.imageHeight ?? 60;
        const imageWidth = style.imageWidth ?? 140;
        const carouselSpeed = style.carouselSpeed ?? 20;
        const logoBg = style.logoBg || '#f8fafc';
        const logoBorderWidth = style.logoBorderWidth ?? 1;
        const logoBorderColor = style.logoBorderColor || '#e2e8f0';

        const marqueeItems = [...visibleImages, ...visibleImages];
        const marqueeKeyframeName = `marquee-anim-${carouselSpeed}`;

        innerHtml = `
            <div style="width: 100%; overflow: hidden; position: relative;">
                <div style="margin-top: 0; margin-bottom: 8px;">${miniTitleHtml}</div>
                <h2 style="font-size: ${style.titleSize || '32px'}; font-weight: 700; text-align: ${titleAlign}; margin: 0 auto 12px; font-family: ${getFontFamily(style.titleFont)}; color: ${style.titleColor || textColor}; line-height: 1.2;">${data.title || 'Carrocel de Imagens'}</h2>
                ${((data.description || data.subtitle) && !data.hideSubtitle && !data.hideDescription) ? `
                    <p style="font-size: ${style.descriptionSize || style.subtitleSize || style.bodySize || '16px'}; opacity: ${style.descriptionColor ? 1 : 0.7}; text-align: ${descAlign}; margin: 0 auto 32px; max-width: 800px; font-family: ${getFontFamily(style.descriptionFont || style.subtitleFont || style.bodyFont)}; color: ${style.descriptionColor || textColor}; line-height: 1.6;">
                        ${data.description || data.subtitle || ''}
                    </p>
                ` : ''}

                <style>
                    @keyframes ${marqueeKeyframeName} {
                        0% { transform: translateX(0); }
                        100% { transform: translateX(-50%); }
                    }
                    .carrocel-marquee-track {
                        display: flex;
                        width: max-content;
                        gap: 32px;
                        padding: 10px 0;
                        animation: ${marqueeKeyframeName} ${carouselSpeed}s linear infinite;
                    }
                    .carrocel-marquee-track:hover {
                        animation-play-state: paused;
                    }
                    .carrocel-marquee-container {
                        width: 100%;
                        overflow: hidden;
                        position: relative;
                    }
                    .carrocel-marquee-container::before,
                    .carrocel-marquee-container::after {
                        content: "";
                        position: absolute;
                        top: 0;
                        bottom: 0;
                        width: 80px;
                        z-index: 2;
                        pointer-events: none;
                    }
                    .carrocel-marquee-container::before {
                        left: 0;
                        background: linear-gradient(to right, ${style.backgroundColor || '#ffffff'} 0%, transparent 100%);
                    }
                    .carrocel-marquee-container::after {
                        right: 0;
                        background: linear-gradient(to left, ${style.backgroundColor || '#ffffff'} 0%, transparent 100%);
                    }
                </style>

                <div class="carrocel-marquee-container">
                    <div class="carrocel-marquee-track">
                        ${marqueeItems.map((img, i) => `
                            <div 
                                style="width: ${imageWidth}px; height: ${imageHeight}px; border-radius: ${galleryRadius}px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; background: ${logoBg}; border: ${logoBorderWidth > 0 ? `${logoBorderWidth}px solid ${logoBorderColor}` : 'none'}; padding: 8px; box-sizing: border-box; transition: transform 0.2s ease;"
                                onmouseover="this.style.transform='scale(1.05)'; this.style.boxShadow='0 4px 12px rgba(0,0,0,0.08)';"
                                onmouseout="this.style.transform='scale(1)'; this.style.boxShadow='none';"
                            >
                                ${(img.url || img.imageUrl) ? `
                                    <img src="${normalizeImageUrl(img.url || img.imageUrl)}" ${getImageSeoAttributes(img.url || img.imageUrl, context.mediaMetadata, img.alt || `Imagem ${i + 1}`)} onerror="if(!this.dataset.triedFallback){this.dataset.triedFallback='true';if(this.src.includes('..png')){this.src=this.src.replace('..png','.png');}else if(this.src.includes('S.A.png')){this.src=this.src.replace('S.A.png','S.A..png');}}" style="max-width: 100%; max-height: 100%; object-fit: contain; display: block;" />
                                ` : `
                                    <span style="font-size: 12px; color: #94a3b8; font-weight: bold;">${img.alt || `Imagem ${i + 1}`}</span>
                                `}
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;
    }

    return `
        ${responsiveStyleTag}
        <section id="${style.anchor || id}" class="${visibilityClass}" style="${bgStyle} overflow: hidden; color: ${textColor}; position: relative; width: 100%; ${spacing}">
            ${overlayHtml}
            <div${animateAttr} style="max-width: ${containerMaxWidth}; margin: 0 auto; width: 100%; position: relative; z-index: 10;">
                ${innerHtml}
            </div>
        </section>
    `;
};
